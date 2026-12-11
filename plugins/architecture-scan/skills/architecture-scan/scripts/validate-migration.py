#!/usr/bin/env python3
"""Validate migration-mode companions against references/migration-traceability.md.

Usage: python3 validate-migration.py <scan-folder>

Checks whichever of 16-functional-spec.json, 17-contracts.json,
18-behavior-baseline.json and migration-index.json exist (IDs issued by the
markdown-only phases 19-21 are collected from their markdown files).
Exit code 1 if any error is found, 0 otherwise; warnings (including possible
secret values, a heuristic) never fail. Every line starts with the file it concerns.
"""
import json
import os
import re
import sys

if len(sys.argv) != 2:
    sys.exit(__doc__)
D = sys.argv[1]
errors, warnings = [], []
ids = {}  # id -> issuing file

SOURCE_REF = re.compile(r"[^\s:,]+:\d+(-\d+)?")
# a credential keyword followed by a separator and a value that is not a placeholder or mask
SECRET = re.compile(r"(password|pwd|passwd|secret|token|api[-_]?key)\\?\"?\s*[=:]\s*\\?\"?(?![<*])[^;\"\\\s<>,*]{4,}", re.I)


def load(name):
    path = os.path.join(D, name)
    if not os.path.exists(path):
        return None
    try:
        with open(path) as fh:
            return json.load(fh)
    except Exception as ex:  # malformed JSON is the most common hand-written defect
        errors.append(f"{name}: invalid JSON: {ex}")
        return None


def need(name, obj, keys, where):
    for k in keys:
        if k not in obj:
            errors.append(f"{name}: missing key {k!r} in {where}")


def numbering(name, id_list, pattern):
    groups = {}
    for i in id_list:
        m = re.fullmatch(pattern, i)
        if not m:
            errors.append(f"{name}: bad ID format {i!r}")
            continue
        groups.setdefault(m.group(1), []).append(int(m.group(2)))
    for prefix, nums in groups.items():
        if len(nums) != len(set(nums)):
            errors.append(f"{name}: duplicate IDs with prefix {prefix}")
        elif sorted(nums) != list(range(1, len(nums) + 1)):
            warnings.append(f"{name}: {prefix} numbering has gaps (expected only for retired IDs)")


def no_secrets(name, obj):
    for m in SECRET.finditer(json.dumps(obj)):
        warnings.append(f"{name}: possible secret value near {m.group(0)[:20]!r} (check by hand)")


def check_source_refs(name, owner, refs):
    for ref in refs:
        if not SOURCE_REF.fullmatch(ref):
            errors.append(f"{name}: {owner} source_ref {ref!r} is not 'path:line' or 'path:start-end'")


def check_oq_links(name, items, questions):
    """Every OQ.blocks entry and every item.open_questions entry must point at each other."""
    item_oqs = {i["id"]: set(i.get("open_questions", [])) for i in items}
    oq_blocks = {q["id"]: set(q.get("blocks", [])) for q in questions}
    for qid, blocks in oq_blocks.items():
        for b in blocks:
            if b not in ids:
                errors.append(f"{name}: {qid} blocks unknown ID {b}")
            elif b in item_oqs and qid not in item_oqs[b]:
                errors.append(f"{name}: {qid} blocks {b}, but {b}.open_questions lacks {qid}")
    for iid, oqs in item_oqs.items():
        for qid in oqs:
            if qid not in oq_blocks:
                errors.append(f"{name}: {iid} references unknown {qid}")
            elif iid not in oq_blocks[qid]:
                errors.append(f"{name}: {iid} lists {qid}, but {qid}.blocks lacks {iid}")


