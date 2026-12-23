"""Ball-by-ball chase model and the exact win-chance table built from it.

1. A softmax regression gives the chance of each delivery outcome from the match state.
2. Backward induction over (balls left, wickets lost, runs needed) turns that into the
   chance the chasing side wins. No simulation noise.
"""
import numpy as np
from scipy.optimize import minimize
from common import chase_states, total

# outcome: (runs, wicket, legal)
OUT = [(0,0,1),(1,0,1),(2,0,1),(3,0,1),(4,0,1),(6,0,1),(0,1,1),(1,0,0),(3,0,0)]
K = len(OUT)


def outcome(legal, runs, wk):
    if wk: return 6
    if not legal: return 7 if runs <= 1 else 8
    return {0:0,1:1,2:2,3:3,4:4,5:4}.get(runs, 5)


def feats(bl, w, need, env, pp):
    """bl balls left, w wickets lost, need runs to win, env first-innings runs per ball, pp powerplay flag."""
    bl, w, need, env, pp = np.broadcast_arrays(*[np.asarray(x, float) for x in (bl, w, need, env, pp)])
    r = np.clip(need / bl, 0, 3.0); d = np.exp(-(bl - 1) / 18.0); m = np.exp(-(bl - 1) / 6.0)
    ww = w / 5.0; e = env - 1.0; r1 = r - 1.0
    return np.stack([np.ones_like(r), pp, bl / 120.0, d, m, ww, ww**2, r1, r1**2, np.maximum(r - 1.7, 0), e, ww*d, r1*d, r1*ww, pp*ww, np.minimum(bl/ (6*(10-w)), 4)/4], -1)


def rows(matches):
    S = []; Y = []; g = []
    for mi, m in enumerate(matches):
        a, b = m["inns"]; T = total(a) + 1; env = (T - 1) / 120.0
        n = r = w = 0
        for l, x, k in b["balls"]:
            if r >= T or w >= 10 or n >= 120: break
            S.append((120 - n, w, T - r, env, 1.0 if n < 36 else 0.0)); Y.append(outcome(l, x, k)); g.append(mi)
            n += l; r += x; w += k
    return np.array(S, float), np.array(Y), np.array(g)


def fit(matches, l2=2.0, w0=None, maxiter=250):
    S, Y, _ = rows(matches); X = feats(*S.T); n, p = X.shape
    Oh = np.zeros((n, K)); Oh[np.arange(n), Y] = 1
    def f(v):
        W = v.reshape(p, K); Z = X @ W; Z -= Z.max(1, keepdims=True); P = np.exp(Z); P /= P.sum(1, keepdims=True)
        ll = -np.log(P[np.arange(n), Y]).sum() + .5 * l2 * (W[1:]**2).sum()
        G = X.T @ (P - Oh); G[1:] += l2 * W[1:]
        return ll / n, G.ravel() / n
    v0 = np.zeros(p * K) if w0 is None else w0.ravel()
    o = minimize(f, v0, jac=True, method="L-BFGS-B", options=dict(maxiter=maxiter))
    return o.x.reshape(p, K)


def probs(W, *s):
    Z = feats(*s) @ W; Z -= Z.max(-1, keepdims=True); P = np.exp(Z); return P / P.sum(-1, keepdims=True)


def win_table(W, env, overs=20, maxneed=260):
    """V[b, w, need] = chance the chaser reaches the target. need<=0 is a win; b=0 or w=10 is not. A tie counts as half."""
    B = overs * 6; V = np.zeros((B + 1, 11, maxneed + 1)); V[:, :, 0] = 1
    V[0, :, 1] = .5; V[:, 10, 1] = .5             # one short of the target is a tie
    need = np.arange(1, maxneed + 1); w = np.arange(10); ppb = round(overs * 1.8)
    for b in range(1, B + 1):
        P = probs(W, b, w[:, None], need[None, :], env, 1.0 if B - b < ppb else 0.0)   # w x need x K
        acc = np.zeros((10, maxneed)); stay = np.zeros((10, maxneed))
        for k, (x, o, l) in enumerate(OUT):
            j = np.maximum(need - x, 0)
            if l: acc += P[..., k] * V[b - 1][w[:, None] + o, j[None, :]]
        # extras do not use a ball, so solve in order of need
        p1, p3 = P[..., 7], P[..., 8]; cur = V[b]
        for i in range(maxneed):
            cur[:10, i + 1] = acc[:, i] + p1[:, i] * cur[:10, max(i, 0)] + p3[:, i] * cur[:10, max(i - 2, 0)]
    return V
