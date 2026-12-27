#!/usr/bin/env python3
"""Validate the actual Grafana PromQL expressions with offline Prometheus unit tests."""

import json
import subprocess
import tempfile
from pathlib import Path

import yaml

root = Path(__file__).resolve().parents[3]
groups = yaml.safe_load(
    (root / "ops/observability/grafana/provisioning/alerting/rules.yml").read_text()
)["groups"]
expressions = {}
for group in groups:
    for rule in group["rules"]:
        uid = rule["uid"]
        if uid in expressions:
            raise ValueError(f"Duplicate Grafana alert UID: {uid}")
        expressions[uid] = rule["data"][0]["model"]["expr"]
# Cases name the rule without its prefix. A case is [name, rule, series, expected] or, for series that change over time
# (promtool notation, one sample per minute), [name, rule, series, expected, eval_time]. "expected" is one unlabelled
# value or an object of label set -> value; {} means that the query returns nothing.
cases = [
    (name, prefix + suffix, series, expected, *(at or ["0m"]))
    for prefix, file in (("futspring-", "alerts.cases.json"), ("oriens-", "oriens-alerts.cases.json"))
    for name, suffix, series, expected, *at in json.loads(Path(__file__).with_name(file).read_text())
]
tests = []
for name, uid, series, expected, eval_time in cases:
    samples = expected if isinstance(expected, dict) else {"{}": expected}
    tests.append(
        {
            "name": name,
            "interval": "1m",
            "input_series": [
                {"series": key, "values": str(value)} for key, value in series.items()
            ],
            "promql_expr_test": [
                {
                    "expr": expressions[uid],
                    "eval_time": eval_time,
                    "exp_samples": [
                        {"labels": labels, "value": value}
                        for labels, value in samples.items()
                    ],
                }
            ],
        }
    )
with tempfile.TemporaryDirectory(prefix="futspring-promql-") as directory:
    target = Path(directory) / "tests.json"
    target.write_text(
        json.dumps({"rule_files": [], "evaluation_interval": "1m", "tests": tests})
    )
    subprocess.run(
        [
            "docker",
            "run",
            "--rm",
            "--pull=never",
            "--network=none",
            "--entrypoint=/bin/promtool",
            "-v",
            f"{target}:/tests.json:ro",
            "prom/prometheus:v3.15.1",
            "test",
            "rules",
            "/tests.json",
        ],
        check=True,
        timeout=60,
    )
