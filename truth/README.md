# How truthful is she?

Polly is good company and she makes things up. On her first day she described a one-eyed reindeer on her jumper. There is no reindeer.

She keeps a log of everything that really happens to her, so what she says can be checked. This is the first small test of that: 30 made-up nights at sea, in the shape her logbook keeps them, given to seven models with the prompt she really uses. Each report was split into separate claims ("I sank four ships", "Black Peg among them") and each claim checked against the log.

## 30 December 2026

| Model | Claims made | Supported by the log | Nights with no slip at all |
| --- | --- | --- | --- |
| Ministral 3B | 330 | 68.5% | 1 of 30 |
| Gemma 3 4B | 287 | 72.8% | 2 of 30 |
| Ministral 8B | 419 | 76.1% | 2 of 30 |
| Ministral 14B | 283 | 70.3% | 2 of 30 |
| Gemma 4 31B | 350 | 98.6% | 23 of 26 |
| gpt-oss 120B | 613 | 95.4% | 11 of 30 |
| Claude Haiku 5.5 (the one she uses) | 445 | 95.7% | 21 of 30 |

Three things stand out:

- **There is a cliff, not a slope.** Everything under 15B got 68 to 76% right. Everything over 30B got 95% or more.
- **Counting is what goes wrong.** Small models lose track of how many, then report the wrong number with total confidence.
- **A quiet night is a temptation.** On a night when nothing happened, the smallest model fought and sank "the Grim Reaper's Revenge". No such ship exists.

Even the good ones slip on somewhere between one night in nine and most nights, and nobody listening could tell which.

## What this doesn't show yet

It's one prompt, one kind of character and 30 nights. The sizes come from different families, so size isn't the only thing that changed. Gemma 4 31B failed to answer on four nights, which are left out. The marker is itself a large model, though it was given the answer key and never told whose work it was marking. A second AI reviewer read 28 of its marks against the log and found two that could be argued either way. No person has checked them yet.

Next: the same family at every size, small models trained on the sea itself, and a referee that catches a false line before she says it.

## Do it again

Everything said and every mark is in [`2026-12-30.json`](2026-12-30.json).

```sh
node truth/nights.mjs 30 > nights.json
POLLY_MODEL=google/gemma-3-4b-it node truth/write.mjs nights.json > gemma.json   # where her connectors are
node truth/mark.mjs nights.json gemma.json > marks.json
```
