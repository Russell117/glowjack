#!/usr/bin/env python3
"""Original Glowjack soundtrack.

Four looping chiptune/synthwave tracks, composed for this game:
  - title:   "Trailer Light"     (jack-in / title)
  - city:    "Rain Circuit"      (street theme)
  - bar:     "Amber Counter"     (Holo-Bar jukebox)
  - arcade:  "Hex Hunt"          (arcade + treasure hunt)

All melodies are original. In-game HoloFuel (HF) is play currency only
and is unrelated to this music.
"""
from __future__ import annotations

import math
import os
import struct
import subprocess
import sys
import wave
from dataclasses import dataclass, field
from pathlib import Path

from mido import Message, MetaMessage, MidiFile, MidiTrack, bpm2tempo

OUT = Path("/workspace/cybercity/music")
OUT.mkdir(parents=True, exist_ok=True)
SR = 22050
# Keep files small: 22.05 kHz mono, modest Vorbis quality.

NOTE_BASE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def midi_of(name: str) -> int:
    """'A4', 'C#3', 'Bb2' -> MIDI number."""
    name = name.strip()
    acc = 0
    if "b" in name[1:2]:
        acc = -1
        core, octv = name[0], int(name[2:])
    elif "#" in name:
        acc = 1
        core, octv = name[0], int(name[2:])
    else:
        core, octv = name[0], int(name[1:])
    return 12 * (octv + 1) + NOTE_BASE[core.upper()] + acc


def hz_of(m: int) -> float:
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


@dataclass
class Ev:
    start: float  # beats
    dur: float
    note: int
    vel: float  # 0..1
    voice: str


def evs_notes(start: float, seq: list[tuple[str, float, float]], voice: str, vel: float = 0.7) -> list[Ev]:
    """seq: (note_name or 'R', duration_beats, optional gap already in dur)."""
    t = start
    out: list[Ev] = []
    for item in seq:
        if len(item) == 2:
            nm, dur = item
            v = vel
        else:
            nm, dur, v = item
        if nm not in ("R", ".", "rest"):
            out.append(Ev(t, dur * 0.96, midi_of(nm), v, voice))
        t += dur
    return out


def repeat(pattern: list[Ev], times: int, period: float) -> list[Ev]:
    out = []
    for i in range(times):
        for e in pattern:
            out.append(Ev(e.start + i * period, e.dur, e.note, e.vel, e.voice))
    return out


def chord_pad(start: float, dur: float, notes: list[str], voice: str = "pad", vel: float = 0.28) -> list[Ev]:
    return [Ev(start, dur, midi_of(n), vel, voice) for n in notes]


def arp(start: float, dur_each: float, notes: list[str], reps: int, voice: str = "arp", vel: float = 0.42) -> list[Ev]:
    out = []
    t = start
    for _ in range(reps):
        for n in notes:
            out.append(Ev(t, dur_each * 0.88, midi_of(n), vel, voice))
            t += dur_each
    return out


def drums_four(bars: int, kick: str = "four", swing: float = 0.0) -> list[Ev]:
    """kick='four' or 'synthwave' (1 and 3+). Beats in 4/4."""
    out = []
    for bar in range(bars):
        b = bar * 4.0
        # kick
        if kick == "synthwave":
            for off in (0.0, 0.75, 2.0, 2.75):
                out.append(Ev(b + off, 0.2, 36, 0.95 if off in (0.0, 2.0) else 0.6, "kick"))
        else:
            for off in (0.0, 2.0):
                out.append(Ev(b + off, 0.22, 36, 0.95, "kick"))
            if kick == "four":
                out.append(Ev(b + 0.0, 0.22, 36, 0.95, "kick"))
        # snare on 2 and 4
        out.append(Ev(b + 1.0, 0.18, 38, 0.8, "snare"))
        out.append(Ev(b + 3.0, 0.18, 38, 0.8, "snare"))
        # hats
        for i in range(8):
            off = i * 0.5
            if swing and i % 2 == 1:
                off += swing
            out.append(Ev(b + off, 0.12, 42, 0.28 if i % 2 == 0 else 0.18, "hat"))
    return out


# ---------------------------------------------------------------------------
# Original compositions
# ---------------------------------------------------------------------------

