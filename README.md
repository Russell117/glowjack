# Glowjack

An original neon cyberpunk city on **Holochain 0.7.1**. Jack in from a stack hideout, walk Rain Circuit, talk to oddballs, trade, mint, and maybe find a pale floppy that is a kind of weather.

This is not named after anyone. It is not a clone of a licensed game. All characters, places, songs, costumes and cards are original.

**HoloFuel (HF) in Glowjack is in-game play currency only.** It is recorded on this game's own Holochain DHT. It has **no connection** to real HoloFuel, HOT, Unyt, wallets, or any real-money transactions. The Holo-Bar old-timer (Linka) and the in-game terminals will also tell you this.

## v0.1.2

- Removed the looping rain ambience (the rain sound effect and the code that mixed it into street, alley, stacks, shore and Hotel Vale). Visual rain on the street is unchanged. Music, including the Rain Circuit bed, and all other sound effects stay.

## Status (v0.1.2)

Please read this before you install or host a copy:

- The packaged Linux app uses Holochain's public **dev-test** bootstrap and relay servers. Those are for testing only and have no availability guarantee. They are not a production network.
- Two-agent play has been verified on a local sandbox, including two-sided peer-to-peer trade (each side offers, both confirm the same snapshot, both fulfill, inventories swap).
- **Large-scale p2p (many peers at once) has not been tested.** The client is built to stay cheap (zone presence, throttled commits, avatar LOD, paginated chat) but that design is unproven at scale.
- Use network seed **`glowjack-v1`**. After DNA changes, start a fresh sandbox.

## What's in the city

- **Cinematic intro** (skippable) with typewriter lore, ending in a jack-in from the stack hideout.
- **The Stacks**, Rain Circuit, the Holo-Bar, Steam Alley, the VELVET-9 lobby, and **The Afterimage** (a separate underground club — not the Holo-Bar). Side rooms include Digital Ocean, Ion Causeway, Storey 13, and a sealed 1937 café reached from Storey 13 (exit only back to Storey 13).
- Permanent base look (body, face, hairstyle, skin, implants) written once to your source chain, with a confirm step. Clothes, costumes and wearables swap anytime (six slots, full-outfit sets, mix-and-match).
- **28-slot backpack** with stacking, upgradeable to **40** slots (80 play-HF) at a vault terminal.
- **Private vault** on four-plus shared terminals, marked in gold on the minimap: stack hideout, Holo-Bar, Rain Circuit plaza, outside The Afterimage stairs, and The Stacks.
- ~1000-item catalogue, homage/parody sets (original names only), player shop stalls priced in play-HF, ~100 shimmering retrowave holo cards.
- Pixel studio (unique Studio Print, def 1000) and a **Music Deck** that ejects a one-of-a-kind **Chiptune Floppy** (def 999). No `.mid` export or import. After a trade or sale the previous owner keeps no copy. Only the current owner can play a disk on a boombox; neighbours may hear it.
- Side quest: **The Unlisted Reel** (a rare pale floppy) jacks you into **Hotel Vale** — snow corridors, a typewriter that already finished a page, a gilt ballroom with a phantom foxtrot (dancers vanish when approached), Ivo Pell the polite unsettling bartender, the unlisted suite (a shower-curtain scare, fully robed, no nudity), a snow hedge maze, and a glitch back to the city.
- Two-sided trade, text chat, proximity voice wheel, positional audio, and a live **Online now** player count (not a cap).
- Main story: rescue Wren Coil from VELVET-9. Only Linka talks Holochain history (Ceptr, agent-centric design, source chains, DHT, Holo vs Holochain).

## Soundtrack

Original looping tracks in `music/` (no licensed songs):

- `01-trailer-light` — title / jack-in
- `02-rain-circuit` — streets
- `03-amber-counter` — Holo-Bar jukebox
- `04-hex-hunt` — arcade
- `05-afterimage` — The Afterimage club
- `06-unlisted-foxtrot` — Hotel Vale ballroom; an original, faint 1920s-style dance-band loop, not a jazz standard

Player songs exist only on in-game floppy disks. There is no MIDI export.

## Play a packaged build

From the GitHub **v0.1.2** release, download one of:

- `glowjack-0.1.2.AppImage` — Linux AppImage
- `glowjack_0.1.2_amd64.deb` — Debian/Ubuntu package
- `glowjack.webhapp` — Holochain webhapp (happ + UI) if you already run a conductor

Make the AppImage executable (`chmod +x glowjack-0.1.2.AppImage`) and run it. The first launch will provision a local conductor.

## How two people play (same machine, for testing)

You need Holochain CLI 0.7.1 (`hc`) on your PATH. From this folder:

```bash
npm install
npm run start          # builds the hApp and opens 2 agents with hc-spin
```

Packaged artifacts (when you build them locally; they are not committed):

- `workdir/glowjack.happ` — install on a conductor
- `workdir/glowjack.webhapp` — happ + UI
- Linux desktop: AppImage / `.deb` from the Kangaroo wrapper in `kangaroo/` (`yarn build:linux`)

The UI package step must **not** include `dev-creds.json`, keystores, or `.env` files in `ui/dist.zip`.

## Hosting

Plan 2–4 GB RAM for a Holochain conductor. Install `glowjack.happ` with seed `glowjack-v1`, and serve the UI over HTTPS. This game's HoloFuel is still play currency only. If you host for other people, run your own bootstrap and relay; do not rely on the public dev-test servers used in this test build.

## License

Source in this repository is provided for playing and studying Glowjack. In-game HoloFuel is play currency only.
