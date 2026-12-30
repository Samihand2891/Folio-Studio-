#!/usr/bin/env python3
"""Validate a Folio Studio competitor research ledger (research.json).

Usage:
    python3 validate_research.py path/to/research.json [--strict] [--today YYYY-MM-DD]

Exit codes:
    0  valid (in --strict mode, no warnings either)
    1  validation errors (or warnings in --strict mode)
    2  file / JSON / usage error
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

ALLOWED_DIRECTNESS = {"direct", "partial", "watch", "adjacent"}
ALLOWED_PUBLISHERS = {"official", "third-party", "community"}
ALLOWED_SOURCE_KINDS = {
    "pricing",
    "product",
    "docs",
    "changelog",
    "site",
    "community",
    "report",
    "other",
}
ALLOWED_CADENCE = {"month", "year", "one-time", "usage", "credit", "free"}
ALLOWED_EVIDENCE = {"observed", "reported", "inferred", "unknown"}
ALLOWED_FEATURE_CATEGORY = {"table-stakes", "differentiator", "distribution", "other"}
ALLOWED_FOLIO_VERDICT = {"adopt", "test", "skip", "watch"}
ALLOWED_ACTION_TYPES = {"A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10"}
ALLOWED_APPROVAL = {"none", "owner", "owner+legal", "owner+security"}
ALLOWED_CONFIDENCE = {"high", "medium", "low"}
ALLOWED_EFFORT = {"S", "M", "L"}
ALLOWED_ACTION_STATUS = {"proposed", "approved", "rejected", "deferred", "testing", "done"}
ALLOWED_REVIEW_DECISIONS = {
    "approve",
    "reject",
    "defer",
    "test",
    "complete",
    "stop",
    "refresh",
    "schedule",
}

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")
SECRET_PATTERNS = [
    re.compile(r"\bsk-[A-Za-z0-9]{16,}\b"),
    re.compile(r"\bghp_[A-Za-z0-9]{20,}\b"),
    re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
]
PLACEHOLDER_RE = re.compile(r"\b(TODO|TBD|FIXME|lorem ipsum)\b", re.IGNORECASE)
ACTION_DECISION_REQUIREMENTS = {
    "approved": {"approve"},
    "testing": {"approve", "test"},
    "done": {"complete"},
    "rejected": {"reject"},
    "deferred": {"defer"},
}


class Report:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []

    def error(self, message: str) -> None:
        self.errors.append(message)

    def warn(self, message: str) -> None:
        self.warnings.append(message)


def is_nonempty_str(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def parse_iso_date(value: Any, field: str, report: Report) -> dt.date | None:
    if not isinstance(value, str) or not DATE_RE.match(value):
        report.error(f"{field}: expected YYYY-MM-DD string, got {value!r}")
        return None
    try:
        return dt.date.fromisoformat(value)
    except ValueError:
        report.error(f"{field}: invalid calendar date {value!r}")
        return None


def check_url(value: Any, field: str, report: Report) -> None:
    if not is_nonempty_str(value):
        report.error(f"{field}: missing URL")
        return
    parsed = urlparse(value.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        report.error(f"{field}: URL must be http(s) with a host, got {value!r}")


def check_id_list(
    values: Any,
    field: str,
    known: set[str],
    report: Report,
    *,
    allow_empty: bool = False,
) -> list[str]:
    if not isinstance(values, list):
        report.error(f"{field}: expected a list of IDs")
        return []
    if not values and not allow_empty:
        report.error(f"{field}: must not be empty")
    result: list[str] = []
    for index, value in enumerate(values):
        if not is_nonempty_str(value):
            report.error(f"{field}[{index}]: expected a non-empty string ID")
            continue
        if value not in known:
            report.error(f"{field}[{index}]: unknown ID {value!r}")
        result.append(value)
    return result


def scan_strings(value: Any, path: str, report: Report) -> None:
    if isinstance(value, dict):
        for key, child in value.items():
            scan_strings(child, f"{path}.{key}" if path else key, report)
    elif isinstance(value, list):
        for index, child in enumerate(value):
            scan_strings(child, f"{path}[{index}]", report)
    elif isinstance(value, str):
        for pattern in SECRET_PATTERNS:
            if pattern.search(value):
                report.error(f"{path}: possible secret/credential pattern found; remove it")
        placeholder = PLACEHOLDER_RE.search(value)
        if placeholder:
            report.warn(f"{path}: placeholder text {placeholder.group(0)!r} left in output")


def validate_ledger(data: Any, *, today: dt.date | None = None) -> Report:
    report = Report()
    if not isinstance(data, dict):
        report.error("root: expected a JSON object")
        return report

    scan_strings(data, "", report)

    if data.get("schemaVersion") != 1:
        report.error("schemaVersion: expected 1")

    as_of = parse_iso_date(data.get("asOf"), "asOf", report)
    next_refresh = parse_iso_date(data.get("nextRefresh"), "nextRefresh", report)
    if as_of and next_refresh and next_refresh < as_of:
        report.error("nextRefresh: must not be earlier than asOf")

    for field in ("decision", "scope"):
        if not is_nonempty_str(data.get(field)):
            report.error(f"{field}: required non-empty string")
    if "assumptions" not in data or not isinstance(data.get("assumptions"), list):
        report.error("assumptions: expected a list (may be empty)")
    else:
        for index, item in enumerate(data["assumptions"]):
            if not is_nonempty_str(item):
                report.error(f"assumptions[{index}]: expected a non-empty string")

    if "openQuestions" not in data or not isinstance(data.get("openQuestions"), list):
        report.error("openQuestions: expected a list (may be empty)")
    else:
        for index, item in enumerate(data["openQuestions"]):
            if not is_nonempty_str(item):
                report.error(f"openQuestions[{index}]: expected a non-empty string")

    # ---- sources -----------------------------------------------------------
    sources = data.get("sources")
    if not isinstance(sources, list) or not sources:
        report.error("sources: required non-empty list")
        sources = []
    source_ids: set[str] = set()
    source_map: dict[str, dict[str, Any]] = {}
    for index, source in enumerate(sources):
        path = f"sources[{index}]"
        if not isinstance(source, dict):
            report.error(f"{path}: expected object")
            continue
        sid = source.get("id")
        if not is_nonempty_str(sid) or not ID_RE.match(sid):
            report.error(f"{path}.id: expected a simple ID such as S1")
            sid = None
        elif sid in source_ids:
            report.error(f"{path}.id: duplicate source ID {sid!r}")
        else:
            source_ids.add(sid)
            source_map[sid] = source
        check_url(source.get("url"), f"{path}.url", report)
        if not is_nonempty_str(source.get("title")):
            report.error(f"{path}.title: required non-empty string")
        publisher = source.get("publisher")
        if publisher not in ALLOWED_PUBLISHERS:
            report.error(f"{path}.publisher: expected one of {sorted(ALLOWED_PUBLISHERS)}")
        kind = source.get("kind")
        if kind not in ALLOWED_SOURCE_KINDS:
            report.error(f"{path}.kind: expected one of {sorted(ALLOWED_SOURCE_KINDS)}")
        accessed = parse_iso_date(source.get("accessed"), f"{path}.accessed", report)
        if accessed and as_of and accessed > as_of:
            report.error(f"{path}.accessed: {accessed} is after asOf {as_of}")
        if accessed and as_of:
            age = (as_of - accessed).days
            if age > 90:
                report.warn(f"{path}.accessed: source is {age} days old relative to asOf (stale, re-check before acting)")
            elif age > 30:
                report.warn(f"{path}.accessed: source is {age} days old relative to asOf (aging)")
        effective = source.get("effectiveDate")
        if effective is not None:
            parse_iso_date(effective, f"{path}.effectiveDate", report)
        if not is_nonempty_str(source.get("supports")):
            report.warn(f"{path}.supports: add what claim this source supports")
        if "quote" in source and source["quote"] is not None and not isinstance(source["quote"], str):
            report.error(f"{path}.quote: expected string when present")

    # ---- competitors -------------------------------------------------------
    competitors = data.get("competitors")
    if not isinstance(competitors, list) or not competitors:
        report.error("competitors: required non-empty list")
        competitors = []
    competitor_ids: set[str] = set()
    competitor_map: dict[str, dict[str, Any]] = {}
    for index, competitor in enumerate(competitors):
        path = f"competitors[{index}]"
        if not isinstance(competitor, dict):
            report.error(f"{path}: expected object")
            continue
        cid = competitor.get("id")
        if not is_nonempty_str(cid) or not ID_RE.match(cid):
            report.error(f"{path}.id: expected a simple ID such as gamma")
            cid = None
        elif cid in competitor_ids:
            report.error(f"{path}.id: duplicate competitor ID {cid!r}")
        else:
            competitor_ids.add(cid)
            competitor_map[cid] = competitor
        if not is_nonempty_str(competitor.get("name")):
            report.error(f"{path}.name: required non-empty string")
        check_url(competitor.get("url"), f"{path}.url", report)
        directness = competitor.get("directness")
        if directness not in ALLOWED_DIRECTNESS:
            report.error(f"{path}.directness: expected one of {sorted(ALLOWED_DIRECTNESS)}")
        if not is_nonempty_str(competitor.get("whyDirect")):
            report.error(f"{path}.whyDirect: required non-empty string")
        if directness in {"direct", "partial"} and not is_nonempty_str(competitor.get("whatWouldChangeRing")):
            report.error(f"{path}.whatWouldChangeRing: required for direct/partial competitors")
        if not is_nonempty_str(competitor.get("segment")):
            report.error(f"{path}.segment: required non-empty string")
        if not is_nonempty_str(competitor.get("counterPosition")):
            report.error(f"{path}.counterPosition: required non-empty string")

        check_id_list(competitor.get("sources"), f"{path}.sources", source_ids, report)
        if directness in {"direct", "partial"}:
            ui_patterns = competitor.get("uiPatterns")
            if not isinstance(ui_patterns, list) or not ui_patterns:
                report.error(f"{path}.uiPatterns: at least one observed pattern or explicit not-inspected note is required")
            else:
                for p_index, item in enumerate(ui_patterns):
                    if not is_nonempty_str(item):
                        report.error(f"{path}.uiPatterns[{p_index}]: expected non-empty string")
            if not competitor.get("distribution"):
                report.error(f"{path}.distribution: at least one mechanism (or explicit unknown) is required")

        pricing = competitor.get("pricing")
        if not isinstance(pricing, list):
            report.error(f"{path}.pricing: expected a list (may be empty only with pricingNote)")
            pricing = []
        for p_index, entry in enumerate(pricing):
            ppath = f"{path}.pricing[{p_index}]"
            if not isinstance(entry, dict):
                report.error(f"{ppath}: expected object")
                continue
            if not is_nonempty_str(entry.get("plan")):
                report.error(f"{ppath}.plan: required non-empty string")
            price = entry.get("price")
            if not is_number(price) or price < 0:
                report.error(f"{ppath}.price: expected non-negative number")
            currency = entry.get("currency")
            if not isinstance(currency, str) or not re.fullmatch(r"[A-Z]{3}", currency):
                report.error(f"{ppath}.currency: expected 3-letter uppercase code such as USD")
            if entry.get("cadence") not in ALLOWED_CADENCE:
                report.error(f"{ppath}.cadence: expected one of {sorted(ALLOWED_CADENCE)}")
            if not is_nonempty_str(entry.get("unit")):
                report.error(f"{ppath}.unit: required non-empty string")
            if not is_nonempty_str(entry.get("notes")):
                report.warn(f"{ppath}.notes: note limits, taxes, credits or free-tier conditions")
            psource = entry.get("source")
            if not is_nonempty_str(psource) or psource not in source_ids:
                report.error(f"{ppath}.source: must reference a known source ID")
            else:
                src = source_map.get(psource, {})
                if src.get("publisher") != "official":
                    report.warn(f"{ppath}.source: pricing source {psource} is {src.get('publisher')!r}, not official; verify with the vendor")
                if src.get("kind") not in {"pricing", "product", "docs"}:
                    report.warn(f"{ppath}.source: source kind {src.get('kind')!r} is unusual for a price claim")
        if directness in {"direct", "partial"} and not pricing and not is_nonempty_str(competitor.get("pricingNote")):
            report.error(f"{path}: direct/partial competitor needs pricing entries or a non-empty pricingNote explaining the unknown")

        distribution = competitor.get("distribution")
        if distribution is not None:
            if not isinstance(distribution, list):
                report.error(f"{path}.distribution: expected a list")
            else:
                for d_index, item in enumerate(distribution):
                    dpath = f"{path}.distribution[{d_index}]"
                    if not isinstance(item, dict):
                        report.error(f"{dpath}: expected object")
                        continue
                    for key in ("mechanism", "feature", "note"):
                        if not is_nonempty_str(item.get(key)):
                            report.error(f"{dpath}.{key}: required non-empty string")
                    evidence = item.get("evidence")
                    if evidence not in ALLOWED_EVIDENCE:
                        report.error(f"{dpath}.evidence: expected one of {sorted(ALLOWED_EVIDENCE)}")
                    dsource = item.get("source")
                    if evidence != "unknown":
                        if not is_nonempty_str(dsource) or dsource not in source_ids:
                            report.error(f"{dpath}.source: evidence={evidence!r} needs a known source ID")
                    elif dsource not in (None, "") and (not isinstance(dsource, str) or dsource not in source_ids):
                        report.error(f"{dpath}.source: unknown source ID {dsource!r}")

    # ---- features ----------------------------------------------------------
    features = data.get("features")
    if not isinstance(features, list) or not features:
        report.error("features: required non-empty feature matrix list")
        features = []
    feature_ids: set[str] = set()
    competitors_in_features: set[str] = set()
    for index, feature in enumerate(features):
        path = f"features[{index}]"
        if not isinstance(feature, dict):
            report.error(f"{path}: expected object")
            continue
        fid = feature.get("id")
        if not is_nonempty_str(fid) or not ID_RE.match(fid):
            report.error(f"{path}.id: expected a simple ID such as F1")
        elif fid in feature_ids:
            report.error(f"{path}.id: duplicate feature ID {fid!r}")
        else:
            feature_ids.add(fid)
        if not is_nonempty_str(feature.get("name")):
            report.error(f"{path}.name: required non-empty string")
        if feature.get("category") not in ALLOWED_FEATURE_CATEGORY:
            report.error(f"{path}.category: expected one of {sorted(ALLOWED_FEATURE_CATEGORY)}")
        refs = check_id_list(feature.get("competitors"), f"{path}.competitors", competitor_ids, report)
        competitors_in_features.update(refs)
        proof = feature.get("distributionProof")
        if proof not in ALLOWED_EVIDENCE:
            report.error(f"{path}.distributionProof: expected one of {sorted(ALLOWED_EVIDENCE)}")
        if not is_nonempty_str(feature.get("proofNote")):
            report.error(f"{path}.proofNote: required non-empty string explaining the evidence, even if unknown")
        if feature.get("folioVerdict") not in ALLOWED_FOLIO_VERDICT:
            report.error(f"{path}.folioVerdict: expected one of {sorted(ALLOWED_FOLIO_VERDICT)}")
        feature_sources = feature.get("sources")
        fs_ids = check_id_list(feature_sources, f"{path}.sources", source_ids, report, allow_empty=(proof == "unknown"))
        if proof != "unknown" and not fs_ids:
            report.error(f"{path}.sources: distributionProof={proof!r} needs at least one source")

    for cid, competitor in competitor_map.items():
        if competitor.get("directness") in {"direct", "partial"} and cid not in competitors_in_features:
            report.warn(f"competitors[{cid}]: not referenced in any feature row; add feature coverage or explain the gap")
        if competitor.get("directness") == "direct" and as_of:
            pass

    # ---- actions -----------------------------------------------------------
    actions = data.get("actions")
    if not isinstance(actions, list):
        report.error("actions: expected a list (may be empty only if no actions proposed)")
        actions = []
    action_ids: set[str] = set()
    action_map: dict[str, dict[str, Any]] = {}
    for index, action in enumerate(actions):
        path = f"actions[{index}]"
        if not isinstance(action, dict):
            report.error(f"{path}: expected object")
            continue
        aid = action.get("id")
        if not is_nonempty_str(aid) or not ID_RE.match(aid):
            report.error(f"{path}.id: expected a simple ID such as ACT-1")
            aid = None
        elif aid in action_ids:
            report.error(f"{path}.id: duplicate action ID {aid!r}")
        else:
            action_ids.add(aid)
            action_map[aid] = action
        atype = action.get("type")
        if atype not in ALLOWED_ACTION_TYPES:
            report.error(f"{path}.type: expected one of {sorted(ALLOWED_ACTION_TYPES)}")
        for key in (
            "title",
            "targetSegment",
            "proposedChange",
            "hypothesis",
            "cost",
            "risk",
            "metric",
            "successCriterion",
            "killCriterion",
        ):
            if not is_nonempty_str(action.get(key)):
                report.error(f"{path}.{key}: required non-empty string")
        evidence = check_id_list(action.get("evidence"), f"{path}.evidence", source_ids, report)
        if action.get("confidence") not in ALLOWED_CONFIDENCE:
            report.error(f"{path}.confidence: expected one of {sorted(ALLOWED_CONFIDENCE)}")
        if action.get("confidence") == "high" and len(set(evidence)) < 2:
            report.warn(f"{path}: high confidence with fewer than 2 distinct evidence sources")
        if action.get("effort") not in ALLOWED_EFFORT:
            report.error(f"{path}.effort: expected one of {sorted(ALLOWED_EFFORT)}")
        guardrails = action.get("guardrails")
        if not isinstance(guardrails, list) or not guardrails:
            report.error(f"{path}.guardrails: required non-empty list of guardrails")
        else:
            for g_index, item in enumerate(guardrails):
                if not is_nonempty_str(item):
                    report.error(f"{path}.guardrails[{g_index}]: expected non-empty string")
        approval = action.get("approval")
        if approval not in ALLOWED_APPROVAL:
            report.error(f"{path}.approval: expected one of {sorted(ALLOWED_APPROVAL)}")
        elif atype in {"A5", "A9"} and approval != "owner+security":
            report.error(f"{path}.approval: {atype} requires owner+security")
        elif atype in {"A6", "A7", "A8"} and approval != "owner+legal":
            report.error(f"{path}.approval: {atype} requires owner+legal")
        elif atype in {"A2", "A3", "A4"} and approval not in {"owner", "owner+legal", "owner+security"}:
            report.error(f"{path}.approval: {atype} requires owner approval")
        elif atype in {"A1", "A10"} and approval not in {"none", "owner"}:
            report.error(f"{path}.approval: {atype} may use none or owner")

        review_date = parse_iso_date(action.get("reviewDate"), f"{path}.reviewDate", report)
        if review_date and as_of and review_date < as_of:
            report.error(f"{path}.reviewDate: {review_date} is before asOf {as_of}")
        status = action.get("status")
        if status not in ALLOWED_ACTION_STATUS:
            report.error(f"{path}.status: expected one of {sorted(ALLOWED_ACTION_STATUS)}")
        deps = action.get("dependencies", [])
        if not isinstance(deps, list) or any(not is_nonempty_str(item) for item in deps):
            report.error(f"{path}.dependencies: expected a list of strings when present")
        if "owner" in action and action["owner"] is not None and not is_nonempty_str(action["owner"]):
            report.error(f"{path}.owner: expected non-empty string when present")

    # ---- reviews -----------------------------------------------------------
    reviews = data.get("reviews")
    if not isinstance(reviews, list):
        report.error("reviews: expected a list (may be empty if no decisions yet)")
        reviews = []
    decisions_by_action: dict[str, set[str]] = {}
    for index, review in enumerate(reviews):
        path = f"reviews[{index}]"
        if not isinstance(review, dict):
            report.error(f"{path}: expected object")
            continue
        parse_iso_date(review.get("date"), f"{path}.date", report)
        if not is_nonempty_str(review.get("reviewer")):
            report.error(f"{path}.reviewer: required non-empty string")
        decision = review.get("decision")
        if decision not in ALLOWED_REVIEW_DECISIONS:
            report.error(f"{path}.decision: expected one of {sorted(ALLOWED_REVIEW_DECISIONS)}")
        if not is_nonempty_str(review.get("rationale")):
            report.error(f"{path}.rationale: required non-empty string")
        if not is_nonempty_str(review.get("nextStep")):
            report.error(f"{path}.nextStep: required non-empty string")
        action_id = review.get("actionId")
        if decision in {"approve", "reject", "defer", "test", "complete", "stop"}:
            if not is_nonempty_str(action_id):
                report.error(f"{path}.actionId: required for decision {decision!r}")
        if action_id not in (None, ""):
            if not isinstance(action_id, str) or action_id not in action_ids:
                report.error(f"{path}.actionId: unknown action ID {action_id!r}")
            else:
                decisions_by_action.setdefault(action_id, set()).add(str(decision))
        if "evidence" in review:
            check_id_list(review.get("evidence"), f"{path}.evidence", source_ids, report, allow_empty=True)

    for aid, action in action_map.items():
        status = action.get("status")
        required = ACTION_DECISION_REQUIREMENTS.get(str(status))
        if required:
            seen = decisions_by_action.get(aid, set())
            if not (seen & required):
                report.error(
                    f"actions[{aid}]: status {status!r} requires a matching review entry with decision in {sorted(required)}"
                )
        if status == "proposed" and decisions_by_action.get(aid, set()) & {"approve", "test", "complete"}:
            report.warn(f"actions[{aid}]: approved/test review exists while status is still proposed; update the status")

    # ---- calendar freshness ------------------------------------------------
    if today is not None and as_of is not None:
        age = (today - as_of).days
        if age > 30:
            report.warn(f"asOf: ledger is {age} days old relative to {today.isoformat()}; refresh before acting")
        if next_refresh is not None and next_refresh < today:
            report.warn(f"nextRefresh: {next_refresh.isoformat()} has passed relative to {today.isoformat()}")

    return report


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Validate a Folio competitor research ledger.")
    parser.add_argument("ledger", help="path to research.json")
    parser.add_argument("--strict", action="store_true", help="treat warnings as failures")
    parser.add_argument(
        "--today",
        help="override today's date (YYYY-MM-DD) for freshness checks; defaults to system date",
    )
    args = parser.parse_args(argv)

    path = Path(args.ledger)
    try:
        raw = path.read_text(encoding="utf-8")
    except OSError as exc:
        print(f"ERROR: cannot read {path}: {exc}", file=sys.stderr)
        return 2
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        print(f"ERROR: invalid JSON in {path}: {exc}", file=sys.stderr)
        return 2

    today = dt.date.today()
    if args.today:
        if not DATE_RE.match(args.today):
            print("ERROR: --today must be YYYY-MM-DD", file=sys.stderr)
            return 2
        try:
            today = dt.date.fromisoformat(args.today)
        except ValueError:
            print("ERROR: --today is not a valid date", file=sys.stderr)
            return 2

    report = validate_ledger(data, today=today)
    for message in report.errors:
        print(f"ERROR: {message}")
    for message in report.warnings:
        print(f"WARNING: {message}")

    if report.errors:
        print(f"\nFAILED: {len(report.errors)} error(s), {len(report.warnings)} warning(s)")
        return 1
    if args.strict and report.warnings:
        print(f"\nFAILED (strict): {len(report.warnings)} warning(s) treated as errors")
        return 1
    print(f"OK: 0 errors, {len(report.warnings)} warning(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
