from secrets import token_urlsafe

from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand, CommandError
from django.core.validators import validate_slug
from django.core.exceptions import ValidationError
from django.db import transaction

from fleet.models import Machine, Tracker


class Command(BaseCommand):
    help = "Привязать датчик к машине или заменить ключ уже привязанного датчика."

    def add_arguments(self, parser):
        parser.add_argument("inventory_code")
        parser.add_argument("serial")
        parser.add_argument("--rotate", action="store_true")

    @transaction.atomic
    def handle(self, *args, **options):
        serial = options["serial"]
        try:
            validate_slug(serial)
            if len(serial) > 64:
                raise ValidationError("serial too long")
        except ValidationError as exc:
            raise CommandError("Серийный номер: до 64 латинских букв, цифр, дефисов и подчёркиваний.") from exc
        try:
            machine = Machine.objects.select_for_update().get(inventory_code=options["inventory_code"])
        except Machine.DoesNotExist as exc:
            raise CommandError("Инвентарный код не найден.") from exc
        current = Tracker.objects.filter(machine=machine).first()
        if current and (current.serial != serial or not options["rotate"]):
            raise CommandError("Датчик уже привязан. Для смены ключа укажите тот же серийный номер и --rotate.")
        if not current and (options["rotate"] or Tracker.objects.filter(serial=serial).exists()):
            raise CommandError("Невозможно привязать указанный серийный номер.")
        token = token_urlsafe(32)
        if current:
            current.key_hash = make_password(token)
            current.save(update_fields=["key_hash"])
        else:
            Tracker.objects.create(machine=machine, serial=serial, key_hash=make_password(token))
        self.stdout.write(f"{serial}: {token}")
