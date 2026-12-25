"""Regenerate public/ercot-2023.svg from the public ERCOT day-ahead archive.

Run once with python3 scripts/make-waveform.py ~/code/headroom (pandas, pyarrow).
No archive, model code or Python dependencies are needed by the site build.
"""
import json
import math
import sys
from pathlib import Path

import pandas as pd

source = Path(sys.argv[1]).expanduser() / "data"
hours = pd.date_range("2023-01-01", "2024-01-01", freq="h", inclusive="left",
                      tz="America/Chicago")


def prices(market, location, field):
    files = sorted((source / "nodal" / market).glob("2023-*.parquet"))
    rows = pd.read_parquet(files, columns=["Interval Start", field],
                           filters=[("Location", "=", location)])
    series = rows.set_index("Interval Start")[field].sort_index()
    # Match absolute instants, including the two distinct fall-back hours.
    series.index = pd.to_datetime(series.index, utc=True).tz_convert(hours.tz)
    if not series.index.equals(hours) or not series.map(math.isfinite).all():
        raise ValueError(f"Expected 8,760 consecutive hourly prices at {location}")
    return series


bus = prices("bus", "ROBSTOWN_L_A", "LMP")
hub = prices("da", "HB_SOUTH", "SPP")
events = json.loads((source / "ercot/events/emergency.json").read_text())["events"]
limits = pd.Series(300.0, index=hours)
for event in events:
    limits.loc[event["startUtc"]:event["endUtc"]] = 100.0

# Same thresholds as headroom/reports/site_screen.py. A ratio above 1 means
# local import congestion or system stress. The curve shows pressure against
# these limits, not a record of actual power cuts.
stress = pd.concat([(bus - hub) / 25, hub / limits], axis=1).max(axis=1).clip(lower=0)
risk = stress > 1
print(f"{len(hours)} hours, {risk.sum()} at risk, {risk.loc['2023-06':'2023-09'].sum()} Jun-Sep")

# Reserve the first 5px for below-threshold variation. Compress the peaks
# logarithmically so one extreme hour cannot flatten the rest of the year.
peak = math.log(stress.max())
def height(value):
    return 5 * value if value <= 1 else 5 + 48 * math.log(value) / peak


points = " ".join(f"{i},{54.5 - height(value):.2f}" for i, value in enumerate(stress))
output = Path(__file__).resolve().parents[1] / "public/ercot-2023.svg"
output.write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8759 56" preserveAspectRatio="none">\n'
    '<polyline fill="none" stroke="#d4a23c" stroke-width="1" stroke-linejoin="round" '
    f'vector-effect="non-scaling-stroke" points="{points}"/>\n</svg>\n'
)
