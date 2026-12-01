from django import forms
from django.contrib import admin
from django.utils import timezone

from .models import Downtime, Machine, OperationDecision, TelemetrySample, Tracker


class MachineForm(forms.ModelForm):
    class Meta:
        model = Machine
        fields = "__all__"

    def clean_manufactured_year(self):
        year = self.cleaned_data["manufactured_year"]
        if not 1900 <= year <= timezone.localdate().year:
            raise forms.ValidationError("Укажите фактический год выпуска от 1900 до текущего года.")
        return year


@admin.register(Machine)
class MachineAdmin(admin.ModelAdmin):
    form = MachineForm
    list_display = ["inventory_code", "name", "kind", "manufactured_year", "next_diagnostic_on"]
    list_filter = ["kind"]
    search_fields = ["inventory_code", "name"]


class HistoryAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Tracker)
class TrackerAdmin(HistoryAdmin):
    list_display = ["serial", "machine"]
    exclude = ["key_hash"]


@admin.register(TelemetrySample)
class TelemetryAdmin(HistoryAdmin):
    list_display = ["tracker", "recorded_at", "state", "fuel_percent", "fuel_quality"]
    list_filter = ["state", "fuel_quality"]


@admin.register(Downtime)
class DowntimeAdmin(HistoryAdmin):
    list_display = ["machine", "started_at", "ended_at"]


@admin.register(OperationDecision)
class DecisionAdmin(HistoryAdmin):
    list_display = ["machine", "action", "decided_by", "created_at"]
