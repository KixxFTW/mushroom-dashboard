import io
import json
import os
import random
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
MAX_PAGES_PER_SPECIES = 3
WORKERS = 12

PH_BBOX = {"swlat": 4, "swlng": 116, "nelat": 22, "nelng": 127}

SPECIES = {
    "Vitex negundo": {"local": "Lagundi", "uses": "Coughs, colds, fever, asthma; leaves are boiled into a tea.", "prep": "Leaf decoction (10 min boil), drunk warm."},
    "Peperomia pellucida": {"local": "Ulasimang Bato", "uses": "Arthritis, gout, wounds, high uric acid.", "prep": "Pounded fresh leaves applied as poultice or boiled as tea."},
    "Momordica charantia": {"local": "Ampalaya", "uses": "Blood sugar support, digestion.", "prep": "Young leaves or fruit boiled as tea; fruit eaten cooked."},
    "Psidium guajava": {"local": "Bayabas", "uses": "Diarrhea, wounds, oral hygiene.", "prep": "Leaf decoction for diarrhea; young leaf chewed for toothache."},
    "Mentha arvensis": {"local": "Yerba Buena", "uses": "Headache, colds, fever, muscle pain.", "prep": "Crushed leaves applied to forehead; leaf tea."},
    "Andrographis paniculata": {"local": "Sambilao", "uses": "Colds, flu, sore throat, fever.", "prep": "Leaf or whole-plant decoction."},
    "Blumea balsamifera": {"local": "Sambong", "uses": "Kidney stones, diarrhea, fever.", "prep": "Leaf decoction, often with Orthosiphon."},
    "Quisqualis indica": {"local": "Niyug-niyogan", "uses": "Intestinal worms (traditional use).", "prep": "Seed kernels used in folk practice — potentially toxic in excess."},
    "Carica papaya": {"local": "Papaya", "uses": "Digestion, wounds, skin irritation.", "prep": "Leaf or fruit pulp applied topically; fruit eaten ripe."},
    "Moringa oleifera": {"local": "Malunggay", "uses": "Nutrition, anemia support, wound healing.", "prep": "Leaf decoction or added to food; seeds crushed for water purification."},
    "Curcuma longa": {"local": "Luyang Dilaw", "uses": "Inflammation, wounds, skin conditions.", "prep": "Rhizome decoction or applied as paste."},
    "Zingiber officinale": {"local": "Luya", "uses": "Nausea, colds, muscle pain, digestion.", "prep": "Rhizome tea or crushed as poultice."},
    "Allium sativum": {"local": "Bawang", "uses": "Colds, immune support, skin infections.", "prep": "Cloves eaten raw or boiled in food."},
    "Cymbopogon citratus": {"local": "Tanglad", "uses": "Fever, colds, digestive upset.", "prep": "Stalk decoction (lemongrass tea)."},
    "Orthosiphon aristatus": {"local": "Kapis", "uses": "Kidney stones, gout, urinary complaints.", "prep": "Leaf decoction, often combined with sambong."},
    "Cassia alata": {"local": "Andadasig", "uses": "Ringworm, skin fungi, eczema (traditional).", "prep": "Leaf decoction wash or poultice."},
    "Justicia gendarussa": {"local": "Buntot-palo", "uses": "Fever, pain, postpartum recovery (traditional).", "prep": "Leaf decoction."},
    "Catharanthus roseus": {"local": "Periwinkle", "uses": "Folk cancer remedy — unproven and potentially dangerous.", "prep": "Not recommended; contains toxic alkaloids."},
    "Euphorbia hirta": {"local": "Golgolandok", "uses": "Diarrhea, asthma, dysentery (traditional).", "prep": "Whole-plant decoction."},
    "Boerhavia diffusa": {"local": "Punan", "uses": "Fever, respiratory complaints, wounds.", "prep": "Leaf decoction or poultice."},
    "Hedyotis corymbosa": {"local": "Mamalis-manis", "uses": "Wounds, postpartum care, skin irritation.", "prep": "Leaf decoction or poultice."},
    "Phyllanthus niruri": {"local": "Sibuyas-sibuyan", "uses": "Kidney stones, liver complaints, fever.", "prep": "Whole-plant decoction."},
    "Centella asiatica": {"local": "Pegagan", "uses": "Wound healing, skin conditions, memory (traditional).", "prep": "Leaf poultice or decoction."},
    "Kalanchoe pinnata": {"local": "Katakataka", "uses": "Wounds, inflammation, boils.", "prep": "Fresh leaf applied directly or as poultice."},
    "Clerodendrum inerme": {"local": "Kamalig-sag", "uses": "Wounds, skin irritation.", "prep": "Leaf poultice."},
    "Calotropis gigantea": {"local": "Kapal-kapal", "uses": "Asthma, skin conditions (traditional; toxic sap).", "prep": "Not recommended — milky sap is toxic."},
    "Syzygium malaccense": {"local": "Makopa", "uses": "Fever, diarrhea, wounds (traditional).", "prep": "Bark or leaf decoction."},
    "Piper betle": {"local": "Ikmo", "uses": "Wounds, oral hygiene, cough (traditional).", "prep": "Chewed leaf or decoction."},
    "Zingiber zerumbet": {"local": "Luya sa Dilao", "uses": "Digestive complaints, colds (traditional).", "prep": "Rhizome decoction."},
    "Premna herbacea": {"local": "Buntot-palo var.", "uses": "Pain, fever (traditional).", "prep": "Leaf decoction."},
}

