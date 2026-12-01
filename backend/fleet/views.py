import json

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.hashers import check_password
from django.db import IntegrityError, transaction
from django.db.models import OuterRef, Subquery
from django.db.models.deletion import ProtectedError
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from rest_framework import filters, permissions, status, viewsets
from rest_framework.decorators import action, api_view, authentication_classes, permission_classes
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import Machine, TelemetrySample, Tracker
from .serializers import (
    DecisionSerializer, DowntimeSerializer, MachineSerializer,
    RecordDecisionSerializer, TelemetrySerializer,
)
from .services import SIGNAL_AGE, Conflict, accept_sample, record_decision



def is_manager(user):
    return user.is_authenticated and (user.is_superuser or user.groups.filter(name="fleet_managers").exists())


def user_data(user):
    if not user.is_authenticated:
        return None
    return {"username": user.get_username(), "role": "manager" if is_manager(user) else "observer"}


@require_GET
@ensure_csrf_cookie
def session(request):
    return JsonResponse({"user": user_data(request.user)})


@require_POST
def sign_in(request):
    try:
        data = json.loads(request.body)
        username, password = data["username"], data["password"]
    except (ValueError, KeyError, TypeError):
        return JsonResponse({"detail": "Укажите имя пользователя и пароль."}, status=400)
    if not isinstance(username, str) or not isinstance(password, str):
        return JsonResponse({"detail": "Укажите имя пользователя и пароль."}, status=400)
    user = authenticate(request, username=username, password=password)
    if user is None:
        return JsonResponse({"detail": "Неверное имя пользователя или пароль."}, status=401)
    login(request, user)
    return JsonResponse({"user": user_data(user)})


@require_POST
def sign_out(request):
    logout(request)
    return JsonResponse({"user": None})


class CanManageFleet(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.method in permissions.SAFE_METHODS or is_manager(request.user)


class MachineViewSet(viewsets.ModelViewSet):
    queryset = Machine.objects.select_related("tracker")
    serializer_class = MachineSerializer
    permission_classes = [permissions.IsAuthenticated, CanManageFleet]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["inventory_code", "name"]
    ordering_fields = ["inventory_code", "manufactured_year", "next_diagnostic_on"]
    ordering = ["inventory_code"]

    def filter_queryset(self, queryset):
        if self.action != "list":
            return queryset
        kind = self.request.query_params.get("kind")
        if kind and kind not in Machine.Kind.values:
            raise ValidationError({"kind": "Неизвестный тип техники."})
        return super().filter_queryset(queryset.filter(kind=kind) if kind else queryset)

    def perform_create(self, serializer):
        try:
            super().perform_create(serializer)
        except IntegrityError as exc:
            raise Conflict("Инвентарный код уже занят.") from exc

    def perform_update(self, serializer):
        try:
            with transaction.atomic():
                # Save only supplied fields so concurrent updates don't overwrite unrelated edits.
                machine = Machine.objects.select_for_update().get(pk=serializer.instance.pk)
                serializer.instance = machine
                for field, value in serializer.validated_data.items():
                    setattr(machine, field, value)
                if serializer.validated_data:
                    machine.save(update_fields=list(serializer.validated_data))
        except Machine.DoesNotExist as exc:
            raise Conflict("Карточка уже удалена.") from exc
        except IntegrityError as exc:
            raise Conflict("Инвентарный код уже занят.") from exc

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise Conflict("К карточке привязан датчик или история. Удаление недоступно.") from exc

    @action(detail=True, methods=["get"])
    def downtimes(self, request, pk=None):
        records = self.paginate_queryset(self.get_object().downtimes.all())
        return self.get_paginated_response(DowntimeSerializer(records, many=True).data)

    @action(detail=True, methods=["get", "post"])
    def decisions(self, request, pk=None):
        machine = self.get_object()
        if request.method == "GET":
            records = self.paginate_queryset(machine.decisions.select_related("decided_by"))
            return self.get_paginated_response(DecisionSerializer(records, many=True).data)

        serializer = RecordDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            record = record_decision(machine.pk, request.user, data["action"], data["sample_id"], data["comment"])
        except Machine.DoesNotExist as exc:
            raise Conflict("Карточка уже удалена.") from exc
        return Response(DecisionSerializer(record).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
def overview(request):
    latest = TelemetrySample.objects.filter(tracker__machine=OuterRef("pk"))
    machines = Machine.objects.annotate(
        latest_at=Subquery(latest.values("recorded_at")[:1]),
        latest_state=Subquery(latest.values("state")[:1]),
    )
    counts = {"working": 0, "idle": 0, "stale": 0}
    cutoff = timezone.now() - SIGNAL_AGE
    for timestamp, state in machines.values_list("latest_at", "latest_state"):
        counts[state if timestamp and timestamp >= cutoff else "stale"] += 1
    return Response({"total": sum(counts.values()), **counts})


@api_view(["POST"])
@authentication_classes([])
@permission_classes([permissions.AllowAny])
def telemetry(request, serial):
    token = request.headers.get("X-Tracker-Key", "")
    tracker = Tracker.objects.filter(serial=serial).first()
    if not token or len(token) > 128 or tracker is None or not check_password(token, tracker.key_hash):
        raise PermissionDenied("Датчик не авторизован.")
    serializer = TelemetrySerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    sample, created = accept_sample(tracker, serializer.validated_data, key_hash=tracker.key_hash)
    return Response(
        TelemetrySerializer(sample).data,
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )
