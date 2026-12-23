"""Shared loading, chase states and the published D/L table."""
import gzip, json
from functools import lru_cache
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent

# Duckworth/Lewis Standard Edition, percent of a 50-over innings left.
# Rows: overs left 0..20. Columns: wickets lost 0..9. Read from the over-by-over sheet
# in the ECB copy of the D/L/S methodology (2026). Mid-over values are interpolated,
# which agrees with the ball-by-ball sheets to within 0.1.
DL = np.array([
 [0]*10,
 [3.6,3.6,3.6,3.6,3.6,3.5,3.5,3.4,3.2,2.5],
 [7.2,7.1,7.1,7.0,7.0,6.8,6.6,6.2,5.5,3.7],
 [10.6,10.5,10.4,10.3,10.2,9.9,9.5,8.7,7.2,4.2],
 [13.9,13.8,13.7,13.5,13.2,12.7,12.0,10.7,8.4,4.5],
 [17.2,17.0,16.8,16.5,16.1,15.4,14.3,12.5,9.4,4.6],
 [20.3,20.1,19.8,19.4,18.8,17.8,16.4,13.9,10.1,4.6],
 [23.4,23.1,22.7,22.2,21.4,20.1,18.2,15.2,10.5,4.7],
 [26.4,26.0,25.5,24.8,23.8,22.3,19.9,16.2,10.9,4.7],
 [29.3,28.9,28.2,27.4,26.1,24.2,21.4,17.1,11.2,4.7],
 [32.1,31.6,30.8,29.8,28.3,26.1,22.8,17.9,11.4,4.7],
 [34.9,34.2,33.4,32.1,30.4,27.8,24.0,18.5,11.5,4.7],
 [37.6,36.8,35.8,34.3,32.3,29.4,25.1,19.0,11.6,4.7],
 [40.2,39.3,38.1,36.5,34.2,30.8,26.1,19.5,11.7,4.7],
 [42.7,41.7,40.4,38.5,35.9,32.2,27.0,19.9,11.8,4.7],
 [45.2,44.1,42.6,40.5,37.6,33.5,27.8,20.2,11.8,4.7],
 [47.6,46.3,44.7,42.3,39.1,34.7,28.5,20.5,11.8,4.7],
 [49.9,48.5,46.7,44.1,40.6,35.8,29.2,20.7,11.9,4.7],
 [52.2,50.7,48.6,45.9,42.0,36.8,29.8,20.9,11.9,4.7],
 [54.4,52.8,50.5,47.5,43.4,37.7,30.3,21.1,11.9,4.7],
 [56.6,54.8,52.4,49.1,44.6,38.6,30.8,21.2,11.9,4.7],
], float)


def dl_left(balls_left, wkts):
    """Percent of resources left."""
    if wkts >= 10 or balls_left <= 0:
        return 0.0
    o = balls_left / 6; a = int(o); f = o - a
    return DL[a, wkts] if f == 0 else DL[a, wkts] * (1 - f) + DL[a + 1, wkts] * f


def dl_par(first, balls_left, wkts, overs=20):
    """Unrounded score level with the first team if play ends now (full first innings)."""
    r1 = DL[overs, 0]
    return first * (r1 - dl_left(balls_left, wkts)) / r1


def load(which="women"):
    with gzip.open(ROOT / "data" / f"{which}_t20.jsonl.gz", "rt") as f:
        return [json.loads(l) for l in f]


def total(inn):
    return sum(b[1] for b in inn["balls"]) + inn["pen"]


def summary(inn):
    return total(inn), sum(b[2] for b in inn["balls"]), sum(b[0] for b in inn["balls"])


def clean_chase(m):
    """A match that ran its normal course: 20 overs offered to each side, no rain rule, a winner on runs."""
    if m["method"] or m["result"] or len(m["inns"]) != 2 or not m["winner"] or not m["by"]:
        return False
    a, b = m["inns"]
    if a["pen"] or b["pen"]:
        return False
    s1, w1, n1 = summary(a); s2, w2, n2 = summary(b)
    t = b["target"]
    if t and (t.get("overs") != 20 or t.get("runs") != s1 + 1):
        return False
    if not (w1 >= 10 or n1 >= 119):
        return False                      # first innings cut short
    if s2 > s1:
        return m["winner"] == b["team"]
    return m["winner"] == a["team"] and s2 < s1 and (w2 >= 9 or n2 >= 119)


def chase_states(inn):
    """State after every delivery: legal balls bowled, runs, wickets, legal flag."""
    n = r = w = 0; out = []
    for l, x, k in inn["balls"]:
        n += l; r += x; w += k
        out.append((n, r, w, l))
    return out


def over_ends(inn):
    """Dict over -> (runs, wickets) at the end of each complete over."""
    d = {}
    for n, r, w, l in chase_states(inn):
        if l and n % 6 == 0:
            d[n // 6] = (r, w)
    return d