# ---- 16-functional-spec.json
f16 = load("16-functional-spec.json")
if f16:
    n = "16-functional-spec.json"
    no_secrets(n, f16)
    need(n, f16, ["schema_version", "domains", "requirements", "open_questions"], "top level")
    codes = {d.get("code") for d in f16.get("domains", [])}
    for code in codes:
        if not re.fullmatch(r"[A-Z0-9]{1,12}", code or ""):
            errors.append(f"{n}: bad domain code {code!r}")
    for r in f16.get("requirements", []):
        rid = r.get("id", "?")
        ids[rid] = n
        need(n, r, ["id", "kind", "category", "domain", "subsystems", "title", "statement", "details",
                    "source_refs", "confidence", "priority", "open_questions"], rid)
        m = re.fullmatch(r"FR-([A-Z0-9]+)-\d{3}", rid)
        if m:
            if r.get("kind") != "functional":
                errors.append(f"{n}: {rid} kind must be 'functional'")
            if m.group(1) != r.get("domain"):
                errors.append(f"{n}: {rid} domain {r.get('domain')!r} differs from the code in its ID")
        elif re.fullmatch(r"NFR-\d{3}", rid):
            if r.get("kind") != "non-functional":
                errors.append(f"{n}: {rid} kind must be 'non-functional'")
        else:
            errors.append(f"{n}: bad requirement ID {rid!r}")
        if r.get("domain") is not None and r.get("domain") not in codes:
            errors.append(f"{n}: {rid} domain {r.get('domain')!r} is not in domains")
        if r.get("confidence") not in ("verified", "inferred"):
            errors.append(f"{n}: {rid} confidence must be verified|inferred")
        if r.get("priority") not in ("must", "should", "could"):
            errors.append(f"{n}: {rid} priority must be must|should|could")
        if r.get("confidence") == "inferred" and not r.get("open_questions"):
            errors.append(f"{n}: {rid} is inferred but links no open question")
        if r.get("confidence") == "verified" and not r.get("source_refs"):
            errors.append(f"{n}: {rid} is verified but has no source_refs")
        check_source_refs(n, rid, r.get("source_refs", []))
    for q in f16.get("open_questions", []):
        ids[q["id"]] = n
    reqs16 = f16.get("requirements", [])
    numbering(n, [r["id"] for r in reqs16 if r.get("id", "").startswith("FR-")], r"(FR-[A-Z0-9]+)-(\d{3})")
    numbering(n, [r["id"] for r in reqs16 if r.get("id", "").startswith("NFR-")], r"(NFR)-(\d{3})")
    numbering(n, [q["id"] for q in f16.get("open_questions", [])], r"(OQ-16)-(\d{3})")
    check_oq_links(n, reqs16, f16.get("open_questions", []))

# ---- 17-contracts.json
f17 = load("17-contracts.json")
if f17:
    n = "17-contracts.json"
    no_secrets(n, f17)
    need(n, f17, ["schema_version", "rest", "messages", "persistence", "other", "open_questions"], "top level")
    sections = (("rest", "CT-REST"), ("messages", "CT-MSG"), ("persistence", "CT-PERSIST"), ("other", "CT-OTHER"))
    for sec, prefix in sections:
        numbering(n, [c["id"] for c in f17.get(sec, [])], rf"({prefix})-(\d{{3}})")
        for c in f17.get(sec, []):
            ids[c["id"]] = n
    for q in f17.get("open_questions", []):
        ids[q["id"]] = n
    numbering(n, [q["id"] for q in f17.get("open_questions", [])], r"(OQ-17)-(\d{3})")
    for c in f17.get("messages", []):
        need(n, c, ["id", "name", "kind", "broker", "exchange", "exchange_type", "routing_key", "queues",
                    "producer", "consumers", "serialization", "headers", "delivery", "schema",
                    "requirements", "source_refs"], c.get("id"))
    for sec, _ in sections:
        for c in f17.get(sec, []):
            check_source_refs(n, c["id"], c.get("source_refs", []))
            for r in c.get("requirements", []):
                if ids.get(r) != "16-functional-spec.json":
                    errors.append(f"{n}: {c['id']} references unknown requirement {r}")
    for q in f17.get("open_questions", []):
        for b in q.get("blocks", []):
            if b not in ids:
                errors.append(f"{n}: {q['id']} blocks unknown ID {b}")

