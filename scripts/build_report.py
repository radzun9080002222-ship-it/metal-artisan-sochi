#!/usr/bin/env python3
"""Собирает отчёт по БНС и, при настройке, отдельную статистику аренды.

Direct Reports API для приложения недоступен, поэтому рекламные расходы и
клики берутся из отчёта Метрики «Директ, расходы». Визиты и цели дополнительно
фильтруются по тому же ID кампании. При сбое основного источника файл отчёта не
перезаписывается. При сбое аренды БНС обновляется, а аренда показывает
последний снимок с теми же ID кампании и целей, если такой есть.
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from typing import Iterable, NamedTuple

# ─────────────────────────── настройки ───────────────────────────

CAMPAIGN_ID = "712813448"
CAMPAIGN_NAME = "БНС | Краснодарский край | Поиск | ЕПК"
COUNTER_ID = "110755114"
CLIENT_LOGIN = "radzun-da"

BUDGET_WEEK = 10000
CPC_CAP = 220
GEO = "Краснодарский край"
SCHEDULE = "Круглосуточно, 7 дней в неделю"

PRIMARY_GOAL_ID = 584981732
GOALS = [
    (PRIMARY_GOAL_ID, "Успешная заявка", "lead"),
    (584982228, "Клик по телефону", "contact"),
    (584982462, "Переход в Telegram", "contact"),
    (584982463, "Переход в WhatsApp", "contact"),
    (585122111, "Переход в MAX", "contact"),
]

DAYS_BACK = 30
OUT_PATH = os.environ.get("OUT_PATH", "public/report/data.json")

MSK = timezone(timedelta(hours=3))
METRIKA_URL = "https://api-metrika.yandex.net/stat/v1/data"

AD_ORDER_DIMENSION = "ym:ad:directOrder"
AD_QUERY_DIMENSION = "ym:ad:directSearchPhrase"
AD_CRITERION_DIMENSION = "ym:ad:directPhraseOrCond"
VISIT_ORDER_DIMENSION = "ym:s:lastsignDirectClickOrder"
VISIT_DATE_DIMENSION = "ym:s:date"
AD_METRICS = "ym:ad:clicks,ym:ad:RUBConvertedAdCost"


def log(msg: str) -> None:
    print(f"[report] {msg}", file=sys.stderr)


class Campaign(NamedTuple):
    campaign_id: str
    name: str
    goals: tuple[tuple[int, str, str], ...]
    budget_week: float | None = None
    cpc_cap: float | None = None
    geo: str | None = None
    schedule: str | None = None

    @property
    def lead_id(self) -> int:
        return next(goal_id for goal_id, _, kind in self.goals if kind == "lead")


BNS = Campaign(CAMPAIGN_ID, CAMPAIGN_NAME, tuple(GOALS), BUDGET_WEEK, CPC_CAP, GEO, SCHEDULE)


class RentalEvents(NamedTuple):
    tracking_from: date
    goals: tuple[tuple[int, str, str], ...]

    def period_from(self, today: date) -> date:
        return max(self.tracking_from, today - timedelta(days=DAYS_BACK - 1))


def rental_config(today: date | None = None) -> Campaign | RentalEvents | None:
    """Читает только параметры аренды. Значения ID попадут в фильтры API."""
    def setting(key: str) -> str:
        return os.environ.get("RENTAL_" + key, "").strip()

    def identifier(value: str) -> int:
        if not re.fullmatch(r"[1-9][0-9]{0,15}", value) or int(value) > 2**53 - 1:
            raise ValueError("ID кампании и целей должны быть положительными целыми числами")
        return int(value)

    def money(key: str) -> float | None:
        value = setting(key).replace(",", ".")
        if not value:
            return None
        if not re.fullmatch(r"[0-9]{1,12}(?:[.][0-9]{1,2})?", value) or float(value) <= 0:
            raise ValueError(f"RENTAL_{key} должен содержать положительную сумму в рублях")
        return float(value)

    campaign = setting("CAMPAIGN_ID")
    lead = setting("LEAD_GOAL_ID")
    tracking = setting("TRACKING_FROM")
    if not campaign and tracking:
        if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", tracking):
            raise ValueError("RENTAL_TRACKING_FROM должна быть датой YYYY-MM-DD")
        start = date.fromisoformat(tracking)
        if start > (today or datetime.now(MSK).date()):
            raise ValueError("дата начала учёта аренды ещё не наступила")
        goals = (
            (identifier(lead), "Заявка на аренду", "lead"),
            (identifier(setting("FILTER_GOAL_ID")), "Выбор задачи", "filter"),
            (identifier(setting("REQUEST_GOAL_ID")), "Открытие формы аренды", "request"),
        )
        ids = {goal[0] for goal in goals}
        if len(ids) != len(goals) or ids.intersection(goal[0] for goal in BNS.goals):
            raise ValueError("целям аренды нужны отдельные ID без повторов и совпадений с целями БНС")
        return RentalEvents(start, goals)

    optional = ("FILTER_GOAL_ID", "REQUEST_GOAL_ID", "BUDGET_WEEK", "CPC_CAP")
    if not campaign and not lead and not any(setting(key) for key in optional):
        return None
    if not campaign or not lead:
        raise ValueError("необходимо задать RENTAL_CAMPAIGN_ID и RENTAL_LEAD_GOAL_ID")

    if identifier(campaign) == int(CAMPAIGN_ID):
        raise ValueError("кампании БНС и аренды должны различаться")
    goals = [(identifier(lead), "Заявка на аренду", "lead")]
    goals.extend(goal for goal in GOALS if goal[2] == "contact")
    for key, label, kind in (
        ("FILTER_GOAL_ID", "Выбор задачи", "filter"),
        ("REQUEST_GOAL_ID", "Открытие формы аренды", "request"),
    ):
        value = setting(key)
        if value:
            goals.append((identifier(value), label, kind))

    goal_ids = {goal[0] for goal in goals}
    if PRIMARY_GOAL_ID in goal_ids or len(goal_ids) != len(goals):
        raise ValueError("целям аренды нужны отдельные ID без повторов и совпадений с целями БНС")

    return Campaign(
        campaign, "Аренда спецтехники", tuple(goals),
        budget_week=money("BUDGET_WEEK"), cpc_cap=money("CPC_CAP"),
    )


def metrika_get(token: str, params: dict, attempts: int = 3) -> dict:
    """Выполняет запрос к Stat API с коротким retry для временных ошибок."""
    url = METRIKA_URL + "?" + urllib.parse.urlencode(params, doseq=True)
    req = urllib.request.Request(url, headers={"Authorization": f"OAuth {token}"})

    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", "replace")[:400]
            if exc.code not in (429, 500, 502, 503, 504) or attempt == attempts - 1:
                raise RuntimeError(f"Метрика вернула HTTP {exc.code}: {detail}") from None
            wait = min(2 ** attempt, 4)
            log(f"Метрика временно недоступна (HTTP {exc.code}), повтор через {wait} с")
            time.sleep(wait)
        except urllib.error.URLError as exc:
            if attempt == attempts - 1:
                raise RuntimeError(f"Метрика недоступна: {exc.reason}") from None
            wait = min(2 ** attempt, 4)
            log(f"Сетевая ошибка Метрики, повтор через {wait} с")
            time.sleep(wait)

    raise RuntimeError("Метрика не ответила после повторных запросов")


def totals_of(resp: dict, count: int) -> list[float]:
    """Возвращает плоский список totals требуемой длины."""
    totals = resp["totals"]
    if totals and isinstance(totals[0], (list, tuple)):
        totals = totals[0]
    if totals == [] and resp.get("data") == []:
        return [0.0] * count
    if len(totals) != count:
        raise ValueError("Метрика вернула неполный набор итоговых показателей")
    return [float(value or 0) for value in totals]


def dimension_value(row: dict, index: int, prefer_id: bool = False) -> str:
    """Достаёт значение группировки из строки ответа Метрики."""
    dimensions = row.get("dimensions") or []
    if index >= len(dimensions):
        return ""
    dimension = dimensions[index]
    if isinstance(dimension, dict):
        if prefer_id and dimension.get("id") is not None:
            return str(dimension["id"])
        return str(dimension.get("name") or dimension.get("id") or "")
    return str(dimension or "")


def ad_params(
    d_from: str, d_to: str, campaign: Campaign, dimensions: str = AD_ORDER_DIMENSION,
) -> dict:
    """Общие параметры отчёта «Директ, расходы» для одной кампании."""
    return {
        "ids": COUNTER_ID,
        "direct_client_logins": CLIENT_LOGIN,
        "metrics": AD_METRICS,
        "dimensions": dimensions,
        "filters": f"{AD_ORDER_DIMENSION}=='{campaign.campaign_id}'",
        "date1": d_from,
        "date2": d_to,
        "currency": "RUB",
        "accuracy": "full",
        "lang": "ru",
        "limit": 100,
    }


def fetch_ad_totals(token: str, d_from: str, d_to: str, campaign: Campaign) -> dict:
    """Возвращает клики и расход одной кампании за период."""
    response = metrika_get(token, ad_params(d_from, d_to, campaign))
    clicks, spend = totals_of(response, 2)
    return {"clicks": int(clicks), "spend": round(spend, 2)}


def fetch_campaign_visits(
    token: str, d_from: str, d_to: str, campaign: Campaign, *, daily: bool = False,
) -> dict:
    """Объединяет показатели визитов и целей по дате, независимо от порядка строк API."""
    metrics = [
        "ym:s:visits",
        "ym:s:users",
        "ym:s:bounceRate",
        "ym:s:pageDepth",
        "ym:s:avgVisitDurationSeconds",
        *(f"ym:s:goal{goal_id}reaches" for goal_id, _, _ in campaign.goals),
    ]
    params = {
        "ids": COUNTER_ID,
        "filters": f"{VISIT_ORDER_DIMENSION}=='{campaign.campaign_id}'",
        "date1": d_from,
        "date2": d_to,
        "accuracy": "full",
        "lang": "ru",
    }
    if daily:
        params.update(dimensions=VISIT_DATE_DIMENSION, sort=VISIT_DATE_DIMENSION, limit=1000)

    # В одном запросе помещаются пять показателей поведения и пять целей.
    # Фильтр и открытие формы аренды при наличии выносятся в следующий запрос.
    rows = {}
    for start in range(0, len(metrics), 10):
        batch = metrics[start:start + 10]
        response = metrika_get(token, {**params, "metrics": ",".join(batch)})
        if daily:
            for row in response["data"]:
                day = dimension_value(row, 0, prefer_id=True)[:10]
                if not day or len(row["metrics"]) != len(batch):
                    raise ValueError("Метрика вернула неполный набор дневных показателей")
                values = rows.setdefault(day, [0.0] * len(metrics))
                values[start:start + len(batch)] = [float(v or 0) for v in row["metrics"]]
        else:
            rows.setdefault("period", []).extend(totals_of(response, len(batch)))

    result = {}
    for day, values in rows.items():
        result[day] = {
            "visits": int(values[0]),
            "users": int(values[1]),
            "bounce_rate": round(values[2], 1),
            "page_depth": round(values[3], 2),
            "avg_duration_sec": int(values[4]),
            "goals": {
                goal_id: int(values[5 + index])
                for index, (goal_id, _, _) in enumerate(campaign.goals)
            },
        }
    return result if daily else result["period"]


def fetch_queries(token: str, d_from: str, d_to: str, campaign: Campaign) -> list[dict]:
    """Возвращает поисковые фразы кампании с кликами и расходом."""
    dimensions = ",".join([
        AD_ORDER_DIMENSION,
        AD_QUERY_DIMENSION,
        AD_CRITERION_DIMENSION,
    ])
    params = ad_params(d_from, d_to, campaign, dimensions)
    params.update({"sort": "-ym:ad:clicks", "limit": 40})
    response = metrika_get(token, params)

    queries = []
    for row in response.get("data") or []:
        order_id = dimension_value(row, 0, prefer_id=True)
        if order_id != campaign.campaign_id:
            continue
        query = dimension_value(row, 1).strip()
        if not query:
            continue
        metrics = row.get("metrics") or []
        clicks = int(float(metrics[0] or 0)) if metrics else 0
        spend = round(float(metrics[1] or 0), 2) if len(metrics) > 1 else 0.0
        queries.append({
            "query": query,
            "keyword": dimension_value(row, 2).strip(),
            "impressions": None,
            "clicks": clicks,
            "spend": spend,
            "leads": None,
        })

    return queries


def fetch_daily(
    token: str,
    d_from: date,
    d_to: date,
    visits_by_date: dict[str, dict],
    campaign: Campaign,
) -> list[dict]:
    """Собирает полную дневную динамику для фильтров на странице.

    В наборе группировок «Директ, расходы» нет надёжной группировки по дате,
    поэтому для 30-дневного окна выполняется один запрос на каждый день.
    """
    daily = []
    current = d_from
    while current <= d_to:
        day = current.isoformat()
        totals = fetch_ad_totals(token, day, day, campaign)
        monitor = visits_by_date.get(day) or {}
        goal_counts = monitor.get("goals") or {}
        goals = {
            str(goal_id): int(goal_counts.get(goal_id, 0))
            for goal_id, _, _ in campaign.goals
        }
        daily.append({
            "date": day,
            "spend": totals["spend"],
            "impressions": None,
            "clicks": totals["clicks"],
            "visits": int(monitor.get("visits", 0)),
            "users": int(monitor.get("users", 0)),
            "bounce_rate": monitor.get("bounce_rate"),
            "page_depth": monitor.get("page_depth"),
            "avg_duration_sec": monitor.get("avg_duration_sec"),
            "goals": goals,
            "leads": goals[str(campaign.lead_id)],
            "contact_actions": sum(
                goals[str(goal_id)]
                for goal_id, _, kind in campaign.goals
                if kind == "contact"
            ),
        })
        current += timedelta(days=1)
    return daily


def fetch_daily_queries(token: str, daily: list[dict], campaign: Campaign) -> list[dict]:
    """Добавляет дату к поисковым фразам для клиентской фильтрации."""
    queries = []
    for row in daily:
        if not row["clicks"]:
            continue
        for query in fetch_queries(token, row["date"], row["date"], campaign):
            query["date"] = row["date"]
            queries.append(query)
    return queries


def collect_report(token: str, today: date, campaign: Campaign = BNS) -> dict:
    """Собирает готовую структуру data.json из API Метрики."""
    d_from_date = today - timedelta(days=DAYS_BACK - 1)
    d_from = d_from_date.isoformat()
    d_to = today.isoformat()
    week_from = today - timedelta(days=today.weekday())

    period = fetch_ad_totals(token, d_from, d_to, campaign)
    weekly = fetch_ad_totals(token, week_from.isoformat(), d_to, campaign)
    monitor = fetch_campaign_visits(token, d_from, d_to, campaign)

    notes = [
        f"Расходы и клики получены из отчёта Метрики «Директ, расходы» по кампании №{campaign.campaign_id}.",
        "Показы и CTR без доступа к Direct API недоступны и в отчёте не рассчитываются.",
    ]

    daily_monitor = fetch_campaign_visits(token, d_from, d_to, campaign, daily=True)
    daily = fetch_daily(token, d_from_date, today, daily_monitor, campaign)

    try:
        queries = fetch_daily_queries(token, daily, campaign)
    except Exception as exc:
        log(f"поисковые фразы по дням не собраны: {exc}")
        notes.append(
            "Поисковые фразы не удалось разбить по дням; они показаны только для полного периода."
        )
        queries = fetch_queries(token, d_from, d_to, campaign)

    spend = period["spend"]
    clicks = period["clicks"]
    cpc = round(spend / clicks, 2) if clicks else None
    goal_counts = monitor["goals"]

    goals = []
    for goal_id, name, kind in campaign.goals:
        count = int(goal_counts.get(goal_id, 0))
        goals.append({
            "id": goal_id,
            "name": name,
            "kind": kind,
            "count": count,
            "cpl": round(spend / count, 2) if count else None,
        })

    leads_total = int(goal_counts.get(campaign.lead_id, 0))
    contact_actions_total = sum(goal["count"] for goal in goals if goal["kind"] == "contact")
    conversion_rate = (
        round(leads_total / monitor["visits"] * 100, 2)
        if monitor["visits"]
        else 0.0
    )

    if clicks < 30:
        notes.append(
            f"Накоплено {clicks} кликов. Для выводов о масштабировании нужно не менее 30 — "
            "пока это наблюдения, а не статистика."
        )

    status = "Данные актуальны" if clicks or spend else "Нет переходов за период"
    return {
        "meta": {
            "campaign_id": int(campaign.campaign_id),
            "campaign_name": campaign.name,
            "counter_id": int(COUNTER_ID),
            "updated_at": datetime.now(MSK).isoformat(timespec="seconds"),
            "period_from": d_from,
            "period_to": d_to,
            "week_from": week_from.isoformat(),
            "budget_week": campaign.budget_week,
            "cpc_cap": campaign.cpc_cap,
            "schedule": campaign.schedule,
            "geo": campaign.geo,
            "status": status,
            "data_source": "Яндекс Метрика · Директ, расходы",
            "filter_granularity": "day",
        },
        "totals": {
            "spend": spend,
            "impressions": None,
            "clicks": clicks,
            "ctr": None,
            "cpc": cpc,
            "leads_total": leads_total,
            "contact_actions_total": contact_actions_total,
            "conversion_rate": conversion_rate,
            "cpl": round(spend / leads_total, 2) if leads_total else None,
            "bounce_rate": monitor["bounce_rate"],
        },
        "weekly": {
            "spend": weekly["spend"],
            "clicks": weekly["clicks"],
        },
        "metrika": {
            "visits": monitor["visits"],
            "users": monitor["users"],
            "bounce_rate": monitor["bounce_rate"],
            "page_depth": monitor["page_depth"],
            "avg_duration_sec": monitor["avg_duration_sec"],
        },
        "goals": goals,
        "daily": daily,
        "queries": queries,
        "notes": notes,
    }


def event_snapshot(
    config: RentalEvents, end: date, updated_at: str,
    rows: Iterable[tuple[str, list]], totals: list,
) -> dict:
    """Сверяет дни с итогом Метрики. Нули допустимы только внутри подтверждённого периода."""
    def counts(values: list) -> list[int]:
        if not isinstance(values, list) or len(values) != len(config.goals) or any(
            type(v) not in (int, float) or not 0 <= v < 2**53 or int(v) != v for v in values
        ):
            raise ValueError("неполные или некорректные данные целей аренды")
        return [int(v) for v in values]

    start = config.period_from(end)
    if start > end:
        raise ValueError("период предшествует началу учёта аренды")
    days = [(start + timedelta(days=i)).isoformat() for i in range((end - start).days + 1)]
    by_day = {}
    for day, values in rows:
        if day not in days or day in by_day:
            raise ValueError("дата вне периода или повтор даты в отчёте аренды")
        by_day[day] = counts(values)
    totals = counts(totals)
    if [sum(row[i] for row in by_day.values()) for i in range(len(totals))] != totals:
        raise ValueError("дневные показатели аренды не совпадают с итогами")

    columns = [kind + "s" for _, _, kind in config.goals]
    return {
        "meta": {
            "scope": "rental_events",
            "counter_id": int(COUNTER_ID),
            "period_from": start.isoformat(),
            "period_to": end.isoformat(),
            "updated_at": updated_at,
            "tracking_from": config.tracking_from.isoformat(),
        },
        "daily": [
            {"date": day, **dict(zip(columns, by_day.get(day, [0] * len(columns))))}
            for day in days
        ],
        "goals": [
            {"id": goal_id, "name": label, "kind": kind, "count": value}
            for (goal_id, label, kind), value in zip(config.goals, totals)
        ],
    }


def collect_rental_events(token: str, today: date, config: RentalEvents) -> dict:
    """Только три события аренды по всему счётчику, без привязки к рекламе."""
    response = metrika_get(token, {
        "ids": COUNTER_ID,
        "metrics": ",".join(f"ym:s:goal{goal_id}reaches" for goal_id, _, _ in config.goals),
        "dimensions": VISIT_DATE_DIMENSION,
        "sort": VISIT_DATE_DIMENSION,
        "date1": config.period_from(today).isoformat(),
        "date2": today.isoformat(),
        "accuracy": "full",
        "limit": DAYS_BACK,
    })
    rows = response["data"]
    if (not isinstance(rows, list) or response.get("sampled")
            or response.get("total_rows", len(rows)) != len(rows)):
        raise ValueError("неполная выгрузка событий аренды")
    totals = response["totals"]
    if isinstance(totals, list) and len(totals) == 1 and isinstance(totals[0], list):
        totals = totals[0]
    return event_snapshot(
        config, today, datetime.now(MSK).isoformat(timespec="seconds"),
        ((dimension_value(row, 0), row["metrics"]) for row in rows), totals,
    )


def previous_rental_events(config: RentalEvents, today: date) -> dict | None:
    """При сбое повторно проверяет прежний снимок с действующими параметрами."""
    try:
        with open(OUT_PATH, encoding="utf-8") as source:
            rental = json.load(source)["rental"]
        meta = rental["meta"]
        end = date.fromisoformat(meta["period_to"])
        if end > today or not datetime.fromisoformat(meta["updated_at"]).tzinfo:
            return None
        rows = ((row["date"], [row[kind + "s"] for _, _, kind in config.goals])
                for row in rental["daily"])
        snapshot = event_snapshot(
            config, end, meta["updated_at"], rows, [g["count"] for g in rental["goals"]],
        )
        # Отсекаем снимки рекламы, иные ID, даты начала учёта и посторонние поля.
        return snapshot if snapshot == rental else None
    except (OSError, KeyError, TypeError, ValueError, OverflowError):
        return None


def previous_rental(campaign: Campaign) -> dict | None:
    """При сбое не подменяем данные снимком другой кампании или с другими целями."""
    try:
        with open(OUT_PATH, encoding="utf-8") as source:
            rental = json.load(source)["rental"]
        if not isinstance(rental, dict) or not {
            "totals", "weekly", "metrika", "daily", "queries", "goals", "notes"
        } <= rental.keys():
            return None
        meta = rental["meta"]
        if meta["campaign_id"] != int(campaign.campaign_id) or meta["counter_id"] != int(COUNTER_ID):
            return None
        if not meta["updated_at"] or not rental["daily"]:
            return None
        if {(g["id"], g["kind"]) for g in rental["goals"]} != {
            (goal_id, kind) for goal_id, _, kind in campaign.goals
        }:
            return None
        return rental
    except (OSError, KeyError, TypeError, ValueError):
        return None


def collect_reports(token: str, today: date) -> dict:
    """Сохраняет прежнюю структуру БНС и изолирует сбои дополнительной кампании."""
    data = collect_report(token, today)
    try:
        campaign = rental_config(today)
    except ValueError as exc:
        log(f"отчёт аренды пропущен, {exc}")
        data["rental_status"] = "invalid"
        return data

    if not campaign:
        data["rental_status"] = "unconfigured"
        return data
    events = isinstance(campaign, RentalEvents)
    try:
        if events:
            data["rental"] = collect_rental_events(token, today, campaign)
            data["rental_status"] = "events"
        else:
            data["rental"] = collect_report(token, today, campaign)
            data["rental_status"] = "ready"
    except Exception as exc:
        log(f"не удалось обновить отчёт аренды ({type(exc).__name__})")
        previous = previous_rental_events(campaign, today) if events else previous_rental(campaign)
        if previous is not None:
            data["rental"] = previous
            data["rental_status"] = "events_stale" if events else "stale"
        else:
            data["rental_status"] = "error"
    return data


def main() -> int:
    token = os.environ.get("YANDEX_METRIKA_TOKEN", "").strip()
    if not token:
        log("не задан YANDEX_METRIKA_TOKEN; существующий отчёт оставлен без изменений")
        return 1

    today = datetime.now(MSK).date()
    try:
        data = collect_reports(token, today)
    except Exception as exc:
        log(f"основные данные Метрики не собраны: {exc}")
        log("существующий отчёт оставлен без изменений")
        return 1

    os.makedirs(os.path.dirname(OUT_PATH) or ".", exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as output:
        json.dump(data, output, ensure_ascii=False, indent=2)
        output.write("\n")

    status = data.get("rental_status", "unconfigured")
    log(f"записан {OUT_PATH}, статус отчёта аренды — {status}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
