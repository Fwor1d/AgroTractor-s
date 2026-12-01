from django.conf import settings
from django.db import models
from django.db.models import F, Q


class Machine(models.Model):
    class Kind(models.TextChoices):
        TRACTOR = "tractor", "Трактор"
        HARVESTER = "harvester", "Комбайн"
        OTHER = "other", "Другая техника"

    inventory_code = models.CharField(max_length=32, unique=True)
    name = models.CharField(max_length=100)
    kind = models.CharField(max_length=16, choices=Kind.choices)
    manufactured_year = models.PositiveSmallIntegerField()
    next_diagnostic_on = models.DateField()
    notes = models.TextField(blank=True, max_length=1000)

    class Meta:
        ordering = ["inventory_code"]

    def __str__(self):
        return f"{self.inventory_code} — {self.name}"


class Tracker(models.Model):
    machine = models.OneToOneField(Machine, on_delete=models.PROTECT, related_name="tracker")
    serial = models.SlugField(max_length=64, unique=True)
    key_hash = models.CharField(max_length=128)

    def __str__(self):
        return self.serial


class TelemetrySample(models.Model):
    class State(models.TextChoices):
        WORKING = "working", "В работе"
        IDLE = "idle", "Простой"

    class FuelQuality(models.TextChoices):
        OK = "ok", "Годное"
        OLD = "old", "Требует проверки"
        UNKNOWN = "unknown", "Неизвестно"

    tracker = models.ForeignKey(Tracker, on_delete=models.PROTECT, related_name="samples")
    recorded_at = models.DateTimeField()
    state = models.CharField(max_length=8, choices=State.choices)
    fuel_percent = models.PositiveSmallIntegerField()
    fuel_quality = models.CharField(max_length=8, choices=FuelQuality.choices)

    class Meta:
        ordering = ["-recorded_at", "-pk"]
        constraints = [
            models.UniqueConstraint(fields=["tracker", "recorded_at"], name="unique_tracker_time"),
            models.CheckConstraint(condition=Q(fuel_percent__lte=100), name="fuel_at_most_100"),
        ]


class Downtime(models.Model):
    machine = models.ForeignKey(Machine, on_delete=models.PROTECT, related_name="downtimes")
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-started_at", "-pk"]
        constraints = [
            models.UniqueConstraint(
                fields=["machine"], condition=Q(ended_at__isnull=True), name="one_open_downtime"
            ),
            models.CheckConstraint(
                condition=Q(ended_at__isnull=True) | Q(ended_at__gt=F("started_at")),
                name="downtime_end_after_start",
            ),
        ]


class OperationDecision(models.Model):
    class Action(models.TextChoices):
        CONTINUE = "continue", "Продолжить работу"
        READY = "ready", "Отправить в работу"
        REFUEL = "refuel", "Заправить"
        DIAGNOSE = "diagnose", "Направить на диагностику"
        REVIEW = "review_replacement", "Оценить замену"
        VERIFY = "verify_signal", "Проверить данные"

    machine = models.ForeignKey(Machine, on_delete=models.PROTECT, related_name="decisions")
    decided_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    based_on = models.ForeignKey(TelemetrySample, null=True, blank=True, on_delete=models.PROTECT)
    action = models.CharField(max_length=24, choices=Action.choices)
    reason = models.CharField(max_length=240)
    comment = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-pk"]
