"""python -m pytest analysis -q"""
import json, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from common import *
from chase import OUT, probs, win_table
from evaluate import OVERS, lead_table, lead_X, fit_logit

M = load(); C = [m for m in M if clean_chase(m)]; R = json.loads((ROOT / "analysis" / "results.json").read_text())


def test_counts(): assert (len(M), len(C)) == (R["counts"]["all"], R["counts"]["finished"])
def test_no_rain_matches_in_the_clean_set(): assert not any(m["method"] for m in C)
def test_no_duplicate_matches(): assert len({m["id"] for m in M}) == len(M)
def test_split_does_not_overlap():
    c = R["counts"]; assert c["fit"] + c["val"] + c["test"] == c["finished"]; assert sum(m["date"] >= "2025" for m in C) == c["test"]
def test_clean_results_agree_with_scores():
    for m in C:
        a, b = m["inns"]; assert (total(b) > total(a)) == (m["winner"] == b["team"])
def test_table_is_monotone(): assert (np.diff(DL, axis=0) >= 0).all() and (np.diff(DL[1:], axis=1) <= 0).all()
def test_par_ends_on_the_first_total(): assert dl_par(137, 0, 5) == 137 and dl_par(137, 30, 10) == 137
def test_official_par_at_the_2023_world_cup():
    q = next(r for r in R["par_check"]["rows"] if r["date"] == "2023-02-20"); assert q["official"] == int(dl_par(155, 120 - 50, 2)) == 59
def test_logistic_recovers_a_known_curve():
    rng = np.random.default_rng(1); mg = rng.normal(0, 15, 40000); k = rng.integers(5, 20, 40000).astype(float); b = np.array([.2, -.3, 3., -4., 2.])
    y = rng.random(40000) < 1 / (1 + np.exp(-lead_X(mg, k) @ b)); t, u = lead_table(b, .8), lead_table(fit_logit(lead_X(mg, k), y), .8)
    assert max(abs(t[o][i] - u[o][i]) for o in OVERS for i in (0, 1)) <= 1
def test_win_table_against_simulation():
    W = np.load(ROOT / "analysis" / "W.npy"); V = win_table(W, 1.0, overs=20); rng = np.random.default_rng(3); n = 4000; win = 0.
    P = {}
    for _ in range(n):
        b, w, need = 24, 4, 30
        while b > 0 and w < 10 and need > 0:
            s = (b, w, need)
            if s not in P: P[s] = np.cumsum(probs(W, b, w, need, 1.0, 0.0))
            x, o, l = OUT[min(int(np.searchsorted(P[s], rng.random())), 8)]; b -= l; w += o; need -= x
        win += 1 if need <= 0 else .5 if need == 1 else 0
    assert abs(win / n - V[24, 4, 30]) < .03
