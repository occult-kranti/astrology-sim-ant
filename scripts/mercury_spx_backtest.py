#!/usr/bin/env python3
"""Exploratory Mercury/S&P 500 event study; no brokerage or trading integration."""
import argparse
import csv
import hashlib
import io
import json
import math
import random
from collections import defaultdict
from datetime import date, datetime, time, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import exchange_calendars as xc
import swisseph as swe

NY = ZoneInfo("America/New_York")


def in_retrograde(day):
    # Fixed pre-session observation time; never use end-of-day classification.
    utc = datetime.combine(day, time(9, 30), NY).astimezone(timezone.utc)
    jd = swe.julday(utc.year, utc.month, utc.day, utc.hour + utc.minute / 60)
    position, flags, warning = swe.calc_ut(jd, swe.MERCURY, swe.FLG_MOSEPH | swe.FLG_SPEED)
    if warning or flags & (swe.FLG_MOSEPH | swe.FLG_SPEED) != (swe.FLG_MOSEPH | swe.FLG_SPEED):
        raise RuntimeError("Unexpected ephemeris or missing longitude speed")
    return position[3] < 0


def load_prices(raw):
    rd = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    if rd.fieldnames != ["DATE", "SPX"]:
        raise ValueError("Expected Cboe DATE,SPX CSV")
    rows = sorted((datetime.strptime(r["DATE"], "%m/%d/%Y").date(), float(r["SPX"])) for r in rd)
    if len(set(d for d, _ in rows)) != len(rows) or any(not math.isfinite(p) or p <= 0 for _, p in rows):
        raise ValueError("Duplicate dates or invalid market closes")
    return rows


# Documented boundary reconciliation; general gaps are never filled.
START_CLOSE = date(1999, 12, 31)
START_PRICE = 1469.25
SUNDAY = date(2026, 12, 6)
PRIOR_FRIDAY = date(2026, 12, 4)


def validated_closes(entries, end):
    observed = {d: close for d, close in entries if START_CLOSE <= d <= end}
    calendar = xc.get_calendar("XNYS", start=START_CLOSE.isoformat(), end=end.isoformat())
    expected = {stamp.date() for stamp in calendar.sessions}
    receipt = {"calendar": "XNYS", "calendar_version": xc.__version__, "known_corrections": []}
    if START_CLOSE not in observed:
        observed[START_CLOSE] = START_PRICE
        receipt["known_corrections"].append("1999-12-31: externally sourced 1469.25 prior close")
    if SUNDAY in observed and observed[SUNDAY] == observed.get(PRIOR_FRIDAY):
        del observed[SUNDAY]
        receipt["known_corrections"].append("2026-12-06: removed Sunday duplicate of Friday close")
    missing, extra = sorted(expected - observed.keys()), sorted(observed.keys() - expected)
    if missing or extra:
        raise ValueError(f"XNYS coverage mismatch: missing={missing[:10]}, extra={extra[:10]}")
    receipt["validated_closes_including_prior"] = len(observed)
    return sorted(observed.items()), receipt


def summarize(group):
    return len(group), sum(group), sum(abs(x) for x in group)


def contrast(t):
    a, ai, aa, b, bi, ba = t
    return (ai/a-bi/b)*1e4, (aa/a-ba/b)*1e4


def collapse(tables):
    return [sum(col) for col in zip(*tables)]


def analyze(rows, year_resamples, seed):
    groups = defaultdict(list)
    for row in rows:
        groups[row[0].year].append(row)
    years = sorted(groups)
    blocks = [groups[y] for y in years]
    tables = [(*summarize([r for d, r, tag, p in block if tag]),
               *summarize([r for d, r, tag, p in block if not tag])) for block in blocks]
    total = collapse(tables)
    a, ai, aa, b, bi, ba = total
    effect, absolute_effect = contrast(total)
    rng = random.Random(seed)
    draws = sorted(contrast(collapse(rng.choices(tables, k=len(tables))))[0]
                   for _ in range(year_resamples))
    # Circular within-year blocks preserve approximate event durations and prevalence.
    # This is a timing placebo diagnostic, not an exact causal p-value.
    placebos = []
    for _ in range(999):
        sums = []
        for block in blocks:
            k = rng.randrange(len(block))
            tags = [tag for _, _, tag, _ in block]
            tags = tags[k:] + tags[:k]
            returns = [v[1] for v in block]
            sums.append((*summarize([r for r, tag in zip(returns, tags) if tag]),
                         *summarize([r for r, tag in zip(returns, tags) if not tag])))
        placebos.append(contrast(collapse(sums))[0])
    elapsed = (rows[-1][0]-rows[0][0]).days/365.2425
    def strategy(cost):
        # On session t, read the 09:30 label and rebalance at its close.
        # Its exposure applies to the following close-to-close return.
        wealth, old, turns = 1.0, 1, 0
        for d, r, tag, prev_tag in rows:
            exposure = int(not prev_tag)
            turns += abs(exposure-old)
            wealth *= (1-cost*abs(exposure-old))*(1+exposure*r)
            old = exposure
        return {"end_value_per_1":wealth,"annualized_price_return":wealth**(1/elapsed)-1,"one_way_turns":turns}
    return {"start":str(rows[0][0]),"end":str(rows[-1][0]),"years_resampled":len(years),
            "n_retrograde":a,"n_other":b,"mean_retrograde_bp":ai/a*1e4,"mean_other_bp":bi/b*1e4,
            "mean_difference_bp":effect,"mean_abs_retrograde_bp":aa/a*1e4,"mean_abs_other_bp":ba/b*1e4,
            "mean_abs_difference_bp":absolute_effect,
            "year_bootstrap_95_pct_bp":[draws[int(.025*len(draws))],draws[int(.975*len(draws))]],
            "timing_placebo_two_sided_p":(1+sum(abs(v)>=abs(effect) for v in placebos))/1000,
            "hold_annualized_price_return":math.prod(1+v[1] for v in rows)**(1/elapsed)-1,
            "flat_when_retrograde_gross":strategy(0),"flat_when_retrograde_5bp":strategy(.0005)}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("cboe_csv", type=Path)
    p.add_argument("--end", type=date.fromisoformat, default=date(2026,12,15))
    p.add_argument("--resamples", type=int, default=10000)
    cfg = p.parse_args()
    if cfg.resamples < 100 or cfg.end < date(2021,1,4):
        p.error("Need at least 100 draws and market coverage past the 2020 split")
    raw = cfg.cboe_csv.read_bytes()
    entries = load_prices(raw)
    if entries[0][0] >= date(2000,1,1) or entries[-1][0] < cfg.end:
        raise ValueError("Input does not cover requested bounds including prior close")
    checked_entries, coverage = validated_closes(entries, cfg.end)
    entries = [(d, close, in_retrograde(d)) for d, close in checked_entries]
    sample = [(d, close/pc-1, retro, prev) for (_,pc,prev),(d,close,retro) in zip(entries, entries[1:])
              if d.year >= 2000]
    assert in_retrograde(date(2024,4,10)) and not in_retrograde(date(2024,5,10))
    report = {"input_sha256":hashlib.sha256(raw).hexdigest(),"swisseph_engine":swe.version,"coverage":coverage,
              "seed":171217,"bootstrap_draws":cfg.resamples,"timing_placebo_draws":999}
    for label, rows in [("full",sample),("early_2000_2019",[x for x in sample if x[0].year<2020]),
                       ("later_2020_2026",[x for x in sample if x[0].year>=2020])]:
        report[label] = analyze(rows,cfg.resamples,171217)
    print(json.dumps(report,indent=2))


if __name__ == "__main__":
    main()
