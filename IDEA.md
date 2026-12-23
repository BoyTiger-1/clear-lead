# Idea

## The question

When rain ends a women's T20 match, a formula names the winner. How often does it name the team that would have lost, and what could a league do about it without buying or inventing a new formula?

## Why it matters

Most women's T20 matches need only five overs of the chase to count (ICC and ECB playing conditions, 2026). A result then decides points, qualification and prize money. The ICC already asks for ten overs in semi-finals and finals, which says something about how much it trusts five.

The people who could use an answer: umpires and scorers on the day, captains planning a chase with rain about, and whoever writes the playing conditions for a league. Many of those leagues run on volunteers.

## What we considered

| Idea | Why it was kept or dropped |
|---|---|
| **When is a rained-off women's T20 safe to call?** | Kept. Every finished match can be paused at any over and checked against what really happened, so the answer can be tested. The output is a rule a league can adopt. |
| Is the rain formula biased against women? | Close, but Roy (2026) published that audit in September. |
| NFL: which injuries come back when players return early? | Public injury reports exist, but teams choose who returns, so the data cannot say what an early return causes. Risky as medical advice. |
| Tennis: moving matches out of the heat | Match data is licensed for non-commercial use, and start times are missing. |
| Marathon start times and heat | Useful, but we found no openly licensed results at the scale needed. |
| Football added time: is enough given back? | Good question, already covered widely in the press, and the event data is not under an open licence. |
| Pairing women's national teams to avoid 13-0 games | Rating systems and scheduling tools already do most of this. |
| Birthday bias in youth and women's squads | Studied many times. The action for a coach is thin. |
| When to spend a cricket review | Public data lacks ball tracking, so the advice would be shallow. |

Only the chosen idea got a full prior-art search. The notes on the others come from what we already knew plus a look at data licences, so they are reasons for our choice and not findings.

## Is it new?

Searched in December 2026: the web, arXiv and Devpost results for DLS, women's cricket, minimum overs, wrong winner and margin rules.

- Roy, 2026, [A Fairness Audit of the Duckworth-Lewis-Stern Method](https://arxiv.org/abs/2609.04754) compares predicted runs for men and women and proposes a correction to the formula. It leaves open whether actual results would flip.
- Preston and Thomas (2002) and Carter and Guthrie (2004) proposed targets that keep each side's chance of winning.
- Perera and Swartz built a separate resource table for T20.
- Student projects predict par scores with machine learning.

All of these change the formula. We did not find anyone testing the other lever, which is when a result should be allowed to stand, or proposing a required lead on top of the existing par. We may have missed something.

## What we expected and what we found

We expected a better model of women's cricket to fix most wrong results. It did not. The published par is about as good as our ball-by-ball model. The gain comes from refusing to call close matches.
