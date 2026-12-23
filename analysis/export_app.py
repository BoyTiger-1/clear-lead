"""Turn the match file and results into the small JSON files the site loads."""
import json
from common import *
from evaluate import OVERS

app = ROOT / "app" / "public" / "data"; app.mkdir(parents=True, exist_ok=True)
R = json.loads((ROOT / "analysis" / "results.json").read_text())
names, idx, evs, eidx, rows = [], {}, [], {}, []
def nid(x, a, d):
    if x not in d: d[x] = len(a); a.append(x)
    return d[x]
for m in load():
    if not clean_chase(m): continue
    a, b = m["inns"]; s, w1, n1 = summary(a); r2, w2, n2 = summary(b); o = over_ends(b)
    # [id, date, event, stage, batting first, chasing, first total, first wkts, chase runs, wkts, balls, chaser won, over ends flat r,w ...]
    flat = []
    for k in range(1, 21):
        if k in o: flat += [o[k][0], o[k][1]]
    fa = over_ends(a); f1 = [x for k in range(1, 21) if k in fa for x in fa[k]]
    rows.append([m["id"], m["date"], nid(m["event"], evs, eidx), m["stage"], nid(a["team"], names, idx), nid(b["team"], names, idx),
                 s, w1, r2, w2, n2, int(m["winner"] == b["team"]), flat, int(m["intl"])])
(app / "matches.json").write_text(json.dumps(dict(teams=names, events=evs, rows=rows), separators=(",", ":")))
keep = {k: R[k] for k in R if k not in ("validation",)}
(app / "results.json").write_text(json.dumps(keep, separators=(",", ":")))
print(len(rows), (app / "matches.json").stat().st_size // 1024, "KB", (app / "results.json").stat().st_size // 1024, "KB")
