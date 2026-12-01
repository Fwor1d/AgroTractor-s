import argparse
import json
import os
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def main():
    parser = argparse.ArgumentParser(description="Отправить одно тестовое показание датчика.")
    parser.add_argument("serial")
    parser.add_argument("state", choices=["idle", "working"])
    parser.add_argument("fuel_percent", type=int)
    parser.add_argument("fuel_quality", choices=["ok", "old", "unknown"])
    parser.add_argument("--base-url", default="http://127.0.0.1:8001")
    parser.add_argument("--recorded-at", help="ISO 8601 с часовым поясом (по умолчанию текущее время).")
    args = parser.parse_args()
    key = os.getenv("AGRO_TRACKER_KEY")
    if not key:
        parser.error("Задайте AGRO_TRACKER_KEY.")
    if not 0 <= args.fuel_percent <= 100:
        parser.error("Процент топлива должен быть между 0 и 100.")
    endpoint = urlsplit(args.base_url)
    loopback = {"localhost", "127.0.0.1", "::1"}
    if endpoint.scheme != "https" and not (endpoint.scheme == "http" and endpoint.hostname in loopback):
        parser.error("Для удалённого сервера используйте HTTPS.")

    payload = {
        "recorded_at": args.recorded_at or datetime.now(timezone.utc).isoformat(),
        "state": args.state, "fuel_percent": args.fuel_percent, "fuel_quality": args.fuel_quality,
    }
    serial = quote(args.serial, safe="")
    request = Request(
        f"{args.base_url.rstrip('/')}/api/telemetry/{serial}/",
        data=json.dumps(payload).encode(),
        headers={"X-Tracker-Key": key, "Content-Type": "application/json"},
    )
    try:
        with build_opener(NoRedirect()).open(request, timeout=10) as response:
            print(f"HTTP {response.status}\n{response.read().decode()}")
    except HTTPError as error:
        print(f"HTTP {error.code}\n{error.read().decode()}")
        return 1
    except URLError as error:
        print(f"Не удалось отправить показание: {error.reason}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
