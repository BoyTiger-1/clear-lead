"""Fit on older seasons, choose on 2024, test once on 2025-26. Writes analysis/results.json and model files.

Question asked of every finished match: if rain had ended it after over k of the chase,
would the rain rule have named the team that really went on to win?
"""
import json, sys
from collections import defaultdict
import numpy as np
from scipy.optimize import minimize
from common import *
from chase import fit, win_table, rows, probs, OUT, K

OVERS = list(range(5, 20))
rng = np.random.default_rng(7)
R = {}


def states(D):
    """One row per finished over (5-19) of every chase still alive."""
    out = []
    for i, m in enumerate(D):
        s = total(m["inns"][0]); cw = m["winner"] == m["inns"][1]["team"]
        for k, (r, w) in over_ends(m["inns"][1]).items():
            if k in OVERS and r <= s and w < 10 and s < 255:
                out.append((i, k, s, r, w, cw))
    return np.array(out, float)


class Tables:
    def __init__(s, W): s.W = W; s.c = {}
    def p(s, first, bl, w, need):
        q = min(max(round(first / 5) * 5, 30), 250)
        if q not in s.c: s.c[q] = win_table(s.W, q / 120).astype(np.float32)
        return float(s.c[q][int(bl), int(w), int(min(need, 260))])


def margins(S):                       # runs ahead of the D/L par (as the umpires compare it: whole runs)
    return np.array([r - int(dl_par(s, 120 - 6 * k, int(w))) for _, k, s, r, w, _ in S])


def lead_X(mg, k):
    u = (20 - k) / 20
    return np.stack([np.ones_like(u), u, mg / 10, mg / 10 * u, mg / 10 * u * u], 1)


def fit_logit(X, y, l2=1.0):
    def f(b):
        z = X @ b; return np.logaddexp(0, -np.where(y, z, -z)).sum() + .5 * l2 * (b[1:]**2).sum(), X.T @ (1/(1+np.exp(-z)) - y) + l2 * np.r_[0, b[1:]]
    return minimize(f, np.zeros(X.shape[1]), jac=True, method="BFGS").x


def lead_table(b, c):
    """Smallest whole-run lead (and deficit) at which the leader wins at least a share c of the time."""
    lc = np.log(c / (1 - c)); t = {}
    for k in OVERS:
        mg = np.arange(0, 121); z = lead_X(np.r_[mg, -mg], np.full(242, float(k))) @ b
        a = np.where(z[:121] >= lc)[0]; d = np.where(z[121:] <= -lc)[0]
        t[k] = [int(max(a[0], 1)) if len(a) else 121, int(max(d[0], 1)) if len(d) else 121]
    return t


def scores(p, y):
    p = np.clip(p, 1e-3, 1 - 1e-3)
    return dict(logloss=float(-np.mean(np.where(y, np.log(p), np.log(1 - p)))), brier=float(np.mean((p - y)**2)))


def wrong(sign, y):                    # a level par is half right
    return np.where(sign == 0, .5, ((sign > 0) != y).astype(float))


def cluster_ci(val, ids, w=None, B=1000):
    """Bootstrap whole matches."""
    u, inv = np.unique(ids, return_inverse=True); w = np.ones_like(val) if w is None else w
    a = np.bincount(inv, val * w); b = np.bincount(inv, w); t = []
    for _ in range(B):
        j = rng.integers(0, len(u), len(u)); t.append(a[j].sum() / b[j].sum())
    return [float(np.average(val, weights=w)), *[float(x) for x in np.percentile(t, [2.5, 97.5])]]


