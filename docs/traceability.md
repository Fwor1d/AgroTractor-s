# Матрица трассируемости

Сокращения: **UI** — [React](../frontend/src/main.jsx), **маршруты** — [Django URLconf](../backend/agrotractor/urls.py), **API реестра** — [views.py](../backend/fleet/views.py), **сервис** — [services.py](../backend/fleet/services.py), **таблицы** — [модели](../backend/fleet/models.py) и [миграция](../backend/fleet/migrations/0001_initial.py). Связи относятся к требованиям из [описания проекта](project-description.md).

## Функциональная модель

| Артефакт | Где описан | Где реализован |
| --- | --- | --- |
| A0 | [IDEF0, A-0](idef0.md) | UI, API и SQLite в совокупности |
| A1 | [IDEF0, A0](idef0.md), FR-01, FR-02, FR-06 | `MachineViewSet`, вход и роли, Django Admin, `register_tracker` |
| A2 | [IDEF0, A0](idef0.md), FR-03, FR-04 | POST `/api/telemetry/{serial}/`, `accept_sample` |
| A3 | [IDEF0, A0](idef0.md), FR-04, FR-05, FR-07 | UI «Парк техники» и карточка, `overview`, `assess`, `record_decision` |
| A21 | [IDEF0, A2](idef0.md), FR-03 | `telemetry`, `TelemetrySerializer`, проверка хеша |
| A22 | [IDEF0, A2](idef0.md), FR-03 | `accept_sample`, `unique_tracker_time`, `fleet_telemetrysample` |
| A23 | [IDEF0, A2](idef0.md), FR-04 | `accept_sample`, `one_open_downtime`, `fleet_downtime` |

## Сущности

| Артефакт | Где описан | Где реализован |
| --- | --- | --- |
| Machine | [ER-01](data-model.md) | `fleet.Machine` → `fleet_machine` |
| Tracker | [ER-01](data-model.md) | `fleet.Tracker` → `fleet_tracker` |
| TelemetrySample | [ER-01](data-model.md) | `fleet.TelemetrySample` → `fleet_telemetrysample` |
| Downtime | [ER-01](data-model.md) | `fleet.Downtime` → `fleet_downtime` |
| OperationDecision | [ER-01](data-model.md) | `fleet.OperationDecision` → `fleet_operationdecision` |
| User | [ER-01](data-model.md) | `django.contrib.auth.models.User` → `auth_user` |

## Потоки

| Артефакт | Где описан | Где реализован |
| --- | --- | --- |
| B1а, B2а | [DFD-0/DFD-1](dfd.md), FR-02 | POST, PUT, PATCH, DELETE `/api/machines/` и `/api/machines/{id}/` по назначению метода |
| B1б, B2б | [DFD-0/DFD-1](dfd.md), FR-05, FR-07 | GET `/api/overview/`, GET `/api/machines/` и `/api/machines/{id}/`, GET/POST журналов по [API](api.md) |
| B3, B4 | [DFD-0/DFD-1](dfd.md), FR-04–FR-06 | GET сводки, списков машин, карточек, журналов простоев и решений |
| B5, B6 | [DFD-0/DFD-1](dfd.md), FR-01, FR-03 | Django Admin и `register_tracker` |
| B7, B8 | [DFD-0/DFD-1](dfd.md), FR-03 | POST `/api/telemetry/{serial}/` |
| F1, F2 | [DFD-1](dfd.md), FR-01–FR-03 | D1: `auth_user`, группы Django, `fleet_machine`, `fleet_tracker` через реестр, админку и CLI |
| F3 | [DFD-1](dfd.md), FR-03 | Чтение `fleet_tracker` по серийному номеру |
| F4 | [DFD-1](dfd.md), FR-03 | Запись `fleet_telemetrysample` в `accept_sample` |
| F5 | [DFD-1](dfd.md), FR-04 | Открытие или завершение строки `fleet_downtime` |
| F6 | [DFD-1](dfd.md), FR-01, FR-05 | Чтение `fleet_machine` и групп пользователя, проверка `CanManageFleet` |
| F7 | [DFD-1](dfd.md), FR-05 | `latest_sample`, чтение `fleet_telemetrysample` |
| F8 | [DFD-1](dfd.md), FR-04, FR-05 | `assess` и `MachineViewSet.downtimes`, чтение `fleet_downtime` |
| F9 | [DFD-1](dfd.md), FR-07 | `record_decision`, запись `fleet_operationdecision` |
| F10 | [DFD-1](dfd.md), FR-07 | GET `/api/machines/{id}/decisions/`, чтение `fleet_operationdecision` |
| F11 | [DFD-1](dfd.md), FR-04 | Поиск открытой строки `fleet_downtime` |
| F12 | [DFD-1](dfd.md), FR-03 | Чтение по датчику и точному или последнему времени в `fleet_telemetrysample` |

## Задачи BPMN

| Артефакт | Где описан | Где реализован |
| --- | --- | --- |
| Open | [BPMN-01](bpmn.md), UC-01 | Действие диспетчера, выбор карточки |
| Check | [BPMN-01](bpmn.md), FR-05 | `latest_sample`, `assess`, GET карточки |
| Calc | [BPMN-01](bpmn.md), FR-05 | `assess` с правилами свежего показания |
| Verify | [BPMN-01](bpmn.md), FR-05 | `assess`, ветка `verify_signal` |
| Review | [BPMN-01](bpmn.md), UC-01 | Действие диспетчера, чтение панели рекомендации |
| Submit | [BPMN-01](bpmn.md), UC-01 | Действие диспетчера, отправка из карточки |
| Recheck | [BPMN-01](bpmn.md), FR-07 | `record_decision`, повторный расчёт и сверка показания |
| Conflict | [BPMN-01](bpmn.md), FR-07 | HTTP 409, сообщение и обновление карточки |
| Save | [BPMN-01](bpmn.md), FR-07 | `record_decision`, добавление строки журнала |

## Границы и перспективы

| Артефакт | Где описан | Реализация |
| --- | --- | --- |
| Реальное устройство и определение качества топлива | [Границы системы](project-description.md#границы-и-основной-объект) | Перспектива. В прототипе есть API и программный отправитель |
| Оценка окупаемости, маршруты и задания механикам | [Границы системы](project-description.md#границы-и-основной-объект) | Перспектива. Доступна рекомендация «Оценить замену» |
| Масштабирование на несколько парков | [Допущения](project-description.md#нефункциональные-требования-допущения-и-ограничения) | Перспектива. Прототип рассчитан на один парк и SQLite |
| Проверка ключевого сценария | [Демонстрация](demo.md), FR-08 | `seed_demo`, `send_signal.py`, [проверки Django](../backend/fleet/tests.py) |
