import json
import os
import time

import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = os.path.join(ROOT, "public", "data", "metadata.json")


def load_env():
    env_path = os.path.join(ROOT, ".env")
    if os.path.exists(env_path):
        for line in open(env_path, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


load_env()
BASE = os.environ.get("INATURALIST_API_BASE", "https://api.inaturalist.org/v1")
CHUNK = 200

session = requests.Session()
session.headers["User-Agent"] = "mushroom-dashboard/1.0 (personal project)"

meta = json.load(open(META, encoding="utf-8"))
ids = [str(m["obsId"]) for m in meta]
lookup = {}

for i in range(0, len(ids), CHUNK):
    chunk = ids[i : i + CHUNK]
    for attempt in range(4):
        r = session.get(f"{BASE}/observations", params={"id": ",".join(chunk), "photos": "true", "per_page": CHUNK}, timeout=60)
        if r.status_code == 429:
            time.sleep(5 * (attempt + 1))
            continue
        r.raise_for_status()
        break
    for obs in r.json().get("results", []):
        ph = obs.get("photos", [])
        lookup[obs["id"]] = {
            "attribution": ph[0].get("attribution", "") if ph else "",
            "observedOn": (obs.get("observed_on") or obs.get("time_observed") or "")[:10],
        }
    print(f"{min(i + CHUNK, len(ids))}/{len(ids)}", flush=True)
    time.sleep(1)

missing = 0
for m in meta:
    info = lookup.get(m["obsId"], {})
    m["attribution"] = info.get("attribution", "")
    m["observedOn"] = info.get("observedOn", "")
    if not m["attribution"]:
        missing += 1

with open(META, "w", encoding="utf-8") as f:
    json.dump(meta, f)

print(f"updated {len(meta)} entries, {missing} missing attribution")
