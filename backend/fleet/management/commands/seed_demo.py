import os
from datetime import timedelta
from secrets import token_urlsafe

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.contrib.auth.models import Group
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from fleet.models import Machine, Tracker
from fleet.services import accept_sample


class Command(BaseCommand):
    help = "Загрузить пять демонстрационных машин и создать локальные учётные записи."

    demo_accounts = (
        ("agro_demo_manager", True, "DEMO_MANAGER_PASSWORD", "dispatcher-demo-2026"),
        ("agro_demo_observer", False, "DEMO_OBSERVER_PASSWORD", "observer-demo-2026"),
    )

    def add_arguments(self, parser):
        parser.add_argument("--reset-demo-passwords", action="store_true")
        parser.add_argument("--random-passwords", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Демонстрационные данные разрешены при DJANGO_DEBUG=1.")
        group, _ = Group.objects.get_or_create(name="fleet_managers")
        users = get_user_model()
        accounts = []
        for username, manager, env_name, default_password in self.demo_accounts:
            user, created = users.objects.get_or_create(username=username)
            if created and manager:
                user.groups.add(group)
            if not created and (user.is_staff or user.is_superuser or user.groups.filter(name=group.name).exists() != manager):
                raise CommandError(f"Имя {username} занято другой учётной записью.")
            if created or options["reset_demo_passwords"]:
                if options["random_passwords"]:
                    password = token_urlsafe(15)
                else:
                    password = os.getenv(env_name) or default_password
                user.set_password(password)
                user.save(update_fields=["password"])
                accounts.append(f"{username}: {password}")

        now = timezone.now().replace(microsecond=0)
        today = timezone.localdate(now)
        rows = [
            ("TR-01", "МТЗ 82.1", "tractor", 8, 24, 0, "ok", "idle", "Пустой бак"),
            ("TR-02", "Кировец К-742", "tractor", 6, 12, 0, "ok", "idle", "Пустой бак"),
            ("TR-03", "МТЗ 1221", "tractor", 10, 9, 68, "old", "idle", "Топливо долго хранилось в баке"),
            ("KM-01", "Дон-1500Б", "harvester", 24, 62, 42, "ok", "idle", "Высокий накопленный простой"),
            ("KM-02", "ACROS 585", "harvester", 7, 5, 76, "ok", "working", "Завершил простой и вышел на работу"),
        ]
        lines = []
        for code, name, kind, age, hours, fuel, quality, state, note in rows:
            machine, created = Machine.objects.get_or_create(inventory_code=code, defaults={
                "name": name, "kind": kind, "manufactured_year": today.year - age,
                "next_diagnostic_on": today + timedelta(days=14), "notes": note,
            })
            if not created:
                continue
            token = token_urlsafe(32)
            tracker = Tracker.objects.create(machine=machine, serial=f"demo-{code.lower()}", key_hash=make_password(token))
            for timestamp, signal in [(now - timedelta(hours=hours, minutes=5), "idle"),
                                      (now - timedelta(minutes=5), state)]:
                accept_sample(tracker, {
                    "recorded_at": timestamp, "state": signal,
                    "fuel_percent": fuel, "fuel_quality": quality,
                })
            lines.append(f"{tracker.serial}: {token}")

        self.stdout.write(self.style.SUCCESS("Демонстрационный парк подготовлен."))
        for value in accounts + lines:
            self.stdout.write(value)
        if not accounts:
            self.stdout.write(
                "Учётные записи уже существуют, пароли не менялись. "
                "Демонстрационные пароли — в README; новые: seed_demo --reset-demo-passwords [--random-passwords]."
            )