session = requests.Session()
session.headers["User-Agent"] = "herbal-medicine-dashboard/1.0 (personal project)"


def get_json(url, **params):
    for attempt in range(4):
        try:
            r = session.get(url, params=params, timeout=30)
            if r.status_code == 429:
                time.sleep(5 * (attempt + 1))
                continue
            r.raise_for_status()
            return r.json()
        except requests.RequestException:
            if attempt == 3:
                raise
            time.sleep(2 * (attempt + 1))
    return None


def find_species_taxon(name):
    data = get_json(f"{BASE}/taxa", q=name, rank="species", per_page=10)
    if not data:
        return None
    for t in data.get("results", []):
        if t.get("name", "").lower() == name.lower():
            return t["id"]
    results = data.get("results", [])
    return results[0]["id"] if results else None


def fetch_candidates(taxon_id, want):
    cands = []
    for page in range(1, MAX_PAGES_PER_SPECIES + 1):
        data = get_json(
            f"{BASE}/observations",
            taxon_id=taxon_id,
            photos="true",
            quality_grade="research",
            per_page=PER_PAGE,
            page=page,
            order="votes",
            **PH_BBOX,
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
                        "observedOn": (obs.get("observed_on") or obs.get("time_observed") or "")[:10],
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
        return item, webp.getvalue(), img.size, brightness
    except Exception:
        return item, None, None, None


def main():
    os.makedirs(IMG_DIR, exist_ok=True)
    os.makedirs(THUMB_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(META_PATH), exist_ok=True)

    taxon_ids = {}
    for name in SPECIES:
        tid = find_species_taxon(name)
        if tid:
            taxon_ids[name] = tid
            print(f"species {name}: taxon {tid}", flush=True)
        else:
            print(f"species {name}: NOT FOUND", flush=True)
        time.sleep(0.3)

    per_species = TARGET_TOTAL // len(taxon_ids) + 1
    pools = {}
    for name, tid in taxon_ids.items():
        cands = fetch_candidates(tid, per_species * 3)
        random.shuffle(cands)
        pools[name] = cands
        print(f"{name}: {len(cands)} candidates", flush=True)
        time.sleep(0.5)

    selected = []
    idx = {s: 0 for s in pools}
    while len(selected) < TARGET_TOTAL:
        progressed = False
        for s in taxon_ids:
            pool = pools[s]
            while idx[s] < len(pool):
                c = pool[idx[s]]
                idx[s] += 1
                if any(x["url"] == c["url"] for x in selected):
                    continue
                selected.append({**c, "species": s})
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
            item, webp_bytes, size, brightness = fut.result()
            done += 1
            if webp_bytes is None or not isinstance(size, tuple):
                continue
            w, h = size
            slug = item["species"].split()[0].lower()
            mid = f"{slug}-{item['obs_id']}-{done}"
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
            info = SPECIES[item["species"]]
            metadata.append({
                "id": mid,
                "filename": img_name,
                "species": item["species"],
                "localName": info["local"],
                "uses": info["uses"],
                "prep": info["prep"],
                "width": w,
                "height": h,
                "fileSize": len(webp_bytes),
                "brightness": round(float(brightness), 1) if brightness is not None else None,
                "thumb": thumb_name,
                "source": "iNaturalist",
                "license": item.get("license") or "",
                "attribution": item.get("attribution", ""),
                "observedOn": item.get("observedOn", ""),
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
