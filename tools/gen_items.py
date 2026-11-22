#!/usr/bin/env python3
"""Generate Glowjack's original ~1000-item catalogue + loot tables + tinted icons.

All names and flavour are original. Any resemblance to classic game loot is
playful homage only: no trademarked item names, characters, or copied lore.
HoloFuel (HF) is in-game play currency and is not an item in this catalogue.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
import numpy as np

ROOT = Path("/workspace/cybercity")
OUT_JSON = ROOT / "ui/public/items/catalogue.json"
ICON_DIR = ROOT / "ui/public/items/icons"
ASSET = ROOT / "ui/public/assets"
ICON_DIR.mkdir(parents=True, exist_ok=True)

# id, name, category, rarity, unique, flavour, stats, icon base, color, tags, homage (internal, not shown if too on-the-nose)
# rarity: common, uncommon, rare, epic, ultra-rare

HANDCRAFTED = [
    # --- Limited / collectible hats & crowns ---
    dict(id=1, name="Paper Party Crown", cat="apparel", rarity="rare", unique=True,
         flavour="Folded from a napkin that once wiped down the Holo-Bar. It rustles when you nod, which is often.",
         stats={"charm": 2, "dignity": -1}, icon="hat", color="#f2d36b", tags=["party", "limited", "collectible"]),
    dict(id=2, name="Cyan Cone Party Hat", cat="apparel", rarity="epic", unique=True,
         flavour="A modest cone of joy. Scholars agree it confers no power except the courage to dance badly.",
         stats={"charm": 3}, icon="conehat", color="#33e0ff", tags=["party", "limited", "collectible"]),
    dict(id=3, name="Magenta Cone Party Hat", cat="apparel", rarity="epic", unique=True,
         flavour="Same cone, louder opinions. The rubber band has survived three owners and a small fire.",
         stats={"charm": 3, "luck": 1}, icon="conehat", color="#ff2bd6", tags=["party", "limited", "collectible"]),
    dict(id=4, name="Gilded Cone Party Hat", cat="apparel", rarity="ultra-rare", unique=True,
         flavour="Rumor says only a handful were ever stamped. The foil is probably just snack wrapper. Probably.",
         stats={"charm": 5, "luck": 2}, icon="conehat", color="#ffcc33", tags=["party", "limited", "collectible"]),
    dict(id=5, name="Rain-Slick Topper", cat="apparel", rarity="rare", unique=True,
         flavour="A tall hat that apologises to puddles as you walk. Fashionable, if you are a lamp-post.",
         stats={"def": 1, "charm": 2}, icon="hat", color="#3a3a55", tags=["apparel", "collectible"]),
    dict(id=6, name="Hex-Knit Beanie", cat="apparel", rarity="uncommon", unique=False,
         flavour="Warm. Slightly electric. Occasionally picks up a neighbour's radio.",
         stats={"def": 1}, icon="beanie", color="#6cf", tags=["apparel"]),
    # --- Weapons / tools, original homage-style ---
    dict(id=7, name="Cursed Pixel Sword", cat="weapon", rarity="epic", unique=True,
         flavour="Each swing makes a tiny square noise. It is not legally a sword in three districts, which only makes it cooler.",
         stats={"atk": 7, "luck": -1}, icon="sword", color="#c0f", tags=["weapon", "collectible"]),
    dict(id=8, name="Practice Wooden Blade", cat="weapon", rarity="common", unique=False,
         flavour="Splinters included at no extra charge. A hero's first mistake, lovingly sanded.",
         stats={"atk": 2}, icon="sword", color="#c48a4a", tags=["weapon"]),
    dict(id=9, name="Slightly Used Health Bun", cat="consumable", rarity="common", unique=False,
         flavour="Still faintly warm. A note on the bag reads: 'eat me maybe'. You decide that is not a legal opinion.",
         stats={"heal": 8}, icon="bun", color="#e8c080", tags=["food", "consumable"]),
    dict(id=10, name="Moonlight Greatspoon", cat="weapon", rarity="rare", unique=True,
         flavour="Too large for soup, too proud for cereal. It hums in the key of late-night leftovers.",
         stats={"atk": 5, "charm": 1}, icon="spoon", color="#cde", tags=["weapon", "collectible"]),
    dict(id=11, name="Blocky Mining Wedge", cat="tool", rarity="uncommon", unique=False,
         flavour="A squat little wedge that believes every wall is secretly a staircase.",
         stats={"atk": 3, "scavenge": 1}, icon="wedge", color="#7a8", tags=["tool"]),
    dict(id=12, name="Green Pipe Spanner", cat="tool", rarity="uncommon", unique=False,
         flavour="Fits pipes, loose bolts, and arguments about plumbing. Does not lead to another kingdom. We checked.",
         stats={"craft": 2}, icon="wrench", color="#3c8", tags=["tool"]),
    dict(id=13, name="Barrel-Roll Jacket", cat="apparel", rarity="rare", unique=True,
         flavour="The collar insists you are doing fine. The pockets disagree, but they are only pockets.",
         stats={"def": 3, "speed": 1}, icon="jacket", color="#3a6cad", tags=["apparel"]),
    dict(id=14, name="Three-Triangle Bookmark", cat="collectible", rarity="rare", unique=True,
         flavour="A brass bookmark in a three-piece geometry. Good for holding a page. Less good for holding a kingdom.",
         stats={"charm": 1, "hack": 1}, icon="badge", color="#ffcc33", tags=["collectible"]),
    dict(id=15, name="Pocket Creature Capsule (Empty)", cat="collectible", rarity="uncommon", unique=False,
         flavour="A two-tone capsule. Whatever was in it has unionised and left. You may now store buttons.",
         stats={"luck": 1}, icon="capsule", color="#e66", tags=["collectible"]),
    dict(id=16, name="Red-Ringed Running Soles", cat="apparel", rarity="rare", unique=True,
         flavour="They want to go fast. The pavement has filed a complaint. Soft homage to every dash you ever tried.",
         stats={"speed": 3}, icon="boots", color="#e33", tags=["apparel"]),
    dict(id=17, name="Save-Point Lantern", cat="tool", rarity="epic", unique=True,
         flavour="Sitting near it feels like the universe agreed to remember you. It does not actually save. Legal asked us to add that.",
         stats={"luck": 3}, icon="lantern", color="#fe8", tags=["tool", "collectible"]),
    dict(id=18, name="Mystery Question Block", cat="container", rarity="rare", unique=False,
         flavour="A stamped crate with a big '?'. Tradition says you hit it from underneath. Physics says please don't.",
         stats={}, icon="block", color="#f6c43c", tags=["container"]),
    dict(id=19, name="Bounty-Star Sticker", cat="collectible", rarity="uncommon", unique=False,
         flavour="Peel-and-stick courage. Five of them do not make you a sheriff, but they make you a mood.",
         stats={"charm": 1}, icon="star", color="#fd5", tags=["collectible"]),
    dict(id=20, name="Gravity-Defiant Capelet", cat="apparel", rarity="epic", unique=True,
         flavour="It billows in rooms with no wind. You will walk into a doorway at least once. Worth it.",
         stats={"def": 2, "charm": 3}, icon="cape", color="#226", tags=["apparel", "collectible"]),
    dict(id=21, name="Chiptune Ocarina (Out of Tune)", cat="tool", rarity="rare", unique=True,
         flavour="Play it in the rain and the jukebox gets jealous. Authentic folk melodies not included.",
         stats={"charm": 2}, icon="flute", color="#cda56a", tags=["tool", "collectible"]),
    dict(id=22, name="A Bottle Marked 'Drink Me-ish'", cat="consumable", rarity="uncommon", unique=False,
         flavour="You do not shrink. You do feel slightly more polite to furniture.",
         stats={"heal": 12, "hack": 1}, icon="vial", color="#9e7", tags=["consumable"]),
    dict(id=23, name="Cardboard Box Fort Kit", cat="tool", rarity="uncommon", unique=False,
         flavour="Stealth rating increases if nobody looks at you. Officially a storage solution.",
         stats={"def": 1}, icon="box", color="#c9a06a", tags=["tool"]),
    dict(id=24, name="Poly-Clockwork Heart", cat="implant", rarity="ultra-rare", unique=True,
         flavour="Ticks in 5/4. Surgeons hate it. Poets request copies. Not a licensed anything, just a very earnest gadget.",
         stats={"hp": 10, "charm": 2}, icon="implant", color="#f46", tags=["implant", "collectible"]),
    dict(id=25, name="Silent Cartographer's Mug", cat="collectible", rarity="rare", unique=True,
         flavour="Has a ring-stain shaped like a coastline you almost recognise.",
         stats={"hack": 1}, icon="mug", color="#89a", tags=["collectible"]),
    dict(id=26, name="Kernel Panic Pepper Sauce", cat="consumable", rarity="uncommon", unique=False,
         flavour="Restarts your mouth. Side effects include telling the truth to vending machines.",
         stats={"atk": 2, "heal": -2}, icon="vial", color="#d40", tags=["consumable"]),
    dict(id=27, name="Duck-Approved Badge", cat="collectible", rarity="epic", unique=True,
         flavour="Awarded to those who found a certain hidden fowl. The duck did not officially approve this wording.",
         stats={"luck": 3, "charm": 2}, icon="badge", color="#ffcc33", tags=["quest", "collectible", "limited"]),
    dict(id=28, name="Master Circuit Key", cat="quest", rarity="ultra-rare", unique=True,
         flavour="The last piece of the district's little treasure hunt. It opens a door that is mostly a feeling.",
         stats={"luck": 4}, icon="key", color="#ffcc33", tags=["quest", "collectible", "limited"]),
    dict(id=29, name="Feather of Questionable Authority", cat="collectible", rarity="rare", unique=True,
         flavour="From Crouton, probably. Waving it at traffic does nothing, which is itself a kind of power.",
         stats={"charm": 2}, icon="feather", color="#fc6", tags=["quest", "collectible"]),
    dict(id=30, name="Joystick of Mild Destiny", cat="tool", rarity="rare", unique=True,
         flavour="Reed's missing stick. The tip is worn from a thousand almost-wins.",
         stats={"luck": 2}, icon="stick", color="#e23", tags=["quest", "tool"]),
    dict(id=31, name="The Shaker That Knew Too Much", cat="quest", rarity="uncommon", unique=True,
         flavour="Pix's favourite shaker. If you listen closely it rattles the names of failed cocktails.",
         stats={}, icon="shaker", color="#ccc", tags=["quest"]),
    dict(id=32, name="Soul Coupon (Expired-Looking)", cat="quest", rarity="uncommon", unique=True,
         flavour="A vending machine's idea of a contract. Still valid if you don't make eye contact.",
         stats={}, icon="ticket", color="#f8e", tags=["quest"]),
    dict(id=33, name="Found Verse: Wet Pavement", cat="quest", rarity="common", unique=True,
         flavour="A napkin poem. The rhyme for 'orange' is bravely attempted and immediately abandoned.",
         stats={}, icon="paper", color="#eee", tags=["quest"]),
    dict(id=34, name="Found Verse: Neon Mercy", cat="quest", rarity="common", unique=True,
         flavour="Graffiti couplet from the alley. It slaps, in a municipal way.",
         stats={}, icon="paper", color="#faf", tags=["quest"]),
    dict(id=35, name="Found Verse: Shoelace Elegy", cat="quest", rarity="common", unique=True,
         flavour="Bosker swears he didn't write this. The handwriting is extremely Bosker.",
         stats={}, icon="paper", color="#cef", tags=["quest"]),
    dict(id=36, name="Dishwasher Novella, Ch. 1", cat="quest", rarity="common", unique=True,
         flavour="Bowl meets Rinse under a dripping tap. The tension is mostly limescale.",
         stats={}, icon="paper", color="#9df", tags=["quest"]),
    dict(id=37, name="Dishwasher Novella, Ch. 2", cat="quest", rarity="common", unique=True,
         flavour="A soap opera. Literally. There is a subplot about a missing teaspoon.",
         stats={}, icon="paper", color="#9df", tags=["quest"]),
    dict(id=38, name="Dishwasher Novella, Ch. 3", cat="quest", rarity="uncommon", unique=True,
         flavour="The thrilling conclusion: they cycle on 'pots'. You will need a moment.",
         stats={}, icon="paper", color="#9df", tags=["quest"]),
    dict(id=39, name="Ion Fizz", cat="consumable", rarity="common", unique=False,
         flavour="Tastes like a lightning bug signed a waiver. Hacking feels slightly less impossible for a minute.",
         stats={"hack": 2, "heal": 4, "buff": "hack", "secs": 60}, icon="drink", color="#33e0ff", tags=["drink", "consumable"]),
    dict(id=40, name="Neon Sour", cat="consumable", rarity="common", unique=False,
         flavour="Pink, proud, and a little rude. Street-fighting footwork gets a spark.",
         stats={"atk": 2, "heal": 4, "buff": "atk", "secs": 60}, icon="drink", color="#ff2bd6", tags=["drink", "consumable"]),
    dict(id=41, name="Static Amber", cat="consumable", rarity="common", unique=False,
         flavour="Warm as a lamp left on. You walk like you paid the electricity bill.",
         stats={"def": 2, "heal": 4, "buff": "def", "secs": 60}, icon="drink", color="#ffcc33", tags=["drink", "consumable"]),
    dict(id=42, name="Bundle of Street Scrap", cat="material", rarity="common", unique=False,
         flavour="Wires, screws, a button that claims to be 'important'. Crafting fodder.",
         stats={"craft": 1}, icon="scrap", color="#8a8", tags=["material"]),
    dict(id=43, name="Shade Implant (Bootleg)", cat="implant", rarity="rare", unique=True,
         flavour="Dims harsh neon by 12%. Also dims your patience for unsolicited advice.",
         stats={"def": 3, "hack": 1}, icon="implant", color="#86f", tags=["implant"]),
    dict(id=44, name="Key Fragment Alpha", cat="quest", rarity="rare", unique=True,
         flavour="A cyan shard that wants to be part of something. It vibrates near riddles.",
         stats={}, icon="key", color="#33e0ff", tags=["quest", "key"]),
    dict(id=45, name="Key Fragment Beta", cat="quest", rarity="rare", unique=True,
         flavour="Magenta, dramatic, refuses to sit next to Alpha in your bag without a chaperone.",
         stats={}, icon="key", color="#ff2bd6", tags=["quest", "key"]),
    dict(id=46, name="Key Fragment Gamma", cat="quest", rarity="rare", unique=True,
         flavour="Amber and smug. The third note in a chord the city forgot how to play.",
         stats={}, icon="key", color="#ffcc33", tags=["quest", "key"]),
]

# --- Original parody-style collectible sets (no trademarks, logos, or copied designs) ---
# Names are nods to genres, not to any one licensed property.
SET_ITEMS = [
    # The Seven Hyper Gems
    dict(id=47, name="Hyper Gem: Cyan Pulse", cat="collectible", rarity="epic", unique=True,
         flavour="It hums in a key only runners hear. Collect all seven and the pavement feels slightly more optional.",
         stats={"speed": 1}, icon="star", color="#33e0ff", tags=["collectible", "set:hyper_gems", "limited"]),
    dict(id=48, name="Hyper Gem: Magenta Rush", cat="collectible", rarity="epic", unique=True,
         flavour="Looks late for an appointment with the horizon. Holds still if you ask nicely.",
         stats={"speed": 1}, icon="star", color="#ff2bd6", tags=["collectible", "set:hyper_gems", "limited"]),
    dict(id=49, name="Hyper Gem: Amber Drift", cat="collectible", rarity="epic", unique=True,
         flavour="Warm as a mid-run sunset. Improves your posture and your excuses.",
         stats={"luck": 1}, icon="star", color="#ffcc33", tags=["collectible", "set:hyper_gems", "limited"]),
    dict(id=50, name="Hyper Gem: Violet Loop", cat="collectible", rarity="epic", unique=True,
         flavour="Prefers circles. Will accept a very committed oval.",
         stats={"luck": 1}, icon="star", color="#a855f7", tags=["collectible", "set:hyper_gems", "limited"]),
    dict(id=51, name="Hyper Gem: Jade Coast", cat="collectible", rarity="epic", unique=True,
         flavour="Smells faintly of salt and extra lives you have not earned.",
         stats={"def": 1}, icon="star", color="#22c55e", tags=["collectible", "set:hyper_gems", "limited"]),
    dict(id=52, name="Hyper Gem: Crimson Boost", cat="collectible", rarity="epic", unique=True,
         flavour="Wants to go faster than the sentence you're reading. Negotiable.",
         stats={"atk": 1}, icon="star", color="#ef4444", tags=["collectible", "set:hyper_gems", "limited"]),
    dict(id=53, name="Hyper Gem: White-Hot Stillness", cat="collectible", rarity="ultra-rare", unique=True,
         flavour="The quiet one. When it lights, the others stop arguing. Usually.",
         stats={"charm": 2}, icon="star", color="#f8fafc", tags=["collectible", "set:hyper_gems", "limited"]),
    # Green power-armour set (sci-fi soldier nod)
    dict(id=54, name="Spartan-ish Visor", cat="apparel", rarity="epic", unique=True,
         flavour="A gold-green visor with serious opinions about head protection. Not issued by any army that can afford a lawyer.",
         stats={"def": 3, "hack": 1}, icon="visor", color="#c4b44a", tags=["apparel", "set:olive_power", "collectible"]),
    dict(id=55, name="Olive Power Helm", cat="apparel", rarity="rare", unique=True,
         flavour="Closes with a heroic hiss. The hiss is a sound file from a very confident radiator.",
         stats={"def": 3}, icon="beanie", color="#4b6b3a", tags=["apparel", "set:olive_power"]),
    dict(id=56, name="Orbit-Plate Cuirass", cat="apparel", rarity="epic", unique=True,
         flavour="Chest armour in municipal olive. It believes in you, which is almost a shield.",
         stats={"def": 4, "hp": 4}, icon="jacket", color="#3f6b32", tags=["apparel", "set:olive_power"]),
    dict(id=57, name="Sage Power Greaves", cat="apparel", rarity="rare", unique=True,
         flavour="Boots that stomp like a soundtrack cue. Soft floors have filed a petition.",
         stats={"def": 2, "speed": 1}, icon="boots", color="#4f7a3c", tags=["apparel", "set:olive_power"]),
    dict(id=58, name="Gate-Crasher Gauntlets", cat="apparel", rarity="rare", unique=True,
         flavour="Fists first, paperwork later. The knuckles are mostly polite.",
         stats={"atk": 3, "def": 1}, icon="gloves", color="#5a7d40", tags=["apparel", "set:olive_power"]),
    dict(id=59, name="Municipal Olive Pauldron", cat="apparel", rarity="uncommon", unique=True,
         flavour="One shoulder, unnecessarily dramatic. The other shoulder is jealous.",
         stats={"def": 2}, icon="cape", color="#6a8a4a", tags=["apparel", "set:olive_power"]),
    # Voxel / cube toolkit
    dict(id=60, name="Cube Pickaxe", cat="tool", rarity="uncommon", unique=False,
         flavour="Every swing sounds like a tidy click. Excellent at turning scenery into inventory.",
         stats={"scavenge": 3, "atk": 2}, icon="wedge", color="#8aa", tags=["tool", "set:cube_kit"]),
    dict(id=61, name="Dirt Brick", cat="material", rarity="common", unique=False,
         flavour="A proud cube of soil. Stacks beautifully. Conversations, less so.",
         stats={"craft": 1}, icon="block", color="#7a5a32", tags=["material", "set:cube_kit"]),
    dict(id=62, name="Blocky Torch", cat="tool", rarity="common", unique=False,
         flavour="Light in a cube. Monsters of low polygon count allegedly dislike it.",
         stats={"hack": 1}, icon="lantern", color="#f6c43c", tags=["tool", "set:cube_kit"]),
    dict(id=63, name="Craft-Grid Bench", cat="tool", rarity="uncommon", unique=True,
         flavour="A two-by-two idea that wants to be a two-by-three. You can almost taste the extra square.",
         stats={"craft": 3}, icon="block", color="#c9a06a", tags=["tool", "set:cube_kit"]),
    dict(id=64, name="Wooden Cube Axe", cat="tool", rarity="common", unique=False,
         flavour="Chops with the confidence of a tutorial. The first tree always drops a lecture.",
         stats={"atk": 2, "scavenge": 1}, icon="wedge", color="#c48a4a", tags=["tool", "set:cube_kit"]),
    dict(id=65, name="Very Official Gravel Pile", cat="material", rarity="common", unique=False,
         flavour="Certified loose. Comes with a rumour that a cave is listening.",
         stats={"craft": 1}, icon="scrap", color="#9a9a9a", tags=["material", "set:cube_kit"]),
    dict(id=66, name="Bucket of Sky (Creative)", cat="tool", rarity="rare", unique=True,
         flavour="Contains a quietly infinite puddle. Do not ask where the rest of the sky went.",
         stats={"luck": 2, "craft": 1}, icon="box", color="#62b0ff", tags=["tool", "set:cube_kit", "collectible"]),
    # Plumber-ish picnic
    dict(id=67, name="Suspicious Red Mushroom", cat="consumable", rarity="uncommon", unique=False,
         flavour="You feel taller in spirit, not in paperwork. Side effects include humming a theme you can't place.",
         stats={"hp": 4, "heal": 10}, icon="bun", color="#e23", tags=["consumable", "food", "set:pipe_picnic"]),
    dict(id=68, name="Suspicious Green Mushroom", cat="consumable", rarity="uncommon", unique=False,
         flavour="Tastes like a second chance. The first chance remains disappointed.",
         stats={"heal": 16, "luck": 1}, icon="bun", color="#3c8", tags=["consumable", "food", "set:pipe_picnic"]),
    dict(id=69, name="Pipe-Green Overalls", cat="apparel", rarity="rare", unique=True,
         flavour="One piece, many pockets, zero explanations about the pipes.",
         stats={"def": 2, "charm": 2}, icon="jacket", color="#2f8f3a", tags=["apparel", "set:pipe_picnic"]),
    dict(id=70, name="Flame-Bud Flower", cat="consumable", rarity="rare", unique=False,
         flavour="A blossom that wants to be thrown. We do not recommend throwing it at furniture.",
         stats={"atk": 3, "buff": "atk", "secs": 45}, icon="feather", color="#f60", tags=["consumable", "set:pipe_picnic"]),
    dict(id=71, name="Star-Speck Cap", cat="apparel", rarity="uncommon", unique=True,
         flavour="A brim with a cheerful disc on the front. The disc is not a letter. Legal is very clear on this.",
         stats={"charm": 2, "def": 1}, icon="hat", color="#e33", tags=["apparel", "set:pipe_picnic"]),
    dict(id=72, name="Bounce Shell (Dented)", cat="tool", rarity="uncommon", unique=False,
         flavour="Kicks farther than your dignity. Comes pre-dented by optimism.",
         stats={"atk": 2, "speed": 1}, icon="capsule", color="#3a7", tags=["tool", "set:pipe_picnic"]),
    # Triangle reliquary
    dict(id=73, name="Relic of the Upward Triangle", cat="collectible", rarity="rare", unique=True,
         flavour="Points at courage, or the ceiling. Context matters.",
         stats={"atk": 2}, icon="badge", color="#ffcc33", tags=["collectible", "set:tri_relics"]),
    dict(id=74, name="Relic of the Leftward Triangle", cat="collectible", rarity="rare", unique=True,
         flavour="A shard of something wise enough not to explain itself.",
         stats={"hack": 2}, icon="badge", color="#5ad", tags=["collectible", "set:tri_relics"]),
    dict(id=75, name="Relic of the Rightward Triangle", cat="collectible", rarity="rare", unique=True,
         flavour="Heavy in the palm, like a promise you almost remember.",
         stats={"def": 2}, icon="badge", color="#d44", tags=["collectible", "set:tri_relics"]),
    # Retro arsenal
    dict(id=76, name="Retro Blaster", cat="weapon", rarity="uncommon", unique=False,
         flavour="Fires polite rectangles of light. The rectangles have been decommissioned in two districts.",
         stats={"atk": 4}, icon="baton", color="#6cf", tags=["weapon", "set:retro_armoury"]),
    dict(id=77, name="Charge-Shot Pistol", cat="weapon", rarity="rare", unique=True,
         flavour="Holds its breath, then expels a thesis. Excellent against mid-bosses and bad arguments.",
         stats={"atk": 5, "hack": 1}, icon="baton", color="#5af", tags=["weapon", "set:retro_armoury"]),
    dict(id=78, name="Pixel Plasma Pistol", cat="weapon", rarity="rare", unique=True,
         flavour="A sci-fi sidearm with a green glow and a very official click. No covenant was signed.",
         stats={"atk": 5, "speed": 1}, icon="baton", color="#7e7", tags=["weapon", "set:retro_armoury"]),
    dict(id=79, name="Spread-Shot Pea Blaster", cat="weapon", rarity="uncommon", unique=False,
         flavour="Shoots a fan of hopeful peas. The peas are metaphorical. The hope is not.",
         stats={"atk": 3, "luck": 1}, icon="baton", color="#8c4", tags=["weapon", "set:retro_armoury"]),
    dict(id=80, name="Classic Arcade Rail", cat="weapon", rarity="epic", unique=True,
         flavour="A long beam you charge by standing still and believing in geometry.",
         stats={"atk": 7}, icon="baton", color="#f6c43c", tags=["weapon", "set:retro_armoury", "collectible"]),
    # Extra genre nods (standalone or loose sets)
    dict(id=81, name="Four-Block Puzzle Tile", cat="collectible", rarity="uncommon", unique=False,
         flavour="It only wants to clear a line. You may use it as a coaster until then.",
         stats={"craft": 1, "luck": 1}, icon="block", color="#3cf", tags=["collectible"]),
    dict(id=82, name="Pellet Pouch", cat="consumable", rarity="common", unique=False,
         flavour="A handful of glowing dots. Do not chase them in a circle for forty years.",
         stats={"heal": 6, "speed": 1}, icon="token", color="#fd5", tags=["consumable", "food"]),
    dict(id=83, name="Evening Whip", cat="weapon", rarity="rare", unique=True,
         flavour="Cracks at dusk. Family heirlooms of this type usually come with a castle and a complaint.",
         stats={"atk": 5, "charm": 1}, icon="baton", color="#6a3", tags=["weapon", "collectible"]),
    dict(id=84, name="Tiny Cactus Pal", cat="collectible", rarity="uncommon", unique=True,
         flavour="A pocket succulent that believes in you more than your last save file did.",
         stats={"charm": 2, "hp": 2}, icon="feather", color="#3a8", tags=["collectible"]),
    dict(id=85, name="Overly Large Ceremonial Sword", cat="weapon", rarity="epic", unique=True,
         flavour="Too big for hallways, perfect for posters. The scabbard has given up.",
         stats={"atk": 8, "speed": -1}, icon="sword", color="#cde", tags=["weapon", "collectible"]),
    dict(id=86, name="Fireball Gesture Gloves", cat="apparel", rarity="rare", unique=True,
         flavour="Put your hands together and mean it. Neighbours may duck out of habit.",
         stats={"atk": 2, "charm": 1}, icon="gloves", color="#e42", tags=["apparel"]),
    dict(id=87, name="Pink Puff Snack", cat="consumable", rarity="uncommon", unique=False,
         flavour="Inhale-themed, legally a pastry. You feel briefly round with potential.",
         stats={"heal": 12, "hp": 2}, icon="bun", color="#f9a", tags=["consumable", "food"]),
    dict(id=88, name="Arrow-Knee Insurance Scroll", cat="collectible", rarity="uncommon", unique=False,
         flavour="Covers incoming arrows, outgoing boasts, and one (1) dramatic sit-down.",
         stats={"def": 1, "charm": 1}, icon="paper", color="#edc", tags=["collectible"]),
    dict(id=89, name="Striped Jungle Fruit", cat="consumable", rarity="common", unique=False,
         flavour="Spin it if you must. We recommend eating it like a normal person.",
         stats={"heal": 8, "speed": 1}, icon="bun", color="#f80", tags=["consumable", "food"]),
    dict(id=90, name="Blue-Orange Test Scone", cat="consumable", rarity="uncommon", unique=False,
         flavour="The cake is a scone and it is not a lie, merely a baked misdirection.",
         stats={"heal": 10, "hack": 1}, icon="bun", color="#f8c070", tags=["consumable", "food"]),
    dict(id=91, name="Shoulder-Hunter Scope", cat="tool", rarity="rare", unique=True,
         flavour="A visor-scope for lonely corridors. Beeps when the architecture is judging you.",
         stats={"hack": 2, "atk": 1}, icon="visor", color="#8af", tags=["tool", "collectible"]),
    dict(id=92, name="Night-Ore Wedge", cat="tool", rarity="uncommon", unique=False,
         flavour="Mines with a chiptune grunt. Somewhere, a boss is waiting behind two layers of dirt.",
         stats={"scavenge": 2, "atk": 2}, icon="wedge", color="#5a6", tags=["tool"]),
]

SETS = [
    {
        "id": "hyper_gems",
        "name": "The Seven Hyper Gems",
        "blurb": "Seven glowing gems, each a different mood. A collectible set. Not a licensed anything.",
        "item_ids": [47, 48, 49, 50, 51, 52, 53],
        "bonuses": [
            {"count": 3, "stats": {"speed": 1, "luck": 1}, "text": "3 gems: the street lights seem to lean your way."},
            {"count": 5, "stats": {"speed": 2, "luck": 1, "charm": 1}, "text": "5 gems: you take corners like a rumour."},
            {"count": 7, "stats": {"speed": 3, "luck": 2, "charm": 2, "def": 1}, "text": "All 7: for a breath, the city rolls with you."},
        ],
    },
    {
        "id": "olive_power",
        "name": "Olive Power Armour",
        "blurb": "A green sci-fi soldier kit assembled from surplus and vibe. No armies were consulted.",
        "item_ids": [54, 55, 56, 57, 58, 59],
        "bonuses": [
            {"count": 3, "stats": {"def": 2}, "text": "3 pieces: you stand like a briefing slide."},
            {"count": 6, "stats": {"def": 5, "atk": 2, "hp": 6}, "text": "Full kit: even the rain salutes, sarcastically."},
        ],
    },
    {
        "id": "cube_kit",
        "name": "Cube Kit",
        "blurb": "Blocky tools for people who think the world is a stack of squares. It often is.",
        "item_ids": [60, 61, 62, 63, 64, 65, 66],
        "bonuses": [
            {"count": 3, "stats": {"craft": 1, "scavenge": 1}, "text": "3 pieces: crates look like they want to be chests."},
            {"count": 7, "stats": {"craft": 3, "scavenge": 2, "luck": 1}, "text": "Full kit: you could almost build a hill if the zoning allowed it."},
        ],
    },
    {
        "id": "pipe_picnic",
        "name": "Pipe-Picnic Kit",
        "blurb": "Mushrooms, a cap, overalls, and a flower with a legal team. Playful plumber-ish picnic energy only.",
        "item_ids": [67, 68, 69, 70, 71, 72],
        "bonuses": [
            {"count": 3, "stats": {"hp": 2, "charm": 1}, "text": "3 pieces: you bounce a little when you land."},
            {"count": 6, "stats": {"hp": 6, "charm": 3, "atk": 1}, "text": "Full picnic: pipes look like invitations, not plumbing."},
        ],
    },
    {
        "id": "tri_relics",
        "name": "The Three-Triangle Reliquary",
        "blurb": "Three humble triangle relics. Together they make a geometry. That is all, and also somehow not all.",
        "item_ids": [73, 74, 75],
        "bonuses": [
            {"count": 2, "stats": {"luck": 1}, "text": "2 relics: a faint chime, like a door almost opening."},
            {"count": 3, "stats": {"atk": 2, "def": 2, "hack": 2, "luck": 2}, "text": "All 3: courage, sense, and heft, in no particular order."},
        ],
    },
    {
        "id": "retro_armoury",
        "name": "Retro Armoury",
        "blurb": "Sidearms and beams from a cabinet older than your landlord.",
        "item_ids": [76, 77, 78, 79, 80],
        "bonuses": [
            {"count": 3, "stats": {"atk": 2}, "text": "3 guns: your pockets click in 8-bit."},
            {"count": 5, "stats": {"atk": 4, "speed": 1}, "text": "Full armoury: bosses should consider a union."},
        ],
    },
]

HANDCRAFTED.extend(SET_ITEMS)


# Combinatorial generation to reach ~1000
ADJECTIVES = [
    ("Rusted", "common", "#8a7a5a"),
    ("Dented", "common", "#9a9a9a"),
    ("Damp", "common", "#6a8aaa"),
    ("Bootleg", "common", "#c87"),
    ("Second-Hand", "common", "#ba9"),
    ("Ion-Stained", "uncommon", "#3de"),
    ("Neon-Trimmed", "uncommon", "#f2d"),
    ("Humming", "uncommon", "#7ef"),
    ("Midnight", "uncommon", "#446"),
    ("Certified", "uncommon", "#ed8"),
    ("Carbon-Fibre", "rare", "#445"),
    ("Slightly Cursed", "rare", "#736"),
    ("Rain-Blessed", "rare", "#59d"),
    ("Hex-Etched", "rare", "#3ec"),
    ("Overclocked", "epic", "#f64"),
    ("Gallery-Grade", "epic", "#fd6"),
    ("Unlicensed Mythic", "ultra-rare", "#f5f"),
    ("Leftover", "common", "#ab8"),
    ("Municipal", "common", "#888"),
    ("Alley-Won", "common", "#975"),
    ("Jukebox-Warm", "uncommon", "#e8a"),
    ("Static-Kissed", "uncommon", "#cf6"),
    ("Fog-Cut", "uncommon", "#ace"),
    ("Warranty-Void", "uncommon", "#d66"),
    ("Folded-Steel", "rare", "#99a"),
    ("Ghost-Threaded", "rare", "#cbf"),
    ("Solar-Scuffed", "rare", "#fc6"),
    ("Double-Sealed", "rare", "#6c8"),
    ("Vice-Regal", "epic", "#c4a"),
    ("After-Hours", "epic", "#64d"),
]

NOUNS = [
    ("Visor", "apparel", "visor", {"def": 1}, "Keeps rain and opinions out of your eyes."),
    ("Cap", "apparel", "hat", {"charm": 1}, "A brim with a past. The past involves soup."),
    ("Jacket", "apparel", "jacket", {"def": 2}, "Pockets enough to lose a weekend in."),
    ("Gloves", "apparel", "gloves", {"craft": 1}, "Fingers sold separately, emotionally."),
    ("Boots", "apparel", "boots", {"speed": 1}, "They have walked further than you have planned."),
    ("Poncho", "apparel", "cape", {"def": 1}, "A rectangle with ambition."),
    ("Blade", "weapon", "sword", {"atk": 3}, "Pointy enough to end an argument with a melon."),
    ("Baton", "weapon", "baton", {"atk": 2}, "For pointing, tapping, and very official waving."),
    ("Wrench", "tool", "wrench", {"craft": 2}, "Solves 40% of problems and causes 15% of new ones."),
    ("Tuner", "tool", "chip", {"hack": 2}, "It clicks when the universe is almost in key."),
    ("Antenna", "tool", "antenna", {"hack": 1}, "Picks up taxis, ghosts, and one very committed radio play."),
    ("Vial", "consumable", "vial", {"heal": 6}, "Contents: optimism, bubbles, a legal disclaimer."),
    ("Ration Tin", "consumable", "tin", {"heal": 10}, "Best before an unspecified government."),
    ("Chip", "implant", "implant", {"hack": 2}, "Slots in with a noise like a tiny yes."),
    ("Lens", "implant", "lens", {"hack": 1}, "Reality, but with a filter called 'maybe'."),
    ("Key", "key", "key", {"luck": 1}, "Opens something. You will find out what after you lose it."),
    ("Token", "collectible", "token", {"luck": 1}, "Good for one brag, or a bus that no longer runs."),
    ("Cassette", "collectible", "cassette", {"charm": 1}, "Side B is better. Side A is a dare."),
    ("Lunchbox", "container", "box", {}, "Still smells faintly of a heroic sandwich."),
    ("Umbrella", "tool", "umbrella", {"def": 1}, "A portable ceiling for people with standards."),
    ("Mug", "collectible", "mug", {"charm": 1}, "Warns you about Mondays in a dead language."),
    ("Lamp", "tool", "lantern", {"hack": 1}, "A small sun with a union representative."),
    ("Badge", "collectible", "badge", {"charm": 1}, "Proof you were somewhere and survived the lighting."),
    ("Spool", "material", "spool", {"craft": 1}, "Wire enough to knit a tiny fence."),
    ("Gear", "material", "gear", {"craft": 1}, "Teeth worn smooth by an optimistic machine."),
    ("Filter", "material", "filter", {"craft": 1}, "Catches dust, secrets, and one lost earring."),
    ("Goggles", "apparel", "visor", {"def": 1, "hack": 1}, "Make you look like you understand the plan."),
    ("Sneakers", "apparel", "boots", {"speed": 2}, "The soles squeak in morse for 'trust me'."),
    ("Dagger", "weapon", "sword", {"atk": 2, "speed": 1}, "Short, honest, and always slightly sticky."),
    ("Flask", "consumable", "vial", {"heal": 8}, "Engraved with a name that is not yours. Yet."),
    ("Brochure", "collectible", "paper", {}, "A tour of places the tour no longer visits."),
    ("Sticker Pack", "collectible", "star", {"charm": 1}, "Adhesive courage, twelve to a sleeve."),
    ("Crowbar", "tool", "wedge", {"atk": 2, "scavenge": 1}, "The polite way to ask a crate to open itself."),
    ("Compass", "tool", "badge", {"luck": 1}, "Points to trouble with exceptional accuracy."),
    ("Radio", "tool", "cassette", {"hack": 1, "charm": 1}, "Tonight's forecast: rain, regrets, a bassline."),
]

SUFFIXES = [
    ("", 0, None, ""),
    ("Mk. II", 1, None, " The second attempt, which is when people usually get competent."),
    ("(Refurbished)", 0, None, " A professional has looked at it and sighed."),
    ("of the Alley", 1, {"scavenge": 1}, " It smells like rain and bravado."),
    ("of Mild Regret", 1, {"luck": -1, "charm": 1}, " You remember a joke and wince, fondly."),
    ("that Hums Off-Key", 1, {"charm": 1}, " A portable ambience problem."),
    ("of the Crosswalk", 1, {"speed": 1}, " Pedestrians yield. Mostly out of confusion."),
    ("(Jukebox Edition)", 1, {"charm": 1}, " Limited in the way all bar stories are limited."),
    ("of Quiet Validation", 2, {"hack": 1}, " Peers checked this. They nodded. That is all anyone can hope for."),
    ("from Sector 7", 1, {"luck": 1}, " Comes with a rumour and a parking ticket."),
    ("of the Last Shift", 1, {"def": 1}, " Clocked out, but emotionally still on the clock."),
    ("— Do Not Wash", 0, None, " A label that has been ignored twice already."),
    ("of Extra Buttons", 1, {"craft": 1}, " None of the buttons call the elevator."),
    ("(Complimentary)", 0, {"charm": 1}, " Free, which is how they get you."),
    ("of Unlicensed Cheer", 2, {"charm": 2}, " Banned in two office parks and one library."),
    ("the Almost-Legendary", 3, {"luck": 2}, " Marketing got to the name before history did."),
]

RARITY_RANK = {"common": 0, "uncommon": 1, "rare": 2, "epic": 3, "ultra-rare": 4}
RARITY_BUMP = {0: "common", 1: "uncommon", 2: "rare", 3: "epic", 4: "ultra-rare"}


def bump(r, n):
    return RARITY_BUMP[min(4, RARITY_RANK[r] + n)]


def main():
    items = []
    used_names = set()
    for h in HANDCRAFTED:
        items.append({
            "id": h["id"],
            "name": h["name"],
            "category": h["cat"],
            "rarity": h["rarity"],
            "unique": h["unique"],
            "flavour": h["flavour"],
            "stats": h["stats"],
            "icon": h["icon"],
            "color": h["color"],
            "tags": h["tags"],
            "stack": 1 if h["unique"] else 99,
        })
        used_names.add(h["name"])

    next_id = max(x["id"] for x in items) + 1
    # Combinations: adj x noun x a subset of suffixes, skip collisions
    for adj, ar, color in ADJECTIVES:
        for noun, cat, icon, stats, base_fl in NOUNS:
            for suf, bump_n, extra, sfl in SUFFIXES:
                # Don't explode: not every suffix on every adj. Deterministic filter.
                key = (adj, noun, suf)
                sig = (hash(key) & 0xFFFFFFFF)
                # keep ~1/4 of suffix combos, always keep the bare name
                if suf and (sig % 4 != 0):
                    continue
                name = f"{adj} {noun}" + (f" {suf}" if suf else "")
                if name in used_names:
                    continue
                used_names.add(name)
                st = dict(stats)
                if extra:
                    for k, v in extra.items():
                        st[k] = st.get(k, 0) + v
                rarity = bump(ar, bump_n)
                # ultra-rare only if already bumped high and rare roll
                if rarity == "ultra-rare" and (sig % 7 != 0):
                    rarity = "epic"
                unique = rarity in ("epic", "ultra-rare") or "unique" in (suf.lower())
                flavour = f"{base_fl}{sfl} {adj} enough to start a rumour, not enough to finish one."
                items.append({
                    "id": next_id,
                    "name": name,
                    "category": cat,
                    "rarity": rarity,
                    "unique": unique,
                    "flavour": flavour,
                    "stats": st,
                    "icon": icon,
                    "color": color,
                    "tags": [cat] + (["collectible"] if unique and rarity in ("rare", "epic", "ultra-rare") else []),
                    "stack": 1 if unique else 99,
                })
                next_id += 1
                if len(items) >= 1000:
                    break
            if len(items) >= 1000:
                break
        if len(items) >= 1000:
            break

    # If short, pad with numbered municipal junk
    n = 1
    while len(items) < 1000:
        name = f"Municipal Oddment #{n:03d}"
        if name not in used_names:
            items.append({
                "id": next_id,
                "name": name,
                "category": "material",
                "rarity": "common",
                "unique": False,
                "flavour": f"Stamped by a clerk who has since gone to lunch, possibly in 1994. Collect the set, or don't.",
                "stats": {"craft": 1},
                "icon": "scrap",
                "color": "#889988",
                "tags": ["material"],
                "stack": 99,
            })
            next_id += 1
            used_names.add(name)
        n += 1

    items = items[:1000]
    # Loot tables: list of {def_id, weight}
    by_r = {}
    for it in items:
        by_r.setdefault(it["rarity"], []).append(it["id"])
    # Exclude unique quest items from random loot (ids 27-38, 44-46, and tags quest)
    quest_ids = {it["id"] for it in items if "quest" in it["tags"]}
    def pool(*rarities, cats=None, exclude_quest=True):
        out = []
        for it in items:
            if exclude_quest and it["id"] in quest_ids:
                continue
            if it["rarity"] in rarities and (cats is None or it["category"] in cats):
                out.append(it["id"])
        return out

    def weighted(ids, w):
        return [{"id": i, "w": w} for i in ids]

    loot = {
        "street_scrap": weighted(pool("common"), 8) + weighted(pool("uncommon"), 2) + weighted(pool("rare"), 1),
        "dumpster": weighted(pool("common"), 6) + weighted(pool("uncommon"), 3) + weighted(pool("rare"), 1),
        "crate": weighted(pool("common", "uncommon"), 5) + weighted(pool("rare"), 2) + weighted(pool("epic"), 1),
        "drone_drop": weighted(pool("common", cats={"material", "consumable", "tool"}), 5)
                      + weighted(pool("uncommon"), 2) + weighted(pool("rare", cats={"weapon", "apparel"}), 1),
        "bar_tab": weighted([39, 40, 41], 8) + weighted(pool("common", cats={"consumable"}), 2),
        "vending": weighted(pool("common", cats={"consumable", "material", "collectible"}), 6)
                   + weighted(pool("uncommon"), 2) + weighted([32], 0),  # soul coupon is quest, not random
        "arcade_prize": weighted(pool("uncommon", "rare"), 4) + weighted(pool("epic"), 1),
        "treasure": weighted(pool("rare", "epic"), 3) + weighted(pool("ultra-rare"), 1),
        "party_drop": weighted([1, 2, 3, 4, 5], 1),  # very rare dedicated table
    }

    # Sprinkle set pieces into rarer tables (low weight).
    set_ids = []
    for s in SETS:
        set_ids.extend(s["item_ids"])
    loot["treasure"] = loot.get("treasure", []) + [{"id": i, "w": 2} for i in set_ids]
    loot["crate"] = loot.get("crate", []) + [{"id": i, "w": 1} for i in set_ids]
    loot["arcade_prize"] = loot.get("arcade_prize", []) + [{"id": i, "w": 1} for i in [47, 48, 54, 60, 67, 73, 76]]
    loot["hyper_gems"] = [{"id": i, "w": 1} for i in range(47, 54)]
    loot["olive_cache"] = [{"id": i, "w": 1} for i in range(54, 60)]
    loot["cube_drop"] = [{"id": i, "w": 2} for i in range(60, 67)]

    catalogue = {
        "version": 2,
        "disclaimer": "Glowjack items are fictional in-game objects. HoloFuel (HF) is in-game play currency only and has no connection to real HoloFuel, HOT, Unyt, wallets, or real-money transactions. Collectible sets are original parody-style nods to game genres — no trademarked names, logos, characters, or copied designs.",
        "rarities": ["common", "uncommon", "rare", "epic", "ultra-rare"],
        "counts": {r: sum(1 for i in items if i["rarity"] == r) for r in ["common", "uncommon", "rare", "epic", "ultra-rare"]},
        "items": items,
        "loot_tables": loot,
        "sets": SETS,
    }
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(catalogue, indent=1), encoding="utf-8")
    print(f"wrote {len(items)} items -> {OUT_JSON} ({OUT_JSON.stat().st_size//1024}KB)")
    print("counts", catalogue["counts"])

    # --- icons ---
    bases = {}
    mapping = {
        "scrap": "scrap.png", "drink": "drink-ion.png", "implant": "implant.png",
        "key": "key-alpha.png", "badge": "badge.png", "visor": "visor.png",
        "baton": "baton.png", "sword": "baton.png", "token": "hf-tokens.png",
    }
    for k, fn in mapping.items():
        p = ASSET / fn
        if p.exists():
            bases[k] = Image.open(p).convert("RGBA")

    def proc_icon(shape, color, size=64):
        # start from a base if close, else draw a silhouette
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(canvas)
        rgb = tuple(int(color.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)) if color.startswith("#") and len(color) == 7 else (180, 180, 200)
        cx, cy, r = size // 2, size // 2, size // 2 - 4

        def tint(base, rgb):
            im = base.resize((size, size), Image.Resampling.LANCZOS)
            a = np.array(im)
            # greyscale * color
            lum = (a[:, :, 0].astype(int) * 3 + a[:, :, 1].astype(int) * 6 + a[:, :, 2].astype(int) * 1) // 10
            # keep some original, wash with target colour
            for i, c in enumerate(rgb):
                a[:, :, i] = np.clip((lum * c // 180) * 0.75 + a[:, :, i] * 0.25, 0, 255).astype(np.uint8)
            return Image.fromarray(a)

        if shape in bases:
            return tint(bases[shape], rgb)
        # procedural shapes
        if shape in ("hat", "conehat"):
            d.polygon([(cx, 8), (cx + 18, 36), (cx - 18, 36)], fill=rgb + (255,))
            d.ellipse((cx - 20, 32, cx + 20, 46), fill=tuple(min(255, c + 30) for c in rgb) + (255,))
            d.rectangle((cx - 2, 4, cx + 2, 14), fill=(240, 240, 240, 255))
            if shape == "hat":
                d.ellipse((cx - 22, 34, cx + 22, 50), outline=rgb + (255,), width=3)
        elif shape == "beanie":
            d.ellipse((cx - 18, 16, cx + 18, 50), fill=rgb + (255,))
            d.ellipse((cx - 6, 10, cx + 6, 22), fill=tuple(min(255, c + 40) for c in rgb) + (255,))
        elif shape == "sword":
            d.polygon([(cx, 6), (cx + 5, 36), (cx, 42), (cx - 5, 36)], fill=(200, 210, 230, 255))
            d.rectangle((cx - 12, 38, cx + 12, 44), fill=rgb + (255,))
            d.rectangle((cx - 3, 44, cx + 3, 58), fill=(80, 50, 30, 255))
        elif shape == "boots":
            d.rounded_rectangle((cx - 16, 20, cx - 2, 52), 4, fill=rgb + (255,))
            d.rounded_rectangle((cx + 2, 20, cx + 16, 52), 4, fill=rgb + (255,))
            d.rectangle((cx - 16, 46, cx + 1, 54), fill=tuple(max(0, c - 40) for c in rgb) + (255,))
            d.rectangle((cx + 2, 46, cx + 18, 54), fill=tuple(max(0, c - 40) for c in rgb) + (255,))
        elif shape == "jacket" or shape == "cape":
            d.polygon([(cx, 12), (cx + 22, 20), (cx + 18, 56), (cx - 18, 56), (cx - 22, 20)], fill=rgb + (255,))
            d.line((cx, 18, cx, 50), fill=(20, 20, 30, 180), width=2)
        elif shape in ("vial", "drink"):
            d.rounded_rectangle((cx - 8, 14, cx + 8, 54), 4, fill=rgb + (200,))
            d.rectangle((cx - 6, 8, cx + 6, 16), fill=(220, 220, 230, 255))
        elif shape == "bun":
            d.ellipse((cx - 18, 22, cx + 18, 48), fill=rgb + (255,))
            d.ellipse((cx - 14, 18, cx + 14, 36), fill=tuple(min(255, c + 40) for c in rgb) + (255,))
        elif shape == "capsule":
            d.pieslice((cx - 14, 16, cx + 14, 48), 180, 360, fill=(230, 80, 80, 255))
            d.pieslice((cx - 14, 16, cx + 14, 48), 0, 180, fill=(240, 240, 245, 255))
        elif shape == "block":
            d.rounded_rectangle((12, 12, size - 12, size - 12), 4, fill=rgb + (255,))
            d.text((cx - 6, cy - 12), "?", fill=(80, 40, 0, 255))
        elif shape == "star":
            pts = []
            for i in range(10):
                ang = -math.pi / 2 + i * math.pi / 5
                rad = r if i % 2 == 0 else r * 0.45
                pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
            d.polygon(pts, fill=rgb + (255,))
        elif shape == "key":
            if "key" in bases:
                return tint(bases["key"], rgb)
            d.ellipse((cx - 8, 8, cx + 10, 26), outline=rgb + (255,), width=4)
            d.rectangle((cx - 2, 24, cx + 3, 54), fill=rgb + (255,))
            d.rectangle((cx + 3, 42, cx + 12, 48), fill=rgb + (255,))
        elif shape == "feather":
            d.polygon([(cx, 8), (cx + 10, 40), (cx, 56), (cx - 6, 36)], fill=rgb + (255,))
        elif shape == "paper" or shape == "ticket":
            d.rectangle((16, 10, size - 16, size - 10), fill=rgb + (255,))
            d.line((20, 22, size - 20, 22), fill=(80, 80, 90, 200))
            d.line((20, 30, size - 24, 30), fill=(80, 80, 90, 160))
        elif shape == "shaker":
            d.polygon([(cx - 8, 14), (cx + 8, 14), (cx + 12, 52), (cx - 12, 52)], fill=rgb + (255,))
            d.rectangle((cx - 10, 10, cx + 10, 16), fill=(200, 200, 210, 255))
        elif shape == "stick":
            d.ellipse((cx - 8, 8, cx + 8, 24), fill=(200, 40, 40, 255))
            d.rectangle((cx - 3, 22, cx + 3, 56), fill=rgb + (255,))
        elif shape == "spoon":
            d.ellipse((cx - 10, 8, cx + 10, 28), fill=rgb + (255,))
            d.rectangle((cx - 3, 26, cx + 3, 56), fill=rgb + (255,))
        else:
            d.ellipse((8, 8, size - 8, size - 8), fill=rgb + (255,))
            d.ellipse((16, 16, size - 16, size - 16), outline=(20, 20, 30, 180), width=2)
        return canvas

    # Only write unique icon keys to keep file count reasonable: icon_shape + color
    seen = {}
    count = 0
    for it in items:
        key = f"{it['icon']}_{it['color'].lstrip('#')}"
        it["icon_file"] = f"{key}.png"
        if key in seen:
            continue
        seen[key] = True
        im = proc_icon(it["icon"], it["color"], 64)
        im.save(ICON_DIR / f"{key}.png", "PNG", optimize=True)
        count += 1
    # rewrite json with icon_file
    catalogue["items"] = items
    OUT_JSON.write_text(json.dumps(catalogue, indent=1), encoding="utf-8")
    print(f"wrote {count} unique icons in {ICON_DIR}")


if __name__ == "__main__":
    main()
