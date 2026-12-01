import json
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.contrib.auth.models import Group
from django.test import Client
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Downtime, Machine, OperationDecision, TelemetrySample, Tracker
from .services import accept_sample


class FleetTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        users = get_user_model()
        cls.manager = users.objects.create_user(username="manager")
        cls.manager.groups.add(Group.objects.create(name="fleet_managers"))
        cls.observer = users.objects.create_user(username="observer", password="test-observer-password")
        cls.machine = Machine.objects.create(
            name="МТЗ", inventory_code="TR-01", kind="tractor",
            manufactured_year=timezone.localdate().year - 11,
            next_diagnostic_on=timezone.localdate() + timedelta(days=14),
        )
        cls.tracker = Tracker.objects.create(
            machine=cls.machine, serial="demo-tr", key_hash=make_password("local-test-key"),
        )

    def setUp(self):
        self.now = timezone.now().replace(microsecond=0)
        self.detail = f"/api/machines/{self.machine.pk}/"
        self.signals = "/api/telemetry/demo-tr/"
        self.decisions = self.detail + "decisions/"

    def values(self, *, minutes=30, state="idle", fuel=40, quality="ok"):
        return {
            "recorded_at": self.now - timedelta(minutes=minutes),
            "state": state, "fuel_percent": fuel, "fuel_quality": quality,
        }

    def send(self, values, key="local-test-key"):
        return self.client.post(self.signals, values, format="json", HTTP_X_TRACKER_KEY=key)

    def test_browser_session_requires_csrf(self):
        browser = Client(enforce_csrf_checks=True)
        self.assertEqual(browser.get("/api/machines/").status_code, 403)
        payload = json.dumps({"username": "observer", "password": "test-observer-password"})
        self.assertEqual(browser.post("/api/login/", payload, content_type="application/json").status_code, 403)
        csrf = browser.get("/api/session/").cookies["csrftoken"].value
        response = browser.post("/api/login/", payload, content_type="application/json", HTTP_X_CSRFTOKEN=csrf)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["user"]["role"], "observer")
        self.assertEqual(browser.get("/api/machines/").status_code, 200)
        csrf = browser.cookies["csrftoken"].value
        self.assertEqual(browser.post("/api/logout/", HTTP_X_CSRFTOKEN=csrf).status_code, 200)
        self.assertEqual(browser.get("/api/machines/").status_code, 403)

    def test_observer_can_search_but_not_write(self):
        self.client.force_login(self.observer)
        response = self.client.get("/api/machines/", {"kind": "tractor", "search": "TR-01"})
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(self.client.patch(self.detail, {"notes": "x"}, format="json").status_code, 403)
        self.assertEqual(self.client.post(self.decisions, {}, format="json").status_code, 403)

    def test_manager_creates_edits_and_deletes_untracked_machine(self):
        self.client.force_login(self.manager)
        values = {
            "name": "Комбайн", "inventory_code": "KM-09", "kind": "harvester",
            "manufactured_year": self.now.year, "next_diagnostic_on": self.machine.next_diagnostic_on,
        }
        created = self.client.post("/api/machines/", values, format="json")
        self.assertEqual(created.status_code, 201)
        duplicate = self.client.post("/api/machines/", values, format="json")
        self.assertEqual(duplicate.status_code, 400)
        target = f"/api/machines/{created.data['id']}/"
        self.assertEqual(self.client.patch(target, {"manufactured_year": self.now.year + 2}, format="json").status_code, 400)
        self.assertEqual(self.client.patch(target, {"notes": "Резерв"}, format="json").data["notes"], "Резерв")
        self.assertEqual(self.client.delete(target).status_code, 204)
        self.assertEqual(self.client.delete(self.detail).status_code, 409)

    def test_sensor_validation_and_idempotency(self):
        values = self.values()
        self.assertEqual(self.send(values, "wrong").status_code, 403)
        self.assertEqual(self.send({**values, "fuel_percent": 101}).status_code, 400)
        self.assertEqual(self.send(self.values(minutes=-10)).status_code, 400)
        self.assertEqual(self.send(values).status_code, 201)
        self.assertEqual(self.send(values).status_code, 200)
        self.assertEqual(self.send({**values, "fuel_percent": 12}).status_code, 409)
        self.assertEqual(self.send(self.values(minutes=31)).status_code, 400)
        self.assertEqual(TelemetrySample.objects.count(), 1)
        self.assertEqual(Downtime.objects.count(), 1)

    def test_idle_episode_closes_on_working_signal(self):
        self.send(self.values(minutes=60))
        self.send(self.values(minutes=45))
        row = Downtime.objects.get(machine=self.machine)
        self.assertIsNone(row.ended_at)
        self.send(self.values(minutes=30, state="working"))
        row.refresh_from_db()
        self.assertEqual(row.ended_at - row.started_at, timedelta(minutes=30))
        self.client.force_login(self.observer)
        self.assertEqual(self.client.get("/api/overview/").data, {"total": 1, "working": 1, "idle": 0, "stale": 0})
        self.assertEqual(self.client.get(self.detail).data["recommendation"]["downtime_hours"], 0.5)

    def test_open_downtime_freezes_after_last_known_idle_sample(self):
        accept_sample(self.tracker, self.values(minutes=120))
        accept_sample(self.tracker, self.values(minutes=60))
        self.client.force_login(self.observer)
        result = self.client.get(self.detail).data["recommendation"]
        self.assertEqual(result["downtime_hours"], 1)
        self.assertEqual(result["action"], "ready")

    def test_fuel_and_diagnostic_branches(self):
        self.client.force_login(self.manager)
        for minutes, fuel, quality, expected in [
            (60, 0, "ok", "refuel"), (40, 40, "old", "diagnose"),
            (30, 40, "unknown", "diagnose"), (25, 50, "ok", "ready"),
        ]:
            accept_sample(self.tracker, self.values(minutes=minutes, fuel=fuel, quality=quality))
            self.assertEqual(self.client.get(self.detail).data["recommendation"]["action"], expected)
        self.machine.next_diagnostic_on = timezone.localdate()
        self.machine.save(update_fields=["next_diagnostic_on"])
        self.assertEqual(self.client.get(self.detail).data["recommendation"]["action"], "diagnose")

    def test_high_downtime_of_aged_machine_prompts_replacement_review(self):
        self.machine.manufactured_year = timezone.localdate().year - 19
        self.machine.save(update_fields=["manufactured_year"])
        accept_sample(self.tracker, self.values(minutes=60 * 62))
        accept_sample(self.tracker, self.values(minutes=30))
        self.client.force_login(self.observer)
        result = self.client.get(self.detail).data["recommendation"]
        self.assertEqual(result["action"], "review_replacement")
        self.assertEqual(result["downtime_hours"], 61.5)

    def test_signal_absence_and_staleness(self):
        self.client.force_login(self.observer)
        self.assertEqual(self.client.get(self.detail).data["recommendation"]["action"], "verify_signal")
        accept_sample(self.tracker, self.values(minutes=60 * 25))
        self.assertEqual(self.client.get(self.detail).data["recommendation"]["action"], "verify_signal")
        self.assertEqual(self.client.get("/api/overview/").data["stale"], 1)

    def test_decision_checks_displayed_sample_and_records_owner(self):
        sample, _ = accept_sample(self.tracker, self.values(fuel=10))
        self.client.force_login(self.manager)
        payload = {"action": "refuel", "sample_id": sample.pk, "comment": "Вызвать заправщика"}
        self.assertEqual(self.client.post(self.decisions, {**payload, "action": "ready"}, format="json").status_code, 409)
        response = self.client.post(self.decisions, payload, format="json")
        self.assertEqual(response.status_code, 201)
        decision = OperationDecision.objects.get()
        self.assertEqual((decision.decided_by, decision.based_on), (self.manager, sample))
        accept_sample(self.tracker, self.values(minutes=1, fuel=60))
        self.assertEqual(self.client.post(self.decisions, payload, format="json").status_code, 409)
        self.assertEqual(self.client.get(self.decisions).data["count"], 1)
