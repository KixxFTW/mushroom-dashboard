import io
import json
import os
import random
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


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
IMG_DIR = os.path.join(ROOT, "public", "images")
THUMB_DIR = os.path.join(ROOT, "public", "thumbs")
META_PATH = os.path.join(ROOT, "public", "data", "metadata.json")

TARGET_TOTAL = 1000
MAX_DIM = 512
THUMB_DIM = 128
PER_PAGE = 200
MAX_PAGES_PER_GENUS = 3
WORKERS = 12

GENERA = [
    "Amanita", "Agaricus", "Russula", "Lactarius", "Boletus", "Suillus",
    "Cortinarius", "Entoloma", "Clitocybe", "Marasmius", "Mycena",
    "Pluteus", "Tricholoma", "Hygrocybe", "Coprinopsis", "Leccinum",
    "Ramaria", "Morchella", "Helvella", "Calvatia", "Lycoperdon",
    "Paxillus", "Pholiota", "Stropharia",
]

session = requests.Session()
session.headers["User-Agent"] = "mushroom-dashboard/1.0 (personal project)"


def get_json(url, **params):
    for attempt in range(4):
        try:
            r = session.get(url, params=params, timeout=30)
            if r.status_code == 429:
                time.sleep(5 * (attempt + 1))
                continue
            r.raise_for_status()
            return r.json()
        except requests.RequestException as e:
            if attempt == 3:
                raise
            time.sleep(2 * (attempt + 1))
    return None


def find_genus_taxon(name):
    data = get_json(f"{BASE}/taxa", q=name, rank="genus", per_page=10)
    if not data:
        return None
    for t in data.get("results", []):
        if t.get("name", "").lower() == name.lower():
            return t["id"]
    results = data.get("results", [])
    return results[0]["id"] if results else None


def fetch_candidates(taxon_id, want):
    cands = []
    for page in range(1, MAX_PAGES_PER_GENUS + 1):
        data = get_json(
            f"{BASE}/observations",
            taxon_id=taxon_id,
            photos="true",
            quality_grade="research",
            per_page=PER_PAGE,
            page=page,
            order="votes",
        )
        if not data:
            break
        for obs in data.get("results", []):
            for ph in obs.get("photos", []):
                url = ph.get("url", "")
                if "square" in url:
                    url = url.replace("square", "large")
                if url:
                    cands.append({
                        "obs_id": obs.get("id"),
                        "url": url,
                        "license": ph.get("license_code", ""),
                        "attribution": ph.get("attribution", ""),
                    })
                    break
        if len(cands) >= want or page >= data.get("total_pages", 1):
            break
        time.sleep(0.5)
    return cands


def process_one(item):
    try:
        r = session.get(item["url"], timeout=60)
        r.raise_for_status()
        img = Image.open(io.BytesIO(r.content))
        img.load()
        if img.mode != "RGB":
            img = img.convert("RGB")
        img.thumbnail((MAX_DIM, MAX_DIM), Image.LANCZOS)
        small = img.copy()
        small.thumbnail((64, 64), Image.LANCZOS)
        gray = small.convert("L")
        hist = gray.histogram()
        total = sum(hist)
        brightness = sum(i * c for i, c in enumerate(hist)) / total if total else 0
        webp = io.BytesIO()
        img.save(webp, "WEBP", quality=82, method=6)
        return item, webp.getvalue(), img.size, len(webp.getvalue()), brightness
    except Exception as e:
        return item, None, None, 0, str(e)


def main():
    os.makedirs(IMG_DIR, exist_ok=True)
    os.makedirs(THUMB_DIR, exist_ok=True)

    genus_ids = {}
    for g in GENERA:
        tid = find_genus_taxon(g)
        if tid:
            genus_ids[g] = tid
            print(f"genus {g}: taxon {tid}", flush=True)
        time.sleep(0.3)

    per_genus = TARGET_TOTAL // len(genus_ids) + 1
    pools = {}
    for g, tid in genus_ids.items():
        cands = fetch_candidates(tid, per_genus * 3)
        random.shuffle(cands)
        pools[g] = cands
        print(f"{g}: {len(cands)} candidates", flush=True)
        time.sleep(0.5)

    selected = []
    idx = {g: 0 for g in pools}
    while len(selected) < TARGET_TOTAL:
        progressed = False
        for g in genus_ids:
            pool = pools[g]
            while idx[g] < len(pool):
                c = pool[idx[g]]
                idx[g] += 1
                if any(s["url"] == c["url"] for s in selected):
                    continue
                selected.append({**c, "genus": g})
                progressed = True
                break
            if len(selected) >= TARGET_TOTAL:
                break
        if not progressed:
            break
    selected = selected[:TARGET_TOTAL]
    print(f"selected {len(selected)}", flush=True)

    metadata = []
    done = 0
    with ThreadPoolExecutor(max_workers=WORKERS) as ex:
        futs = {ex.submit(process_one, s): s for s in selected}
        for fut in as_completed(futs):
            item, webp_bytes, size, fsize, extra = fut.result()
            done += 1
            if webp_bytes is None or not isinstance(size, tuple):
                continue
            w, h = size
            mid = f"{item['genus'].lower()}-{item['obs_id']}-{done}"
            img_name = f"{mid}.webp"
            thumb_name = f"{mid}-t.webp"
            with open(os.path.join(IMG_DIR, img_name), "wb") as f:
                f.write(webp_bytes)
            thumb_img = Image.open(io.BytesIO(webp_bytes))
            thumb_img.thumbnail((THUMB_DIM, THUMB_DIM), Image.LANCZOS)
            tb = io.BytesIO()
            thumb_img.save(tb, "WEBP", quality=75, method=6)
            with open(os.path.join(THUMB_DIR, thumb_name), "wb") as f:
                f.write(tb.getvalue())
            metadata.append({
                "id": mid,
                "filename": img_name,
                "genus": item["genus"],
                "width": w,
                "height": h,
                "fileSize": fsize,
                "brightness": round(float(extra), 1) if isinstance(extra, float) else extra,
                "thumb": thumb_name,
                "source": "iNaturalist",
                "license": item.get("license") or "",
                "obsId": item["obs_id"],
            })
            if done % 50 == 0:
                print(f"processed {done}/{len(selected)}", flush=True)

    metadata.sort(key=lambda m: m["id"])
    with open(META_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f)
    print(f"wrote {len(metadata)} entries to {META_PATH}", flush=True)


if __name__ == "__main__":
    main()
