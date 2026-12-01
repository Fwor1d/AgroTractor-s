# Архитектура и API

React обращается к одному префиксу `/api`. При локальном запуске Vite направляет эти запросы в Django на порту 8001, сохраняя общий origin для браузера. Персональный доступ основан на сессиях Django и защите CSRF. DRF обслуживает реестр, срез парка, чтение истории и приём сигнала. Django ORM записывает данные в SQLite. Приём телеметрии, изменение простоя и запись решения используют транзакции. SQLite начинает эти транзакции в режиме `IMMEDIATE`, что сериализует записи. Бизнес-правила находятся в [fleet/services.py](../backend/fleet/services.py). React отображает ответы сервера и отправляет команды пользователя.

## Сеанс

| Метод и путь | Кто | Назначение |
| --- | --- | --- |
| GET `/api/session/` | Все | Установить CSRF cookie и вернуть `{"user":null}` или `{"user":{"username":"…","role":"manager"}}` |
| POST `/api/login/` | Все с CSRF | JSON `username`, `password`; 200 с `user` или 401 с сообщением |
| POST `/api/logout/` | Все с CSRF | Завершить сессию; 200 с `user:null` |

При внешнем вызове пользовательского API сначала выполните GET сеанса с сохранением cookies. Во всех изменяющих запросах укажите текущее значение cookie `csrftoken` в заголовке `X-CSRFToken`. После входа используйте обновлённое значение cookie. Роли ответа: `manager` и `observer`.

## Парк и история

| Метод и путь | Кто | Ответ или запрос |
| --- | --- | --- |
| GET `/api/overview/` | Обе роли | Числа `total`, `working`, `idle`, `stale` по всему парку |
| GET `/api/machines/` | Обе роли | Список, параметры `search`, `kind`, `ordering`, `page` |
| POST `/api/machines/` | Диспетчер | Создать карточку, ответ 201 |
| GET `/api/machines/{id}/` | Обе роли | Прочитать карточку, включая последнюю телеметрию и рекомендацию |
| PUT/PATCH `/api/machines/{id}/` | Диспетчер | Полностью или частично обновить карточку, ответ 200 |
| DELETE `/api/machines/{id}/` | Диспетчер | Удалить карточку без истории и датчика, ответ 204 |
| GET `/api/machines/{id}/downtimes/` | Обе роли | Записи интервалов с `started_at` и `ended_at` |
| GET `/api/machines/{id}/decisions/` | Обе роли | Записи с полями `id`, `action`, `reason`, `comment`, `decided_by`, `based_on`, `created_at` |
| POST `/api/machines/{id}/decisions/` | Диспетчер | Подтвердить актуальную рекомендацию, ответ 201 |

Списки возвращают `count`, `next`, `previous`, `results` и до 25 записей на страницу. Поиск идёт по коду или названию. Сортировать можно по `inventory_code`, `manufactured_year` и `next_diagnostic_on`, знак минус задаёт обратный порядок. Поля записи карточки: `inventory_code`, `name`, `kind` (tractor, harvester, other), `manufactured_year`, `next_diagnostic_on` (YYYY-MM-DD) и необязательное `notes`.

При чтении карточки добавляются `id`, `tracker_serial`, объект `telemetry` (или null) и объект `recommendation` с полями `action`, `reason`, `downtime_hours`, `signal_stale`. Пример фиксации:

```json
{"action":"diagnose","sample_id":8,"comment":"Передано механику"}
```

`sample_id` берётся из `telemetry.id`; при отсутствии показания передаётся null. Возможные действия: `continue`, `ready`, `refuel`, `diagnose`, `review_replacement`, `verify_signal`. Наблюдатель видит записи, а при попытке изменить данные получает 403.

## Источник телеметрии

**POST `/api/telemetry/{serial}/`** принимает JSON и требует заголовок `X-Tracker-Key`. Ключ устройства создаётся командой `python backend/manage.py register_tracker ИНВЕНТАРНЫЙ-КОД серийный-номер`, при том же серийном номере флаг `--rotate` меняет ключ. Хранится только хеш. Для локального прототипа используется HTTP на loopback, для удалённого контроллера требуется HTTPS.

```json
{
  "recorded_at": "2026-12-01T10:12:00+03:00",
  "state": "idle",
  "fuel_percent": 68,
  "fuel_quality": "old"
}
```

Устройство передаёт время ISO 8601 с часовым поясом, `state` idle или working, целый `fuel_percent` 0–100 и `fuel_quality` ok, old или unknown. Ответ включает эти поля и серверный `id`. Код 201 означает новое наблюдение, 200 означает точный повтор без дубликата. При совпадении времени с другими значениями возвращается 409. Нарушение порядка, диапазона, формата или допустимого разброса времени в будущее даёт 400.

### Типовые ошибки

| Код | Ситуация |
| --- | --- |
| 400 | Неверные поля, недопустимое значение или повторный инвентарный код |
| 401 | Неверные учётные данные при входе |
| 403 | Сеанс, роль или ключ не дают требуемого доступа; также ошибка CSRF |
| 404 | Ресурс отсутствует |
| 409 | У карточки есть привязки, устарело основание решения или возник конфликт показаний |

Контракт опирается на [настройки Django](https://docs.djangoproject.com/en/5.2/ref/settings/), [права DRF](https://www.django-rest-framework.org/api-guide/permissions/) и [прокси Vite](https://vite.dev/config/server-options#server-proxy).
