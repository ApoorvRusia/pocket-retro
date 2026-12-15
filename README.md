<div align="center">

# 🎮 Pocket Retro

**An arcade lobby of retro console rooms — real homebrew, playable in your browser.**

[![Play it live](https://img.shields.io/badge/▶_PLAY_IT_LIVE-apoorvrusia.github.io%2Fpocket--retro-e60012?style=for-the-badge)](https://apoorvrusia.github.io/pocket-retro/)
[![GitHub Pages](https://img.shields.io/badge/hosted_on-GitHub_Pages-222222?style=for-the-badge&logo=github)](https://apoorvrusia.github.io/pocket-retro/)
[![No tracking](https://img.shields.io/badge/tracking-none-2ed573?style=for-the-badge)](#privacy-by-design)

![Pocket Retro arcade lobby](docs/assets/backgrounds/lobby.webp)

</div>

I wanted one little arcade of my own for the homebrew games indie developers
still make for classic consoles — without installing an emulator or hunting
down files. So I built a lobby with a door per console. Walk into a room
(every door lands you at the top of the room; heading back returns you to
your spot in the lobby), pick a cartridge off the shelf, and it plays on
the CRT right in the tab. Every shelf has two tabs: **PLAY FREE** (the
default — games that run right here, plus free maker downloads) and
**BUY & DROP IN** (53 top paid homebrew picks across the eight rooms,
price-chipped in each maker's native currency — buy the ROM from its
maker, drop it in, and it plays here; nothing paid is hosted or sold
by this page).
Got your own cartridge file? Drop it in the lobby and the arcade detects the
console and walks you to the right room, game loaded. Playing a fan hack?
Drop your ROM and its patch (`.ips` / `.bps` / `.ups`) together — in either
order, or one after the other — and the arcade patches it locally in the
tab, checksums and all, then plays it. It never leaves your browser.

## 📸 See it in action — the lobby and all eight rooms

![Pocket Retro composite sheet on a phone: the arcade lobby, then the NES, SNES, Game Boy, GBA, Genesis, TurboGrafx, Atari 2600, and Arcade rooms in full screen with their era artwork and touch controls — pentagon D-pads, diagonal A/B clusters, SNES and GBA L/R shoulders, the Genesis 6-button pad, and the Arcade neon A/B/C/D diamond — plus the floating game shelf, a room-entry intro, and the eight console doors](docs/assets/readme-composite-sheet.jpg)

*The whole arcade on a phone: lobby, eight rooms with a homebrew game
running wherever the shelf hosts one (SNES and Arcade are bring-your-own),
the floating shelf cards over the era art, and the door grid. Every room
shares the same touch standard — pentagon D-pad, big slide-across buttons,
Select/Start hugging the screen — shaped per console.*

## 📸 See it in action — every room's entry intro

![Pocket Retro room-entry intros for all eight rooms: NES, SNES, GBA, Genesis, Game Boy, Arcade, TurboGrafx, and Atari 2600, each with its era artwork full-bleed and room name in its accent color](docs/assets/readme-room-intros-sheet.jpg)

*Entering any of the eight rooms gives its era artwork a full-bleed moment —
the room name pops in its accent color, INSERT COIN blinks, then the TV
and controls settle in.*

## The rooms

| Room | Cartridges | On the shelf |
|---|---|---|
| 🔴 **NES** (1983 · 8-bit) | `.nes` | 12 homebrew games play in-page (Pippa & the Last Lighthouse, Super Tilt Bro, Annalog, Double Action Blaster Guys, Thwaite, GunTneR, Ghosts and Graves, Lan Master, Zooming Secretary, Lawn Mower, Chase, Concentration Room) + 4 free maker-link cards on PLAY FREE, 12 top paid picks on BUY & DROP IN (Micro Mages, Alwa's Awakening 8-Bit, Project Blue, Witch n' Wiz, Lizard, Battle Kid, Trophy, Twin Dragons, Orebody, Nebs 'n Debs, Eyra, NEScape!) |
| 🟩 **Game Boy** (1989 · monochrome) | `.gb` · `.gbc` | 6 games play in-page (Tobu Tobu Girl Deluxe, µCity, Little Green Blob, Libbet and the Magic Floor, Geometrix, Big2Small) + 4 free maker-link cards (Deadeus, Dangan GB, Sheep It Up!, Soul Void) on PLAY FREE, 10 top paid picks on BUY & DROP IN (Infinity, The Machine, Zephyr's Pass, Metamorphosis Collection, The Mayor of Sanctuary, UNEARTHED, Hermano, Dango Dash, Wing Warriors, My Friendly Little Island); Game Boy Color titles in full color |
| 🔵 **SNES** (1990 · 16-bit) | `.sfc` · `.smc` | Bring-your-own room: 3 free maker-link homebrew (Space Rescue Squad, Keeping SNES Alive!, The Last Super) on PLAY FREE and the one clean paid SNES ROM (Yo-Yo Shuriken, $5) on BUY & DROP IN — paid SNES ROMs are genuinely scarce, so no padding; enhancement chips emulated |
| 🟣 **GBA** (2001 · handheld) | `.gba` | 4 games play in-page (Skyland, Blob Goes 3D, Nonogram Advance, Attack on Voxelburg) + 3 free maker-link cards (Varooom 3D, Butano Fighter, Goodboy Galaxy demo) on PLAY FREE, 5 top paid picks on BUY & DROP IN (Goodboy Galaxy, Xeno Crisis, Inky and the Alien Aquarium, Discrete Orange, Kien) |
| 🟢 **Genesis** (1988 · 16-bit) | `.md` · `.gen` · `.smd` · `.bin`* | 10 open-source games play in-page (Miniplanets REMIX, Alex vs Bus, KłełeAtoms MD, GENBand, Tank Battle, Space Shooter, Battle 4Tris, Snake Arena, Breakout, Pong) + 2 free maker-link cards (Old Towers, Yazzie) on PLAY FREE, 9 top paid picks on BUY & DROP IN (Xeno Crisis, Tanglewood, Demons of Asteborg, Astebros, Arkagis Revolution, The Curse of Illmoore Bay, The Cursed Legacy, Alice Sisters, Mega Slow Mole); Mega Drive cartridges from any region, 6-button pad emulated |
| 🟧 **TurboGrafx** (1987 · HuCard) | `.pce` | The PC Engine room. 1 mini HuCard plays in-page (Star Catcher, written for this room — no clearly redistribution-licensed PCE homebrew ROM was available to bundle) + 4 free maker-link cards (Santatlantean, Reflectron, Nantettatte Engine, Yarn Patrol) on PLAY FREE, 2 paid picks on BUY & DROP IN (Atlantean, Strife Sisters) — only two paid HuCard ROMs are legitimately on sale, and the shelf says so. HuCards only: CD-ROM² games need a System Card and disc image, so they don't play here; no save states in this room yet |
| 🟤 **Atari 2600** (1977 · woodgrain) | `.a26` · `.bin`* | The woodgrain room, completing the 8-door lobby. 6 homebrew games play in-page (2048 2600, Berta and Butterflies, Core Escape, Dungeon Deck, Pipes 2600, Legendary Spear — MIT/CC0 licensed, hosted with their license texts) + 2 free maker-link cards (AStar, Spider Web) on PLAY FREE, 10 top paid picks on BUY & DROP IN (Lady Bug, Squish 'Em Deluxe, Juno First, Star Castle Arcade, Bobby Is Home, Fate of a Bait, Minigun Miner, Mission ARK, Harry Peril, Alpha Fighter — formats this room's engine can actually run; no DPC+/CDF flagships it can't). The console switches are real: SELECT picks the variation, RESET starts the game, DIFF flips the P1 difficulty switch. Joystick games only — paddle-dial games need a controller this room doesn't emulate, and I say so on the shelf |
| 🩷 **Arcade** (neon · coin-op) | `.zip` · `.7z` sets | Bring-your-own coin-op room — no arcade ROMs or BIOS files hosted. 8 classics their makers released for free, non-commercial use (Robby Roto, Gridlee, Alien Arena, Circus, Targ, Spectar, Hard Hat, Side Trak) link to MAMEdev on PLAY FREE; download there, keep the set's original filename, drop it in and coin up (`5` = coin, `1` = start). BUY & DROP IN is original Neo Geo homebrew only (Xeno Crisis, Cyborg Force, Captain Barrel, Yo-Yo Shuriken) — no classic arcade ROMs are legitimately sold as files. Neo Geo sets need your own `neogeo.zip` BIOS dropped in with the game |

\* `.bin` is used by many consoles, so it doesn't auto-route from the lobby —
enter the Genesis or Atari room first and drop it there, and it plays as
that console. `.a26` always means Atari, so it routes from the lobby.

Eight doors, one room at a time, so the lobby never feels crowded:
you only ever see one console at a time.

I only host a ROM file here when the maker's license clearly allows
redistribution. Free-to-download is not the same as free-to-rehost, so the
rest link to the maker's own page — grab the game there, drop the file in,
and it plays. Full per-game credits, licenses, and sources are in
[CREDITS.md](CREDITS.md) and in the page's expandable Credits &amp; Licenses section.

## Features

| | |
|---|---|
| 🚪 **Arcade lobby** | One door per console, each door wearing its room's animated era artwork — floating era-art tiles with the room name, game count, and description on desktop, tall poster cards two-wide on phones so all eight rooms fit in about half the scroll; a small static frame paints first, then the tile-sized animation plays only while that door is on screen (static under reduced motion, portrait art on phones and landscape art on wider screens, never both); each room has its own skin, shelf, and drop bar |
| 🎨 **Era backgrounds** | Every room wears its era — animated original pixel-art hero lineups (8-bit, 16-bit, handheld, neon), bright and vivid behind the lobby, every room and full screen, with the shelf game cards floating on the art as small translucent squares (backdrop-blurred, deeper backing on phones so the card text stays readable) and the shelf heading and drop zone as floating pills — on phones the shelf narrows to a thinner centered column so more art shows on both sides — no panel box hiding the lineup, dedicated portrait compositions on phones, static frame if you prefer reduced motion, only the current room's art loads. Entering plays a short intro — era art full-bleed, the name pops in its accent color, INSERT COIN blinks, then the content settles in (1.25s, tap to skip, never under reduced motion, skipped when a dropped cartridge routes you straight into a game): the lobby plays it on first load, every room on entry, and returning to the lobby is just a quick fade with your scroll spot restored. Headers stay compact everywhere — the lobby hero included — so the doors and the TV arrive sooner |
| 🎮 **Universal drop bar** | Drop any supported cartridge in the lobby — console auto-detected, routed to the right room, game loaded |
| 🧩 **In-browser patcher** | Drop a ROM plus a fan patch (`.ips` / `.bps` / `.ups`) in any order — applied locally in the tab with checksum verification, then played. No patches or ROMs are hosted; both files come from you, and the patched game is play-only (no download) |
| 🖼️ **Preview shelves** | Every card shows the game at a glance — real screenshots for playable games, the makers' own cover/screenshot art (resized, bundled same-origin, credited) for BUY & DROP IN picks, preview art running full-bleed to the card's top and side edges with no inner frame |
| 🛒 **Tabbed shelf** | Every room's shelf splits into PLAY FREE (default, gold pill tab, count shown) and BUY & DROP IN (count shown) — free and pay-what-you-want maker links are chipped FREE / NAME YOUR PRICE and never counted as paid; paid cards carry a native-currency price chip (£/€/$) and a GET IT badge linking to the maker's own store. Thin paid rooms (SNES 1, TurboGrafx 2, Arcade 4, GBA 5) say so plainly and pair the BUY tab with a labelled free row instead of padding; compatibility traps are written on the cards (NES mapper 30/69, Atari bankswitching, Neo Geo BIOS, HuCard 1MB ceiling). Gamepad menu navigation includes the tabs as stops. Prices checked 2026-12-15; the maker's page has the final word |
| ⌨️ **Keyboard** | Per-console layouts, player 2 on the NES room (WASD + F/G), Genesis 6-button pad on A/S/D + Q/W/E, TurboGrafx I/II on X/Z with Run on Enter, Atari fire on X/Space with the RESET switch on Enter, SELECT on Shift, difficulty on F4 (player 2 on WASD + G), Arcade coin/start on `5`/`1` with buttons on Z/X/C/V, `P` pauses anywhere — each room shows its keys in chips right under the console on desktop, no scrolling to the footer to find them |
| 📱 **Touch** | On-screen D-pad, face buttons, L/R shoulders, Start/Select — shaped per console (Arcade gets the same pentagon pad and a neon A/B/C/D diamond (candy colors like a real cabinet) your thumb can slide across without lifting, with A+B and B+C bridges and COIN/START in the hugging row; Genesis gets the same pentagon pad and the full 6-button layout as a slanted X/Y/Z-over-A/B/C cluster your thumb can slide across without lifting, with A+B and B+C bridges on the bottom row and Mode/Start in the hugging row; NES and Game Boy get a bigger diagonal A/B cluster your thumb can roll and slide across without lifting — roll into the wide A+B bridge between the buttons to press both with one thumb; SNES gets the classic ABXY diamond spread wide with room to breathe, same slide, plus Y+B and A+B bridges (run+jump on one thumb), Select/Start and the toggle in a row hugging the screen at a fixed 10px gap on any phone height like NES, a clear gap, then tall L/R shoulders in their own left/right row below (top corners in landscape); GBA gets the same pentagon pad, bigger diagonal A/B cluster with the A+B bridge, and the SNES-style hugging Select/Start row with tall L/R shoulders below (top corners in landscape); TurboGrafx gets the same pentagon pad and diagonal cluster as NES, labelled II/I with Select/Run in the hugging row; Atari gets the pentagon pad, one big FIRE button, and Select/Reset/difficulty switches in the hugging row; in portrait Select/Start and the D-pad toggle sit in one row hugging the screen at a fixed 10px gap on any phone height, with a clear gap above the play controls, so the D-pad and face buttons get the whole width and grow bigger still — plus a pentagon D-pad whose full-size direction buttons meet at the center point so you slide between directions; bright highlighter outlines and a static glow make every button pop against the era art, pressed buttons flare gold); D-pad toggles 4-way / 8-way (diagonal corner zones for run-and-gun aim), choice remembered on the device |
| 🎮 **Gamepad & TV** | Plug in an Xbox, Switch Pro, or 8BitDo controller (standard Gamepad mapping; on Switch Pro the printed A/B labels sit swapped versus the standard positions — the bottom button always confirms) and play from the couch: a toast names the controller and its player slot when it connects, the D-pad or left stick (with deadzone) drives every room with per-console mapping (SNES ABXY + L/R, Genesis 6-button, Arcade buttons 1–4 + coin/start, TurboGrafx I/II + Run, Atari fire + SELECT/RESET switches), a second controller is player 2 on NES, Atari, Genesis, and Arcade, menus navigate with D-pad + A to launch and B to go back (visible gold focus on doors and shelf cards), and holding Select gives system combos — Select+Start pauses, Select+LB mutes, Select+RB resets, Select+B returns to the lobby. Pair it with full screen / theater mode and an HDMI cable or screen cast for TV play; keyboard and touch are unchanged |
| ⛶ **Big screen** | Full-screen and theater modes — the room's era artwork stays behind the TV in full screen, touch pad stays reachable. In every room, touch full screen goes edge-to-edge in portrait with the screen riding halfway up (same CRT position in NES, SNES, GBA, Genesis, and Arcade), Select/Start and the D-pad toggle in a row hugging the screen at a fixed 10px gap on any phone height, a clear gap (SNES/GBA: then the L/R row), then oversized play controls below, and fills the height in landscape (D-pad left, face buttons right, SELECT/START — Mode/Start on Genesis, COIN/START on Arcade — top-left clear of the pad, SNES/GBA L/R at the top corners) |
| 🔊 **Sound** | Original chip audio, mutable from the TV bar |
| 💾 **Save states** | Save/load a state in the tab — memory only, gone when you close it (not in the TurboGrafx room yet — its engine has no save-state support, so the buttons are disabled there rather than faked) |
| ⏸️ **Pause & reset** | From the TV bar, like a real console — the power and channel labels sit on one centered front-panel strip under the screen, with the pause, reset, sound, save, load, theater, and full-screen buttons centered in rows below it |

## Privacy by design

This page stores no information beyond your D-pad 4/8-way preference
(one `localStorage` value, written only when you toggle it). It's a fully static site: no backend, no
accounts, no analytics, no tracking, no session replay, and **zero external
requests** — the emulators, art, and games are all bundled in this repo and
served from the same origin, loaded on demand per room. Emulator persistence
is switched off: a cartridge you drop in, your save states, and your
settings live only in the tab's memory and are never uploaded or written to
browser storage (the D-pad preference above is the one exception). Close the tab and everything is gone.

## Also in the box

- **[JSNES](https://github.com/bfirsh/jsnes)** (Apache-2.0) runs the NES room;
  **[Javatari](https://github.com/ppeccin/javatari.js)** (AGPL-3.0, pure
  JavaScript, lazy-loaded only in that room) runs the Atari room, with two
  documented privacy modifications — its storage redirected to tab memory
  so nothing persists, and its NetPlay server address blanked so it can
  never connect anywhere (`docs/vendor/javatari/MODIFICATIONS.md`; the
  modified source is the bundled file itself, in this repo, under the
  same AGPL-3.0 license);
  **[JSPCE](https://github.com/yhzmr442/jspce)** (MIT, pure JavaScript,
  bundled unmodified and lazy-loaded only in that room) runs the
  TurboGrafx room;
  **[Snes9x](https://github.com/snes9xgit/snes9x)** (its own non-commercial
  license — this arcade is free, no ads, no sales),
  **[mGBA](https://github.com/mgba-emu/mgba)** (MPL-2.0), and
  **[BlastEm](https://www.retrodev.com/blastem/)** (GPL-3.0-or-later; source
  at retrodev.com and
  [wasm-gaming/blastem-wasm](https://github.com/wasm-gaming/blastem-wasm)), and
  **[FBNeo](https://github.com/finalburnneo/FBNeo)** (its own non-commercial
  license — no profit, no donations; this arcade is free, with no ads, sales,
  or donations, and ships no ROMs or BIOS files)
  run the SNES, Game Boy, GBA, Genesis, and Arcade rooms, compiled to WebAssembly and bundled
  locally in `docs/vendor/` with license texts. Details in
  [CREDITS.md](CREDITS.md).
- The backgrounds are original generated pixel art created for this arcade
  — an era-themed hero lineup per room. No franchise characters, no
  borrowed art.
- System fonts only, `prefers-reduced-motion` respected.
- Pocket Retro is a fan-made player, not affiliated with Nintendo, Sega, SNK, Atari, or
  any console or arcade maker. Console names only say which cartridges each room plays.

## Roadmap

Later, in no fixed order — each lands through its own PR:

- **A playable SNES shelf game** — the SNES room starts bring-your-own
  because no homebrew license clearly allowed re-hosting. *Coquí al
  Anochecer* is a candidate (CC BY-NC-ND, share-the-whole-package), parked
  for now: bundling a non-commercial-licensed game would constrain any
  future monetization, so it needs a deliberate decision first.
- **More rooms** — the 8-door lobby is complete; heavier systems
  (PlayStation, Nintendo 64) could follow as desktop-first rooms.
- **Gamepad & TV play** — ✅ shipped: controller support in every room
  (mapping, connect toast, menu navigation, player 2 where the engine
  exposes it, Select-combo pause/mute/reset/lobby) for couch play over
  HDMI or screen cast. Same-screen two-player comes before netplay.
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
