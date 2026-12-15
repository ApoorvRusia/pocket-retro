# Credits, licenses, and sources

Every game on the Pocket Retro shelves is homebrew, released by its maker — or,
in the Arcade room, a classic its makers released for free, non-commercial
use. A ROM
file is hosted in this repo **only** where the maker's license or terms
clearly permit redistribution. Everything else is a link card to the maker's
own page: download it there, drop the file onto the page, and it plays in
your browser. Nothing a visitor drops in is uploaded or stored anywhere.

Each room's shelf has two tabs. **PLAY FREE** is the default: games hosted
here plus free / pay-what-you-want maker links, chipped honestly. **BUY &
DROP IN** lists only truly paid picks — top homebrew ROMs legitimately on
sale from their makers. Nothing on that tab is hosted or sold by this page;
the card links to the maker's own store and the buyer drops the file in.
Thin paid rooms (SNES, GBA, TurboGrafx, Arcade) pair the BUY tab with a
clearly labelled free / pay-what-you-want row that is never counted as paid.
Prices below were checked on 2026-12-15 in each maker's native currency;
sales fluctuate and the maker's page has the final word.

## NES room — hosted here (play in-page)

### Super Tilt Bro — Sylvain Gadrat (sgadrat) and contributors
- License: WTFPL v2. The author has stated publicly that redistribution is
  fine. Some character sprites/music carry CC-BY/CC-BY-SA credits upstream;
  see the source repo for the full contributor credits.
- Source: https://github.com/sgadrat/super-tilt-bro
  (built from commit `b132fd25add46f816e04be64c434386743b84b8b`)
- Maker's page: https://sgadrat.itch.io/super-tilt-bro
- Build hosted here: `tilt_no_network_unrom_(E).nes` (mapper 2 / UNROM),
  compiled from the official source with the project's own `build.sh`. The
  itch.io build is mapper 30 (UNROM-512) and the default build targets the
  RAINBOW mapper; neither runs in JSNES, which is why this variant is hosted.
- File: `docs/roms/super-tilt-bro.nes`
  sha256 `6f80d56ce0b242a4faceafafea321feb1c364ab8e7937646e8580ae9289a4ec3`

### Lan Master — Shiru (2011)
- License: public domain — "free of charge, released into Public Domain"
  (game manual).
- Source: https://shiru.untergrund.net/files/nes/lan_master.zip
  via https://shiru.untergrund.net/software.shtml
- File: `docs/roms/lan-master.nes` (mapper 0)
  sha256 `becfeafb80479c330333c9e9385417f68f3c88e85443dfb37b05ae9283f3ea45`

### Zooming Secretary — Shiru + Alexei "PinWizz" Bespalko (2011)
- License: Creative Commons Attribution (CC BY) — "CC BY 2011 Alexei
  Bespalko and Shiru" (game manual). Credit both makers.
- Source: https://shiru.untergrund.net/files/nes/zooming_secretary.zip
  via https://shiru.untergrund.net/software.shtml
- File: `docs/roms/zooming-secretary.nes` (mapper 0)
  sha256 `315adee10052367298959d55256e9f2621381da9f7c839f50832e13516b61770`

### Lawn Mower — Shiru (2011)
- License: public domain — "free of charge, released into Public Domain"
  (game manual).
- Source: https://shiru.untergrund.net/files/nes/lawn_mower.zip
  via https://shiru.untergrund.net/software.shtml
- File: `docs/roms/lawn-mower.nes` (mapper 0)
  sha256 `181ef3ff1769a85ae98736e02809e65e5d758b453ebb43ec4b9fe60c93ad224c`

### Chase — Shiru (2012)
- License: public domain.
- Source: https://shiru.untergrund.net/files/nes/chase.zip
  via https://shiru.untergrund.net/software.shtml
- File: `docs/roms/chase.nes` (mapper 0)
  sha256 `e32a445436b916835547c9716d8f461bcbbf3f3edd87f68116bbc7eb2108e3c0`

### Concentration Room — Damian Yerrick (2010)
- License: GPL-3.0-or-later with the author's special exception: "you may
  copy and distribute exact copies of the program, as published by Damian
  Yerrick, in iNES or UNIF executable form without source code." Source:
  https://github.com/pinobatch/croom-nes
- Source: the author's own release build,
  https://github.com/pinobatch/croom-nes/releases/download/v0.02a/croom.nes
- File: `docs/roms/concentration-room.nes` (mapper 0)
  sha256 `2ce17df1ad66a8a0533c0a8739f5b5ebe275c264924bbe350c42c5ac0394f20e`

### Annalog — Matthew D. Steele (mdsteele)
- License: GNU GPL v3 or later — "you can redistribute it and/or modify it
  under the terms of the GNU General Public License" (repo README). Hosted
  here unmodified; corresponding source at
  https://github.com/mdsteele/annalog (release v1.0.0), license text in
  `docs/roms/licenses/annalog-LICENSE.txt`.
- Maker's page: https://mdsteele.itch.io/annalog
- File: `docs/roms/annalog.nes` (mapper 4 / MMC3, battery SRAM)
  sha256 `4f485e6583b3543ec6976c618c0bcfccd2a164ed7018cf92ff8c0f27b507061d`

### Double Action Blaster Guys — NovaSquirrel
- License: zlib — "Permission is granted to anyone to use this software for
  any purpose… and to alter it and redistribute it freely" (LICENSE.txt in
  the author's repo; relicensed from GPL by the author in 2021). License
  text in `docs/roms/licenses/double-action-blaster-guys-LICENSE.txt`.
- Source: https://github.com/NovaSquirrel/DABG (release v2)
- File: `docs/roms/double-action-blaster-guys.nes` (mapper 0)
  sha256 `eca79b9d0b546e96c1bc73099e239539fb9c7773ff10a431bb3a9cd6763208ca`

