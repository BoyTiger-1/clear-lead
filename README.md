# Clear Lead

Live: https://boytiger-1.github.io/clear-lead/

Rain shouldn't pick the winner.

![Home page: the 2024 World Cup final with the covers pulled over it after six overs](docs/home-1440.png)

When rain ends a cricket match, a formula compares the two sides and names a winner. Most women's T20 matches need only five overs of the second innings before that counts. We paused 1,073 finished matches at that point. In one of five, the side the formula had in front went on to lose.

Clear Lead tells umpires, captains and leagues how far in front is far enough.

## The finding

Of 100 matches stopped somewhere between over 5 and over 19:

| Rule | Given to the wrong team | Left undecided |
|---|---|---|
| Today, five overs | 14 | 0 |
| Wait for ten overs | 7 | 39 |
| Five overs and a clear lead | 3 | 30 |

A clear lead is a number of runs ahead of the existing par score: 11 after five overs, shrinking to between 4 and 6 by over 19. Asking for one beats waiting for ten overs on both counts. A league can add it without replacing the formula.

These figures are from matches in 2025 and 2026. The leads were set on earlier ones.

## What you can do with it

- **Rain desk.** Type the score. It says whether the lead is clear, what the next over has to bring, and prints an over-by-over sheet for the dugout.
- **Write the rule.** Set the minimum overs and how sure you want to be, see the cost in undecided matches, and copy the wording. You can test it on your own season from a spreadsheet or Cricsheet files.
- **Replay a match.** Pull the covers over any of 3,282 finished women's T20s and see who would have been given the win.
- **Real calls.** 22 matches that rain ended mid-chase, set against the clear lead. Eight were too close to call.
- **New to cricket?** The one-minute version.

![Rain desk](docs/desk-1440.png)

![Write the rule](docs/league-1440.png)

## How it works

1. **Par.** The published Duckworth/Lewis Standard Edition table gives the score that is level at any point, from overs left and wickets lost. The official software is private, so we checked against it: on 22 real stoppages our par was within one run of the official figure 19 times, and four runs out at worst.
2. **Clear lead.** A five-number logistic curve turns runs ahead of par and overs left into a chance of winning. The clear lead is the smallest one where the side in front wins at least 8 times in 10. You can change the 8.
3. **Test.** Fitted on 2,209 matches to the end of 2024, then checked on 1,073 from 2025 and 2026.

| On the 2025 and 2026 matches | Result | 95% range |
|---|---|---|
| Rain rule wrong after over 5 | 19.9% | 17.7 to 22.2 |
| Rain rule wrong after over 10 | 14.2% | 12.1 to 16.3 |
| Clear lead: matches given a result | 69.8% | 67.7 to 71.6 |
| Clear lead: wrong, of all stopped | 3.3% | 2.6 to 4.0 |
| Clear lead: wrong, of those given a result | 4.7% | |
| Fewer wrong than a ten-over minimum | 3.6 points | 2.8 to 4.2 |

Ranges come from resampling whole matches, because overs of one match are not independent.

## What went wrong

We also built a ball-by-ball model: outcome chances for every delivery, solved exactly over every ball, wicket and run. It beat the simple curve on 2024 (log loss 0.287 against 0.298) and lost on 2025 and 2026 (0.321 against 0.297). It was overconfident, and as a rain rule it was no better than the existing table. The site uses the simple curve. The model is still in `analysis/chase.py`.

## What we have not shown

- We paused matches played in the dry. When teams expect rain they chase par on purpose, so a real lead may mean less than ours.
- Shortened matches were not tested. The rain desk gives par for a shortened chase but will not call the lead clear.
- It works less well in domestic and franchise leagues, where 7.7% of clear leads were still wrong.
- A clear lead can lose. India were eight ahead of par after 14 overs of the 2022 Commonwealth Games final, which counts as clear, and lost.
- "Wrong" means the side went on to lose the real match. Nobody can know what would have happened in a match that rain ended.
- We compared par with results across all years before splitting them. The curve and the model were fitted without 2025 or 2026.
- No league, umpire or captain has used this yet.

Men's leads need to be larger. The same test on 1,208 men's matches gave 14 and 13 runs after five overs, so a women's league should not copy a men's table.

## Run and test

See [RUN.md](RUN.md). There are 17 unit tests, 24 browser checks and 10 analysis tests. One unit test makes the site's JavaScript reproduce the Python results exactly.

The browser checks ran in headless Chromium. Safari, Firefox and real phones are untested.

## Code

- `analysis/` reads the matches, fits the curve and the model, and writes every number the site shows.
- `app/src/core.js` is the rule itself, with no page code in it.
- `app/src/field.js` draws the outfield. Twenty mown stripes are the twenty overs.
- `app/src/pages/` has one file per page.
- [IDEA.md](IDEA.md) covers the other questions we weighed up and earlier work.

## Data and licences

| Source | Used for | Licence |
|---|---|---|
| [Cricsheet](https://cricsheet.org) | Ball-by-ball matches, 2005 to December 2026 | [Open Data Commons Attribution 1.0](https://opendatacommons.org/licenses/by/1-0/) |
| [ECB DLS methodology, 2026](https://resources.ecb.co.uk/ecb/document/2026/03/24/0ec6d250-8e00-4150-b3b3-1afb64e4853b/Duckworth-Lewis-Stern-Methodology.pdf) | The Standard Edition table and formula | Published rules, figures quoted with credit |
| [ICC Women's T20 World Cup 2026 playing conditions](https://images.icc-cricket.com/image/private/s--HhCmMiHJ--/v1780377629/prd/assets/tournaments/ICC%20Women%27s%20T20%20World%20Cup%2C%202026/Playing%20Conditions%20ICC%20Women%27s%20T20%20World%20Cup%202026.pdf) | Five-over and ten-over minimums | Cited only |

This project contains information from Cricsheet, made available under the Open Data Commons Attribution License. The files in `data/` and `app/public/data/` are derived from it and stay under that licence. Cricsheet withholds matches involving Afghanistan, so they are missing. The Hundred is left out because its innings are 100 balls.

The code is MIT licensed. The Host Grotesk font is under the SIL Open Font License. Clear Lead is not connected with the ICC, the ECB or the makers of the DLS method.
