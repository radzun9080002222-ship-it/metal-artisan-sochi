import importlib.util
import json
import os
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock


SCRIPT_PATH = Path(__file__).resolve().parents[1] / "scripts" / "build_report.py"
SPEC = importlib.util.spec_from_file_location("build_report", SCRIPT_PATH)
report = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(report)


class BuildReportTests(unittest.TestCase):
    def fake_metrika_get(self, _token, params, attempts=3):
        del attempts
        metrics = params["metrics"]
        dimensions = params.get("dimensions", "")

        if metrics.startswith("ym:s:visits"):
            self.assertEqual(
                params["filters"],
                f"{report.VISIT_ORDER_DIMENSION}=='{report.CAMPAIGN_ID}'",
            )
            if params.get("dimensions") == report.VISIT_DATE_DIMENSION:
                return {
                    "data": [
                        {
                            "dimensions": [{"name": "2026-08-04"}],
                            "metrics": [3, 3, 33.3, 1.0, 60, 1, 0, 1, 0, 0],
                        },
                        {
                            "dimensions": [{"name": "2026-08-05"}],
                            "metrics": [5, 4, 20.0, 1.8, 108, 1, 1, 0, 0, 0],
                        },
                    ],
                }
            return {"totals": [8, 7, 25.0, 1.5, 90, 2, 1, 1, 0, 0]}

        self.assertEqual(params["direct_client_logins"], report.CLIENT_LOGIN)
        self.assertEqual(
            params["filters"],
            f"{report.AD_ORDER_DIMENSION}=='{report.CAMPAIGN_ID}'",
        )
        self.assertIn(report.AD_ORDER_DIMENSION, dimensions)

        if report.AD_QUERY_DIMENSION in dimensions:
            return {
                "data": [
                    {
                        "dimensions": [
                            {"id": report.CAMPAIGN_ID, "name": report.CAMPAIGN_NAME},
                            {"name": "каркас бнс купить"},
                            {"name": "каркас бнс"},
                        ],
                        "metrics": [3, 150.0],
                    },
                    {
                        "dimensions": [
                            {"id": "999", "name": "Другая кампания"},
                            {"name": "чужой запрос"},
                            {"name": "чужой ключ"},
                        ],
                        "metrics": [20, 900.0],
                    },
                ],
            }

        d_from = params["date1"]
        d_to = params["date2"]
        if d_from == "2026-07-07" and d_to == "2026-08-05":
            return {"totals": [10, 500.0]}
        if d_from == "2026-08-03" and d_to == "2026-08-05":
            return {"totals": [4, 180.0]}
        if d_from == d_to == "2026-08-04":
            return {"totals": [1, 60.0]}
        if d_from == d_to == "2026-08-05":
            return {"totals": [2, 80.0]}
        return {"totals": [0, 0.0]}

    def test_collects_only_campaign_metrics_and_primary_leads(self):
        with mock.patch.object(report, "metrika_get", side_effect=self.fake_metrika_get):
            data = report.collect_report("token", date(2026, 8, 5))

        self.assertEqual(data["meta"]["campaign_id"], 712813448)
        self.assertEqual(data["totals"]["spend"], 500.0)
        self.assertEqual(data["totals"]["clicks"], 10)
        self.assertEqual(data["totals"]["cpc"], 50.0)
        self.assertIsNone(data["totals"]["impressions"])
        self.assertIsNone(data["totals"]["ctr"])

        # Лиды — только успешная форма; клики по каналам считаются отдельно.
        self.assertEqual(data["totals"]["leads_total"], 2)
        self.assertEqual(data["totals"]["contact_actions_total"], 2)
        self.assertEqual(data["totals"]["conversion_rate"], 25.0)
        self.assertEqual(data["totals"]["cpl"], 250.0)

        self.assertEqual(data["weekly"], {"spend": 180.0, "clicks": 4})
        self.assertEqual(len(data["daily"]), 30)
        active_days = [row for row in data["daily"] if row["clicks"]]
        self.assertEqual([row["date"] for row in active_days], ["2026-08-04", "2026-08-05"])
        self.assertEqual(active_days[0]["visits"], 3)
        self.assertEqual(active_days[0]["leads"], 1)
        self.assertEqual(active_days[0]["contact_actions"], 1)

        self.assertEqual(len(data["queries"]), 2)
        self.assertEqual(data["queries"][0]["query"], "каркас бнс купить")
        self.assertEqual(data["queries"][0]["date"], "2026-08-04")

    rental_env = {
        "RENTAL_CAMPAIGN_ID": "888",
        "RENTAL_LEAD_GOAL_ID": "111",
        "RENTAL_FILTER_GOAL_ID": "222",
        "RENTAL_REQUEST_GOAL_ID": "333",
    }

    def fake_both_campaigns(self, token, params):
        if report.CAMPAIGN_ID in params["filters"]:
            return self.fake_metrika_get(token, params)
        self.assertEqual(params["ids"], report.COUNTER_ID)
        metrics = params["metrics"].split(",")
        self.assertLessEqual(len(metrics), 10)
        if metrics[0].startswith("ym:s:"):
            self.assertEqual(params["filters"], f"{report.VISIT_ORDER_DIMENSION}=='888'")
            if metrics[0] == "ym:s:visits":
                self.assertEqual(metrics[5:], [
                    "ym:s:goal111reaches", "ym:s:goal584982228reaches",
                    "ym:s:goal584982462reaches", "ym:s:goal584982463reaches",
                    "ym:s:goal585122111reaches",
                ])
                rows = [
                    ("2026-08-03", [4, 3, 0, 1, 80, 1, 2, 1, 0, 0]),
                    ("2026-08-05", [6, 5, 0, 1, 80, 2, 0, 0, 1, 2]),
                ]
                totals = [10, 7, 0, 1, 80, 3, 2, 1, 1, 2]
            else:
                self.assertEqual(metrics, ["ym:s:goal222reaches", "ym:s:goal333reaches"])
                # Вторая порция показателей приходит в другом порядке.
                rows = [("2026-08-05", [3, 4]), ("2026-08-03", [9, 1])]
                totals = [12, 5]
            if params.get("dimensions") == report.VISIT_DATE_DIMENSION:
                return {"data": [
                    {"dimensions": [{"name": day}], "metrics": values}
                    for day, values in rows
                ]}
            return {"totals": totals}

        self.assertEqual(params["filters"], f"{report.AD_ORDER_DIMENSION}=='888'")
        self.assertIn(report.AD_ORDER_DIMENSION, params["dimensions"])
        if report.AD_QUERY_DIMENSION in params["dimensions"]:
            return {"data": [
                {"dimensions": [{"id": uid}, {"name": query}, {"name": "техника"}],
                 "metrics": [5, 300.0]}
                for uid, query in [
                    ("888", "аренда экскаватора"),
                    (report.CAMPAIGN_ID, "каркас бнс купить"),
                    ("", "неизвестная кампания"),
                ]
            ]}
        if params["date1"] == params["date2"]:
            clicks = 5 if params["date1"] in ["2026-08-03", "2026-08-05"] else 0
            return {"totals": [clicks, clicks * 60]}
        return {"totals": [10, 600]}

    def both_campaigns(self, config):
        with (
            mock.patch.dict(os.environ, config, clear=True),
            mock.patch.object(report, "metrika_get", side_effect=self.fake_both_campaigns),
        ):
            return report.collect_reports("token", date(2026, 8, 5))

    def test_bns_and_rental_isolated_in_queries_goals_and_days(self):
        data = self.both_campaigns(self.rental_env)
        self.assertEqual(data["rental_status"], "ready")
        self.assertEqual(data["totals"]["spend"], 500)
        self.assertEqual(data["totals"]["leads_total"], 2)
        self.assertEqual(data["daily"][-3]["clicks"], 0)
        self.assertEqual([q["query"] for q in data["queries"]], ["каркас бнс купить"] * 2)
        rental = data["rental"]
        self.assertEqual(rental["meta"]["campaign_id"], 888)
        for key in ["budget_week", "cpc_cap", "schedule", "geo"]:
            self.assertIsNone(rental["meta"][key])
        self.assertEqual(rental["totals"]["spend"], 600)
        self.assertEqual(rental["totals"]["leads_total"], 3)
        self.assertEqual(rental["totals"]["contact_actions_total"], 6)
        self.assertEqual(rental["totals"]["cpl"], 200)
        self.assertEqual(rental["totals"]["conversion_rate"], 30.0)
        self.assertEqual(rental["weekly"], {"spend": 600, "clicks": 10})
        self.assertEqual(rental["metrika"]["users"], 7)
        self.assertEqual([g["kind"] for g in rental["goals"]],
                         ["lead"] + ["contact"] * 4 + ["filter", "request"])
        self.assertEqual([g["count"] for g in rental["goals"]], [3, 2, 1, 1, 2, 12, 5])
        self.assertEqual(len(rental["daily"]), 30)
        self.assertEqual([row["date"] for row in rental["daily"]],
                         [row["date"] for row in data["daily"]])
        self.assertEqual([row["leads"] for row in rental["daily"][-3:]], [1, 0, 2])
        self.assertEqual([row["contact_actions"] for row in rental["daily"][-3:]], [3, 0, 3])
        self.assertEqual([row["goals"]["222"] for row in rental["daily"][-3:]], [9, 0, 3])
        self.assertEqual([row["goals"]["333"] for row in rental["daily"][-3:]], [1, 0, 4])
        self.assertNotIn(str(report.PRIMARY_GOAL_ID), rental["daily"][-1]["goals"])
        self.assertEqual([q["query"] for q in rental["queries"]], ["аренда экскаватора"] * 2)
        self.assertEqual([q["date"] for q in rental["queries"]], ["2026-08-03", "2026-08-05"])

    def test_optional_goals_and_rental_limits(self):
        config = {
            "RENTAL_CAMPAIGN_ID": "888", "RENTAL_LEAD_GOAL_ID": "111",
            "RENTAL_BUDGET_WEEK": "6200", "RENTAL_CPC_CAP": "81,50",
        }
        rental = self.both_campaigns(config)["rental"]
        self.assertEqual(rental["meta"]["budget_week"], 6200)
        self.assertEqual(rental["meta"]["cpc_cap"], 81.5)
        self.assertEqual(len(rental["goals"]), 5)
        self.assertEqual(len(rental["daily"][-1]["goals"]), 5)

    def test_unconfigured_and_invalid_rental_do_not_affect_bns(self):
        data = self.both_campaigns({})
        self.assertNotIn("rental", data)
        self.assertEqual(data["rental_status"], "unconfigured")
        for key, value in [
            ("CAMPAIGN_ID", report.CAMPAIGN_ID), ("CAMPAIGN_ID", "0"),
            ("CAMPAIGN_ID", "888 OR true"), ("LEAD_GOAL_ID", ""),
            ("LEAD_GOAL_ID", str(report.PRIMARY_GOAL_ID)),
            ("LEAD_GOAL_ID", str(report.GOALS[1][0])), ("REQUEST_GOAL_ID", "222"),
            ("FILTER_GOAL_ID", "111"), ("BUDGET_WEEK", "-1"), ("CPC_CAP", "NaN"),
        ]:
            with self.subTest(key=key, value=value):
                config = {**self.rental_env, "RENTAL_" + key: value}
                with mock.patch.object(report, "log"):
                    data = self.both_campaigns(config)
                self.assertEqual(data["rental_status"], "invalid")
                self.assertNotIn("rental", data)
                self.assertEqual(data["totals"]["spend"], 500)

    def test_rental_failure_only_reuses_same_campaign_counter_and_goals(self):
        old = self.both_campaigns(self.rental_env)
        old["rental"]["meta"]["updated_at"] = "2026-08-05T07:00:00+03:00"
        fresh_bns = self.both_campaigns({})
        fresh_bns["totals"]["spend"] = 123

        with tempfile.TemporaryDirectory() as tmp_dir:
            output = Path(tmp_dir) / "data.json"
            for change, expected in [
                ({}, "stale"), ({"RENTAL_CAMPAIGN_ID": "889"}, "error"),
                ({"RENTAL_LEAD_GOAL_ID": "112"}, "error"),
                ({"RENTAL_FILTER_GOAL_ID": ""}, "error"),
            ]:
                with (
                    self.subTest(change=change),
                    mock.patch.dict(os.environ, {**self.rental_env, **change}, clear=True),
                    mock.patch.object(report, "OUT_PATH", str(output)),
                    mock.patch.object(report, "collect_report", side_effect=[dict(fresh_bns), TimeoutError()]),
                    mock.patch.object(report, "log"),
                ):
                    output.write_text(json.dumps(old), encoding="utf-8")
                    data = report.collect_reports("token", date(2026, 8, 6))
                    self.assertEqual(data["totals"]["spend"], 123)
                    self.assertEqual(data["rental_status"], expected)
                    if expected == "stale":
                        self.assertEqual(data["rental"], old["rental"])
                    else:
                        self.assertNotIn("rental", data)
            old["rental"]["meta"]["counter_id"] = 456
            output.write_text(json.dumps(old), encoding="utf-8")
            with (
                mock.patch.dict(os.environ, self.rental_env, clear=True),
                mock.patch.object(report, "OUT_PATH", str(output)),
            ):
                self.assertIsNone(report.previous_rental(report.rental_config()))

    def test_partial_api_response_does_not_replace_a_valid_snapshot(self):
        def fake_incomplete(token, params):
            if params["filters"] == f"{report.VISIT_ORDER_DIMENSION}=='888'":
                return {"totals": [1]}
            return self.fake_metrika_get(token, params)

        with tempfile.TemporaryDirectory() as tmp_dir:
            output = Path(tmp_dir) / "data.json"
            config = {**self.rental_env, "YANDEX_METRIKA_TOKEN": "test"}
            with (
                mock.patch.dict(os.environ, config, clear=True),
                mock.patch.object(report, "OUT_PATH", str(output)),
                mock.patch.object(report, "metrika_get", side_effect=fake_incomplete),
                mock.patch.object(report, "log"),
            ):
                self.assertEqual(report.main(), 0)
                data = json.loads(output.read_text(encoding="utf-8"))
                self.assertNotIn("rental", data)
                self.assertEqual(data["rental_status"], "error")
                self.assertEqual(data["meta"]["campaign_id"], int(report.CAMPAIGN_ID))

                # При сбое БНС исходный файл остаётся целиком, включая аренду.
                previous = self.both_campaigns(self.rental_env)
                output.write_text(json.dumps(previous), encoding="utf-8")
                with mock.patch.object(report, "metrika_get", return_value={"totals": [1]}):
                    self.assertEqual(report.main(), 1)
                self.assertEqual(json.loads(output.read_text(encoding="utf-8")), previous)

    def test_missing_token_keeps_existing_report_untouched(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            output = Path(tmp_dir) / "data.json"
            output.write_text("sentinel", encoding="utf-8")
            with (
                mock.patch.dict(os.environ, {"YANDEX_METRIKA_TOKEN": ""}),
                mock.patch.object(report, "OUT_PATH", str(output)),
            ):
                result = report.main()

            self.assertEqual(result, 1)
            self.assertEqual(output.read_text(encoding="utf-8"), "sentinel")


class RentalEventsTests(unittest.TestCase):
    env = {
        "RENTAL_TRACKING_FROM": "2026-08-03",
        "RENTAL_LEAD_GOAL_ID": "111",
        "RENTAL_FILTER_GOAL_ID": "222",
        "RENTAL_REQUEST_GOAL_ID": "333",
    }
    today = date(2026, 8, 5)
    sample = {
        "totals": [1.0, 3.0, 2.0],
        "data": [
            {"dimensions": [{"name": "2026-08-05"}], "metrics": [1, 1, 2]},
            {"dimensions": [{"name": "2026-08-03"}], "metrics": [0, 2, 0]},
        ],
    }

    def collect(self, response, *, overrides=None, previous=None, today=None):
        config = {**self.env, **(overrides or {})}
        with (
            mock.patch.dict(os.environ, config, clear=True),
            mock.patch.object(report, "log"),
            mock.patch.object(report, "collect_report", return_value={"bns": True}) as bns,
            mock.patch.object(report, "metrika_get", side_effect=[response]) as fetch,
            mock.patch("builtins.open", mock.mock_open(read_data=json.dumps(previous or {}))),
        ):
            result = report.collect_reports("token", today or self.today)
        bns.assert_called_once_with("token", today or self.today)
        self.assertTrue(result["bns"])
        if result["rental_status"] == "invalid":
            fetch.assert_not_called()
        else:
            fetch.assert_called_once()
            self.params = fetch.call_args.args[1]
        return result

    def test_only_three_counter_goals_since_launch_with_confirmed_totals(self):
        result = self.collect(self.sample)
        self.assertEqual(result["rental_status"], "events")
        self.assertEqual(self.params, {
            "ids": report.COUNTER_ID, "dimensions": "ym:s:date", "sort": "ym:s:date",
            "metrics": "ym:s:goal111reaches,ym:s:goal222reaches,ym:s:goal333reaches",
            "date1": "2026-08-03", "date2": "2026-08-05", "accuracy": "full", "limit": 30,
        })
        rental = result["rental"]
        self.assertEqual(set(rental), {"meta", "goals", "daily"})
        self.assertTrue(rental["meta"].pop("updated_at").endswith("+03:00"))
        self.assertEqual(rental["meta"], {
            "scope": "rental_events", "counter_id": int(report.COUNTER_ID),
            "period_from": "2026-08-03", "period_to": "2026-08-05", "tracking_from": "2026-08-03",
        })
        self.assertEqual(rental["daily"], [
            {"date": "2026-08-03", "leads": 0, "requests": 0, "filters": 2},
            {"date": "2026-08-04", "leads": 0, "requests": 0, "filters": 0},
            {"date": "2026-08-05", "leads": 1, "requests": 2, "filters": 1},
        ])
        self.assertEqual([(g["id"], g["kind"], g["count"]) for g in rental["goals"]],
                         [(111, "lead", 1), (222, "filter", 3), (333, "request", 2)])

    def test_window_is_capped_and_first_day_is_included(self):
        empty = {"data": [], "totals": [[0, 0, 0]]}
        for start, first, length in [
            ("2026-08-05", "2026-08-05", 1), ("2026-01-01", "2026-07-07", 30),
        ]:
            with self.subTest(start=start):
                result = self.collect(empty, overrides={"RENTAL_TRACKING_FROM": start})
                self.assertEqual(self.params["date1"], first)
                self.assertEqual(len(result["rental"]["daily"]), length)
                self.assertEqual(result["rental"]["meta"]["tracking_from"], start)

    def test_invalid_inputs_never_call_the_events_api(self):
        bad = [
            {"RENTAL_TRACKING_FROM": value}
            for value in ("", "20260803", "2026-02-29", "2026-08-06")
        ]
        bad.extend({"RENTAL_FILTER_GOAL_ID": str(g[0])} for g in report.BNS.goals)
        for key in ("RENTAL_LEAD_GOAL_ID", "RENTAL_FILTER_GOAL_ID", "RENTAL_REQUEST_GOAL_ID"):
            bad.extend({key: value} for value in ("", "0", "1.5", "9007199254740992"))
        bad.append({"RENTAL_REQUEST_GOAL_ID": "111"})
        for change in bad:
            with self.subTest(change=change):
                self.assertEqual(self.collect(self.sample, overrides=change),
                                 {"bns": True, "rental_status": "invalid"})

    def test_no_fabricated_totals_for_malformed_or_partial_responses(self):
        row = self.sample["data"][0]
        for response in [
            {"data": []}, {"data": [], "totals": []}, {**self.sample, "totals": [2, 3, 1]},
            {**self.sample, "total_rows": 3}, {**self.sample, "sampled": True},
            {**self.sample, "data": [row, row]},
            {**self.sample, "data": [{**row, "dimensions": [{"name": "2026-07-03"}]}]},
            *[{"data": [{**row, "metrics": values}], "totals": values}
              for values in ([1, 2], [1, 2, -1], [1, 2, None], [0.1, 2, 0], [1, 2, False])],
        ]:
            with self.subTest(response=response):
                self.assertEqual(self.collect(response), {"bns": True, "rental_status": "error"})

    def test_failure_reuses_only_an_intact_matching_snapshot(self):
        old = self.collect(self.sample)
        new = self.collect(TimeoutError(), previous=old, today=date(2026, 8, 6))
        self.assertEqual(new["rental_status"], "events_stale")
        self.assertEqual(new["rental"], old["rental"])
        for change in [{"RENTAL_REQUEST_GOAL_ID": "444"}, {"RENTAL_TRACKING_FROM": "2026-08-02"}]:
            self.assertEqual(self.collect(TimeoutError(), overrides=change, previous=old),
                             {"bns": True, "rental_status": "error"})
        for key, value in [("counter_id", 999), ("scope", "other"), ("campaign_id", 123)]:
            with mock.patch.dict(old["rental"]["meta"], {key: value}):
                self.assertEqual(self.collect(TimeoutError(), previous=old)["rental_status"], "error")
        old["rental"]["daily"][0]["leads"] = 42
        self.assertEqual(self.collect(TimeoutError(), previous=old)["rental_status"], "error")


if __name__ == "__main__":
    unittest.main()