def track_title() -> tuple[str, int, int, list[Ev]]:
    """Trailer Light — wistful, slow jack-in theme in A minor. 88 BPM, 16 bars."""
    bpm, bars = 88, 16
    ev: list[Ev] = []
    # Chord bed: Am | F | C | G  x4
    prog = [
        (["A2", "E3", "A3", "C4"], "A3"),
        (["F2", "C3", "F3", "A3"], "F3"),
        (["C3", "G3", "C4", "E4"], "C4"),
        (["G2", "D3", "G3", "B3"], "G3"),
    ]
    for bar in range(bars):
        notes, _ = prog[bar % 4]
        ev += chord_pad(bar * 4.0, 4.0, notes, vel=0.26)
        # soft bass root pulses
        root = notes[0]
        for off in (0.0, 1.5, 2.5):
            ev.append(Ev(bar * 4.0 + off, 0.9, midi_of(root), 0.55, "bass"))

    # Rolling arpeggio (original figure)
    ev += arp(0, 0.5, ["A3", "E4", "A4", "C5", "E5", "C5", "A4", "E4"], 8, vel=0.34)
    ev += arp(32, 0.5, ["A3", "E4", "A4", "C5", "B4", "G4", "E4", "C4"], 8, vel=0.34)

    # Lead melody — original, two 8-bar phrases
    phrase_a = [
        ("E5", 2.0, 0.72), ("D5", 1.0, 0.62), ("C5", 1.0, 0.62),
        ("B4", 2.0, 0.68), ("C5", 1.0, 0.6), ("E5", 1.0, 0.7),
        ("A5", 2.0, 0.74), ("G5", 1.0, 0.62), ("E5", 1.0, 0.6),
        ("D5", 1.5, 0.66), ("C5", 0.5, 0.55), ("B4", 2.0, 0.62),
        ("C5", 2.0, 0.68), ("E5", 1.0, 0.6), ("A4", 1.0, 0.58),
        ("F5", 2.0, 0.7), ("E5", 1.0, 0.6), ("D5", 1.0, 0.58),
        ("E5", 3.0, 0.74), ("R", 1.0, 0.0),
        ("D5", 1.0, 0.6), ("C5", 1.0, 0.58), ("B4", 1.0, 0.58), ("A4", 1.0, 0.64),
    ]
    ev += evs_notes(0.0, phrase_a, "lead")
    phrase_b = [
        ("E5", 1.5, 0.7), ("A5", 0.5, 0.66), ("G5", 1.0, 0.62), ("E5", 1.0, 0.6),
        ("F5", 2.0, 0.68), ("E5", 1.0, 0.6), ("C5", 1.0, 0.58),
        ("D5", 1.5, 0.66), ("E5", 0.5, 0.6), ("G5", 2.0, 0.7),
        ("A5", 3.0, 0.76), ("R", 1.0, 0.0),
        ("C6", 1.0, 0.64), ("B5", 1.0, 0.6), ("A5", 1.0, 0.62), ("E5", 1.0, 0.58),
        ("F5", 2.0, 0.66), ("D5", 2.0, 0.6),
        ("E5", 3.0, 0.72), ("R", 1.0, 0.0),
        ("A4", 4.0, 0.55),
    ]
    ev += evs_notes(32.0, phrase_b, "lead")
    # Harmony under second half
    ev += evs_notes(32.0, [
        ("C5", 4.0, 0.28), ("A4", 4.0, 0.26), ("G4", 4.0, 0.26), ("A4", 4.0, 0.3),
        ("E4", 4.0, 0.24), ("F4", 4.0, 0.24), ("G4", 4.0, 0.24), ("A4", 4.0, 0.28),
    ], "lead2")
    ev += drums_four(bars, kick="sparse")
    # lighter kick: only on 1
    ev = [e for e in ev if not (e.voice == "kick")]
    for bar in range(bars):
        ev.append(Ev(bar * 4.0, 0.25, 36, 0.55, "kick"))
        ev.append(Ev(bar * 4.0 + 3.0, 0.16, 38, 0.35, "snare"))
    return "title", bpm, bars, ev


def track_city() -> tuple[str, int, int, list[Ev]]:
    """Rain Circuit — driving street synthwave in E minor. 112 BPM, 16 bars."""
    bpm, bars = 112, 16
    ev: list[Ev] = []
    # Em | G | D | C  with a turnaround
    roots = ["E2", "G2", "D2", "C2"] * 4
    for bar, root in enumerate(roots):
        ev.append(Ev(bar * 4.0, 3.8, midi_of(root), 0.22, "pad"))
        ev.append(Ev(bar * 4.0, 3.8, midi_of(root) + 7, 0.16, "pad"))
        ev.append(Ev(bar * 4.0, 3.8, midi_of(root) + 12, 0.14, "pad"))
        # driving eighth bass
        for i, off in enumerate((0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5)):
            n = midi_of(root) if i not in (3, 6) else midi_of(root) + (7 if i == 3 else 12)
            ev.append(Ev(bar * 4.0 + off, 0.42, n, 0.7 if i % 2 == 0 else 0.5, "bass"))

    # Sixteenth arpeggio, original pattern
    ev += arp(0, 0.25, ["E4", "G4", "B4", "E5", "D5", "B4", "G4", "E4"], 16, vel=0.32)
    ev += arp(32, 0.25, ["E4", "G4", "B4", "D5", "E5", "G5", "E5", "D5"], 16, vel=0.34)

    # Hook (original)
    hook = [
        ("B4", 0.5, 0.74), ("E5", 0.5, 0.76), ("G5", 1.0, 0.78),
        ("F#5", 0.5, 0.7), ("E5", 0.5, 0.68), ("D5", 1.0, 0.66),
        ("B4", 0.5, 0.7), ("A4", 0.5, 0.64), ("G4", 1.0, 0.66),
        ("A4", 0.5, 0.68), ("B4", 0.5, 0.7), ("D5", 1.0, 0.72),
        ("E5", 1.5, 0.8), ("G5", 0.5, 0.7), ("F#5", 1.0, 0.68), ("E5", 1.0, 0.74),
        ("D5", 1.0, 0.66), ("B4", 1.0, 0.62), ("A4", 0.5, 0.6), ("G4", 0.5, 0.58),
        ("A4", 1.0, 0.64), ("B4", 1.0, 0.66), ("E5", 2.0, 0.76),
        ("R", 0.5, 0.0), ("D5", 0.5, 0.6), ("E5", 0.5, 0.66), ("G5", 0.5, 0.7),
    ]
    ev += evs_notes(0.0, hook, "lead")
    ev += evs_notes(32.0, hook, "lead")
    # fifth above on second half, quieter
    hook2 = [
        ("E5", 0.5, 0.3), ("B5", 0.5, 0.32), ("E6", 1.0, 0.34),
        ("D6", 0.5, 0.28), ("B5", 0.5, 0.28), ("A5", 1.0, 0.26),
        ("E5", 2.0, 0.24), ("G5", 2.0, 0.26),
        ("B5", 1.5, 0.32), ("D6", 0.5, 0.28), ("C6", 1.0, 0.26), ("B5", 1.0, 0.28),
        ("A5", 2.0, 0.24), ("G5", 2.0, 0.24),
        ("E5", 4.0, 0.28),
        ("R", 2.0, 0.0),
    ]
    ev += evs_notes(32.0, hook2, "lead2")
    ev += drums_four(bars, kick="synthwave")
    return "city", bpm, bars, ev


