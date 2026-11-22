#!/usr/bin/env python3
"""Rebuild Glowjack catalogue: keep 1–108, add cards, costumes, drinks, floppy/print, Vale reel."""
import json, hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path("/workspace/cybercity")
CAT_PATH = ROOT / "ui/public/items/catalogue.json"
ICON_DIR = ROOT / "ui/public/items/icons"
ICON_DIR.mkdir(parents=True, exist_ok=True)

old = json.loads(CAT_PATH.read_text())
kept = {it["id"]: it for it in old["items"] if 1 <= it["id"] <= 108}
# Normalize quest cat field
for it in kept.values():
    if "cat" in it and "category" not in it:
        it["category"] = it.pop("cat")
    it.setdefault("category", "misc")
    it.setdefault("stack", 1 if it.get("unique") else 99)

SLOTS = ["head", "face", "chest", "legs", "back", "hands"]
SLOT_NOUN = {"head": "Helm", "face": "Mask", "chest": "Jacket", "legs": "Greaves", "back": "Cape", "hands": "Gloves"}

COSTUMES = [
    ("Circuit Sage", "wizard", "#7c5cff", "A constellation stitched into cloth. Original neon-mage kit."),
    ("Rainplate Vanguard", "knight", "#8aa4c8", "Plate that remembers every puddle it saluted."),
    ("Alley Shade", "ninja", "#2a2a36", "Soft soles, quieter opinions, no clan but the steam."),
    ("Void Walker", "astronaut", "#dce6ff", "A helmet for weather that forgot to be a planet."),
    ("Tide-Rascal", "pirate", "#c45a3a", "A coat that owes the tide a modest apology."),
    ("Stack Pilot", "mech", "#ffb347", "Cockpit chic. The exo is implied, and slightly late."),
    ("Nightglass", "vampire", "#5b1020", "Evening wear for people who invoice the moon."),
    ("Tin Chorus", "robot", "#b8c0c8", "Joints that hum in four-part harmony."),
    ("Signal Cape", "hero", "#33e0ff", "A cape that arrives slightly before you do."),
    ("Chrome Riff", "rocker", "#ff2bd6", "An 80s that never happened, with better pedals."),
    ("Ember Banner", "samurai", "#e85d04", "A banner-sleeved jacket and a blade that stays sheathed in conversation."),
    ("Dust Line", "cowboy", "#c4a574", "A hat brim wide enough to negotiate with the horizon."),
]

CARD_A = ["Night", "Violet", "Chrome", "Amber", "Ion", "Rain", "Neon", "Glass", "Pulse", "Hex",
          "Signal", "Velvet", "Copper", "Ghost", "Static", "Lotus", "Prism", "Quiet", "Gold", "Circuit"]
CARD_B = ["Transit", "Overpass", "Tide", "Skyline", "Afterimage", "Reverb", "Arcade", "Lantern",
          "Frequency", "Run", "Mirror", "Orchid", "Comet", "Boulevard", "Cassette", "Halo",
          "Throttle", "Harbor", "Sonnet", "Relay"]
