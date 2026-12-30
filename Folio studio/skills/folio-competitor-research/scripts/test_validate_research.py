#!/usr/bin/env python3
"""Regression checks for validate_research.py using the bundled fixture.

Run from anywhere:
    python3 skills/folio-competitor-research/scripts/test_validate_research.py
"""

from __future__ import annotations

import copy
import datetime as dt
import json
import sys
import unittest
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
SKILL_DIR = SCRIPT_DIR.parent
sys.path.insert(0, str(SCRIPT_DIR))

from validate_research import validate_ledger  # noqa: E402

AS_OF = dt.date(2026, 12, 29)


def load_fixture() -> dict:
    return json.loads((SKILL_DIR / "assets" / "example-research.json").read_text(encoding="utf-8"))


class ValidateResearchTests(unittest.TestCase):
    def test_example_fixture_is_strictly_clean(self) -> None:
        report = validate_ledger(load_fixture(), today=AS_OF)
        self.assertEqual(report.errors, [])
        self.assertEqual(report.warnings, [])

    def test_secret_pattern_is_rejected(self) -> None:
        data = load_fixture()
        data["decision"] = "Use key sk-abcdefghijklmnopqrstuvwxyz123456 for research"
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("secret" in message for message in report.errors))

    def test_approved_status_requires_review(self) -> None:
        data = load_fixture()
        action = next(item for item in data["actions"] if item["id"] == "ACT-1")
        action["status"] = "approved"
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("requires a matching review" in message for message in report.errors))

    def test_approval_review_with_proposed_status_warns(self) -> None:
        data = load_fixture()
        action = next(item for item in data["actions"] if item["id"] == "ACT-2")
        action["status"] = "proposed"
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("still proposed" in message for message in report.warnings))

    def test_action_approval_level_is_enforced(self) -> None:
        data = load_fixture()
        action = next(item for item in data["actions"] if item["id"] == "ACT-1")
        action["type"] = "A7"
        action["approval"] = "owner"
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("A7 requires owner+legal" in message for message in report.errors))

    def test_direct_competitor_needs_price_or_unknown_note(self) -> None:
        data = load_fixture()
        competitor = data["competitors"][0]
        competitor["pricing"] = []
        competitor["pricingNote"] = ""
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("pricing entries or a non-empty pricingNote" in message for message in report.errors))

    def test_distribution_claim_needs_known_source_unless_unknown(self) -> None:
        data = load_fixture()
        data["competitors"][0]["distribution"][0]["source"] = ""
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("needs a known source ID" in message for message in report.errors))

    def test_unknown_review_action_id_is_rejected(self) -> None:
        data = load_fixture()
        data["reviews"].append(
            {
                "date": "2026-12-30",
                "reviewer": "Owner",
                "decision": "refresh",
                "actionId": "ACT-999",
                "rationale": "Test unknown reference.",
                "nextStep": "Remove or fix reference.",
            }
        )
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("unknown action ID" in message for message in report.errors))

    def test_stale_source_warns(self) -> None:
        data = load_fixture()
        data["sources"][0]["accessed"] = "2026-08-01"
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("stale" in message for message in report.warnings))

    def test_stale_ledger_and_placeholder_warn(self) -> None:
        data = load_fixture()
        data["openQuestions"].append("TODO fill this in")
        report = validate_ledger(data, today=dt.date(2027, 3, 1))
        self.assertTrue(any("ledger is" in message for message in report.warnings))
        self.assertTrue(any("placeholder text" in message for message in report.warnings))

    def test_duplicate_source_id_is_rejected(self) -> None:
        data = load_fixture()
        data["sources"].append(copy.deepcopy(data["sources"][0]))
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("duplicate source ID" in message for message in report.errors))

    def test_feature_must_reference_known_competitor(self) -> None:
        data = load_fixture()
        data["features"][0]["competitors"] = ["missing-competitor"]
        report = validate_ledger(data, today=AS_OF)
        self.assertTrue(any("unknown ID" in message for message in report.errors))


if __name__ == "__main__":
    unittest.main(verbosity=2)