# ---- 18-behavior-baseline.json
f18 = load("18-behavior-baseline.json")
if f18:
    n = "18-behavior-baseline.json"
    no_secrets(n, f18)
    need(n, f18, ["schema_version", "test_specs", "characterization_backlog", "acceptance", "runtime_capture",
                  "coverage", "open_questions"], "top level")
    item_sections = (("test_specs", "TS", "covered_by"), ("acceptance", "ACC", "covered_by"),
                     ("characterization_backlog", "CHR", "backlog"), ("runtime_capture", "CAP", "captures"))
    for sec, prefix, _ in item_sections:
        numbering(n, [x["id"] for x in f18.get(sec, [])], rf"({prefix})-(\d{{3}})")
        for x in f18.get(sec, []):
            ids[x["id"]] = n
    for q in f18.get("open_questions", []):
        ids[q["id"]] = n
    linked = {}  # (requirement, coverage key) -> item IDs linking it
    for sec, _, key in item_sections:
        for x in f18.get(sec, []):
            for ref in x.get("requirements", []) + x.get("contracts", []):
                if ref not in ids:
                    errors.append(f"{n}: {x['id']} references unknown {ref}")
            for r in x.get("requirements", []):
                linked.setdefault((r, key), set()).add(x["id"])
    if f16:
        req_ids = [r["id"] for r in f16["requirements"]]
        cov_ids = [c["requirement"] for c in f18.get("coverage", [])]
        missing, extra = set(req_ids) - set(cov_ids), set(cov_ids) - set(req_ids)
        dups = {c for c in cov_ids if cov_ids.count(c) > 1}
        if missing:
            errors.append(f"{n}: coverage lacks {len(missing)} requirements, e.g. {sorted(missing)[:5]}")
        if extra:
            errors.append(f"{n}: coverage lists unknown requirements {sorted(extra)[:5]}")
        if dups:
            errors.append(f"{n}: coverage lists requirements twice: {sorted(dups)[:5]}")
    for c in f18.get("coverage", []):
        for key in ("covered_by", "backlog", "captures"):
            have = set(c.get(key, []))
            want = linked.get((c["requirement"], key), set())
            if have != want:
                errors.append(f"{n}: coverage {c['requirement']}.{key} {sorted(have)} differs from the items "
                              f"that link it {sorted(want)}")
    for q in f18.get("open_questions", []):
        for b in q.get("blocks", []):
            if b not in ids:
                errors.append(f"{n}: {q['id']} blocks unknown ID {b}")