def main():
    allm = load(); C = [m for m in allm if clean_chase(m)]
    fitm = [m for m in C if m["date"] < "2024"]; val = [m for m in C if m["date"][:4] == "2024"]
    dev = fitm + val; test = [m for m in C if m["date"] >= "2025"]
    R["counts"] = dict(all=len(allm), finished=len(C), fit=len(fitm), val=len(val), test=len(test), first=C[0]["date"], last=C[-1]["date"],
                       test_countries=len({t for m in test if m["intl"] for t in m["teams"]}))
    # -- validation year: is the ball model worth having over a plain logistic on the D/L margin?
    def compare(trainm, D):
        W = fit(trainm); T = Tables(W); St = states(trainm); S = states(D); y = S[:, 5] == 1
        mgT = margins(St); b = fit_logit(lead_X(mgT, St[:, 1]), St[:, 5] == 1)
        mg = margins(S); pl = 1 / (1 + np.exp(-lead_X(mg, S[:, 1]) @ b))
        pm = np.array([T.p(s, 120 - 6 * k, w, s + 1 - r) for _, k, s, r, w, _ in S])
        rr = np.sign(S[:, 3] - S[:, 2] * S[:, 1] / 20)
        return W, T, b, S, y, mg, pl, pm, rr
    _, _, _, S, y, mg, pl, pm, rr = compare(fitm, val)
    R["validation_2024"] = dict(ball_model=scores(pm, y), par_margin=scores(pl, y), base_rate=scores(np.full(len(y), .5), y))
    # -- final models: everything to the end of 2024
    W, T, b, S, y, mg, pl, pm, rr = compare(dev, test)
    ids, k = S[:, 0], S[:, 1]
    R["test"] = dict(ball_model=scores(pm, y), par_margin=scores(pl, y), coin=scores(np.full(len(y), .5), y), states=len(y))
    e = dict(run_rate=wrong(rr, y), dl=wrong(np.sign(mg), y), model=wrong(np.sign(pm - .5), y), floor=np.minimum(pm, 1 - pm))
    R["wrong_by_over"] = {int(o): dict(n=int((k == o).sum()), **{q: cluster_ci(v[k == o], ids[k == o]) for q, v in e.items()},
                          gift_chaser=float(np.mean((mg[k == o] > 0) & ~y[k == o])), gift_defender=float(np.mean((mg[k == o] < 0) & y[k == o]))) for o in OVERS}
    d = e["dl"] - e["model"]; f = k == 5
    R["model_minus_dl_over5"] = cluster_ci(-d[f], ids[f]); R["model_minus_dl_all"] = cluster_ci(-d, ids)
    # calibration, all overs
    def cal(p):
        o = []
        for a in np.arange(0, 1, .1):
            q = (p >= a) & (p < a + .1 + (a > .85)); o.append([float(p[q].mean()), float(y[q].mean()), int(q.sum())])
        return o
    R["calibration"] = dict(ball_model=cal(pm), par_margin=cal(pl))
    # -- when did real matches get called off?
    real = defaultdict(int); parcheck = []
    for m in allm:
        if m["method"] != "D/L" or len(m["inns"]) != 2: continue
        a, c = m["inns"]; t = c["target"]; s, w1, n1 = summary(a); r, w, n = summary(c)
        if not t or n1 < 120 and w1 < 10: continue
        bl = int(t["overs"]) * 6 + round((t["overs"] % 1) * 10)
        if bl == n and bl < 120 and w < 10 and n % 6:      # play stopped mid-over, so the target on file is the par at that ball
            p = int(dl_par(s, 120 - n, w)); parcheck.append(dict(id=m["id"], date=m["date"], official=t["runs"] - 1, ours=p, balls=n, runs=r, wkts=w, first=s, teams=[a["team"], c["team"]], winner=m["winner"], event=m["event"]))
    for q in parcheck: real[min(19, max(5, round(q["balls"] / 6)))] += 1
    R["par_check"] = dict(n=len(parcheck), within1=sum(abs(q["official"] - q["ours"]) <= 1 for q in parcheck), worst=max(abs(q["official"] - q["ours"]) for q in parcheck), rows=parcheck)
    R["real_stop_overs"] = {o: real[o] for o in OVERS}
    # -- rules a league could adopt
    wt_flat = np.ones(len(y)); rw = np.array([(real[int(o)] + .5) / max((k == o).sum(), 1) for o in k])
    def policy(call, w): 
        dec = cluster_ci(call.astype(float), ids, w, 400); wr = cluster_ci(e["dl"] * call, ids, w, 400)
        cc = float((e["dl"] * call * w).sum() / max((call * w).sum(), 1e-9)); return dict(called=dec, wrong_all=wr, wrong_of_called=cc)
    pol = {}
    for nm, w in [("even", wt_flat), ("real", rw)]:
        P = {f"min{o}": policy(k >= o, w) for o in range(5, 17)}
        for c in (.7, .75, .8, .85, .9):
            t = lead_table(b, c)
            call = np.array([(g >= t[int(o)][0]) or (-g >= t[int(o)][1]) for g, o in zip(mg, k)]); P[f"lead{int(c*100)}"] = policy(call, w)
            call = np.maximum(pm, 1 - pm) >= c; P[f"model{int(c*100)}"] = policy(call, w)
        pol[nm] = P
    R["policies"] = pol
    c80 = np.array([(g >= lead_table_80[int(o)][0]) or (-g >= lead_table_80[int(o)][1]) for g, o in zip(mg, k)]) if (lead_table_80 := lead_table(b, .8)) else None
    R["lead80_vs_min10"] = dict(called=cluster_ci(c80.astype(float) - (k >= 10), ids), wrong_all=cluster_ci(e["dl"] * c80 - e["dl"] * (k >= 10), ids))
    front = []
    for c in np.arange(.55, .96, .025):
        t = lead_table(b, c); call = np.array([(g >= t[int(o)][0]) or (-g >= t[int(o)][1]) for g, o in zip(mg, k)]); front.append([round(float(c), 3), float(call.mean()), float((e["dl"] * call).mean())])
    R["frontier"] = front; R["lead_b"] = b.tolist()
    R["level_par_chance"] = {o: float(1 / (1 + np.exp(-(b[0] + b[1] * (20 - o) / 20)))) for o in OVERS}
    # lead table with bootstrap ranges
    St = states(dev); mgT = margins(St); X = lead_X(mgT, St[:, 1]); yT = St[:, 5] == 1
    idx = [np.where(St[:, 0] == i)[0] for i in np.unique(St[:, 0])]
    R["lead_tables"] = {str(int(c*100)): lead_table(b, c) for c in (.7, .75, .8, .85, .9)}
    bt = []
    for _ in range(60):
        j = np.concatenate([idx[i] for i in rng.integers(0, len(idx), len(idx))]); t = lead_table(fit_logit(X[j], yT[j]), .8); bt.append([t[o] for o in OVERS])
    q = np.percentile(np.array(bt), [2.5, 97.5], axis=0); R["lead80_range"] = {o: [q[0][i].tolist(), q[1][i].tolist()] for i, o in enumerate(OVERS)}
    # held-out share won by the leader, by over band, at the 80 table
    t = lead_table(b, .8); call = np.array([(g >= t[int(o)][0]) or (-g >= t[int(o)][1]) for g, o in zip(mg, k)])
    R["lead80_by_over"] = {o: dict(called=float(call[k == o].mean()), right=float(1 - e["dl"][(k == o) & call].mean()), n=int((call & (k == o)).sum())) for o in OVERS}
    # subgroups
    intl = np.array([test[int(i)]["intl"] for i in ids]); full = {"Australia","England","India","New Zealand","South Africa","Pakistan","Sri Lanka","West Indies","Bangladesh","Ireland","Zimbabwe"}
    fm = np.array([test[int(i)]["intl"] and set(test[int(i)]["teams"]) <= full for i in ids]); low = S[:, 2] < 100
    R["subgroups"] = {n: dict(matches=int(len(set(ids[g]))), dl5=float(e["dl"][g & (k == 5)].mean()), called80=float(call[g].mean()), wrong_of_called80=float(e["dl"][g & call].mean()), wrong_dl=float(e["dl"][g].mean()))
                      for n, g in dict(leagues=~intl, full_members=fm, other_internationals=intl & ~fm, first_innings_under_100=low, first_innings_100_plus=~low).items()}
    # men, same test, table refit and table borrowed from women
    Mc = [m for m in load("men") if clean_chase(m)]; Md = [m for m in Mc if "2019" <= m["date"] < "2025"]; Mt = [m for m in Mc if m["date"] >= "2025"]
    A = states(Md); bm = fit_logit(lead_X(margins(A), A[:, 1]), A[:, 5] == 1); B_ = states(Mt); my = B_[:, 5] == 1; mm = margins(B_); e_m = wrong(np.sign(mm), my)
    tm = lead_table(bm, .8); cm = np.array([(g >= tm[int(o)][0]) or (-g >= tm[int(o)][1]) for g, o in zip(mm, B_[:, 1])]); ones = np.ones(len(my))
    R["men"] = dict(fit=len(Md), b=bm.tolist(), min5=float(e_m.mean()), min10=[float((B_[:,1]>=10).mean()), float((e_m*(B_[:,1]>=10)).mean())],
                    lead80_result=dict(called=cluster_ci(cm.astype(float), B_[:, 0]), wrong_all=cluster_ci(e_m * cm, B_[:, 0]), wrong_of_called=float(e_m[cm].mean())), n=len(Mt), dl={o: float(e_m[B_[:, 1] == o].mean()) for o in OVERS}, lead80=lead_table(bm, .8))
    Path(ROOT / "analysis" / "results.json").write_text(json.dumps(R, indent=1))
    np.save(ROOT / "analysis" / "W.npy", W); np.save(ROOT / "analysis" / "lead_b.npy", b)
    rp = pol["even"]; print(json.dumps({q: R[q] for q in ("counts", "validation_2024", "test", "model_minus_dl_over5", "model_minus_dl_all", "subgroups", "real_stop_overs")}, indent=0))
    print({o: {q: round(v[q][0], 3) for q in e} for o, v in R["wrong_by_over"].items()})
    print("par", {q: R["par_check"][q] for q in ("n", "within1", "worst")}); print(R["lead_tables"]["80"]); print(R["lead80_range"]); print(R["lead80_by_over"])
    for nm in pol:
        print(nm)
        for a, v in pol[nm].items(): print(a, "called %.3f wrong/all %.3f [%.3f %.3f] wrong/called %.3f" % (v["called"][0], *v["wrong_all"], v["wrong_of_called"]))
    print(R["men"], R["lead80_vs_min10"], R["level_par_chance"], R["frontier"]); print(R["calibration"])


if __name__ == "__main__": main()
