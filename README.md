<div align="center">

# 🎮 Pocket Retro

**An arcade lobby of retro console rooms — real homebrew, playable in your browser.**

[![Play it live](https://img.shields.io/badge/▶_PLAY_IT_LIVE-apoorvrusia.github.io%2Fpocket--retro-e60012?style=for-the-badge)](https://apoorvrusia.github.io/pocket-retro/)
[![GitHub Pages](https://img.shields.io/badge/hosted_on-GitHub_Pages-222222?style=for-the-badge&logo=github)](https://apoorvrusia.github.io/pocket-retro/)
[![No tracking](https://img.shields.io/badge/tracking-none-2ed573?style=for-the-badge)](#privacy-by-design)

![Pocket Retro homage heroes](docs/assets/homage-heroes.webp)

</div>

I wanted one little arcade of my own for the homebrew games indie developers
still make for classic consoles — without installing an emulator or hunting
down files. So I built a lobby with a door per console. Walk into a room,
pick a cartridge off the shelf, and it plays on the CRT right in the tab.
Got your own cartridge file? Drop it in the lobby and the arcade detects the
console and walks you to the right room, game loaded. It never leaves your
browser.

## The rooms

| Room | Cartridges | On the shelf |
|---|---|---|
| 🔴 **NES** (1983 · 8-bit) | `.nes` | 6 homebrew games play in-page (Super Tilt Bro, Lan Master, Zooming Secretary, Lawn Mower, Chase, Concentration Room) + 5 maker-link cards |
| 🔵 **SNES** (1990 · 16-bit) | `.sfc` · `.smc` | Bring-your-own room with maker-link homebrew (Space Rescue Squad, Keeping SNES Alive!, The Last Super, Yo-Yo Shuriken); enhancement chips emulated |
| 🟣 **GBA** (2001 · handheld) | `.gba` · `.gb` · `.gbc` | Skyland plays in-page + maker-link cards (Varooom 3D, Butano Fighter, Goodboy Galaxy demo); Game Boy & Color cartridges play here too |

More doors are coming — Genesis, Arcade, Game Boy, TurboGrafx, Atari — one
room at a time, so the lobby never feels crowded: you only ever see one
console at a time.

I only host a ROM file here when the maker's license clearly allows
redistribution. Free-to-download is not the same as free-to-rehost, so the
rest link to the maker's own page — grab the game there, drop the file in,
and it plays. Full per-game credits, licenses, and sources are in
[CREDITS.md](CREDITS.md) and in the page's expandable Credits &amp; Licenses section.

## Features

| | |
|---|---|
| 🚪 **Arcade lobby** | One door per console; each room has its own skin, shelf, and drop bar |
| 🎮 **Universal drop bar** | Drop any supported cartridge in the lobby — console auto-detected, routed to the right room, game loaded |
| 🖼️ **Preview shelves** | Every card shows the game at a glance — real screenshots for playable games |
| ⌨️ **Keyboard** | Per-console layouts, player 2 on the NES room (WASD + F/G), `P` pauses anywhere |
| 📱 **Touch** | On-screen D-pad, face buttons, L/R shoulders, Start/Select — shaped per console |
| ⛶ **Big screen** | Full-screen and theater modes, touch pad stays reachable |
| 🔊 **Sound** | Original chip audio, mutable from the TV bar |
| 💾 **Save states** | Save/load a state in the tab — memory only, gone when you close it |
| ⏸️ **Pause & reset** | From the TV bar, like a real console |

## Privacy by design

This page stores no information. It's a fully static site: no backend, no
accounts, no analytics, no tracking, no session replay, and **zero external
requests** — the emulators, art, and games are all bundled in this repo and
served from the same origin, loaded on demand per room. Emulator persistence
is switched off: a cartridge you drop in, your save states, and your
settings live only in the tab's memory and are never uploaded or written to
browser storage. Close the tab and everything is gone.

## Also in the box

- **[JSNES](https://github.com/bfirsh/jsnes)** (Apache-2.0) runs the NES room;
  **[Snes9x](https://github.com/snes9xgit/snes9x)** (its own non-commercial
  license — this arcade is free, no ads, no sales) and
  **[mGBA](https://github.com/mgba-emu/mgba)** (MPL-2.0) run the SNES and GBA
  rooms, compiled to WebAssembly and bundled locally in `docs/vendor/` with
  license texts. Details in [CREDITS.md](CREDITS.md).
- The background is original pixel art — a crowd of homage heroes drawn for
  this arcade. No franchise characters, no borrowed art.
- System fonts only, `prefers-reduced-motion` respected.
- Pocket Retro is a fan-made player, not affiliated with Nintendo, Sega, or
  any console maker. Console names only say which cartridges each room plays.

## Roadmap

Later, in no fixed order — each lands through its own PR:

- **In-browser patcher** — drop your own ROM plus a fan patch (`.ips` /
  `.bps` / `.ups`), applied locally in the tab, then play. Nothing uploaded;
  the base game always comes from the player.
- **A playable SNES shelf game** — the SNES room starts bring-your-own
  because no homebrew license clearly allowed re-hosting. *Coquí al
  Anochecer* is a candidate (CC BY-NC-ND, share-the-whole-package), parked
  for now: bundling a non-commercial-licensed game would constrain any
  future monetization, so it needs a deliberate decision first.
- **More rooms** — Genesis, Game Boy, and Arcade next; then the heavier
  systems (PlayStation, Nintendo 64) as desktop-first rooms.
- **Two-player netplay** — play with someone on a different machine, with a
  phone-as-controller option.

## Run it locally

```bash
git clone https://github.com/ApoorvRusia/pocket-retro.git
cd pocket-retro/docs
python3 -m http.server 8000
# open http://localhost:8000
```

## Makers

If you made one of these games and want it added, changed, credited
differently, or removed, open an issue — I'll sort it out. And thank you for
keeping these consoles alive. 🕹️
