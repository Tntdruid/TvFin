#!/usr/bin/env python3
"""Put channel pictures (e.g. from a YouTube downloader) into Jellyfin as studio images.

Jellyfin treats a downloaded video's channel as its *studio*. TvFin's "Group: Channel" (and Jellyfin
itself) shows a studio's own image when it has one. This script matches the files in a folder to
Jellyfin's studios by name – "Buy it Fix it.jpg" -> studio "Buy it Fix it" (case, punctuation and
"…" don't matter) – and uploads each picture as the studio's primary image.

Only new or changed pictures are uploaded (it remembers what it sent), so it can run every night.

Usage:
    JELLYFIN_URL=http://192.168.1.10:8096 JELLYFIN_API_KEY=xxxx python3 jellyfin-avatars.py [/srv/ytdl/avatars]

The API key: Jellyfin -> Dashboard -> API Keys -> "+". Needs Python 3.6+, nothing else.
Add --force to upload everything again, --dry-run to only show what would happen.
Files without an exact match are listed with the most similar studio names in Jellyfin. With --fuzzy a clear
best match (at least 85 % alike and clearly better than the next) is used for those files.
"""
import base64
import difflib
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

IMAGE_TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}


def similarity(a, b):
    """0..1 for two normalized names; one containing the other (e.g. 'nerdforge' / 'nerdforgeofficial') counts high."""
    if not a or not b:
        return 0.0
    score = difflib.SequenceMatcher(None, a, b).ratio()
    if min(len(a), len(b)) >= 5 and (a in b or b in a):
        score = max(score, 0.9)
    return score


def closest(key, by_name, n=3, cutoff=0.6):
    """[(score, studio), ...] most similar studios to a normalized file name, best first."""
    scored = [(similarity(key, k), s) for k, s in by_name.items()]
    return sorted([x for x in scored if x[0] >= cutoff], key=lambda x: -x[0])[:n]


def norm(name):
    """'Culverts, Bridges and Ditches…Oh My' -> 'culvertsbridgesandditchesohmy'"""
    name = unicodedata.normalize("NFKC", name).replace("…", "...").lower()
    return re.sub(r"[\W_]+", "", name)


class Jellyfin:
    def __init__(self, url, key):
        self.url = url.rstrip("/")
        self.key = key

    def call(self, method, path, body=None, ctype="application/json"):
        req = urllib.request.Request(self.url + path, data=body, method=method)
        req.add_header("Authorization", 'MediaBrowser Client="TvFin avatars", Device="script", DeviceId="tvfin-avatars", '
                                        'Version="1.0", Token="%s"' % self.key)
        if body is not None:
            req.add_header("Content-Type", ctype)
        with urllib.request.urlopen(req, timeout=60) as res:
            data = res.read()
        return json.loads(data) if data else None

    def studios(self):
        return (self.call("GET", "/Studios?Recursive=true&EnableImageTypes=Primary&Limit=100000") or {}).get("Items", [])

    def set_image(self, item_id, path, ctype):
        # Jellyfin expects the picture base64-encoded in the request body
        with open(path, "rb") as fh:
            body = base64.b64encode(fh.read())
        self.call("POST", "/Items/%s/Images/Primary" % urllib.parse.quote(item_id), body, ctype)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force, dry, fuzzy = "--force" in sys.argv, "--dry-run" in sys.argv, "--fuzzy" in sys.argv
    folder = args[0] if args else os.environ.get("AVATAR_DIR", "/srv/ytdl/avatars")
    url, key = os.environ.get("JELLYFIN_URL"), os.environ.get("JELLYFIN_API_KEY")
    if not url or not key:
        sys.exit("Set JELLYFIN_URL and JELLYFIN_API_KEY (Jellyfin -> Dashboard -> API Keys).")
    state_file = os.path.join(folder, ".jellyfin-avatars.json")
    try:
        with open(state_file, encoding="utf-8") as fh:
            sent = json.load(fh)
    except (OSError, ValueError):
        sent = {}

    jf = Jellyfin(url, key)
    try:
        studios = jf.studios()
    except urllib.error.HTTPError as e:
        sys.exit("Jellyfin said %s – check JELLYFIN_URL and the API key." % e.code)
    except urllib.error.URLError as e:
        sys.exit("Could not reach Jellyfin at %s: %s" % (url, e.reason))
    by_name = {}
    for s in studios:
        by_name.setdefault(norm(s.get("Name", "")), s)

    uploaded, unchanged, unmatched, failed = 0, 0, [], 0
    exact = {norm(os.path.splitext(e)[0]) for e in os.listdir(folder)}   # studios that have their own file
    for entry in sorted(os.listdir(folder)):
        stem, ext = os.path.splitext(entry)
        ctype = IMAGE_TYPES.get(ext.lower())
        path = os.path.join(folder, entry)
        if not ctype or not os.path.isfile(path):
            continue
        studio = by_name.get(norm(stem))
        how = ""
        if not studio:
            near = closest(norm(stem), by_name)
            clear = near and near[0][0] >= 0.85 and (len(near) == 1 or near[0][0] - near[1][0] >= 0.1)
            if fuzzy and clear and norm(near[0][1]["Name"]) not in exact:
                studio, how = near[0][1], " (similar name, %d %%)" % round(near[0][0] * 100)
            else:
                unmatched.append((entry, near))
                continue
        stamp = "%s:%d:%d" % (studio["Id"], os.path.getmtime(path), os.path.getsize(path))
        has_image = bool((studio.get("ImageTags") or {}).get("Primary"))
        if not force and has_image and sent.get(entry) == stamp:
            unchanged += 1
            continue
        if dry:
            print("would upload: %s -> %s%s" % (entry, studio["Name"], how))
            uploaded += 1
            continue
        try:
            jf.set_image(studio["Id"], path, ctype)
            sent[entry] = stamp
            uploaded += 1
            print("uploaded: %s -> %s%s" % (entry, studio["Name"], how))
        except urllib.error.HTTPError as e:
            failed += 1
            print("failed (%s): %s" % (e.code, entry))

    if not dry:
        try:
            with open(state_file, "w", encoding="utf-8") as fh:
                json.dump(sent, fh, indent=1, ensure_ascii=False)
        except OSError as e:
            print("Could not save %s: %s" % (state_file, e))
    print("\n%d uploaded, %d unchanged, %d failed, %d without a matching studio in Jellyfin (of %d studios)"
          % (uploaded, unchanged, failed, len(unmatched), len(studios)))
    if unmatched:
        print("\nWithout a studio of the same name (closest names in Jellyfin):")
        for entry, near in unmatched:
            hint = ", ".join('"%s" %d %%' % (s["Name"], round(sc * 100)) for sc, s in near) or "nothing similar – the channel's videos probably have no studio in Jellyfin"
            print("  %s – %s" % (entry, hint))
        if not fuzzy and any(near and near[0][0] >= 0.85 for _, near in unmatched):
            print("Run again with --fuzzy to use the clear best matches (at least 85 % alike).")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
