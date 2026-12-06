
# The World in One Day — Monday 7 December 2026

[![make.fun · u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202?utm_source=github&utm_medium=readme&utm_campaign=u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202)
[![rank](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202/cocolats18-svg/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202-entry/rank.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202)
[![reward](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202/cocolats18-svg/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202-entry/reward.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202?utm_source=github&utm_medium=readme&utm_campaign=u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-55c7c202)

A program that draws one newspaper-style front page summing up the world
news of Monday 7 December 2026, as a single 1024×1024 PNG.

## Run it

```sh
node main.ts
```

It writes `/output/entry.png` (or `./entry.png` if `/output` is not
writable). No dependencies, no network, no randomness: two runs produce
byte-identical output.

## What's on the page

- **Lead — Duterte back in the dock.** The ICC trial of former Philippine
  president Rodrigo Duterte resumes in The Hague; the prosecution's third
  witness, P-1400, testifies. Source: ICC Public Affairs Unit, via The
  Chronicle, 7 Dec 2026.
- **Wall Street goes 23 hours.** Nasdaq and NYSE Arca begin 23-hour weekday
  trading. Source: CNA, 4 Dec 2026; trading begins 7 Dec 2026.
- **Barrow leads Gambia count.** With most constituencies declared, President
  Adama Barrow leads on about half the vote; no winner declared yet. Source:
  IEC count, 6 Dec 2026.
- **GDP and reserves due.** Eurostat's final third-quarter eurozone GDP
  reading and Bank Indonesia's November reserves, both due today. Source:
  CNBC Indonesia, 7 Dec 2026.
- **Fed decides Thursday.** The US shed 6,000 jobs in November, its first
  monthly fall in years. Source: Peter Lewis briefing, 7 Dec 2026.
- **Background — the weekend (5–6 Dec).** Gaza, Balochistan, Rome and MH370,
  each dated on the page.

Every story was checked against live reporting before it was put on the
page: each headline is an event that happened on, or is scheduled for,
Monday 7 December 2026. Older stories appear only in the clearly labelled
background strip, with their own dates.

## How it works

`main.ts` is a fresh, self-contained generator: a hand-rolled PNG encoder
(zlib via Node built-ins), a built-in 5×7 bitmap font, and small flat
illustrations (courthouse, market chart, ballot box, data bars, week strip)
drawn with plain rectangles, lines and circles. Nothing is read from the
network or from outside the repository.

## License

MIT — see [LICENSE](LICENSE).
