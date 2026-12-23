"""Read Cricsheet zips and write one compact line per 20-over match.

Usage: python -I analysis/extract.py
Only parses JSON; nothing from the archives is executed.
"""
import json, zipfile, gzip, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data_raw" / "cricsheet"
OUT = ROOT / "data"


def innings(inn):
    """Per-delivery string plus running totals.

    balls: list of [legal, runs, wicket] in delivery order."""
    balls = []
    for ov in inn.get("overs", []):
        for b in ov["deliveries"]:
            ex = b.get("extras", {})
            legal = 0 if ("wides" in ex or "noballs" in ex) else 1
            wk = [w for w in b.get("wickets", []) if w["kind"] not in ("retired hurt", "retired not out")]
            balls.append([legal, b["runs"]["total"], len(wk)])
    pen = inn.get("penalty_runs", {})
    return dict(team=inn["team"], balls=balls, pen=pen.get("pre", 0) + pen.get("post", 0), target=inn.get("target"))


def run(zips, gender, out):
    seen, rows = set(), []
    skipped = {}
    for zf in zips:
        z = zipfile.ZipFile(RAW / zf)
        for f in z.namelist():
            if not f.endswith(".json") or f in seen:
                continue
            d = json.loads(z.read(f)); i = d["info"]
            if i.get("gender") != gender or i.get("overs") != 20 or i["match_type"] not in ("T20", "IT20"):
                continue
            seen.add(f)
            o = i["outcome"]
            inn = [k for k in d["innings"] if not k.get("super_over")]
            ev = i.get("event", {})
            if ev.get("name", "").startswith("The Hundred") or i.get("balls_per_over", 6) != 6:
                skipped["hundred"] = skipped.get("hundred", 0) + 1; continue
            rows.append(dict(id=f[:-5], date=i["dates"][0], event=ev.get("name", ""), stage=ev.get("stage", ""),
                             venue=i.get("venue", ""), city=i.get("city", ""), intl=i.get("team_type") == "international",
                             teams=i["teams"], winner=o.get("winner"), by=o.get("by"), result=o.get("result"),
                             method=o.get("method"), inns=[innings(k) for k in inn]))
    rows.sort(key=lambda r: (r["date"], r["id"]))
    OUT.mkdir(exist_ok=True)
    with gzip.GzipFile(OUT / out, "wb", mtime=0) as g:
        for r in rows:
            g.write((json.dumps(r, separators=(",", ":")) + "\n").encode())
    print(out, len(rows), skipped, rows[0]["date"], rows[-1]["date"])


run(["all_female_json.zip"], "female", "women_t20.jsonl.gz")
run(["t20s_json.zip", "ipl_json.zip", "bbl_json.zip"], "male", "men_t20.jsonl.gz")
