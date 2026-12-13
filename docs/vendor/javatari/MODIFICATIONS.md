# Javatari in Pocket Retro — modifications and source availability

The Atari 2600 room runs on **Javatari 5.0.4** by Paulo Augusto Peccin,
licensed under the **GNU Affero General Public License v3.0**
(full text in `JAVATARI-LICENSE.txt` next to this file).

- Upstream source: https://github.com/ppeccin/javatari.js
- Bundled file: `javatari.js` in this folder — the upstream
  `release/stable/5.0/embedded/javatari.js` (668,731 bytes) with the
  two minimal privacy modifications below, and nothing else changed.
  The corresponding source of the modified version is that file
  itself, published in this repository under the same AGPL-3.0
  license, so anyone who plays in the Atari room can get the exact
  source of the engine that runs their cartridge.

## Modifications (2026-12-13)

1. **Persistence off.** Every `localStorage` reference in the engine
   (21 occurrences: user preferences, the recent-ROM store that would
   otherwise keep copies of loaded cartridges, per-ROM format
   choices, the last-loaded-URL value, and save-state slots) is
   renamed to `javatariMemoryStorage`, a plain in-memory object
   declared at the top of the file. Preferences, recent cartridges,
   and save states therefore live only in the tab's memory and are
   gone when the tab closes; the engine writes nothing to browser
   storage and sets no cookies.
2. **Network off.** The NetPlay server address
   (`SERVER_ADDRESS`, upstream `webmsx.azurewebsites.net/`) is
   blanked to `""`. With no server address, the engine's NetPlay
   WebSocket/WebRTC code and its keepalive fetch can never connect
   anywhere. The room also hides the engine's own menu bar and
   console panel, so NetPlay is not reachable from the UI either.

Everything else — emulation, cartridge format detection, console
switches, save states — is upstream code, unmodified. The room's
wrapper in `docs/app.js` lazy-loads this file same-origin only when
the Atari room plays a game, configures it (no URL parameters, no
recent-cartridge dialog, no touch overlay, no engine fullscreen),
and drives the joystick and console switches through the engine's
own control socket.
