# Clear Lead

Tagline: When rain ends a women's cricket match, how far ahead is far enough? A rule tested on 1,073 real matches.

## Inspiration

In the 2024 Women's T20 World Cup final, South Africa were ahead of the rain formula after six overs. New Zealand won by 32 runs.

It did not rain that night, and a final needs ten overs to count. Most women's T20 matches need five. We wondered how often a match called that early goes to the side that would have lost, and whether a league could do anything about it.

If you don't follow cricket: one side bats, then the other tries to beat its score. If rain stops the second side for good, a formula called par says who was in front, and that side wins.

## What it does

Clear Lead answers one question: is this lead big enough to call?

- **Rain desk**, for umpires, scorers and captains. Type the score and it says whether the lead is clear, what the next over has to bring, and prints a sheet for the rest of the chase.
- **Write the rule**, for leagues. Choose how many overs a match needs and how sure you want to be. It shows how many matches would go to the wrong side and how many would be left undecided, then gives you the wording to paste into the playing conditions. You can load your own season.
- **Replay a match.** Drag the rain covers over any of 3,282 finished women's T20s.
- **Real calls.** 22 matches that rain really ended mid-chase. In eight, the lead was too small to be sure.

## What we found

We paused every finished match from 2025 and 2026 and checked who really won.

- After five overs, the side the formula had in front went on to lose 19.9% of the time.
- Across all stopping points, today's rule sends about 14 matches in 100 to the wrong side. Waiting for ten overs cuts that to 7 but leaves 39 undecided.
- Keeping five overs and asking for a clear lead cuts it to 3, with 30 undecided. It is better on both counts.

A clear lead is 11 runs after five overs and about five near the end.

## How we built it

The data is ball-by-ball cricket from Cricsheet, which is openly licensed. Python reduces 3,610 women's matches to the ones that ran their full course, then fits a small curve: runs ahead of par and overs left in, chance of winning out. We set it on 2,209 matches up to the end of 2024 and tested it on the 1,073 after that. The ranges come from resampling whole matches.

The site is plain JavaScript with no server. The same rule is written twice, in Python and in JavaScript, and a test checks that both give identical results. The page itself is the outfield: twenty mown stripes for the twenty overs, and covers you pull across to stop play.

## Challenges we ran into

The official formula is private software. We used the older published table and had to find out how close it is. In 22 matches that stopped mid-over, the official par is on record, and ours was within one run in 19 of them.

Counting "wrong" results also took care. A match that rain ended has no true winner to check, so all the testing uses matches that finished in the dry.

## Accomplishments that we're proud of

The answer is small enough to use. A league can add one sentence and a 15-row table to its rules and keep the formula it already has.

## What we learned

Our cleverest work lost. We built a model that gives the chance of every outcome on every ball and solves the whole chase exactly. It looked better on 2024 and then did worse on 2025 and 2026, because it was too sure of itself. The simple curve is what the site uses, and the Proof page shows both.

We also learned that the formula was not the main problem. Calling close matches was.

## Limits

Teams bat differently when they expect rain, and we could only test matches played in the dry. Shortened matches are not covered. In domestic and franchise leagues 7.7% of clear leads were still wrong. Clear leads can lose: India's in the 2022 Commonwealth Games final did. No league has used this yet.

## What's next

Ask a scorer to run the rain desk beside the official software for a season. Then test shortened matches, and find out whether the leads hold when both sides know rain is coming.

## Built with

python, numpy, scipy, javascript, canvas, svg, vite, node.js, html5, css3, playwright, pytest, cricsheet

## Data and credits

- Match data: Cricsheet, https://cricsheet.org, Open Data Commons Attribution License 1.0
- Par table: Duckworth/Lewis Standard Edition, from the ECB's 2026 DLS methodology document
- Five-over and ten-over minimums: ICC Women's T20 World Cup 2026 playing conditions
- Earlier work: Roy 2026, A Fairness Audit of the Duckworth-Lewis-Stern Method, https://arxiv.org/abs/2609.04754; Preston and Thomas 2002; Carter and Guthrie 2004
- Font: Host Grotesk, SIL Open Font License