### Thwaite — Damian Yerrick
- License: GPL-3.0-or-later — "you can redistribute it and/or modify it
  under the terms of the GNU General Public License" (repo README). Hosted
  unmodified; source at https://github.com/pinobatch/thwaite-nes
  (release v0.04), license text in `docs/roms/licenses/thwaite-LICENSE.txt`.
- File: `docs/roms/thwaite.nes` (mapper 0)
  sha256 `a2df24d9c9f72e56c2fdc4c703becc47a5700ad0158da8208247635ebeb3779c`

### GunTneR — LoBlast (langel)
- License: CC BY-SA 4.0 covering the whole project (LICENSE in the author's
  repo). Hosted unchanged with attribution to LoBlast; license text in
  `docs/roms/licenses/guntner-LICENSE.txt`.
- Source: https://github.com/langel/guntner (release v1.3)
- File: `docs/roms/guntner.nes` (mapper 0)
  sha256 `cc9341a2362096b3df77ff5d4c651e92cdd4b328f55920124ef008c402719cdc`

### Ghosts and Graves — Anthony Bongers
- License: Unlicense (public domain) — "Anyone is free to copy, modify,
  publish, use, compile, sell, or distribute this software" (LICENSE in the
  author's repo). License text in
  `docs/roms/licenses/ghosts-and-graves-LICENSE.txt`.
- Source: https://github.com/AnthonyBongers/GhostsAndGraves (release 1.0.3)
- File: `docs/roms/ghosts-and-graves.nes` (mapper 3 / CNROM, battery SRAM)
  sha256 `3073ba7e0a80538a9260d7f41741dd338b8583d8f4207d62316f7684c1096619`

### Pippa & the Last Lighthouse — Apoorv Rusia
- Original NES homebrew by the shelf's owner, made for Pocket Retro;
  original IP only. Source in the private `ApoorvRusia/nes-demakes`
  repo (games/02-pippa-lighthouse).
- Controls: D-pad run, A jump / wall-jump, B dash, hold Down to shelter
  the ember (and brake on ice), Select hint, Start pause.
- File: `docs/roms/pippa-and-the-last-lighthouse.nes` (mapper 0)
  sha256 `52d463c3fb62f08671aaba831cf50e571273f8b353b084c5ce602daf88681e3f`

## NES room — link cards (not hosted here)

### Blade Buster — High Level Challenge
- Free download from the maker, whose readme explicitly asks visitors not
  to repost the file, so the ROM is not hosted here.
- Maker's page: http://hlc6502.web.fc2.com/Bbuster.htm
- Mapper 4 (MMC3) — drop the `.nes` in and it plays here.

### Alter Ego — Shiru (NES), Denis Grachev (original design), Kulor (music)
- Freeware, but the makers never negotiated an exact license, so the ROM is
  not hosted here.
- Maker's page: https://shiru.untergrund.net/software.shtml
- Mapper 0 — drop the `.nes` in and it plays here.

### Böbl — Morphcat Games
- Free (name-your-price) from the maker; no redistribution grant, so the ROM
  is not hosted here.
- Maker's page: https://morphcatgames.itch.io/bobl
- Mapper 69 (FME-7) with 32 KB battery SRAM — JSNES does not support this
  mapper, so play it in a desktop emulator such as Mesen or FCEUX.

### Spacegulls — Morphcat Games
- Free (name-your-price) from the maker; no redistribution grant, so the ROM
  is not hosted here.
- Maker's page: https://morphcatgames.itch.io/spacegulls
- Mapper 2 (UxROM) — drop the `.nes` in and it plays here.

### Micro Mages — Morphcat Games
- A paid game; there is no free demo. Not hosted here.
- Maker's page: https://morphcatgames.itch.io/micromages
- Mapper 0 — buy it, drop the `.nes` in, and it plays here.

## SNES room — link cards (not hosted here)

No SNES ROM is bundled yet: none of these makers' terms clearly grant
redistribution of the ROM file, so each card links to the maker. Drop the
`.sfc` into the SNES room (or the lobby) and it plays.

### Space Rescue Squad (demo) — undisbeliever
- Code is zlib-licensed, but the game's resources are restricted to use in
  the game itself, so the ROM is not re-hosted here.
- Maker's page: https://github.com/undisbeliever/space-rescue-squad
  (demo ROM in the releases)

### Keeping SNES Alive! — Dr. Ludos
- Free game-jam ROM from the maker; not re-hosted here.
- Maker's page: https://drludos.itch.io/keeping-snes-alive

### The Last Super — Dr. Ludos
- Get the ROM from the maker; not re-hosted here.
- Maker's page: https://drludos.itch.io/the-last-super

### Yo-Yo Shuriken — Dr. Ludos
- A paid game (ROM and cartridge). Not hosted here.
- Maker's page: https://drludos.itch.io/yo-yo-shuriken

## GBA room — hosted here (play in-page)

### Skyland — evanbowman
- License: Mozilla Public License 2.0 (the repository license).
- Source: https://github.com/evanbowman/skyland-gba
- Build hosted here: the author's own release build `Skyland.gba`
  (release 2022.1.7.0), unmodified.
- File: `docs/roms/skyland.gba`
  sha256 `516f185f206366f9d44ed2df0d8afb2bc0e2f7d3adc2a2ed6e686c6c3eb4ac90`

### Blob Goes 3D — MilanFIN
- License: MIT, © 2023 MilanFIN (root LICENSE in the author's repo, no
  asset carve-outs). License text in
  `docs/roms/licenses/blob-goes-3d-LICENSE.txt`.