# 20*20=400, take 100 unique combos deterministically
card_names = []
for i in range(100):
    a, b = CARD_A[i % 20], CARD_B[(i * 3 + i // 20) % 20]
    name = f"{a} {b}"
    if name in card_names:
        name = f"{a} {b} {i//20 + 1}"
    card_names.append(name)

DRINKS = {
    201: {"name": "The Usual", "flavour": "Ivo pours it as if you ordered it in a year that hasn't asked for you yet. Play-HF only.", "color": "#e8c96a", "stats": {"heal": 5, "charm": 1, "buff": "charm", "secs": 90}},
    202: {"name": "Gilt Palms", "flavour": "The chandelier sits a little closer. Gold that does not quite obey the light.", "color": "#ffcc33", "stats": {"heal": 5, "def": 1, "buff": "def", "secs": 90}},
}

def icon_file(kind, color):
    c = str(color or "888").replace("#", "")
    return f"{kind}_{c}.png"

def ensure_icon(kind, color):
    fn = icon_file(kind, color)
    path = ICON_DIR / fn
    if path.exists():
        return fn
    col = color if str(color).startswith("#") else "#" + str(color).lstrip("#")
    try:
        rgb = tuple(int(col[i:i+2], 16) for i in (1, 3, 5))
    except Exception:
        rgb = (80, 180, 220)
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((4, 4, 60, 60), 10, fill=rgb + (255,), outline=(255, 255, 255, 180), width=2)
    # motif
    if kind in ("card", "holo"):
        d.polygon([(32, 10), (50, 32), (32, 54), (14, 32)], outline=(255, 255, 255, 230), width=2)
    elif kind in ("floppy", "reel", "disk"):
        d.rectangle((16, 16, 48, 48), fill=(20, 20, 28, 255), outline=(255, 255, 255, 200))
        d.rectangle((20, 16, 44, 24), fill=(200, 200, 210, 255))
    elif kind == "drink":
        d.polygon([(24, 14), (40, 14), (36, 48), (28, 48)], fill=(255, 255, 255, 200))
    elif kind in ("helm", "hat", "hood"):
        d.ellipse((14, 16, 50, 44), fill=(255, 255, 255, 200))
    elif kind == "print":
        d.rectangle((18, 14, 46, 50), outline=(255, 255, 255, 230), width=2)
        for y in range(22, 46, 6):
            d.line((22, y, 42, y), fill=(255, 255, 255, 180), width=1)
    else:
        d.ellipse((20, 20, 44, 44), fill=(255, 255, 255, 160))
    im.save(path, "PNG")
    return fn

def item(id, name, category, rarity, flavour, color="#888", icon="gear", unique=False, stack=None, stats=None, tags=None, slot=None, set_id=None):
    st = 1 if unique else (stack if stack is not None else (99 if category in ("consumable", "material") else 1 if slot else 99))
    if slot:
        st = 1
    rec = {
        "id": id,
        "name": name,
        "category": category,
        "rarity": rarity,
        "unique": unique,
        "flavour": flavour,
        "stats": stats or {},
        "icon": icon,
        "color": color,
        "tags": tags or [category],
        "stack": st,
        "icon_file": ensure_icon(icon, color),
    }
    if slot:
        rec["slot"] = slot
    if set_id:
        rec["set"] = set_id
    return rec

items = {}
items.update(kept)

# Hotel drinks
for i, spec in DRINKS.items():
    items[i] = item(i, spec["name"], "consumable", "uncommon", spec["flavour"], spec["color"], "drink", False, 99, spec["stats"], ["drink", "consumable", "vale"])

# The Unlisted Reel
items[698] = item(698, "The Unlisted Reel", "collectible", "rare",
    "A pale floppy, warm at the edges. The label is blank, then gold, then blank again. Playing it is a kind of weather. One of a kind — not a copy, not an export.",
    "#e8c96a", "floppy", True, 1, {"luck": 1}, ["disk", "vale", "unique"])

# 100 holo cards 700-799
rar_cycle = ["uncommon"] * 60 + ["rare"] * 30 + ["epic"] * 10
for i in range(100):
    did = 700 + i
    nm = f"{card_names[i]} — Holo Card"
    rar = rar_cycle[i]
    col = ["#33e0ff", "#ff2bd6", "#ffcc33", "#7c5cff", "#3de"][i % 5]
    items[did] = item(did, nm, "card", rar,
        f"A retrowave holo-card that shimmers when you tilt it. Original print, no licensed faces. Series mark {i+1:03d}/100.",
        col, "card", False, 99, {"charm": 1 if rar == "uncommon" else 2}, ["card", "collectible", "holo"])

# 12 costume sets × 6 slots = 72, ids 800-871
costume_sets = []
sid = 800
for name, kind, color, blurb in COSTUMES:
    ids = []
    set_key = name.lower().replace(" ", "-")
    for slot in SLOTS:
        noun = {"head": "Hood" if kind in ("wizard", "ninja") else "Helm" if kind in ("knight", "samurai", "mech") else "Hat" if kind in ("cowboy", "pirate", "rocker") else "Crown" if kind == "hero" else "Helm",
                "face": "Visor" if kind in ("astronaut", "mech", "robot") else "Mask" if kind in ("ninja", "vampire") else "Shades" if kind in ("rocker", "hero") else "Veil",
                "chest": "Robe" if kind == "wizard" else "Cuirass" if kind in ("knight", "samurai") else "Jacket",
                "legs": "Hakama" if kind == "samurai" else "Chaps" if kind == "cowboy" else "Greaves" if kind in ("knight", "mech") else "Trousers",
                "back": "Cape" if kind in ("hero", "vampire", "wizard") else "Pack" if kind in ("astronaut", "mech") else "Sash",
                "hands": "Gauntlets" if kind in ("knight", "mech", "samurai") else "Gloves",
                }[slot]
        # more original nouns for a few
        if kind == "astronaut" and slot == "head":
            noun = "Bubble Helm"
        if kind == "robot" and slot == "head":
            noun = "Tin Dome"
        pid = sid
        sid += 1
        ids.append(pid)
        items[pid] = item(pid, f"{name} {noun}", "costume", "rare" if slot in ("chest", "back") else "uncommon",
            f"{blurb} Slot: {slot}. Mix and match, or wear the set.",
            color, slot if slot != "legs" else "greaves", False, 1,
            {"def": 1 if slot in ("chest", "legs") else 0, "charm": 1 if slot in ("back", "head") else 0},
            ["costume", "apparel", "wearable", kind], slot=slot, set_id=set_key)
    costume_sets.append({
        "id": set_key, "name": name,
        "item_ids": ids,
        "bonuses": [
            {"count": 3, "stats": {"def": 1, "charm": 1}, "text": f"3 pieces of {name}: the silhouette starts to argue for itself."},
            {"count": 6, "stats": {"def": 3, "charm": 2, "luck": 1}, "text": f"Full {name}: you could walk into a rumour and be believed."},
        ],
    })

# Special 999 / 1000
items[999] = item(999, "Chiptune Floppy", "collectible", "rare",
    "A one-of-a-kind in-game disk ejected by a Music Deck. There is no file to export. Only the current owner can play it on a boombox or jukebox. After a trade or sale, the previous owner keeps nothing.",
    "#33e0ff", "floppy", True, 1, {}, ["disk", "song", "unique", "studio"])
items[1000] = item(1000, "Studio Print", "collectible", "rare",
    "A unique pixel-studio print, minted once. Tradable and sellable; the previous owner does not keep a copy after it changes hands.",
    "#ff2bd6", "print", True, 1, {"charm": 1}, ["pixel", "art", "unique", "studio"])

# Fill remaining IDs 109-1000 except reserved
reserved = set(items.keys())
FILL_ICONS = ["jacket", "gloves", "goggles", "boots", "tool", "vial", "tin", "gem", "key", "chip", "coil", "lamp"]
FILL_COLS = ["#8a7a5a", "#3de", "#33e0ff", "#ff2bd6", "#ffcc33", "#7c5cff", "#c45a3a", "#8aa4c8"]
FILL_CATS = ["apparel", "apparel", "tool", "consumable", "material", "collectible", "weapon"]
adj = ["Rusted", "Ion-Stitched", "Rain-Slick", "Quiet", "Amber", "Hexed", "Second-Hand", "Signal-Worn", "Puddle", "Lantern"]
nouns = {
    "apparel": ["Jacket", "Gloves", "Goggles", "Boots", "Cap", "Sash"],
    "tool": ["Spanner", "Probe", "Multimeter", "Crowbar", "Patch Kit"],
    "consumable": ["Vial", "Ration Tin", "Fizz Tab", "Balm"],
    "material": ["Coil", "Scrap Plate", "Fibre Spool", "Chip Offcut"],
    "collectible": ["Badge", "Postcard", "Token", "Sticker"],
    "weapon": ["Baton", "Spark Knife", "Pipe", "Stun Stylus"],
}
APPAREL_SLOTS = ["chest", "hands", "face", "legs", "head", "back"]

n = 0
for did in range(109, 1001):
    if did in reserved:
        continue
    cat = FILL_CATS[n % len(FILL_CATS)]
    rar = ["common", "common", "uncommon", "common", "rare"][n % 5]
    col = FILL_COLS[n % len(FILL_COLS)]
    nm_a, pool = adj[n % len(adj)], nouns[cat]
    nm = f"{nm_a} {pool[n % len(pool)]}"
    # keep names unique-ish
    if any(it["name"] == nm for it in items.values()):
        nm = f"{nm} {did}"
    slot = APPAREL_SLOTS[n % len(APPAREL_SLOTS)] if cat == "apparel" else None
    icon = "jacket" if cat == "apparel" else "vial" if cat == "consumable" else "tool" if cat == "tool" else "gem" if cat == "collectible" else "tin"
    flavour = "City-made, slightly sarcastic, and not a licensed souvenir. " + ("Wear it anytime — the base look stays underneath." if slot else "It will stack until the pack starts complaining.")
    stats = {"def": 1} if slot in ("chest", "legs") else {"hack": 1} if cat == "tool" else {"heal": 4} if cat == "consumable" else {}
    uniq = rar == "rare" and cat == "collectible"
    items[did] = item(did, nm, cat, rar, flavour, col, icon, uniq, 1 if uniq or slot else 99, stats,
                      [cat] + (["wearable", "apparel"] if slot else []), slot=slot)
    n += 1

assert len(items) == 1000, len(items)
assert set(items) == set(range(1, 1001)), "id holes " + str(sorted(set(range(1,1001))-set(items))[:10])

# Loot tables: keep old where ids still valid, add new
tables = dict(old.get("loot_tables") or {})
def rows(*pairs):
    return [{"id": i, "w": w} for i, w in pairs]

# sprinkle cards & costumes into crates
def add_rows(name, extra):
    base = list(tables.get(name) or [])
    # drop invalid ids
    base = [r for r in base if r.get("id") in items]
    tables[name] = base + extra

add_rows("crate", rows((698, 2), (700, 3), (710, 2), (720, 2), (800, 1), (806, 1), (201, 2)))
add_rows("dumpster", rows((109, 4), (201, 1)))
add_rows("treasure", rows((698, 6), (750, 4), (812, 2), (840, 2)))
tables["cards"] = [{"id": 700 + i, "w": 3 if i < 60 else 2 if i < 90 else 1} for i in range(100)]
tables["costumes"] = [{"id": 800 + i, "w": 1} for i in range(72)]
tables["vale_reel"] = [{"id": 698, "w": 1}]

sets = list(old.get("sets") or [])
# keep existing sets whose items still exist
sets = [s for s in sets if all(i in items for i in s.get("item_ids", []))]
sets.extend(costume_sets)

from collections import Counter
counts = Counter(it["category"] for it in items.values())

out = {
    "version": 3,
    "disclaimer": "Glowjack items are fictional in-game objects. HoloFuel (HF) in this game is play currency only, recorded on this game's Holochain DHT, and has no connection to real HoloFuel, HOT, Unyt, wallets, or real-money transactions.",
    "rarities": old.get("rarities") or ["common", "uncommon", "rare", "epic", "legendary"],
    "counts": dict(counts),
    "items": [items[i] for i in range(1, 1001)],
    "loot_tables": tables,
    "sets": sets,
}
CAT_PATH.write_text(json.dumps(out, indent=2))
print("wrote", CAT_PATH, "items", len(out["items"]), "sets", len(sets), "icons", len(list(ICON_DIR.glob('*.png'))))
print("counts", dict(counts))
print("999", items[999]["name"], "1000", items[1000]["name"], "698", items[698]["name"])
