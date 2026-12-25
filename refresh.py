"""Refresh the public 2026 Electron Rewind snapshot. Requires Python 3.9+."""
from details import enrich
import calendar
import datetime as dt
import json
import os
import sys
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

YEAR = 2026
OUT = Path(__file__).with_name("snapshot.js")


def search(query, page):
    url = "https://api.github.com/search/issues?" + urlencode({
        "q": query, "per_page": 100, "page": page, "sort": "created", "order": "asc",
    })
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "electron-rewind"}
    if token := os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"
    for attempt in range(6):
        try:
            with urlopen(Request(url, headers=headers), timeout=25) as response:
                payload = json.load(response)
            if not payload["incomplete_results"]:
                return payload
            time.sleep(3)
        except HTTPError as error:
            if error.code not in (403, 429, 502, 503) or attempt == 5:
                raise
            reset = int(error.headers.get("X-RateLimit-Reset", "0")) - time.time()
            wait = int(error.headers.get("Retry-After", "0"))
            time.sleep(max(5, min(65, reset + 1), wait))
    raise RuntimeError(f"Incomplete results for {query}")


def fetch(cutoff):
    records = {}
    for month in range(1, cutoff.month + 1):
        start = dt.date(YEAR, month, 1)
        end = min(cutoff, start.replace(day=calendar.monthrange(YEAR, month)[1]))
        query = f"repo:electron/electron is:pr is:merged base:main merged:{start}..{end}"
        first = search(query, 1)
        count = first["total_count"]
        if count > 1000:
            raise RuntimeError(f"GitHub search exceeded its 1,000-result limit for {start:%Y-%m}")
        items = first["items"]
        for page in range(2, (count + 99) // 100 + 1):
            items += search(query, page)["items"]
        if len(items) != count or len({item["number"] for item in items}) != count:
            raise RuntimeError(f"Search pagination did not reconcile for {start:%Y-%m}")
        for item in items:
            user = item["user"]
            date = item["pull_request"]["merged_at"][:10]
            if not start.isoformat() <= date <= end.isoformat():
                raise RuntimeError(f"Merge timestamp outside requested month for #{item['number']}")
            records[item["number"]] = [
                item["number"], item["title"], date, user["id"] if user else None,
                user["login"] if user else None, user["type"] if user else None,
            ]
        print(f"{start:%Y-%m}  {count} merged PRs", flush=True)
    return sorted(records.values(), key=lambda item: (item[2], item[0]))


def main():
    cutoff = dt.date.fromisoformat(sys.argv[1])
    if cutoff.year != YEAR or cutoff >= dt.datetime.now(dt.timezone.utc).date():
        raise SystemExit("Pass a completed UTC date in 2026, such as 2026-12-25.")
    snapshot = {"cutoff": cutoff.isoformat(), "pulls": fetch(cutoff)}
    enrich(snapshot)
    payload = json.dumps(snapshot, ensure_ascii=True, separators=(",", ":"))
    temporary = OUT.with_suffix(".tmp")
    temporary.write_text(f"window.rewindSnapshot = {payload};\n", encoding="utf-8")
    temporary.replace(OUT)


if __name__ == "__main__":
    main()
