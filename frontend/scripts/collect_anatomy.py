#!/usr/bin/env python3
"""Vibe Anatomy image collector (Wikimedia Commons). Run from your project root.

  pip install requests pillow
  python collect_anatomy.py --contact you@example.com --systems skeletal --target 20
  python collect_anatomy.py --contact you@example.com --target 200

Re-running resumes. To review: put image IDs (one per line) in
anatomy-approved.txt or anatomy-rejected.txt, then run again.
"""
import argparse, hashlib, html, io, json, re, sys, time
from pathlib import Path

import requests
from PIL import Image

API = "https://commons.wikimedia.org/w/api.php"
DATA = Path("public/data/anatomy")
ASSETS = Path("public/assets/anatomy")
BATCH = 20
MIN_LONG_SIDE = 600
MAX_BYTES = 20_000_000

# system -> {category: search terms}. Add terms here to reach higher targets.
SYSTEMS = {
    "skeletal": {"thorax": "thoracic cage|sternum anatomy|human ribs|thoracic vertebrae", "skull": "human skull anatomy|mandible anatomy", "spine": "vertebral column|sacrum anatomy", "limbs": "humerus anatomy|femur anatomy|hand bones|foot bones|pelvis anatomy", "whole": "human skeleton diagram"},
    "muscular": {"whole": "muscular system anterior|muscular system posterior", "trunk": "abdominal muscles|back muscles|pectoralis", "limbs": "arm muscles|leg muscles|rotator cuff", "head": "facial muscles", "tissue": "skeletal muscle fiber"},
    "nervous": {"brain": "human brain anatomy|brainstem|cerebellum|cerebral cortex", "spinal": "spinal cord cross section|spinal nerves", "peripheral": "brachial plexus|cranial nerves|autonomic nervous system", "tissue": "neuron structure|synapse diagram"},
    "endocrine": {"glands": "endocrine system|thyroid anatomy|parathyroid gland|adrenal gland|pituitary gland|pineal gland|pancreatic islets"},
    "cardiovascular": {"heart": "human heart cross section|heart valves|coronary arteries|cardiac conduction system", "vessels": "arterial system|venous system|aorta anatomy|blood vessel wall|capillary bed"},
    "lymphatic": {"organs": "lymph node structure|spleen anatomy|thymus anatomy|tonsils anatomy|lymphatic system", "immune": "bone marrow anatomy|immune cells diagram"},
    "respiratory": {"airway": "respiratory system diagram|larynx anatomy|trachea bronchi|nasal cavity anatomy", "lungs": "lung lobes|alveoli diagram|diaphragm breathing"},
    "digestive": {"tract": "digestive system diagram|esophagus anatomy|stomach anatomy|small intestine|large intestine", "accessory": "liver anatomy|gallbladder|pancreas anatomy|salivary glands|tooth anatomy"},
    "urinary": {"organs": "urinary system|kidney cross section|nephron diagram|urinary bladder anatomy|ureter|urethra anatomy"},
    "reproductive": {"female": "female reproductive system diagram|uterus anatomy|ovary structure", "male": "male reproductive system diagram|testis anatomy|prostate anatomy"},
    "integumentary": {"skin": "skin layers diagram|epidermis structure|dermis anatomy|sweat gland|sebaceous gland", "appendages": "hair follicle anatomy|nail anatomy"},
}
EXCLUDE = re.compile(r"logo|\bicon\b|watermark|veterinary|\b(dog|cat|horse|cow|pig|rat|mouse|fish|bird|frog|dinosaur)\b", re.I)
FREE = re.compile(r"^(cc0|cc[ -]by(-sa)?[ -]\d|public domain|pd\b)", re.I)

session = requests.Session()


def clean(meta, key):
    value = meta.get(key, {}).get("value")
    if value is None:
        return None
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", str(value))).split()) or None


def get(url, **kw):
    for attempt in range(4):
        time.sleep(1)  # be polite to Wikimedia
        r = session.get(url, timeout=60, **kw)
        if r.status_code not in (429, 503):
            r.raise_for_status()
            return r
        wait = r.headers.get("Retry-After", "")
        time.sleep(int(wait) if wait.isdigit() else 30 * (attempt + 1))
    r.raise_for_status()


def search(term, offset):
    data = get(API, params={
        "action": "query", "format": "json", "formatversion": 2,
        "generator": "search", "gsrsearch": f"{term} filetype:bitmap|drawing",
        "gsrnamespace": 6, "gsrlimit": BATCH, "gsroffset": offset,
        "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata",
        "iiurlwidth": 1920, "iiextmetadatalanguage": "en", "maxlag": 5,
    }).json()
    if "error" in data:
        raise RuntimeError(data["error"].get("info", "API error"))
    pages = sorted(data.get("query", {}).get("pages", []), key=lambda p: p.get("index", 0))
    return pages, data.get("continue", {}).get("gsroffset")


