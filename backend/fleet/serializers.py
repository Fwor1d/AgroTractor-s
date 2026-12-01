from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from .models import Downtime, Machine, OperationDecision, TelemetrySample
from .services import assess, latest_sample


class TelemetrySerializer(serializers.ModelSerializer):
    fuel_percent = serializers.IntegerField(min_value=0, max_value=100)

    class Meta:
        model = TelemetrySample
        fields = ["id", "recorded_at", "state", "fuel_percent", "fuel_quality"]
        read_only_fields = ["id"]

    def validate_recorded_at(self, value):
        if value > timezone.now() + timedelta(minutes=2):
            raise serializers.ValidationError("Отметка не может быть больше чем на две минуты в будущем.")
        return value


class DowntimeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Downtime
        fields = ["id", "started_at", "ended_at"]


class DecisionSerializer(serializers.ModelSerializer):
    decided_by = serializers.CharField(source="decided_by.username")

    class Meta:
        model = OperationDecision
        fields = ["id", "action", "reason", "comment", "decided_by", "based_on", "created_at"]


class RecordDecisionSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=OperationDecision.Action.choices)
    sample_id = serializers.IntegerField(allow_null=True, min_value=1)
    comment = serializers.CharField(max_length=500, allow_blank=True, required=False, default="")


class MachineSerializer(serializers.ModelSerializer):
    manufactured_year = serializers.IntegerField(min_value=1900)
    telemetry = serializers.SerializerMethodField()
    tracker_serial = serializers.CharField(source="tracker.serial", read_only=True, default=None)
    recommendation = serializers.SerializerMethodField()

    class Meta:
        model = Machine
        fields = [
            "id", "inventory_code", "name", "kind", "manufactured_year", "next_diagnostic_on",
            "notes", "tracker_serial", "telemetry", "recommendation",
        ]

    def validate_manufactured_year(self, value):
        if value > timezone.localdate().year:
            raise serializers.ValidationError("Год выпуска не может быть в будущем.")
        return value

    def to_representation(self, instance):
        self.sample = latest_sample(instance)
        return super().to_representation(instance)

    def get_telemetry(self, instance):
        return TelemetrySerializer(self.sample).data if self.sample else None

    def get_recommendation(self, instance):
        if "now" not in self.context:
            self.context["now"] = timezone.now()
        result = assess(instance, self.sample, self.context["now"])
        return {
            "action": result.action,
            "reason": result.reason,
            "downtime_hours": result.downtime_hours,
            "signal_stale": result.signal_stale,
        }
