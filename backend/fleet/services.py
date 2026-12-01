from dataclasses import dataclass
from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError

from .models import Downtime, Machine, OperationDecision, TelemetrySample, Tracker

SIGNAL_AGE = timedelta(hours=24)
WINDOW = timedelta(days=30)
MIN_FUEL = 15
REPLACEMENT_AGE = 18
REPLACEMENT_HOURS = 48


class Conflict(APIException):
    status_code = 409
    default_detail = "Данные изменились. Обновите карточку и повторите действие."


@dataclass(frozen=True)
class Assessment:
    action: str
    reason: str
    downtime_hours: float
    signal_stale: bool


def latest_sample(machine):
    return TelemetrySample.objects.filter(tracker__machine=machine).first()


def assess(machine, sample, now):
    minutes = 0.0
    start = now - WINDOW
    periods = machine.downtimes.filter(started_at__lt=now).filter(
        Q(ended_at__isnull=True) | Q(ended_at__gt=start)
    )
    for period in periods:
        # An open period counts only up to the last observed idle signal.
        observed_end = sample.recorded_at if sample else period.started_at
        end = min(period.ended_at or observed_end, now)
        minutes += max(0, (end - max(start, period.started_at)).total_seconds()) / 60
    hours = minutes / 60
    is_stale = sample is None or sample.recorded_at < now - SIGNAL_AGE
    action = OperationDecision.Action
    today = timezone.localtime(now).date()

    if is_stale:
        result = action.VERIFY, "Свежих данных от датчика нет. Уточните состояние машины."
    elif sample.state == TelemetrySample.State.WORKING:
        result = action.CONTINUE, "Датчик сообщает о работе. Состояние стоит проверить перед следующим выпуском."
    elif today.year - machine.manufactured_year >= REPLACEMENT_AGE and hours >= REPLACEMENT_HOURS:
        result = action.REVIEW, "Машина используется не менее 18 календарных лет и накопила не менее 48 ч простоя за 30 дней."
    elif machine.next_diagnostic_on <= today:
        result = action.DIAGNOSE, "Наступил срок плановой диагностики."
    elif sample.fuel_percent < MIN_FUEL:
        result = action.REFUEL, "Запас топлива ниже 15 %. Заправьте машину и проверьте новые показания."
    elif sample.fuel_quality != TelemetrySample.FuelQuality.OK:
        result = action.DIAGNOSE, "Качество топлива требует проверки перед выпуском."
    else:
        result = action.READY, "Топлива достаточно, качество подтверждено и срок диагностики ещё не наступил."
    return Assessment(*result, round(hours, 1), is_stale)


@transaction.atomic
def accept_sample(tracker, values, *, key_hash=None):
    tracker = Tracker.objects.get(pk=tracker.pk)
    if key_hash is not None and tracker.key_hash != key_hash:
        raise PermissionDenied("Ключ датчика изменился.")
    Machine.objects.select_for_update().get(pk=tracker.machine_id)
    previous = tracker.samples.first()
    recorded_at = values["recorded_at"]
    fields = ("state", "fuel_percent", "fuel_quality")
    existing = tracker.samples.filter(recorded_at=recorded_at).first()
    if existing is not None:
        if all(getattr(existing, field) == values[field] for field in fields):
            return existing, False
        raise Conflict("Уже есть другое показание с этой отметкой времени.")
    if previous is not None and recorded_at < previous.recorded_at:
        raise ValidationError({"recorded_at": "Новая отметка должна быть позже последнего показания."})

    sample = tracker.samples.create(**values)
    open_period = Downtime.objects.filter(machine_id=tracker.machine_id, ended_at__isnull=True)
    if sample.state == TelemetrySample.State.IDLE:
        if not open_period.exists():
            Downtime.objects.create(machine_id=tracker.machine_id, started_at=recorded_at)
    else:
        open_period.update(ended_at=recorded_at)
    return sample, True


@transaction.atomic
def record_decision(machine_id, user, expected, sample_id, comment):
    machine = Machine.objects.select_for_update().get(pk=machine_id)
    sample = latest_sample(machine)
    current = assess(machine, sample, timezone.now())
    if current.action != expected or (sample.pk if sample else None) != sample_id:
        raise Conflict()
    return OperationDecision.objects.create(
        machine=machine, decided_by=user, based_on=sample, action=current.action,
        reason=current.reason, comment=comment,
    )