- Source: https://github.com/MilanFIN/blob-goes-3d (release v1.1)
- Maker's page: https://milanfin.itch.io/blob-goes-3d
- File: `docs/roms/blob-goes-3d.gba`
  sha256 `313cbb23444ef35497b4de23a459311f732c885d392f5e465ebe1861a26746f4`

### Nonogram Advance — Emma Britton
- License: MIT, © 2025 Emma Britton (root LICENSE in the author's repo).
  License text in `docs/roms/licenses/nonogram-advance-LICENSE.txt`.
- Source: https://github.com/emmabritton/gba_nonogram_advance (release
  v0.9.5, the author's SRAM build intended for emulators)
- Maker's page: https://emmatothemax.itch.io/nonogram-advance
- File: `docs/roms/nonogram-advance.gba`
  sha256 `e9947cf38f5b537f694ee3bd76dcc21dd6f4ed1b96bf33ae36940b9d20e1164b`

### Attack on Voxelburg — John Tsiombikas (nuclear)
- License: GPL-3.0-or-later — "Feel free to use, modify, and/or
  redistribute it under the terms of the GNU General Public License v3"
  (author's README). Hosted unmodified; source at
  https://github.com/MutantStargoat/voxelburg (jam release, which includes
  source and assets), license text in
  `docs/roms/licenses/attack-on-voxelburg-LICENSE.txt`.
- Maker's page: https://nuclear.itch.io/attack-on-voxelburg
- File: `docs/roms/attack-on-voxelburg.gba`
  sha256 `9522f3e7a89640616c5397cf259785a85839692df9099a6caf73cc8a422a80ec`

## GBA room — link cards (not hosted here)

### Varooom 3D — GValiente, Kaappis and tempest
- Engine code is zlib in the Butano repo, but the game's assets are largely
  CC BY-NC-SA (and some voice samples have no redistribution grant), so the
  ROM is not re-hosted here.
- Maker's page: https://gvaliente.itch.io/varooom-3d

### Butano Fighter — GValiente
- Open-source showcase for the Butano engine (zlib code), but several music
  tracks are NonCommercial-licensed, so the ROM is not re-hosted here.
- Maker's page: https://gvaliente.itch.io/butano-fighter

### Goodboy Galaxy DEMO — Goodboy Galaxy
- The demo is free from the maker; the full game is commercial. Neither is
  re-hosted here.
- Maker's page: https://goodboygalaxy.itch.io/goodboy-galaxy-demo

## Game Boy room — hosted here (play in-page)

### Tobu Tobu Girl Deluxe — Tangram Games (Simon Larsen), music by potato-tan
- License: source code MIT; all assets (images, text, sound and music)
  CC BY 4.0 (author's README). Hosted unmodified with attribution;
  license summary in `docs/roms/licenses/tobu-tobu-girl-deluxe-LICENSE.txt`.
- Source: https://github.com/SimonLarsen/tobutobugirl-dx
- Maker's page: https://tangramgames.itch.io/tobu-tobu-girl-deluxe
- Build hosted here: the maker's own free ROM `tobudx.gb` (dual Game Boy /
  Game Boy Color), unmodified.
- File: `docs/roms/tobu-tobu-girl-deluxe.gb`
  sha256 `0a0e8018dbbc8d7f8cd99f05e7cdc7b4cc9e358ecfe9377ebfb2291a84c6e310`

### µCity — Antonio Niño Díaz (AntonioND / SkyLyrac) (Game Boy Color)
- License: GPL-3.0-or-later code (GBT Player is BSD-2-Clause); media files
  (graphics and music) CC BY-SA 4.0 (author's readme). Hosted unmodified;
  source at https://github.com/AntonioND/ucity (also
  https://codeberg.org/SkyLyrac/ucity), license summary in
  `docs/roms/licenses/ucity-LICENSE.txt`.
- Build hosted here: the author's own release build `ucity.gbc` (v1.3),
  unmodified; sha256 matches the digest published with the release.
- File: `docs/roms/ucity.gbc`
  sha256 `9422ee2ca7b7ea1d46b58b2a429fff3f354dfd3e732dee1e7ae6220f148ce6e0`

### Little Green Blob — MilanFIN (Game Boy Color)
- License: MIT, © 2022 MilanFIN (root LICENSE, no asset carve-outs).
  License text in `docs/roms/licenses/little-green-blob-LICENSE.txt`.
- Source: https://github.com/MilanFIN/little-green-blob (release v1.1)
- Maker's page: https://milanfin.itch.io/little-green-blob
- File: `docs/roms/little-green-blob.gbc`
  sha256 `f09a451929bdb761c846b81641dfae586c2f875ae0a8e5cb6b71e25c60c5eee4`

### Libbet and the Magic Floor — Damian Yerrick (Game Boy)
- License: zlib — "Permission is granted to anyone to use this software for
  any purpose, including commercial applications, and to alter it and
  redistribute it freely." Based on Magic Floor by Martin Korth. License
  text in `docs/roms/licenses/libbet-LICENSE.txt`.
- Source: https://github.com/pinobatch/libbet (release v0.08)
- File: `docs/roms/libbet.gb`
  sha256 `3607412031c8287cf878299ce96e581e85b852dde703806343b95576fa3ff1a9`

### Geometrix — Antonio Niño Díaz (AntonioND / SkyLyrac)
- License: GPL-3.0-or-later — "This game is licensed under the GPL v3
  license" (author's readme). Hosted unmodified; source at
  https://github.com/AntonioND/geometrix, license text in
  `docs/roms/licenses/geometrix-LICENSE.txt`.
- Build hosted here: the author's own `geometrix.gbc` from the source
  repo, unmodified.
- File: `docs/roms/geometrix.gbc`
  sha256 `56efdf82118e5faf22511c18dd1fc2ab8bc0c5e44cd634b8e06050ff08124586`

### Big2Small — Matthew D. Steele
- License: GNU GPL version 3 or later (author's README). Hosted
  unmodified; source at https://github.com/mdsteele/big2small, license
  text in `docs/roms/licenses/big2small-LICENSE.txt`.
- Maker's page: https://mdsteele.games/big2small/
- Build hosted here: the author's own release build `big2small.gb`
  (v1.0.0), unmodified.
- File: `docs/roms/big2small.gb`
  sha256 `59c096333f93c12c8eb25a5fcffa2be15001abcd5d20b9a82c2bc2dae7e625b2`

## Game Boy room — link cards (not hosted here)

### Deadeus — -IZMA-, music by Stuart Busby
- Pay-what-you-want from the maker; no redistribution license stated, so
  the ROM is not hosted here.
- Maker's page: https://izma.itch.io/deadeus
- Drop the `.gb` in and it plays here.

### Dangan GB — snorpung and nordloef
- Free from the maker; no redistribution license stated, so the ROM is
  not hosted here.
- Maker's page: https://snorpung.itch.io/dangan-gb
- Drop the `.gb` in and it plays here.

### Sheep It Up! — Dr. Ludos
- Free ROM from the maker; not re-hosted here.
- Maker's page: https://drludos.itch.io/sheep-it-up
- Drop the `.gb` in and it plays here.

### Soul Void — Kadabura
- Free from the maker; no redistribution license stated, so the ROM is
  not hosted here.
- Maker's page: https://kadabura.itch.io/soul-void
- Drop the `.gb` in and it plays here.

## Genesis room — hosted here (play in-page)

### Retro Homebrew Games — Luis Montes
Six games, one set: Tank Battle, Space Shooter, Battle 4Tris, Snake Arena,
Breakout, and Pong.
- License: MIT License, © 2026 Luis Montes. The license permits use,
  copying, modification, and redistribution provided the copyright and
  permission notices are included — the full notice ships in
  `docs/roms/RETRO-HOMEBREW-GAMES-LICENSE.txt`, alongside the ROMs.
- Source: https://github.com/monteslu/retro-homebrew-games
- Builds hosted here: the author's own release builds (release `build-26`),
  unmodified. Each file's sha256 matches the digest published with the
  release:
  - `docs/roms/tank-battle.bin`
    sha256 `0cdb580a87c88e6f81248253f8a2a549d41ded5632344c656b8b5ff8e06caff6`
  - `docs/roms/space-shooter.bin`
    sha256 `de2fafcbcb669260ed383e1e8ee48493d5df4ee03b57b01b44cb790fd7339515`
  - `docs/roms/battle-4tris.bin`
    sha256 `4c41fc7e03f393e3844818283082746624b23ddc121c3dd6c4b9f45eb4c6a8b0`
  - `docs/roms/snake.bin`
    sha256 `3169306a1396a0cf6c1f4d08f4ed55caa0e5e70627a6e0be689df027b31a5738`
  - `docs/roms/breakout.bin`
    sha256 `01fc26d512bc5cddfcc2860d15b7ed4ee3637daaf73aa40f1d045967f740abc8`
  - `docs/roms/pong.bin`
    sha256 `4f077c764972b23c6f2ea6056ebc3b8bf1da972d95f400259de676f787f1061d`

### Miniplanets REMIX — Javier Degirolmo (Sik)
- License: zlib — "Permission is granted to anyone to use this software for
  any purpose, including commercial applications, and to alter it and
  redistribute it freely" (LICENSE.txt in the author's repo, © 2016, 2022
  Javier Degirolmo; no separate asset carve-out). License text in
  `docs/roms/licenses/miniplanets-remix-LICENSE.txt`.
- Source: https://github.com/sikthehedgehog/miniplanets (REV04 build)
- Maker's page: https://sik.itch.io/miniplanets
- File: `docs/roms/miniplanets-remix.bin` (region JUE)
  sha256 `e8aee1b9fedca87b638a7624709d7f6e1a2aff8a5222083346d1cd63963acbe7`

### Alex vs Bus: The Race — Alexandre Almeida (M374LX)
- License: code GPL-3.0-or-later, assets CC BY-SA 4.0 (LICENSE.txt in the
  author's repo and release zip). Hosted unmodified; source at
  https://github.com/M374LX/alexvsbus-md (pre3 build), license summary in
  `docs/roms/licenses/alex-vs-bus-LICENSE.txt`.
- File: `docs/roms/alex-vs-bus.bin` (region JUE)
  sha256 `1b05f681125445cfedf4cdc0819a79c9d372d5dc198cc36afbd61d6876161be1`

### KłełeAtoms MD — Nightwolf-47
- License: MIT, © 2022 Nightwolf-47 (root LICENSE; title/menu art by
  GreffMASTER, credited in the author's README). License text in
  `docs/roms/licenses/kleleatoms-md-LICENSE.txt`.
- Source: https://github.com/Nightwolf-47/KleleAtoms-MD (release v1.2.1)
- File: `docs/roms/kleleatoms-md.bin` (region JUE)
  sha256 `d0660df5af9d39696272b0c6774f25f296ee38e86eacf8b52645eab3ea8b003a`

### GENBand — Xalcker
- License: GPL-2.0-or-later, songs included (author's README; letter font
  CC0, SGDK MIT). Hosted unmodified; source at
  https://github.com/Xalcker/GENBand (release v0.5.0), license text in
  `docs/roms/licenses/genband-LICENSE.txt`. Menus are in Spanish.
- File: `docs/roms/genband.bin` (region JU)
  sha256 `c5d33cff82f2cea4b14120f18dad8add6afac7e76e3f1139e71c87bf4768e6b4`

## Genesis room — link cards (not hosted here)

### Old Towers — RetroSouls (Denis Grachev)
- Free (name-your-price) ROM from the maker under CC BY-NC-SA 4.0 (per the
  maker's own statement). This arcade does not bundle NonCommercial games,
  so the ROM is not hosted here.
- Maker's page: https://retrosouls.itch.io/old-towers
- Drop the `.md` / `.bin` in and it plays here.

### Yazzie — RetroSouls
- Free (name-your-price) ROM from the maker; no redistribution license is
  stated on the maker's page, so the ROM is not hosted here.
- Maker's page: https://retrosouls.itch.io/yazzie16bit
- Drop the `.md` / `.bin` in and it plays here.

## Arcade room — link cards (not hosted here)

No arcade ROM or BIOS file is hosted in this repo. The classics below were
released by their makers for free, non-commercial use through MAMEdev, whose
terms approve free distribution **on mamedev.org only** — putting them on
another site or bundling them with software requires the original owners'
permission, so each card links to MAMEdev instead. Download the `.zip` there
(acknowledging the non-commercial terms), keep its original filename — the
emulator boots a set by that name — and drop it into the Arcade room.
Source for all of them: https://www.mamedev.org/roms/

### Robby Roto — Jamie Fenton (Bally/Midway, 1981)
- Jamie Fenton acquired the rights and made the ROM images available for
  free, non-commercial use. Maker's page: https://www.mamedev.org/roms/robby/
- Drop `robby.zip` in and it plays here.

### Gridlee — Videa (unreleased prototype)
- The Videa co-founders made ROM images from the only existing machine
  available for free, non-commercial use.
- Drop `gridlee.zip` in and it plays here.

### Alien Arena — Duncan Brown (1985)
- Released for free, non-commercial use through MAMEdev.
- Drop `alienar.zip` in and it plays here.

### Circus, Targ, Spectar, Hard Hat, Side Trak — Exidy (1977–1982)
- Part of the Exidy catalog released for free, non-commercial use through
  MAMEdev (Circus 1977, Side Trak 1979, Targ and Spectar 1980, Hard Hat 1982).
- Drop `circus.zip` / `sidetrac.zip` / `targ.zip` / `spectar.zip` /
  `hardhat.zip` in and it plays here.

Your own arcade sets work the same way: a set dumped from a board you own,
dropped in with its original filename. Some systems need BIOS files — Neo
Geo sets need your own `neogeo.zip`, dropped in together with the game. No
BIOS is hosted here, and nothing dropped in is uploaded or stored.

## TurboGrafx room — hosted here (play in-page)

### Star Catcher — written for Pocket Retro
- I looked for a PC Engine / TurboGrafx-16 homebrew ROM whose license
  clearly allows redistribution and didn't find one I could bundle in
  good faith (the free HuCard homebrew I found is free to download
  from its makers, which is not the same as free to re-host). So the
  room ships with a mini HuCard I wrote from scratch for it: catch
  the falling stars with your ship, left/right to move, RUN or I to
  start, three misses and it's over.
- License: MIT. License text in
  `docs/roms/licenses/star-catcher-LICENSE.txt`; the full source is
  the generator script `docs/roms/licenses/star-catcher-source.py`
  (a tiny HuC6280 assembler subset plus the game — run it and it
  emits the exact ROM below).
- File: `docs/roms/star-catcher.pce` (32 KB HuCard)
  sha256 `3c17c19040f322d769e3c8aaf2dcaa40cbb728cd4bedd3fa88a8b0e41a9a2813`

## TurboGrafx room — link cards (not hosted here)

### Santatlantean — Aetherbyte
- Coding and music by Andrew Darovich, artwork by Paul Weller. Free
  to download from the maker; no redistribution license stated, so
  not hosted here.
- Maker's page: https://www.aetherbyte.com/aetherbyte-santatlantean_for_pc-engine_and_turbografx-16.html

### Reflectron — Aetherbyte Studios
- Free (name-your-price) from the maker; no redistribution license
  stated, so not hosted here.
- Maker's page: https://aetherbyte.itch.io/reflectron

### Nantettatte Engine — Aetherbyte Studios
- Made for the PC Engine 30th anniversary. Free (name-your-price)
  from the maker; no redistribution license stated, so not hosted
  here.
- Maker's page: https://aetherbyte.itch.io/nantettatte-engine

### Atlantean — Aetherbyte Studios
- Paid game (the first new HuCard release in 20 years when it landed
  in 2014), so not hosted here — buy the ROM from the maker.
- Maker's page: https://aetherbyte.itch.io/atlantean

### Shmoop & Sk1b: Yarn Patrol — damijin
- Free .pce ROM from the maker; no redistribution license stated, so
  not hosted here.
- Maker's page: https://damijin.itch.io/yarn-patrol

## Atari 2600 room — hosted here (play in-page)

### 2048 2600 — Carlos Duarte do Nascimento (Chester)
- A port of 2048 by Gabriele Cirulli (also MIT). MIT license —
  license text in `docs/roms/licenses/2048-2600-LICENSE.txt`.
  Cartridge label art by Jenn Harrison is not part of the ROM and
  is not hosted here.
- Source: https://github.com/chesterbr/2048-2600
- File: `docs/roms/2048-2600.a26` (2 KB, the maker's own
  `2048.bin`, unchanged)
  sha256 `c85dc2204299b0a29209d3f80ae112678c171dab216719593625647d2436f1e1`

### Berta and Butterflies — vandalton
- MIT license — license text in
  `docs/roms/licenses/berta-and-butterflies-LICENSE.txt`.
- Source: https://github.com/vandalton/BertaAndButterflies
- File: `docs/roms/berta-and-butterflies.a26` (4 KB, the maker's
  v1.00 NTSC English release ROM, unchanged)
  sha256 `3e0efbbf4aba069cbe06d5bf2795c2110914aa40e378743cfcc40321aae3928d`

### Core Escape — Murilo M. Grosso
- CC0 1.0 Universal (public domain dedication) — license text in
  `docs/roms/licenses/core-escape-LICENSE.txt`.
- Source: https://github.com/MuriloMGrosso/Core-Escape
- File: `docs/roms/core-escape.a26` (4 KB, the maker's
  `bin/core-escape.asm.bin`, unchanged)
  sha256 `e0f65c4835ebfc709ab6710d79e04a7341c37de29a9bb439a740c02f789b0e75`

### Dungeon Deck — Joshua Pierre Bourgeot (dragonsploder)
- A card-dungeon game based on Scoundrel. MIT license — license
  text in `docs/roms/licenses/dungeon-deck-LICENSE.txt`.
- Source: https://github.com/dragonsploder/DungeonDeck
- File: `docs/roms/dungeon-deck.a26` (4 KB, the maker's
  `bin/DungeonDeck.dasm.rom`, unchanged)
  sha256 `60a46f0e547f7a32ad6ddd23c880bc66253411b1dc6acd4529108ff08f09f771`

### Pipes 2600 — Alexandre Brisighello Filho (albf)
- Written in batari Basic. MIT license — license text in
  `docs/roms/licenses/pipes-2600-LICENSE.txt`.
- Source: https://github.com/albf/pipes-2600
- File: `docs/roms/pipes-2600.a26` (8 KB, the maker's
  `pipe2600.bin`, unchanged)
  sha256 `5313fe8d2733d7d8e0ce5b53c4708552b8fb4daffe25fb5fb841cee350e7ff60`

### Legendary Spear — DChristianson
- MIT license — license text in
  `docs/roms/licenses/legendary-spear-LICENSE.txt`.
- Source: https://github.com/DChristianson/legendary-spear
- File: `docs/roms/legendary-spear.a26` (2 KB, the maker's v1.1
  NTSC release ROM, unchanged)
  sha256 `cd11f5a7f3dc0061873affc29153e8a556d76887f129ea24706ce95c8e8ff833`

## Atari 2600 room — link cards (not hosted here)

### AStar — Aaron Curtis
- The free edition (8 levels) is GPL-3.0-or-later, but its AtariVox
  driver code is not covered by that license, so it is not hosted
  here — build the free edition from the maker's source, without
  the AtariVox drivers, and drop the `.a26` in. The 24-level
  cartridge edition is sold by AtariAge and is not part of the
  free release.
- Maker's page: https://github.com/hippopotamus-prime/astar-free

### Spider Web — D Cooper Dalrymple
- LGPL-3.0, free from the maker's releases; not hosted here so the
  exact source stays with the maker. Download the NTSC `.bin`
  there and drop it in inside the Atari room (in-room `.bin` plays
  as Atari; in the lobby `.bin` stays ambiguous and never
  auto-routes).
- Maker's page: https://github.com/relic-se/vcs-spider

## BUY & DROP IN shelves — paid picks (not hosted, not sold here)

53 picks. Preview art on these cards is each maker's own cover or
screenshot art, resized to 512×384 and bundled same-origin in
`docs/assets/previews/` so the page makes zero external requests —
credited here and on the page; makers, open an issue and I'll swap or
remove yours. Compatibility notes that matter (NES mapper 30/69,
Atari DPC+/CDF bankswitching, Neo Geo `neogeo.zip` BIOS, HuCard 1MB
ceiling) are on the cards themselves.

### NES — 12 paid picks

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Micro Mages | $9.99 | https://morphcatgames.itch.io/micromages |
| Alwa's Awakening: The 8-Bit Edition | $9.99 | https://eldenpixels.itch.io/alwas-awakening-the-8-bit-edition |
| Project Blue | $10.00 | https://toggleswitch.itch.io/projectblue |
| Witch n' Wiz | $9.99 | https://mhughson.itch.io/witch-n-wiz |
| Lizard | $10.00 | https://rainwarrior.itch.io/lizard |
| Battle Kid: Fortress of Peril | $10.00 | https://8bitlegit.itch.io/battle-kid-fortress-of-peril |
| Trophy | $10.00 | https://6502collective.itch.io/trophy |
| Twin Dragons | $9.00 | https://broke-studio.itch.io/twin-dragons |
| Orebody: Binder's Tale | $9.99 | https://orebodyinc.itch.io/orebody-binders-tale |
| Nebs 'n Debs | $9.99 | https://dullahan-software.itch.io/nebs-n-debs |
| Eyra, the Crow Maiden | $10.00 | https://www.second-dimension.com/store/eyra-the-crow-maiden |
| NEScape! | $10.00 | https://khangames.itch.io/nescape |

### SNES — 1 paid pick

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Yo-Yo Shuriken | $5.00 | https://drludos.itch.io/yo-yo-shuriken |

### Game Boy / Game Boy Color — 10 paid picks

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Infinity | $22.99 | https://incube8games.com/products/infinity-gbc-digital-edition |
| The Machine | $14.99 | https://incube8games.com/products/the-machine-gbc-digital-edition |
| Zephyr's Pass | $13.99 | https://incube8games.com/products/zephyrs-pass-gbc-digital-edition |
| Metamorphosis Collection | $13.99 | https://incube8games.com/products/metamorphosis-collection-gbc-digital-edition |
| The Mayor of Sanctuary | $12.99 | https://incube8games.com/products/the-mayor-of-sanctuary-gbc-digital-edition |
| UNEARTHED | $12.00 | https://benjelter.itch.io/unearthed |
| Hermano | €9.99 | https://patmorita.itch.io/hermano-game-boy |
| Dango Dash | $8.99 | https://incube8games.com/products/dango-dash-gbc-digital-edition |
| Wing Warriors | $6.99 | https://incube8games.com/collections/digital-editions/products/wing-warriors-gbc-digital-edition |
| My Friendly Little Island | $3.00 | https://playinstinct.itch.io/my-friendly-little-island |

### GBA — 5 paid picks

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Goodboy Galaxy | $20.00 | https://goodboygalaxy.itch.io/goodboy-galaxy-gba |
| Xeno Crisis | £17.99 | https://shop.bitmapbureau.com/products/xeno-crisis-gba-rom-download |
| Inky and the Alien Aquarium | $12.00 | https://pocket-pulp.itch.io/inky-and-the-alien-aquarium |
| Discrete Orange | $12.99 | https://incube8games.com/products/discrete-orange-gba-digital-edition |
| Kien | $9.99 | https://incube8games.com/products/kien-gba-digital-edition |

### Genesis / Mega Drive — 9 paid picks

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Xeno Crisis | £17.99 | https://shop.bitmapbureau.com/collections/mega-drive/products/xeno-crisis-sega-mega-drive-genesis-rom-download |
| Tanglewood | $17.99 | https://www.gog.com/en/game/tanglewoodr |
| Demons of Asteborg | €17.99 | https://neofid-studios.com/products/demons-of-asteborg-rom-file |
| Astebros | €17.99 | https://neofid-studios.com/products/pre-order-astebros-rom-file |
| Arkagis Revolution | $9.99 | https://arkagis.itch.io/arkagis-revolution |
| The Curse of Illmoore Bay | $20.00 | https://seconddimensionllc.itch.io/the-curse-of-illmoore-bay |
| The Cursed Legacy | $9.99 | https://broke-studio.itch.io/the-cursed-legacy |
| Alice Sisters | $12.00 | https://orionsoft.itch.io/alice-sisters |
| Mega Slow Mole | $12.00 | https://slowmolestudio.itch.io/mega-slow-mole |

### TurboGrafx-16 / PC Engine — 2 paid picks

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Atlantean | $10.00 | https://aetherbyte.itch.io/atlantean |
| Strife Sisters | $10.00 | https://laconic-software.itch.io/strife-sisters |

### Atari 2600 — 10 paid picks

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Lady Bug | $10.00 | https://champ.games/store/ols/products/rom-lady-bug |
| Squish 'Em Deluxe | $10.00 | https://champ.games/store/ols/products/rom-squish-em-deluxe |
| Juno First | $10.00 | https://champ.games/store/ols/products/rom-juno-first |
| Star Castle Arcade | $10.00 | https://champ.games/store/ols/products/rom-star-castle-arcade |
| Bobby Is Home | $4.99 | https://hammersdev.itch.io/bobby-is-home |
| Fate of a Bait | $4.99 | https://hammersdev.itch.io/fate-of-a-bait |
| Minigun Miner | $4.99 | https://drludos.itch.io/minigun-miner |
| Mission ARK | $7.99 | https://artefacto.itch.io/mission-ark |
| Harry Peril | $7.99 | https://artefacto.itch.io/harry-peril |
| Alpha Fighter | $3.99 | https://artefacto.itch.io/alpha-fighter |

### Arcade (Neo Geo homebrew) — 4 paid picks

| Game | Price (checked 2026-12-15) | Buy from the maker |
|---|---|---|
| Xeno Crisis (Neo Geo) | £17.99 | https://shop.bitmapbureau.com/collections/neo-geo-mvs/products/xeno-crisis-neo-geo-aes-mvs-rom-download |
| Cyborg Force | $9.97+ | https://ozzyouzo.itch.io/cyborg-force |
| Captain Barrel | $9.97+ | https://ozzyouzo.itch.io/captain-barrel |
| Yo-Yo Shuriken (Neo Geo) | $6.99 | https://drludos.itch.io/yo-yo-shuriken-neo-geo |
## Emulators and art

- **JSNES 3.1.0** (NES) by Ben Firshman and contributors, Apache License
  2.0, bundled unmodified in `docs/vendor/jsnes/` (license text alongside).
  Source: https://github.com/bfirsh/jsnes
  Supported mappers: 0, 1, 2, 3, 4, 5, 7, 9, 11, 34, 38, 66, 71, 79, 94,
  118, 119, 140, 180, 240, 241.
- **Snes9x** (SNES) compiled to WebAssembly via the `@wasm-gaming/snes9x-wasm`
  package (wrapper MIT; Snes9x itself under its own license, which permits
  non-commercial use — this arcade is free, with no ads, sales, or
  donations). Bundled in `docs/vendor/snes9x/` with the Snes9x license text.
  Sources: https://github.com/snes9xgit/snes9x and
  https://github.com/wasm-gaming/snes9x-wasm
- **mGBA** (GBA / Game Boy / Game Boy Color) compiled to WebAssembly via the
  `@wasm-gaming/mgba-wasm` package, Mozilla Public License 2.0. Bundled in
  `docs/vendor/mgba/` with the MPL-2.0 license text.
  Sources: https://github.com/mgba-emu/mgba and
  https://github.com/wasm-gaming/mGBA-wasm
- **FBNeo / FinalBurn Neo** (Arcade) compiled to WebAssembly via the
  `@wasm-gaming/fbneo-wasm` package (v0.4.1; wrapper MIT). FBNeo itself is
  under its own non-commercial license (full text bundled in
  `docs/vendor/fbneo/FBNEO-LICENSE.txt`): no selling or monetary profit, no
  asking for donations for projects using it, changes to the source made
  public, license text included verbatim, and no distributing it with ROM
  images without the legal right to do so. This arcade is free, with no
  ads, sales, or donations, and ships no ROMs or BIOS files — players bring
  their own sets. Sources: https://github.com/finalburnneo/FBNeo and
  https://github.com/wasm-gaming/fbneo-wasm
- **BlastEm** (Genesis / Mega Drive) compiled to WebAssembly via the
  `@wasm-gaming/blastem-wasm` package (v0.3.1; BlastEm revision
  `6d1a7447ee9e`), GNU General Public License 3.0 or later. Bundled in
  `docs/vendor/blastem/` with the GPL license text
  (`BLASTEM-LICENSE.txt`) and the package's third-party notices
  (`THIRD_PARTY_NOTICES.md` — SDL2, zlib, Zstandard, Nuklear, Roboto).
  Corresponding source: https://www.retrodev.com/blastem/ (upstream
  repository: https://www.retrodev.com/repos/blastem) and the packaging
  repository https://github.com/wasm-gaming/blastem-wasm — the exact
  bundled SDK source is in this repo, so its source is available here.
- Local changes to the vendored WASM packages:
  - For privacy, the settings store in `snes9x.config.js` /
    `mgba.config.js` is patched to keep nothing (no localStorage), and all
    engines are started with persistence disabled (`persist: null`), so no
    save data, settings, or cartridge bytes are ever written to browser
    storage.
  - `blastem.sdk.js` gains a `setMuted()` method (a WebAudio gain node in
    SDL2's audio graph), because upstream exposes no volume/mute option.
    Marked in the file header; same GPL-3.0-or-later license.
  - `fbneo.sdk.js` gains the same `setMuted()` method, for the same reason.
    Marked in the file header; the change is public in this repo, as the
    FBNeo license requires, under the same non-commercial terms.
- **JSPCE** (TurboGrafx-16 / PC Engine) by yhzmr442, MIT License,
  bundled byte-identical to upstream in `docs/vendor/jspce/`
  (`PCE.js`, 83,647 bytes, ~14.8 KB gzipped; license text alongside).
  Source: https://github.com/yhzmr442/jspce
  It is lazy-loaded same-origin only when the TurboGrafx room plays a
  game. Audit before bundling: the engine contains no localStorage,
  IndexedDB, cookie, or network code, and its backup RAM is disabled
  upstream, so nothing persists. No engine patch was needed — the
  room's wrapper in `docs/app.js` replaces the engine's built-in
  keyboard listeners with the arcade's unified keyboard/touch pad
  (driving the engine's own button methods), follows its intended
  display width per dot-clock mode, and mutes via its volume gain.
  Scope, honestly: HuCard cartridges up to 1 MB. No CD-ROM² /
  TurboGrafx-CD games (they need a System Card and disc image — no
  BIOS is hosted or accepted here), no SuperGrafx, no Street
  Fighter II'-style bank switching, and no save states (the SAVE /
  LOAD buttons are disabled in that room rather than faked).
- **Javatari 5.0.4** (Atari 2600) by Paulo Augusto Peccin, GNU
  Affero General Public License v3.0, bundled in
  `docs/vendor/javatari/` (license text alongside, ~312 KB
  gzipped, lazy-loaded same-origin only when the Atari room plays
  a game). Source: https://github.com/ppeccin/javatari.js
  Two minimal privacy modifications, documented in
  `docs/vendor/javatari/MODIFICATIONS.md`: (1) every
  `localStorage` reference renamed to an in-memory object, so
  preferences, recent cartridges, ROM-format choices, and save
  states live only in tab memory and nothing is written to
  browser storage (upstream would otherwise store copies of
  loaded cartridges); (2) the NetPlay server address blanked, so
  the engine's NetPlay WebSocket/WebRTC code and keepalive fetch
  can never connect anywhere. The corresponding source of the
  modified version is the bundled `javatari.js` file itself,
  published in this repository under the same AGPL-3.0 license.
  The room wrapper also disables URL parameters, the
  recent-cartridge dialog, the engine touch overlay and console
  panel/menu bar, and engine fullscreen, and drives the joystick
  and console switches (SELECT, RESET, difficulty) through the
  engine's own control socket. Scope, honestly: joystick games
  and save states (tab memory only) work; paddle-dial games do
  not play properly — there is no paddle controller in this
  room, and the shelf says so.
- Background art (`docs/assets/backgrounds/`) is original generated pixel
  art created for this arcade — an era-themed lineup of generic hero
  archetypes per room (lobby, NES, Game Boy, SNES, Genesis, GBA, Arcade, TurboGrafx, Atari), no franchise
  characters. Animated WebP with a static frame for reduced-motion
  visitors; landscape compositions on wider screens and dedicated
  portrait compositions on phones; only the current room's background
  for the current screen size is loaded.
- Shelf preview images (`docs/assets/previews/`):
  - Playable games: real gameplay screenshots captured by running the
    bundled ROMs in their emulators — same licenses as the games.
  - BUY & DROP IN cards: the makers' own cover or screenshot art,
    resized to 512×384 WebP and bundled same-origin (never hotlinked),
    credited in the BUY & DROP IN section above.
  - Free NES link cards: original pixel-art illustrations created for this
    arcade, evoking each game's genre. Not screenshots, not makers' art.
  - Other free link cards: typographic tiles created for this arcade.
    Not screenshots, not makers' art.

- The in-browser patcher (`docs/patcher.js`) is an original implementation
  written for this arcade (IPS including RLE and truncation, BPS and UPS
  with CRC32 verification of base ROM, result, and patch file). No patches
  are hosted here: the player supplies both the base ROM and the patch,
  patching happens locally in the tab, and the patched game is played
  in-tab only — it is not stored or offered as a download.

Pocket Retro is a fan-made player and is not affiliated with Nintendo, Sega,
SNK, NEC, Konami, Atari, or any console or arcade maker. Console names are used only to say which
cartridges each room plays.