def load(name, default):
    path = DATA / name
    return json.loads(path.read_text("utf-8")) if path.exists() else default


def save(name, value):
    path = DATA / name
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, indent=2, ensure_ascii=False), "utf-8")
    json.loads(tmp.read_text("utf-8"))  # validate before replacing
    tmp.replace(path)


def dhash(img):
    px = img.convert("L").resize((9, 8)).tobytes()
    return sum(1 << i for i in range(64) if px[i + i // 8] > px[i + i // 8 + 1])


def collect(page, system, category, state, records):
    """Return (record, None) or (None, rejection reason)."""
    info = (page.get("imageinfo") or [{}])[0]
    meta = info.get("extmetadata", {})
    title = page["title"].removeprefix("File:")
    license_name = clean(meta, "LicenseShortName")
    author = clean(meta, "Artist")
    if not license_name:
        return None, "missing license"
    if not FREE.match(license_name) or re.search(r"\b(nc|nd)\b", license_name, re.I):
        return None, f"license not accepted: {license_name}"
    if license_name.lower().startswith("cc by") and not (author or clean(meta, "Attribution")):
        return None, "attribution missing"
    if EXCLUDE.search(title):
        return None, "unrelated or watermarked (title)"
    is_svg = info.get("mime") == "image/svg+xml"
    if not is_svg and max(info.get("width", 0), info.get("height", 0)) < MIN_LONG_SIDE:
        return None, "low resolution"
    url = info.get("thumburl") or info.get("url")
    if not url:
        return None, "no URL"
    response = get(url)
    body = response.content
    if not response.headers.get("Content-Type", "").startswith("image/") or len(body) > MAX_BYTES:
        return None, "not an image or too large"
    try:
        Image.open(io.BytesIO(body)).verify()
        img = Image.open(io.BytesIO(body))
        ext = {"JPEG": "jpg", "PNG": "png", "GIF": "gif", "WEBP": "webp"}[img.format]
        width, height, phash = img.width, img.height, dhash(img)
    except Exception:
        return None, "corrupt or unsupported image"
    if max(width, height) < MIN_LONG_SIDE:
        return None, "low resolution"
    sha = hashlib.sha256(body).hexdigest()
    if sha in state["hashes"]:
        return None, f"duplicate of {state['hashes'][sha]}"

    state["next_id"][system] = number = state["next_id"].get(system, 0) + 1
    image_id = f"{system.upper()}-{number:04d}"
    folder = ASSETS / system / "images"
    folder.mkdir(parents=True, exist_ok=True)
    file = folder / f"{image_id.lower()}.{ext}"
    file.write_bytes(body)
    if file.stat().st_size != len(body):
        return None, "file write failed"
    similar = [i for i, h in state["phashes"].items() if bin(h ^ phash).count("1") <= 3]
    state["hashes"][sha] = image_id
    state["phashes"][image_id] = phash

    view = re.search(r"anterior|posterior|lateral|medial|superior|inferior|cross[ -]section|sagittal|coronal", title, re.I)
    name = Path(title).stem.replace("_", " ")
    return {
        "id": image_id, "system": system, "category": category, "title": name,
        "view": view.group(0).lower() if view else None,
        "image": {
            "url": url, "localPath": "/" + file.relative_to("public").as_posix(),
            "sourcePage": info.get("descriptionurl"), "sourceName": "Wikimedia Commons",
            "author": author, "attribution": clean(meta, "Attribution") or clean(meta, "Credit"),
            "license": license_name, "licenseUrl": clean(meta, "LicenseUrl"),
            "width": width, "height": height, "mimeType": Image.MIME[img.format],
            "originalUrl": info.get("url"), "originalMimeType": info.get("mime"),
            "originalWidth": info.get("width"), "originalHeight": info.get("height"),
            "sha256": sha, "resized": url != info.get("url"),
        },
        "description": clean(meta, "ImageDescription"),
        "originalLabels": None,  # unknown until a person looks
        "annotations": [],       # app overlays only, added after visual checking
        "tags": sorted({system, category, *re.findall(r"[a-z]{4,}", name.lower())}),
        "similarTo": similar,
        "verified": False,       # true only after human review
    }, None


def apply_review(state, records):
    def ids(name):
        p = Path(name)
        return set(p.read_text("utf-8").split()) if p.exists() else set()
    approved, rejected = ids("anatomy-approved.txt"), ids("anatomy-rejected.txt")
    for system, items in records.items():
        for r in list(items):
            file = Path("public" + r["image"]["localPath"])
            if r["id"] in rejected:
                file.unlink(missing_ok=True)
                items.remove(r)
                state["rejected"].append({"title": r["title"], "system": system, "reason": "rejected in review"})
            elif not file.exists():
                items.remove(r)
                state["hashes"].pop(r["image"]["sha256"], None)
                state["seen"].remove(r["image"]["sourcePage"])
                state["offsets"] = {k: v for k, v in state["offsets"].items() if not k.startswith(system + "|")}
            else:
                r["verified"] = r["id"] in approved


def write_outputs(state, records, target):
    everything = [r for items in records.values() for r in items]
    for system in SYSTEMS:
        save(f"{system}.json", records[system])
    save("anatomy-index.json", [{"system": s, "file": f"{s}.json", "count": len(records[s])} for s in SYSTEMS])
    save("image-sources.json", [{"id": r["id"], **{k: r["image"][k] for k in ("sourcePage", "author", "attribution", "license", "licenseUrl")}} for r in everything])
    dupes = [x for x in state["rejected"] if x["reason"].startswith("duplicate")]
    save("duplicate-images.json", {"exact": dupes, "possible": [{"id": r["id"], "similarTo": r["similarTo"]} for r in everything if r["similarTo"]]})
    remaining = {s: max(0, target - len(records[s])) for s in SYSTEMS}
    save("missing-images.json", {"remaining": remaining, "searchExhausted": state["exhausted"], "downloadErrors": state["errors"]})
    save("image-download-report.json", {
        "discovered": len(state["seen"]), "downloaded": len(everything),
        "technicallyValidated": len(everything),
        "humanVerified": sum(r["verified"] for r in everything),
        "rejected": len(state["rejected"]),
        "withVerifiedAnnotations": sum(bool(r["annotations"]) for r in everything),
        "rejectedForMissingLicense": sum(x["reason"] == "missing license" for x in state["rejected"]),
        "remaining": remaining, "rejections": state["rejected"],
    })
    save("collector-state.json", state)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--contact", required=True, help="email or URL; Wikimedia requires it in the User-Agent")
    ap.add_argument("--systems", nargs="+", choices=list(SYSTEMS), default=list(SYSTEMS))
    ap.add_argument("--target", type=int, default=20, help="images per system")
    args = ap.parse_args(argv)
    session.headers["User-Agent"] = f"VibeAnatomyCollector/1.0 ({args.contact})"
    DATA.mkdir(parents=True, exist_ok=True)
    state = load("collector-state.json", {"seen": [], "hashes": {}, "phashes": {}, "next_id": {}, "offsets": {}, "rejected": [], "exhausted": [], "errors": {}})
    records = {s: load(f"{s}.json", []) for s in SYSTEMS}
    apply_review(state, records)
    seen = set(state["seen"])

    for system in args.systems:
        terms = [(c, t) for c, joined in SYSTEMS[system].items() for t in joined.split("|")]
        # round-robin: one batch per term, so categories stay balanced
        progress = True
        while len(records[system]) < args.target and progress:
            progress = False
            for category, term in terms:
                key = f"{system}|{term}"
                offset = state["offsets"].get(key, 0)
                if offset is None or len(records[system]) >= args.target:
                    continue
                try:
                    pages, next_offset = search(term, offset)
                except (requests.RequestException, RuntimeError, ValueError) as e:
                    print(f"search failed for {term}: {e}", file=sys.stderr)
                    continue
                progress = True
                finished = True
                for page in pages:
                    link = (page.get("imageinfo") or [{}])[0].get("descriptionurl")
                    if not link or link in seen:
                        continue
                    if len(records[system]) >= args.target:
                        finished = False
                        break
                    try:
                        record, reason = collect(page, system, category, state, records)
                    except (requests.RequestException, OSError) as e:
                        state["errors"][link] = str(e)  # not marked seen: retried next run
                        finished = False
                        continue
                    seen.add(link)
                    state["seen"].append(link)
                    state["errors"].pop(link, None)
                    if record:
                        records[system].append(record)
                    else:
                        state["rejected"].append({"title": page["title"], "system": system, "reason": reason, "sourcePage": link})
                if finished:
                    state["offsets"][key] = next_offset
                    if next_offset is None:
                        state["exhausted"].append(key)
                write_outputs(state, records, args.target)
                print(f"{system}: {len(records[system])}/{args.target}  ({term})")
    write_outputs(state, records, args.target)


if __name__ == "__main__":
    main()