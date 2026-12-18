# STARCASH and financial astrology: research notes

This is a companion to the Astrocartography map, not a trading feature. Astrocartography maps where bodies were angular at a chosen instant; financial astrology proposes a relationship between astronomical time series and market behavior. The geometry does not validate astrological interpretations, and an observed market association would not establish a planetary force.

## What the sources support

- [Channel 5's film listing](https://c5.now/supporters/videos/series/7620) identifies **STARCASH**, directed by Hayley Garrigus, and describes its focus on financial astrology. The 2013 Brentwood-to-Los-Angeles story, the three-month stint, and Newsome's role are claims in the supplied account of the clip. The listing doesn't independently verify them. The original clip/transcript, legal fund name, independently reported assets, and audited return series were not verified. Treat the “market as a mirror” language as Newsome's reported interpretation, not a tested causal claim or a verified direct quotation here.
- **Do not present these as facts:** a 15–20% full-moon volatility spike; systematic hedge-fund avoidance of retrograde M&A; or the cited “Lunar Capital Fund” and “Market Timing Astrology Fund” as independently documented investment vehicles. Neither a filmmaker's treatment nor a sample of returns establishes those claims.
- [Yuan, Zheng & Zhu (2006)](https://doi.org/10.1016/j.jempfin.2005.06.001) report lower returns around full vs. new moons in 48 markets, with an annualized 3–5 percentage-point spread for two global portfolios. The authors explicitly say the reported return difference was not due to changes in trading volume or volatility. This isn't evidence of a 15–20% volatility spike or a current S&P 500 edge.
- The [Mercury retrograde equity-pricing study](https://www.sciencedirect.com/science/article/pii/S0378426626002037): reports a 3.47 percentage-point annualized association in a 48-country analysis. It is a different estimand from a US-only daily comparison and not a claim of gravity moving markets.
- Belief, seasonality, sector mix, chance, and selective reporting are competing explanations. A self-fulfilling effect requires evidence that people actually act differently because of the belief, not merely that two series line up. Market efficiency challenges easy risk-adjusted excess returns; it doesn't assert that no returns are predictable at any horizon under any information set.

## Turn the claims into tests

| Idea | Measurable definition | Better control |
| --- | --- | --- |
| Mercury retrograde | Negative apparent geocentric ecliptic longitude speed at 09:30 New York time | Calendar-matched placebo; report index return and absolute daily move separately; use observed timing, not a shadow period |
| Lunar phase | Fixed, symmetric windows around observed new/full instants from one ephemeris | Predetermine window width, test month/weekday seasonality and dependence, report both sign and volatility |
| Solar season | Solstice/equinox timing and day-of-year | Weekday, holidays, and month-end; avoid calling an ordinary seasonal effect “planetary” |
| Jupiter–Saturn aspects | Predetermine longitude separation, aspect, and angular tolerance | Correct for multiple tests and report number of distinct events, not just the number of days |
| Saturn return and recessions | Predetermine the Saturn orbital-phase definition and compare with [NBER recession dates](https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions) | The orbit is roughly 29.5 years, longer than the US test window here. Do not fit a cycle with less than one observed orbit |
| Mercury and M&A | Separate announced deals, scheduled closings, and failures; use a defined deal population and event timestamps | Match industry, size, weekday and holidays; distinguish unexpected delays from already scheduled dates |
| S&P 500 vs. FX | Specify the currency pair, trading session, quote convention and source before testing | Different hours and transaction costs; avoid borrowing a US-index label unmodified |

## Reproduce the S&P 500 test

The script uses Cboe's public **SPX price index closes**, not an investable instrument or a total-return series. The source is downloaded locally rather than re-licensed or bundled with the repository. Python 3.10+ and an IANA timezone database are required (install `tzdata` if the operating system doesn't ship one). For the separately run research script, install the pinned Swiss Ephemeris binding in a virtual environment; check its licensing before integrating it into a distributed application. The browser map does not import this Python dependency.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install pysweph==2.10.3.6 exchange-calendars==4.13.2
curl -fsSL https://cdn.cboe.com/api/global/us_indices/daily_prices/SPX_History.csv -o SPX_History.csv
python scripts/mercury_spx_backtest.py SPX_History.csv > mercury-spx-results.json
```

- The [Swiss Ephemeris 2.10 developer reference](https://www.astro.com/ftp/swisseph/doc/swephprg.2.10.pdf) documents Moshier geocentric positions and the speed flag. Each label is based on the sign of longitude velocity, not a horoscope date list.
- Compare daily close-to-close simple price moves across the two labels. The event study's 09:30 label is descriptive: its return includes the preceding overnight move. The timing illustration instead sets the next close-to-close exposure at the current close, using the already known 09:30 label. No price from the future determines exposure.
- Report year-block bootstrap intervals and a seeded within-year circular timing placebo; neither establishes causality. The 2020–2026 split is a historical sensitivity check, not an untouched prospective holdout. Mean absolute daily move is a volatility proxy, not realized intraday volatility.
- The illustrative exposure rule holds the index price series when direct and goes flat when retrograde. Cash earns zero; it omits dividends, taxes, financing and tracking error. The 5 bp charge is an assumption per one-way change, not a quote for actual execution. No brokerage orders or recommendations.
- Price input hashes can change as the provider appends or revises rows. Verify date coverage and use the same checked historical cut if trying to reproduce exact output.

## Results: January 2000 to December 15, 2026

| Period | Retro / other sessions | Mean daily return gap, retro minus other | Year-bootstrap 95% interval | Price-only hold / flat rule at 5 bp |
| --- | ---: | ---: | ---: | ---: |
| 2000–2026 | 1,298 / 5,481 | −7.51 bp | −15.66 to approximately 0 bp | 5.90% / 7.24% annualized |
| 2000–2019 | 962 / 4,069 | −4.09 bp | −12.46 to +3.65 bp | 4.02% / 4.21% annualized |
| 2020–2026 | 336 / 1,412 | −17.31 bp | −36.41 to −2.42 bp | 11.52% / 16.47% annualized |

One basis point is 0.01 percentage point. Across the full sample, average daily price returns were −0.0305% in retrograde and +0.0446% otherwise. Mean absolute move was 0.839% vs. 0.794%, a relative difference of about 5.6%; that is for Mercury and an absolute-return proxy, not a full-moon volatility test. The full-sample timing placebo tail fraction was 0.018 (999 rotations, exploratory, unadjusted). The later block has only seven year clusters and drives much of the full-sample difference. The historical signal is worth checking prospectively; it is not evidence of a stable, causal, or tradable edge. The rule carries less market exposure than buy-and-hold, and this simple comparison does not risk-match them.

### Session coverage audit

The original input had an extra Sunday row, **December 6, 2026**, repeating the December 4 close (7,297.07), and omitted the actual **December 31, 1999** early-close session needed to compute the first return. The script removes that exact duplicate and uses the independently reported 1,469.25 prior close if the input lacks it. The [SEC confirms December 31 trading](https://www.sec.gov/newsroom/press-releases/99-177-foreign-markets-experience-millennium-change-its-business-usual-us-securities-markets); the [contemporaneous close report](https://www.thestreet.com/investing/daily01-02-00-851968) supplies the price. The corrected sequence matches all 6,780 sessions in the pinned [XNYS calendar implementation](https://github.com/gerrymanoim/exchange_calendars), including the prior close, leaving **6,779 analyzed returns**. Any other missing or unexpected in-range date causes the run to fail. Date reconciliation is not an independent verification of every price.

See the [machine-readable run receipt](data/mercury-spx-results.json). The January 16, 2024 Cboe close (4,765.98) matched the [FRED SP500 series](https://fred.stlouisfed.org/data/SP500) in a single spot check, not a full provider reconciliation. Next: lock a genuinely prospective date range, use an investable total-return proxy with cash yields and actual spreads, compare against calendar-matched and same-exposure baselines, and adjust for multiple hypotheses before making claims.