# ---- migration-index.json
idx = load("migration-index.json")
if idx:
    n = "migration-index.json"
    no_secrets(n, idx)
    need(n, idx, ["schema_version", "scan_folder", "migration_target", "generated_from", "summary", "requirements",
                  "contracts", "migration_units", "work_packages", "open_questions"], "top level")
    markdown_ids = (("19-platform-inventory.md", r"\b(?:CFG|EXT|MAP)-\d{3}\b|\bOQ-19-\d{3}\b"),
                    ("20-migration-strategy.md", r"\bMU-\d{2}\b|\bF\d+\b"),
                    ("21-work-packages.md", r"\bWP-\d{2}\b|\bOQ-21-\d{3}\b"))
    for md, pattern in markdown_ids:
        path = os.path.join(D, md)
        if os.path.exists(path):
            with open(path) as fh:
                for found in re.findall(pattern, fh.read()):
                    ids.setdefault(found, md)
    mus = {m["id"] for m in idx.get("migration_units", [])}
    wps = {w["id"]: w for w in idx.get("work_packages", [])}
    reqs = idx.get("requirements", [])
    if f16:
        src = {r["id"]: r for r in f16["requirements"]}
        got = [r["id"] for r in reqs]
        if sorted(got) != sorted(src):
            errors.append(f"{n}: requirements differ from 16-functional-spec.json (missing "
                          f"{sorted(set(src) - set(got))[:5]}, extra {sorted(set(got) - set(src))[:5]}, "
                          f"duplicates {len(got) - len(set(got))})")
        for r in reqs:
            s = src.get(r["id"])
            for k in ("kind", "domain", "priority", "confidence"):
                if s and s.get(k) != r.get(k):
                    errors.append(f"{n}: {r['id']}.{k} {r.get(k)!r} differs from 16-functional-spec.json {s.get(k)!r}")
    for r in reqs:
        if r.get("disposition") == "drop":
            if r.get("work_package") is not None or r.get("status") != "dropped":
                errors.append(f"{n}: {r['id']} is dropped but work_package/status are not null/dropped")
        else:
            if r.get("work_package") not in wps:
                errors.append(f"{n}: {r['id']} work_package {r.get('work_package')!r} is not a work package")
            if r.get("status") != "not-started":
                errors.append(f"{n}: {r['id']} status must be not-started, is {r.get('status')!r}")
        if r.get("migration_unit") not in mus and r.get("disposition") != "drop":
            errors.append(f"{n}: {r['id']} migration_unit {r.get('migration_unit')!r} is unknown")
        tests = r.get("tests", {})
        refs = r.get("contracts", []) + r.get("config", []) + r.get("open_questions", []) + r.get("findings", [])
        refs += [t for v in tests.values() for t in v]
        for ref in refs:
            if ref not in ids:
                errors.append(f"{n}: {r['id']} references unknown {ref}")
        check_source_refs(n, r["id"], r.get("source_refs", []))
    if f17:
        cts = [c["id"] for s in ("rest", "messages", "persistence", "other") for c in f17.get(s, [])]
        got = [c["id"] for c in idx.get("contracts", [])]
        if sorted(cts) != sorted(got):
            errors.append(f"{n}: contracts differ from 17-contracts.json (missing {sorted(set(cts) - set(got))[:5]}, "
                          f"extra {sorted(set(got) - set(cts))[:5]})")
    for c in idx.get("contracts", []):
        if not c.get("work_packages"):
            errors.append(f"{n}: contract {c['id']} is assigned to no work package")
        for w in c.get("work_packages", []):
            if w not in wps:
                errors.append(f"{n}: contract {c['id']} names unknown work package {w}")
    for w in wps.values():
        if w.get("migration_unit") not in mus:
            errors.append(f"{n}: {w['id']} migration_unit {w.get('migration_unit')!r} is unknown")
        for ref in w.get("requirements", []) + w.get("contracts", []) + w.get("tests", []) + w.get("config", []):
            if ref not in ids:
                errors.append(f"{n}: {w['id']} references unknown {ref}")
        for dep in w.get("depends_on", []):
            if dep not in wps:
                errors.append(f"{n}: {w['id']} depends on unknown {dep}")
        for rid in w.get("requirements", []):
            r = next((x for x in reqs if x["id"] == rid), None)
            if r and r.get("work_package") != w["id"]:
                errors.append(f"{n}: {rid} is listed in {w['id']} but its work_package is {r.get('work_package')}")
    for m in idx.get("migration_units", []):
        for dep in m.get("depends_on", []):
            if dep not in mus:
                errors.append(f"{n}: {m['id']} depends on unknown {dep}")
    for q in idx.get("open_questions", []):
        if q["id"] not in ids:
            errors.append(f"{n}: open question {q['id']} is not issued by any phase file")
        for b in q.get("blocks", []):
            if b not in ids:
                errors.append(f"{n}: {q['id']} blocks unknown ID {b}")
    summary = idx.get("summary", {})
    computed = {
        "requirements_total": len(reqs),
        "requirements_verified": sum(r.get("confidence") == "verified" for r in reqs),
        "requirements_inferred": sum(r.get("confidence") == "inferred" for r in reqs),
        "requirements_with_existing_tests": sum(bool(r.get("tests", {}).get("existing")) for r in reqs),
        "requirements_needing_characterization": sum(bool(r.get("tests", {}).get("characterization_backlog")) for r in reqs),
        "contracts_total": len(idx.get("contracts", [])),
        "work_packages_total": len(wps),
        "open_questions_total": len(idx.get("open_questions", [])),
    }
    for k, v in computed.items():
        if summary.get(k) != v:
            errors.append(f"{n}: summary.{k} is {summary.get(k)!r}, computed from the arrays {v}")

print(f"ERRORS ({len(errors)}):")
for e in errors:
    print("  -", e)
print(f"WARNINGS ({len(warnings)}):")
for w in warnings:
    print("  -", w)
sys.exit(1 if errors else 0)