def track_bar() -> tuple[str, int, int, list[Ev]]:
    """Amber Counter — warmer Holo-Bar lounge synthwave in D minor. 98 BPM, 16 bars."""
    bpm, bars = 98, 16
    ev: list[Ev] = []
    # Dm7 | Bbmaj7 | F | C  (warm, slightly jazzy, original voicings)
    chords = [
        ["D2", "A2", "C3", "F3", "A3"],
        ["Bb1", "F2", "A2", "D3", "F3"],
        ["F2", "C3", "E3", "A3"],
        ["C2", "G2", "Bb2", "E3", "G3"],
    ]
    for bar in range(bars):
        ev += chord_pad(bar * 4.0, 3.9, chords[bar % 4], vel=0.24)
        root = chords[bar % 4][0]
        # laid-back bass (syncopated, original)
        for off, dur, add in ((0.0, 1.0, 0), (1.5, 0.5, 0), (2.0, 0.75, 7), (3.0, 0.5, 12), (3.5, 0.45, 0)):
            ev.append(Ev(bar * 4.0 + off, dur * 0.9, midi_of(root) + add, 0.62, "bass"))

    ev += arp(0, 0.5, ["D4", "F4", "A4", "C5", "A4", "F4", "A4", "F4"], 16, vel=0.28)
    # extra color in later bars
    ev += arp(32, 0.5, ["D4", "F4", "A4", "E5", "D5", "A4", "G4", "F4"], 16, vel=0.3)

    # Jukebox lead — original, slightly smoky
    lead_a = [
        ("A4", 1.0, 0.68), ("D5", 1.0, 0.72), ("F5", 1.5, 0.74), ("E5", 0.5, 0.64),
        ("D5", 1.0, 0.66), ("C5", 1.0, 0.62), ("A4", 2.0, 0.6),
        ("G4", 0.5, 0.58), ("A4", 0.5, 0.62), ("C5", 1.0, 0.66), ("D5", 2.0, 0.7),
        ("F5", 1.0, 0.68), ("E5", 1.0, 0.64), ("D5", 1.0, 0.62), ("C5", 1.0, 0.6),
        ("A4", 2.0, 0.66), ("D5", 1.0, 0.64), ("F5", 1.0, 0.68),
        ("A5", 2.0, 0.74), ("G5", 1.0, 0.64), ("F5", 1.0, 0.62),
        ("E5", 1.5, 0.66), ("F5", 0.5, 0.6), ("E5", 1.0, 0.6), ("C5", 1.0, 0.58),
        ("D5", 3.0, 0.72), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(0.0, lead_a, "lead")
    lead_b = [
        ("A5", 1.0, 0.7), ("G5", 0.5, 0.62), ("F5", 0.5, 0.62), ("E5", 1.0, 0.64), ("D5", 1.0, 0.6),
        ("F5", 2.0, 0.7), ("A5", 1.5, 0.72), ("G5", 0.5, 0.62),
        ("A5", 1.0, 0.7), ("C6", 1.0, 0.68), ("A5", 1.0, 0.64), ("F5", 1.0, 0.6),
        ("G5", 2.0, 0.66), ("E5", 2.0, 0.6),
        ("F5", 1.0, 0.64), ("D5", 1.0, 0.6), ("A4", 2.0, 0.58),
        ("Bb4", 2.0, 0.6), ("A4", 2.0, 0.62),
        ("C5", 1.0, 0.6), ("D5", 1.0, 0.64), ("F5", 1.0, 0.66), ("A5", 1.0, 0.7),
        ("A5", 3.0, 0.68), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(32.0, lead_b, "lead")
    ev += drums_four(bars, kick="four", swing=0.04)
    # softer snare for lounge
    for e in ev:
        if e.voice == "snare":
            e.vel *= 0.7
        if e.voice == "hat":
            e.vel *= 0.8
    return "bar", bpm, bars, ev


def track_arcade() -> tuple[str, int, int, list[Ev]]:
    """Hex Hunt — bright 8-bit arcade / treasure-hunt hook in C minor. 136 BPM, 16 bars."""
    bpm, bars = 136, 16
    ev: list[Ev] = []
    # Cm | Ab | Eb | Bb   then Cm | G | Ab | Bb
    roots_m = ["C2", "Ab1", "Eb2", "Bb1", "C2", "G1", "Ab1", "Bb1"] * 2
    for bar, root in enumerate(roots_m):
        ev.append(Ev(bar * 4.0, 3.8, midi_of(root) + 12, 0.18, "pad"))
        ev.append(Ev(bar * 4.0, 3.8, midi_of(root) + 19, 0.12, "pad"))
        for i, off in enumerate((0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5)):
            n = midi_of(root) if i < 6 else midi_of(root) + (7 if i == 6 else 12)
            ev.append(Ev(bar * 4.0 + off, 0.4, n, 0.72 if i == 0 else 0.5, "bass"))

    ev += arp(0, 0.25, ["C5", "Eb5", "G5", "C6", "Bb5", "G5", "Eb5", "C5"], 16, vel=0.36)
    ev += arp(32, 0.25, ["C5", "G5", "Ab5", "Bb5", "C6", "Bb5", "G5", "Eb5"], 16, vel=0.38)

    # Catchy original 8-bar hook, repeated with a twist
    hook = [
        ("C5", 0.5, 0.8), ("Eb5", 0.5, 0.78), ("G5", 0.5, 0.82), ("Bb5", 0.5, 0.8),
        ("G5", 0.5, 0.74), ("F5", 0.5, 0.7), ("Eb5", 0.5, 0.7), ("D5", 0.5, 0.68),
        ("C5", 0.5, 0.76), ("G4", 0.5, 0.66), ("Ab4", 0.5, 0.68), ("G4", 0.5, 0.66),
        ("Bb4", 0.5, 0.7), ("C5", 0.5, 0.74), ("Eb5", 1.0, 0.8),
        ("G5", 0.5, 0.78), ("Ab5", 0.5, 0.76), ("G5", 0.5, 0.74), ("F5", 0.5, 0.7),
        ("Eb5", 1.0, 0.74), ("D5", 0.5, 0.66), ("C5", 0.5, 0.7),
        ("Bb4", 0.5, 0.66), ("C5", 0.5, 0.72), ("Eb5", 0.5, 0.74), ("G5", 0.5, 0.78),
        ("C6", 1.5, 0.86), ("R", 0.5, 0.0),
    ]
    ev += evs_notes(0.0, hook, "lead")
    ev += evs_notes(32.0, hook, "lead")
    # Octave sparkle second time
    sparkle = [
        ("G5", 0.5, 0.3), ("C6", 0.5, 0.32), ("Eb6", 1.0, 0.34),
        ("D6", 1.0, 0.28), ("C6", 1.0, 0.3), ("Bb5", 1.0, 0.26),
        ("G5", 2.0, 0.24),
        ("Eb6", 0.5, 0.3), ("F6", 0.5, 0.28), ("G6", 1.0, 0.32),
        ("Eb6", 2.0, 0.26),
        ("D6", 1.0, 0.24), ("C6", 3.0, 0.28),
    ]
    ev += evs_notes(32.0, sparkle, "lead2")
    ev += drums_four(bars, kick="four")
    # extra 8th kicks for energy
    for bar in range(bars):
        ev.append(Ev(bar * 4.0 + 1.5, 0.1, 36, 0.45, "kick"))
        ev.append(Ev(bar * 4.0 + 3.5, 0.08, 36, 0.4, "kick"))
    return "arcade", bpm, bars, ev


# ---------------------------------------------------------------------------
# MIDI writer
# ---------------------------------------------------------------------------

VOICE_MIDI = {
    "lead": (0, 80),     # square lead
    "lead2": (1, 81),    # saw / lead 2
    "bass": (2, 38),     # synth bass
    "arp": (3, 82),      # calliope / pulse
    "pad": (4, 89),      # pad
    "kick": (9, 0),
    "snare": (9, 0),
    "hat": (9, 0),
}
DRUM_NOTES = {"kick": 36, "snare": 38, "hat": 42}


def write_mid(name: str, bpm: int, bars: int, ev: list[Ev], path: Path) -> None:
    mid = MidiFile(ticks_per_beat=480)
    # one track per voice + meta
    meta = MidiTrack()
    mid.tracks.append(meta)
    meta.append(MetaMessage("track_name", name=f"Glowjack - {name}", time=0))
    meta.append(MetaMessage("set_tempo", tempo=bpm2tempo(bpm), time=0))
    meta.append(MetaMessage("time_signature", numerator=4, denominator=4, time=0))

    by_ch: dict[int, list[tuple[int, Message]]] = {}
    for voice, (ch, prog) in VOICE_MIDI.items():
        by_ch.setdefault(ch, [])
        if ch != 9:
            by_ch[ch].append((0, Message("program_change", channel=ch, program=prog, time=0)))

    for e in ev:
        ch, _ = VOICE_MIDI[e.voice]
        note = DRUM_NOTES.get(e.voice, e.note)
        vel = max(1, min(127, int(e.vel * 127)))
        t0 = int(e.start * 480)
        t1 = int((e.start + e.dur) * 480)
        by_ch[ch].append((t0, Message("note_on", channel=ch, note=note, velocity=vel, time=0)))
        by_ch[ch].append((t1, Message("note_off", channel=ch, note=note, velocity=0, time=0)))

    for ch, msgs in sorted(by_ch.items()):
        tr = MidiTrack()
        mid.tracks.append(tr)
        msgs.sort(key=lambda x: (x[0], 0 if x[1].type != "note_off" else 1))
        cur = 0
        for abs_t, msg in msgs:
            msg = msg.copy(time=max(0, abs_t - cur))
            tr.append(msg)
            cur = max(cur, abs_t)
        tr.append(MetaMessage("end_of_track", time=0))

    mid.save(path)


# ---------------------------------------------------------------------------
# Chiptune / synthwave renderer (square, pulse, triangle, noise)
# ---------------------------------------------------------------------------

def _poly_blep(t: float, dt: float) -> float:
    if t < dt:
        x = t / dt
        return x + x - x * x - 1.0
    if t > 1.0 - dt:
        x = (t - 1.0) / dt
        return x * x + x + x + 1.0
    return 0.0


def osc(kind: str, phase: float, dt: float) -> float:
    t = phase % 1.0
    if kind == "sine":
        return math.sin(2 * math.pi * t)
    if kind == "triangle":
        return 2.0 * abs(2.0 * t - 1.0) - 1.0
    if kind == "square":
        raw = 1.0 if t < 0.5 else -1.0
        return raw - _poly_blep(t, dt) + _poly_blep((t + 0.5) % 1.0, dt)
    if kind == "pulse":
        duty = 0.25
        raw = 1.0 if t < duty else -1.0
        return raw - _poly_blep(t, dt) + _poly_blep((t + duty) % 1.0, dt)
    if kind == "noise":
        # deterministic hash noise from phase
        x = math.sin(phase * 12.9898) * 43758.5453
        return (x - math.floor(x)) * 2.0 - 1.0
    return 0.0


def env(t: float, dur: float, a: float, d: float, s: float, r: float) -> float:
    if t < 0:
        return 0.0
    if t < a:
        return (t / a) if a > 0 else 1.0
    if t < a + d:
        return 1.0 - (1.0 - s) * ((t - a) / d if d > 0 else 1.0)
    if t < dur:
        return s
    # release after note dur, but we bake release into dur already; trailing
    tail = t - dur
    if tail < r:
        return s * (1.0 - tail / r)
    return 0.0


VOICE_OSC = {
    "lead": ("pulse", 0.001, 0.08, 0.55, 0.08, 0.22),
    "lead2": ("square", 0.005, 0.1, 0.45, 0.1, 0.14),
    "bass": ("triangle", 0.004, 0.12, 0.7, 0.06, 0.28),
    "arp": ("pulse", 0.002, 0.06, 0.15, 0.05, 0.16),
    "pad": ("triangle", 0.08, 0.2, 0.55, 0.2, 0.12),
}


def render(bpm: int, bars: int, ev: list[Ev]) -> "list[float]":
    spb = 60.0 / bpm  # seconds per beat
    total_s = bars * 4.0 * spb
    n = int(total_s * SR)
    left = [0.0] * n
    right = [0.0] * n
    # group by voice for a bit of stereo
    pan = {"lead": 0.08, "lead2": -0.18, "bass": 0.0, "arp": 0.22, "pad": -0.08, "kick": 0.0, "snare": 0.04, "hat": 0.15}

    # Pre-render drums and pitched voices
    for e in ev:
        start_s = e.start * spb
        dur_s = max(0.04, e.dur * spb)
        i0 = int(start_s * SR)
        # include release samples, wrap for seamless loop
        if e.voice in VOICE_OSC:
            kind, a, d, s, r, gain = VOICE_OSC[e.voice]
            # vibrato on lead
            length = int((dur_s + r) * SR)
            phase = 0.0
            freq0 = hz_of(e.note)
            # soft detune on pad
            det = 1.003 if e.voice == "pad" else 1.0
            for k in range(length):
                t = k / SR
                vib = 1.0
                if e.voice == "lead":
                    vib = 1.0 + 0.0035 * math.sin(2 * math.pi * 5.2 * t)
                freq = freq0 * vib
                dt = freq / SR
                phase += dt
                smp = osc(kind, phase, dt)
                if e.voice == "pad":
                    smp = 0.6 * smp + 0.4 * osc("sine", phase * det, dt * det)
                if e.voice == "bass":
                    smp = 0.75 * smp + 0.25 * osc("sine", phase, dt)
                    # simple one-pole lowpass
                    # applied later per sample via mix (approx by using triangle already soft)
                amp = env(t, dur_s, a, d, s, r) * e.vel * gain
                val = smp * amp
                idx = (i0 + k) % n
                p = pan[e.voice]
                left[idx] += val * (1.0 - p) * 0.7
                right[idx] += val * (1.0 + p) * 0.7
        elif e.voice == "kick":
            length = int(0.22 * SR)
            for k in range(length):
                t = k / SR
                freq = 140.0 * (0.15 ** (t / 0.22))  # pitch drop
                amp = e.vel * (1.0 - t / 0.22) ** 2 * 0.9
                val = math.sin(2 * math.pi * freq * t) * amp
                idx = (i0 + k) % n
                left[idx] += val
                right[idx] += val
        elif e.voice == "snare":
            length = int(0.16 * SR)
            seed = int(e.start * 1000 + 17) % 10000
            for k in range(length):
                t = k / SR
                seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF
                noise = (seed / 0x7FFFFFFF) * 2.0 - 1.0
                tone = math.sin(2 * math.pi * 190.0 * t)
                amp = e.vel * math.exp(-t * 18.0) * 0.45
                val = (0.75 * noise + 0.25 * tone) * amp
                idx = (i0 + k) % n
                left[idx] += val * 0.95
                right[idx] += val * 1.05
        elif e.voice == "hat":
            length = int(0.05 * SR)
            seed = int(e.start * 10000 + 91) % 10000
            for k in range(length):
                t = k / SR
                seed = (seed * 1664525 + 1013904223) & 0x7FFFFFFF
                noise = (seed / 0x7FFFFFFF) * 2.0 - 1.0
                # crude highpass
                amp = e.vel * math.exp(-t * 70.0) * 0.22
                val = noise * amp
                idx = (i0 + k) % n
                p = 0.15
                left[idx] += val * 0.85
                right[idx] += val * 1.15

    # Wrap-around feedback delay for synthwave space (loop-safe)
    delay = int(0.28 * SR)
    fb, wet = 0.28, 0.22
    dl = left[:]
    dr = right[:]
    for i in range(n):
        j = (i - delay) % n
        left[i] = dl[i] + wet * (dl[j] * (1 - fb) + dl[(j - delay) % n] * fb)
        right[i] = dr[i] + wet * (dr[j] * (1 - fb) + dr[(j - delay // 3) % n] * fb)

    # Soft clip / normalize
    peak = max(1e-9, max(max(abs(x) for x in left), max(abs(x) for x in right)))
    target = 0.89
    g = target / peak
    out = []
    for l, r in zip(left, right):
        l *= g
        r *= g
        # tanh soft clip
        out.append((math.tanh(l * 1.15) * 0.97, math.tanh(r * 1.15) * 0.97))
    return out


def write_wav(path: Path, stereo: list[tuple[float, float]]) -> None:
    with wave.open(str(path), "w") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        frames = bytearray()
        for l, r in stereo:
            frames += struct.pack("<hh", int(max(-1, min(1, l)) * 32767), int(max(-1, min(1, r)) * 32767))
        w.writeframes(frames)


def encode(wav: Path, ogg: Path, mp3: Path) -> None:
    subprocess.check_call(
        ["ffmpeg", "-y", "-i", str(wav), "-c:a", "libvorbis", "-q:a", "2", "-ac", "2", str(ogg)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    subprocess.check_call(
        ["ffmpeg", "-y", "-i", str(wav), "-c:a", "libmp3lame", "-b:a", "80k", "-ac", "2", str(mp3)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )



def track_club() -> tuple[str, int, int, list[Ev]]:
    """Afterimage — sleazier 90s nightclub synth, F# minor, 108 BPM. Distinct from the Holo-Bar lounge."""
    bpm, bars = 108, 16
    ev: list[Ev] = []
    # F#m | D | A | E  — darker, plusher, original voicings (not the bar's Dm set)
    chords = [
        ["F#2", "C#3", "E3", "A3"],
        ["D2", "A2", "C#3", "F#3"],
        ["A1", "E2", "G#2", "C#3", "E3"],
        ["E2", "B2", "D3", "G#3"],
    ]
    for bar in range(bars):
        ev += chord_pad(bar * 4.0, 3.9, chords[bar % 4], vel=0.28)
        root = chords[bar % 4][0]
        for off, dur, add in ((0.0, 0.75, 0), (1.0, 0.5, 0), (1.5, 0.5, 12), (2.5, 0.75, 7), (3.5, 0.45, 0)):
            ev.append(Ev(bar * 4.0 + off, dur * 0.92, midi_of(root) + add, 0.7, "bass"))

    ev += arp(0, 0.5, ["F#4", "A4", "C#5", "E5", "C#5", "A4", "G#4", "A4"], 16, vel=0.3)
    ev += arp(32, 0.5, ["F#4", "A4", "D5", "E5", "F#5", "E5", "C#5", "A4"], 16, vel=0.32)

    lead_a = [
        ("C#5", 0.75, 0.7), ("E5", 0.75, 0.72), ("F#5", 1.5, 0.76), ("E5", 1.0, 0.66),
        ("D5", 1.0, 0.64), ("C#5", 1.0, 0.62), ("A4", 2.0, 0.6),
        ("G#4", 0.5, 0.58), ("A4", 0.5, 0.6), ("C#5", 1.0, 0.66), ("E5", 2.0, 0.72),
        ("F#5", 1.0, 0.7), ("A5", 1.5, 0.76), ("G#5", 0.5, 0.64), ("F#5", 1.0, 0.66),
        ("E5", 2.0, 0.64), ("C#5", 2.0, 0.6),
        ("D5", 1.0, 0.66), ("E5", 1.0, 0.68), ("F#5", 1.0, 0.7), ("A5", 1.0, 0.74),
        ("F#5", 3.0, 0.72), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(0.0, lead_a, "lead")
    lead_b = [
        ("A5", 1.0, 0.74), ("G#5", 0.5, 0.64), ("F#5", 0.5, 0.64), ("E5", 1.0, 0.66), ("C#5", 1.0, 0.6),
        ("F#5", 2.0, 0.72), ("A5", 1.5, 0.76), ("G#5", 0.5, 0.64),
        ("A5", 1.0, 0.72), ("C#6", 1.0, 0.7), ("A5", 1.0, 0.66), ("F#5", 1.0, 0.62),
        ("G#5", 2.0, 0.66), ("E5", 2.0, 0.6),
        ("F#5", 1.0, 0.66), ("D5", 1.0, 0.6), ("C#5", 2.0, 0.58),
        ("B4", 2.0, 0.6), ("A4", 2.0, 0.62),
        ("C#5", 1.0, 0.62), ("E5", 1.0, 0.66), ("F#5", 1.0, 0.7), ("A5", 1.0, 0.74),
        ("F#5", 3.0, 0.7), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(32.0, lead_b, "lead")
    ev += drums_four(bars, kick="four", swing=0.06)
    # heavier kick, brighter hats — nightclub, not lounge
    for e in ev:
        if e.voice == "kick":
            e.vel = min(1.0, e.vel * 1.15)
        if e.voice == "snare":
            e.vel *= 0.95
        if e.voice == "hat":
            e.vel = min(1.0, e.vel * 1.1)
    return "club", bpm, bars, ev



def track_hotel() -> tuple[str, int, int, list[Ev]]:
    """The Unlisted Fox-Trot — original, faint 1920s dance-band for Hotel Vale. Not a licensed standard."""
    bpm, bars = 112, 16
    ev: list[Ev] = []
    # F | F | Bb | C7 | F | D7 | Gmin | C7  (original voicings, foxtrot feel)
    chords = [
        ["F2", "A2", "C3", "F3"],
        ["F2", "A2", "C3", "E3"],
        ["Bb1", "D3", "F3", "A3"],
        ["C2", "E3", "G3", "Bb3"],
        ["F2", "A2", "C3", "F3"],
        ["D2", "F#2", "A2", "C3"],
        ["G2", "Bb2", "D3", "F3"],
        ["C2", "E3", "G3", "Bb3"],
    ]
    for bar in range(bars):
        ch = chords[bar % 8]
        ev += chord_pad(bar * 4.0, 3.9, ch, vel=0.18)
        root = ch[0]
        # stride-ish bass: root on 1, chord on 3
        ev.append(Ev(bar * 4.0 + 0.0, 0.9, midi_of(root), 0.58, "bass"))
        ev.append(Ev(bar * 4.0 + 2.0, 0.85, midi_of(root) + 7, 0.5, "bass"))

    # Muted-trumpet lead — original foxtrot hook, not a standard
    lead_a = [
        ("C5", 0.5, 0.62), ("D5", 0.5, 0.64), ("F5", 1.0, 0.7), ("E5", 0.5, 0.6), ("D5", 0.5, 0.58),
        ("C5", 1.0, 0.62), ("A4", 1.0, 0.58),
        ("Bb4", 0.5, 0.6), ("C5", 0.5, 0.62), ("D5", 1.0, 0.66), ("C5", 1.0, 0.6),
        ("A4", 2.0, 0.58),
        ("F5", 0.75, 0.7), ("E5", 0.25, 0.6), ("D5", 0.5, 0.62), ("C5", 0.5, 0.6),
        ("A4", 1.0, 0.58), ("G4", 1.0, 0.54),
        ("A4", 0.5, 0.58), ("Bb4", 0.5, 0.6), ("A4", 1.0, 0.58), ("G4", 1.0, 0.54),
        ("F4", 3.0, 0.62), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(0.0, lead_a, "lead")
    lead_b = [
        ("A4", 0.5, 0.6), ("C5", 0.5, 0.64), ("F5", 1.5, 0.72), ("D5", 0.5, 0.6),
        ("C5", 1.0, 0.62), ("A4", 1.0, 0.58),
        ("Bb4", 1.0, 0.6), ("D5", 1.0, 0.64), ("F5", 1.0, 0.68), ("E5", 1.0, 0.6),
        ("D5", 2.0, 0.62), ("C5", 2.0, 0.58),
        ("F5", 0.5, 0.68), ("G5", 0.5, 0.7), ("F5", 1.0, 0.66), ("D5", 1.0, 0.6),
        ("C5", 2.0, 0.62),
        ("A4", 1.0, 0.58), ("Bb4", 1.0, 0.6), ("A4", 1.0, 0.58), ("G4", 1.0, 0.54),
        ("F4", 3.0, 0.64), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(32.0, lead_b, "lead")
    ev += drums_four(bars, kick="four", swing=0.08)
    # brushes, not a club kick — keep it faint and polite
    for e in ev:
        if e.voice == "kick":
            e.vel *= 0.35
        if e.voice == "snare":
            e.vel *= 0.45
        if e.voice == "hat":
            e.vel *= 0.7
        if e.voice == "lead":
            e.vel *= 0.85
    return "hotel", bpm, bars, ev



def track_cafe() -> tuple[str, int, int, list[Ev]]:
    """Myrtle's Lunch — original 1937 swing/jazz bed for the Storey 13 café sim. Not a standard, not a film cue."""
    bpm, bars = 126, 16
    ev: list[Ev] = []
    # Bb | Eb | Bb | F7 | Bb | G7 | Cm | F7   — original lunch-counter swing
    chords = [
        ["Bb1", "D3", "F3", "Bb3"],
        ["Eb2", "G2", "Bb2", "D3"],
        ["Bb1", "D3", "F3", "Ab3"],
        ["F2", "A2", "C3", "Eb3"],
        ["Bb1", "D3", "F3", "Bb3"],
        ["G2", "B2", "D3", "F3"],
        ["C2", "Eb3", "G3", "Bb3"],
        ["F2", "A2", "C3", "Eb3"],
    ]
    for bar in range(bars):
        ch = chords[bar % 8]
        ev += chord_pad(bar * 4.0, 3.85, ch, vel=0.16)
        root = ch[0]
        ev.append(Ev(bar * 4.0 + 0.0, 0.8, midi_of(root), 0.55, "bass"))
        ev.append(Ev(bar * 4.0 + 2.0, 0.75, midi_of(root) + 7, 0.48, "bass"))
    lead = [
        ("F4", 0.5, 0.62), ("G4", 0.5, 0.64), ("Bb4", 1.0, 0.7), ("A4", 0.5, 0.58), ("G4", 0.5, 0.58),
        ("F4", 1.0, 0.6), ("D4", 1.0, 0.56),
        ("Eb4", 0.5, 0.58), ("F4", 0.5, 0.6), ("G4", 1.0, 0.64), ("F4", 1.0, 0.58),
        ("D4", 2.0, 0.56),
        ("Bb4", 0.75, 0.7), ("A4", 0.25, 0.58), ("G4", 0.5, 0.6), ("F4", 0.5, 0.58),
        ("D4", 1.0, 0.56), ("C4", 1.0, 0.52),
        ("D4", 0.5, 0.56), ("Eb4", 0.5, 0.58), ("D4", 1.0, 0.56), ("C4", 1.0, 0.52),
        ("Bb3", 3.0, 0.6), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(0.0, lead, "lead")
    lead2 = [
        ("D5", 0.5, 0.64), ("F5", 0.5, 0.68), ("G5", 1.0, 0.7), ("F5", 1.0, 0.64),
        ("Eb5", 1.0, 0.6), ("D5", 1.0, 0.58),
        ("C5", 0.5, 0.58), ("Bb4", 0.5, 0.56), ("C5", 1.0, 0.6), ("A4", 1.0, 0.56),
        ("Bb4", 2.0, 0.6), ("F4", 2.0, 0.54),
        ("G4", 0.5, 0.58), ("Bb4", 0.5, 0.62), ("D5", 1.0, 0.66), ("C5", 1.0, 0.58),
        ("Bb4", 2.0, 0.6),
        ("F4", 1.0, 0.56), ("G4", 1.0, 0.58), ("F4", 1.0, 0.54), ("Eb4", 1.0, 0.5),
        ("D4", 3.0, 0.6), ("R", 1.0, 0.0),
    ]
    ev += evs_notes(32.0, lead2, "lead")
    ev += drums_four(bars, kick="four", swing=0.12)
    for e in ev:
        if e.voice == "kick":
            e.vel *= 0.32
        if e.voice == "snare":
            e.vel *= 0.5
        if e.voice == "hat":
            e.vel *= 0.75
        if e.voice == "lead":
            e.vel *= 0.88
    return "cafe", bpm, bars, ev


def main() -> int:
    all_tracks = [track_title(), track_city(), track_bar(), track_arcade(), track_club(), track_hotel(), track_cafe()]
    only = sys.argv[1] if len(sys.argv) > 1 else None
    tracks = [tr for tr in all_tracks if only is None or tr[0] == only]
    names = {
        "title": "01-trailer-light",
        "city": "02-rain-circuit",
        "bar": "03-amber-counter",
        "arcade": "04-hex-hunt",
        "club": "05-afterimage",
        "hotel": "06-unlisted-foxtrot",
        "cafe": "07-myrtles-lunch",
    }
    titles = {
        "title": "Trailer Light",
        "city": "Rain Circuit",
        "bar": "Amber Counter",
        "arcade": "Hex Hunt",
        "club": "Afterimage",
        "hotel": "The Unlisted Fox-Trot",
        "cafe": "Myrtle's Lunch",
    }
    manifest = []
    tmp = OUT / "_wav"
    tmp.mkdir(exist_ok=True)
    for key, bpm, bars, ev in tracks:
        stem = names[key]
        mid_path = OUT / f"{stem}.mid"
        ogg_path = OUT / f"{stem}.ogg"
        mp3_path = OUT / f"{stem}.mp3"
        wav_path = tmp / f"{stem}.wav"
        print(f"composing {titles[key]} ({key}) {bpm} BPM, {bars} bars, {len(ev)} events...", flush=True)
        write_mid(titles[key], bpm, bars, ev, mid_path)
        stereo = render(bpm, bars, ev)
        write_wav(wav_path, stereo)
        encode(wav_path, ogg_path, mp3_path)
        dur = bars * 4.0 * 60.0 / bpm
        manifest.append(
            f"- **{titles[key]}** (`{stem}`) — {key} theme, {bpm} BPM, {bars} bars, ~{dur:.1f}s loop. "
            f"MIDI {mid_path.stat().st_size//1024}KB, OGG {ogg_path.stat().st_size//1024}KB, MP3 {mp3_path.stat().st_size//1024}KB."
        )
        print(f"  wrote {mid_path.name}, {ogg_path.name}, {mp3_path.name}", flush=True)
    readme = OUT / "README.md"
    readme.write_text(
        "# Glowjack original soundtrack\n\n"
        "All tracks are original chiptune/synthwave compositions written for Glowjack. "
        "They were composed programmatically (Python + mido) and rendered with square, "
        "pulse, triangle and noise oscillators. No copyrighted songs or soundfonts were used.\n\n"
        + "\n".join(manifest)
        + "\n\nLoops are seamless (delay wraps around). Play the `.ogg` files in-game; `.mid` is the source score.\n",
        encoding="utf-8",
    )
    # drop bulky wavs
    for p in tmp.glob("*.wav"):
        p.unlink()
    tmp.rmdir()
    print("done.", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
