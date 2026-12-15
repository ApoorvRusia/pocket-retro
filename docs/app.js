'use strict';
/* Pocket Retro — arcade lobby + console rooms.
   Engines are bundled same-origin and loaded on demand:
   NES = JSNES, SNES = Snes9x WASM, Game Boy/GBA = mGBA WASM, Genesis = BlastEm WASM,
   Arcade = FBNeo WASM (bring-your-own .zip sets; no ROMs or BIOS hosted),
   TurboGrafx = JSPCE (pure JS, HuCard only; lazy-loaded in that room only),
   Atari 2600 = Javatari (pure JS, AGPL-3.0; lazy-loaded in that room only,
   persistence + NetPlay patched off — see vendor/javatari/MODIFICATIONS.md).
   No external requests. Dropped files live only in tab memory;
   emulator persistence is disabled (persist: null, settings store patched off).
   Fan patches (.ips/.bps/.ups) are applied locally by patcher.js. */
import { applyPatch, detectPatchFormat } from './patcher.js';

const $ = (id) => document.getElementById(id);
const lobbyView = $('lobbyView'), roomView = $('roomView');
const statusEl = $('status'), lobbyStatus = $('lobbyStatus');
const splash = $('splash'), gameNameEl = $('gameName'), pressEl = $('pressStart');
const led = $('led'), screenEl = $('screen'), mountEl = $('screenMount');
const btnPause = $('btnPause'), btnReset = $('btnReset'), btnMute = $('btnMute');
const btnSave = $('btnSave'), btnLoad = $('btnLoad');

/* Era backgrounds: only the current room's art loads, animated unless the
   visitor prefers reduced motion (then the static frame). Phones get the
   dedicated portrait composition, wider screens the landscape one — never
   both. Same-origin. */
const bgImg = $('bgImg');
const introImg = $('introImg');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const phoneScreen = window.matchMedia('(max-width: 640px)');
/* Versioned asset URL: a stale/partial cached copy of the animated
   art on a phone must not stick — bump with app.js cache-bust. */
const BG_V = '?v=21';
const bgUrl = (key) => 'assets/backgrounds/' + key + '.webp' + BG_V;
let bgRoom = null, bgToken = 0;
let bgReady = Promise.resolve(false);
function loadBg(key) {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => {
      (im.decode ? im.decode().catch(() => {}) : Promise.resolve())
        .then(() => resolve(true));
    };
    im.onerror = () => resolve(false);
    im.src = bgUrl(key);
  });
}
/* Decode-before-swap: the visible background only changes once the
   new art has actually loaded, so a slow or failed animated WebP
   never leaves a broken-image icon or a solid page. If the animated
   file fails, fall back to the static frame of the same room. */
function setBackground(room) {
  const anim = !reducedMotion.matches;
  const key = room + (phoneScreen.matches ? '-phone' : '') + (anim ? '-anim' : '');
  if (bgRoom === key) return bgReady;
  bgRoom = key;
  const token = ++bgToken;
  const staticKey = room + (phoneScreen.matches ? '-phone' : '');
  const applyBg = (useKey) => {
    bgImg.src = bgUrl(useKey);
    bgImg.classList.toggle('pixel', useKey.endsWith('-anim'));
    bgImg.classList.add('loaded');
    /* Fullscreen + intro carry the same artwork; same URL, so
       they reuse the already-loaded asset. */
    document.documentElement.style.setProperty(
      '--room-bg', 'url("' + bgUrl(useKey) + '")');
    if (introImg) introImg.src = bgUrl(useKey);
  };
  bgReady = (async () => {
    /* Intro views (lobby + rooms): paint the fast static frame
       first so the intro never plays over a blank page on a cold
       cache, then swap the animated art in when it has decoded.
       The animated download starts only after the static frame
       is in, so the two never compete for bandwidth on a slow
       connection; if the animated file fails, the static frame
       simply stays. */
    if (anim) {
      if (await loadBg(staticKey)) {
        if (token === bgToken) {
          applyBg(staticKey);
          loadBg(key).then((ok) => {
            if (ok && token === bgToken) applyBg(key);
          });
        }
        return true;
      }
      const ok = await loadBg(key);
      if (ok && token === bgToken) applyBg(key);
      return ok;
    }
    let useKey = key;
    let ok = await loadBg(key);
    if (!ok && anim) { useKey = staticKey; ok = await loadBg(staticKey); }
    if (ok && token === bgToken) applyBg(useKey);
    return ok;
  })();
  return bgReady;
}
for (const mq of [reducedMotion, phoneScreen]) {
  if (mq.addEventListener) {
    mq.addEventListener('change', () => {
      bgRoom = null;
      setBackground(routeFromHash() || 'lobby');
    });
  }
}

/* Animated lobby tiles: the door's small static tile frame paints
   first (CSS), then a tile-sized animated WebP swaps in only while
   that door is on screen. Scrolling it away (or entering a room,
   which hides the lobby) removes the animated source, so off-screen
   doors cost no decode. Reduced motion never fetches the animated
   file, and only the current orientation's set is ever requested:
   portrait posters on phones, landscape tiles on wider screens. */
const doorEls = Array.from(document.querySelectorAll('#lobbyView .door'));
const visibleDoors = new Set();
function doorAnimUrl(door) {
  return 'assets/tiles/' + door.dataset.room +
    (phoneScreen.matches ? '-phone' : '') + '-anim.webp?v=27';
}
function pauseDoorArt(door) {
  door._artToken = (door._artToken || 0) + 1;
  const img = door.querySelector('.door-art');
  img.classList.remove('playing');
  img.removeAttribute('src');
  door.dataset.art = reducedMotion.matches ? 'static' : 'paused';
}
function playDoorArt(door) {
  if (reducedMotion.matches || document.hidden || lobbyView.hidden ||
      !visibleDoors.has(door)) {
    pauseDoorArt(door);
    return;
  }
  const img = door.querySelector('.door-art');
  const url = doorAnimUrl(door);
  if (img.classList.contains('playing') && img.src.endsWith(url)) return;
  const token = (door._artToken = (door._artToken || 0) + 1);
  door.dataset.art = 'loading';
  const probe = new Image();
  probe.onload = () => {
    (probe.decode ? probe.decode().catch(() => {}) : Promise.resolve())
      .then(() => {
        if (token !== door._artToken || !visibleDoors.has(door) ||
            reducedMotion.matches || document.hidden || lobbyView.hidden) return;
        img.src = url;
        img.classList.add('playing');
        door.dataset.art = 'playing';
      });
  };
  probe.onerror = () => {
    if (token === door._artToken) door.dataset.art = 'static';
  };
  probe.src = url;
}
function refreshDoorArt() {
  for (const door of doorEls) {
    if (visibleDoors.has(door)) playDoorArt(door);
    else pauseDoorArt(door);
  }
}
if ('IntersectionObserver' in window) {
  const doorObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        visibleDoors.add(entry.target);
        playDoorArt(entry.target);
      } else {
        visibleDoors.delete(entry.target);
        pauseDoorArt(entry.target);
      }
    }
  }, { rootMargin: '240px 0px', threshold: 0.01 });
  for (const door of doorEls) {
    door.dataset.art = reducedMotion.matches ? 'static' : 'paused';
    doorObserver.observe(door);
  }
} else {
  for (const door of doorEls) visibleDoors.add(door);
  refreshDoorArt();
}
for (const mq of [reducedMotion, phoneScreen]) {
  if (mq.addEventListener) {
    mq.addEventListener('change', () => {
      for (const door of doorEls) pauseDoorArt(door);
      refreshDoorArt();
    });
  }
}
document.addEventListener('visibilitychange', refreshDoorArt);

const NES_GAMES = [
  { type:'play', title:'Pippa & the Last Lighthouse', img:'assets/previews/pippa-and-the-last-lighthouse.png', rom:'roms/pippa-and-the-last-lighthouse.nes', color:'#f6b93b',
    meta:'Ember-carrying platformer · 1P · by Apoorv Rusia', url:'https://github.com/ApoorvRusia/nes-demakes',
    credit:'by Apoorv Rusia — an original NES homebrew made for this shelf. Pippa, a tiny fox in an oversized yellow raincoat, carries the last ember up the cliff and across the causeway to relight the lighthouse and its outer beacon: 25 single-screen rooms, lantern checkpoints, rain, wind, ice, fog and tide. Controls: D-pad run, A jump / wall-jump, B dash, hold Down to shelter the ember (and brake on ice), Select hint, Start pause. Mapper 0; no save — one sitting.' },
  { type:'play', title:'Super Tilt Bro', img:'assets/previews/super-tilt-bro.png', rom:'roms/super-tilt-bro.nes', color:'#1e90ff',
    meta:'Versus platform fighter · 1–2P · by sgadrat', url:'https://sgadrat.itch.io/super-tilt-bro',
    credit:'by Sylvain Gadrat (sgadrat) and contributors. WTFPL — redistribution explicitly permitted; no-network UNROM build compiled from the official source.' },
  { type:'play', title:'Lan Master', img:'assets/previews/lan-master.png', rom:'roms/lan-master.nes', color:'#ffa502',
    meta:'NetWalk-style puzzler · 1P · by Shiru', url:'https://shiru.untergrund.net/software.shtml',
    credit:'by Shiru (2011). Public domain, per its manual. ROM from the maker’s own site.' },
  { type:'play', title:'Zooming Secretary', img:'assets/previews/zooming-secretary.png', rom:'roms/zooming-secretary.nes', color:'#ff6b81',
    meta:'Game & Watch-style arcade · 1P · Shiru + PinWizz', url:'https://shiru.untergrund.net/software.shtml',
    credit:'by Shiru and Alexei “PinWizz” Bespalko (2011). CC BY, per its manual. ROM from the maker’s own site.' },
  { type:'play', title:'Lawn Mower', img:'assets/previews/lawn-mower.png', rom:'roms/lawn-mower.nes', color:'#2ed573',
    meta:'Mow-the-lawn arcade · 1P · by Shiru', url:'https://shiru.untergrund.net/software.shtml',
    credit:'by Shiru (2011). Public domain, per its manual. ROM from the maker’s own site.' },
  { type:'play', title:'Chase', img:'assets/previews/chase.png', rom:'roms/chase.nes', color:'#eccc68',
    meta:'Maze chase · 1P · by Shiru', url:'https://shiru.untergrund.net/software.shtml',
    credit:'by Shiru (2012), public domain. ROM from the maker’s own site.' },
  { type:'play', title:'Concentration Room', img:'assets/previews/concentration-room.png', rom:'roms/concentration-room.nes', color:'#7bed9f',
    meta:'Card-matching · 1–2P / vs CPU · Damian Yerrick', url:'https://github.com/pinobatch/croom-nes',
    credit:'by Damian Yerrick (2010). GPL-3.0-or-later with the author’s exception permitting distribution of exact iNES copies; author’s own release build.' },
  { type:'play', title:'Annalog', img:'assets/previews/annalog.png', rom:'roms/annalog.nes', color:'#a55eea',
    meta:'Programming metroidvania · 1P · by Matthew D. Steele', url:'https://mdsteele.itch.io/annalog',
    credit:'by Matthew D. Steele (mdsteele). GPL-3.0-or-later — hosted unmodified under that license; source: github.com/mdsteele/annalog, license text in roms/licenses/annalog-LICENSE.txt. Author’s own release build (v1.0.0). Battery saves live only in the tab here.' },
  { type:'play', title:'Double Action Blaster Guys', img:'assets/previews/double-action-blaster-guys.png', rom:'roms/double-action-blaster-guys.nes', color:'#ff6b81',
    meta:'Single-screen arcade platformer · 1–2P · by NovaSquirrel', url:'https://novasquirrel.com/games.html',
    credit:'by NovaSquirrel. zlib license — redistribution permitted; license text in roms/licenses/double-action-blaster-guys-LICENSE.txt. Author’s own release build (v2).' },
  { type:'play', title:'Thwaite', img:'assets/previews/thwaite.png', rom:'roms/thwaite.nes', color:'#4b7bec',
    meta:'Missile-defense arcade · 1–2P co-op · by Damian Yerrick', url:'https://github.com/pinobatch/thwaite-nes',
    credit:'by Damian Yerrick. GPL-3.0-or-later — hosted unmodified under that license; source: github.com/pinobatch/thwaite-nes, license text in roms/licenses/thwaite-LICENSE.txt. Author’s own release build (v0.04). Note: flashing explosion effects.' },
  { type:'play', title:'GunTneR', img:'assets/previews/guntner.png', rom:'roms/guntner.nes', color:'#ff4757',
    meta:'Side-scrolling shoot-’em-up · 1P · by LoBlast', url:'https://github.com/langel/guntner',
    credit:'by LoBlast (langel). CC BY-SA 4.0 — hosted unchanged with attribution; license text in roms/licenses/guntner-LICENSE.txt. Author’s own release build (v1.3).' },
  { type:'play', title:'Ghosts and Graves', img:'assets/previews/ghosts-and-graves.png', rom:'roms/ghosts-and-graves.nes', color:'#7bed9f',
    meta:'Logic puzzle, 700 levels · 1P · by Anthony Bongers', url:'https://github.com/AnthonyBongers/GhostsAndGraves',
    credit:'by Anthony Bongers. Unlicense (public domain) — license text in roms/licenses/ghosts-and-graves-LICENSE.txt. Author’s own release build (1.0.3). Battery saves live only in the tab here.' },
  { type:'link', title:'Blade Buster', img:'assets/previews/blade-buster.webp', color:'#ff4757',
    meta:'Shoot-’em-up · 1P · High Level Challenge — free from the maker, then drop it in',
    url:'http://hlc6502.web.fc2.com/Bbuster.htm',
    credit:'by High Level Challenge. Free from the maker; no redistribution license stated, so not hosted here.' },
  { type:'link', title:'Alter Ego', img:'assets/previews/alter-ego.webp', color:'#ffa502',
    meta:'Puzzle platformer · 1P · Shiru / Denis Grachev — free from the maker, then drop it in',
    url:'https://shiru.untergrund.net/software.shtml',
    credit:'NES version by Shiru, design by Denis Grachev, music by Kulor. Freeware without a redistribution grant, so not hosted here.' },
  { type:'link', title:'Böbl', chip:'NAME YOUR PRICE', img:'assets/previews/bobl.webp', color:'#2ed573',
    meta:'Bubble platformer · 1P · Morphcat — free from the maker (needs a desktop emulator)',
    url:'https://morphcatgames.itch.io/bobl',
    credit:'by Morphcat Games. Free (name-your-price), no redistribution grant. Needs mapper 69 (FME-7), unsupported by this NES emulator — use Mesen or FCEUX.' },
  { type:'link', title:'Spacegulls', chip:'NAME YOUR PRICE', img:'assets/previews/spacegulls.webp', color:'#eccc68',
    meta:'Arcade action · 1–2P · Morphcat — free from the maker, then drop it in',
    url:'https://morphcatgames.itch.io/spacegulls',
    credit:'by Morphcat Games. Free (name-your-price), no redistribution grant, so not hosted here — drop the .nes in and it plays.' },
];

const SNES_GAMES = [
  { type:'link', title:'Space Rescue Squad', tile:'SPACE\nRESCUE\nSQUAD', color:'#4b7bec',
    meta:'Platformer demo · 1P · undisbeliever — free from the maker, then drop it in',
    url:'https://github.com/undisbeliever/space-rescue-squad',
    credit:'by undisbeliever. Code is zlib-licensed but game resources are restricted to the game itself, so the ROM is not re-hosted here — get the demo from the maker’s releases and drop the .sfc in.' },
  { type:'link', title:'Keeping SNES Alive!', tile:'KEEPING\nSNES\nALIVE!', color:'#70a1ff',
    meta:'Game-jam arcade · 1P · Dr. Ludos — free from the maker, then drop it in',
    url:'https://drludos.itch.io/keeping-snes-alive',
    credit:'by Dr. Ludos, made for Ludum Dare 46. Free ROM from the maker; not re-hosted here.' },
  { type:'link', title:'The Last Super', tile:'THE\nLAST\nSUPER', color:'#a55eea',
    meta:'Platformer · 1P · Dr. Ludos — from the maker, then drop it in',
    url:'https://drludos.itch.io/the-last-super',
    credit:'by Dr. Ludos, made for the SNES 30th birthday. Get the ROM from the maker; not re-hosted here.' },
];

const GBA_GAMES = [
  { type:'play', title:'Skyland', img:'assets/previews/skyland.png', rom:'roms/skyland.gba', color:'#a55eea',
    meta:'Real-time strategy · 1P · by evanbowman', url:'https://github.com/evanbowman/skyland-gba',
    credit:'by evanbowman. MPL-2.0 (repo license); ROM is the author’s own release build, hosted here under that license.' },
  { type:'play', title:'Blob Goes 3D', img:'assets/previews/blob-goes-3d.png', rom:'roms/blob-goes-3d.gba', color:'#2ed573',
    meta:'3D platformer, 15 levels · 1P · by MilanFIN', url:'https://milanfin.itch.io/blob-goes-3d',
    credit:'by MilanFIN. MIT license — redistribution permitted with the notice in roms/licenses/blob-goes-3d-LICENSE.txt. Author’s own release build (v1.1).' },
  { type:'play', title:'Nonogram Advance', img:'assets/previews/nonogram-advance.png', rom:'roms/nonogram-advance.gba', color:'#ffa502',
    meta:'Picross puzzles, 108 boards · 1P · by Emma Britton', url:'https://emmatothemax.itch.io/nonogram-advance',
    credit:'by Emma Britton. MIT license — redistribution permitted with the notice in roms/licenses/nonogram-advance-LICENSE.txt. Author’s own emulator (SRAM) release build (v0.9.5).' },
  { type:'play', title:'Attack on Voxelburg', img:'assets/previews/attack-on-voxelburg.png', rom:'roms/attack-on-voxelburg.gba', color:'#ff6b81',
    meta:'Voxel-terrain 3D action · 1P · by John Tsiombikas', url:'https://nuclear.itch.io/attack-on-voxelburg',
    credit:'by John Tsiombikas (nuclear). GPL-3.0-or-later — hosted unmodified under that license; source: github.com/MutantStargoat/voxelburg, license text in roms/licenses/attack-on-voxelburg-LICENSE.txt. Author’s own jam release build.' },
  { type:'link', title:'Varooom 3D', tile:'VAROOOM\n3D', color:'#ff9f43',
    meta:'60fps 3D racer · 1P · GValiente — free from the maker, then drop it in',
    url:'https://gvaliente.itch.io/varooom-3d',
    credit:'by GValiente, Kaappis and tempest. Source and assets are open (zlib/CC) in the Butano repo; the ROM itself is distributed by the maker on itch.io, so it is not re-hosted here.' },
  { type:'link', title:'Butano Fighter', tile:'BUTANO\nFIGHTER', color:'#2ed573',
    meta:'Shoot-’em-up · 1P · GValiente — free from the maker, then drop it in',
    url:'https://gvaliente.itch.io/butano-fighter',
    credit:'by GValiente. Open-source showcase for the Butano engine; ROM from the maker on itch.io, not re-hosted here.' },
  { type:'link', title:'Goodboy Galaxy DEMO', tile:'GOODBOY\nGALAXY\nDEMO', color:'#4b7bec',
    meta:'Exploration platformer demo · 1P · Goodboy Galaxy — free demo from the maker',
    url:'https://goodboygalaxy.itch.io/goodboy-galaxy-demo',
    credit:'by Goodboy Galaxy (exelotl and team). The demo is free from the maker and the full game is commercial; neither is re-hosted here — drop the demo .gba in and it plays.' },
];

const GAMEBOY_GAMES = [
  { type:'play', title:'Tobu Tobu Girl Deluxe', img:'assets/previews/tobu-tobu-girl-deluxe.png', rom:'roms/tobu-tobu-girl-deluxe.gb', color:'#9bbc0f',
    meta:'Vertical climber, GB + Color · 1P · Tangram Games', url:'https://tangramgames.itch.io/tobu-tobu-girl-deluxe',
    credit:'by Tangram Games (Simon Larsen), music by potato-tan. Code MIT, all assets (images, text, sound, music) CC BY 4.0 — redistribution permitted with attribution; license summary in roms/licenses/tobu-tobu-girl-deluxe-LICENSE.txt. Maker\u2019s own free ROM build (tobudx.gb).' },
  { type:'play', title:'\u00b5City', img:'assets/previews/ucity.png', rom:'roms/ucity.gbc', color:'#306230',
    meta:'City builder, Game Boy Color · 1P · Antonio Ni\u00f1o D\u00edaz', url:'https://github.com/AntonioND/ucity',
    credit:'by Antonio Ni\u00f1o D\u00edaz (AntonioND). GPL-3.0-or-later code (GBT Player BSD-2-Clause), graphics and music CC BY-SA 4.0 — hosted unmodified; source: github.com/AntonioND/ucity, license summary in roms/licenses/ucity-LICENSE.txt. Author\u2019s own release build (v1.3). Battery saves live only in the tab here.' },
  { type:'play', title:'Little Green Blob', img:'assets/previews/little-green-blob.png', rom:'roms/little-green-blob.gbc', color:'#8bac0f',
    meta:'Game Boy Color platformer, 20 levels · 1P · by MilanFIN', url:'https://milanfin.itch.io/little-green-blob',
    credit:'by MilanFIN. MIT license — redistribution permitted with the notice in roms/licenses/little-green-blob-LICENSE.txt. Author’s own release build (v1.1).' },
  { type:'play', title:'Libbet and the Magic Floor', img:'assets/previews/libbet.png', rom:'roms/libbet.gb', color:'#9bbc0f',
    meta:'Game Boy floor-covering puzzle · 1P · Damian Yerrick', url:'https://github.com/pinobatch/libbet',
    credit:'by Damian Yerrick, based on Magic Floor by Martin Korth. zlib license — redistribution permitted; license text in roms/licenses/libbet-LICENSE.txt. Author’s own release build (v0.08).' },
  { type:'play', title:'Geometrix', img:'assets/previews/geometrix.png', rom:'roms/geometrix.gbc', color:'#8bac0f',
    meta:'Match-3 puzzler, GB + Color · 1P · Antonio Ni\u00f1o D\u00edaz', url:'https://github.com/AntonioND/geometrix',
    credit:'by Antonio Ni\u00f1o D\u00edaz (AntonioND). GPL-3.0-or-later — hosted unmodified under that license; source: github.com/AntonioND/geometrix, license text in roms/licenses/geometrix-LICENSE.txt. Author\u2019s own ROM from the source repo.' },
  { type:'play', title:'Big2Small', img:'assets/previews/big2small.png', rom:'roms/big2small.gb', color:'#0f380f',
    meta:'Size-shifting puzzle, GB + Color · 1P · Matthew D. Steele', url:'https://mdsteele.games/big2small/',
    credit:'by Matthew D. Steele (mdsteele). GPL-3.0-or-later — hosted unmodified under that license; source: github.com/mdsteele/big2small, license text in roms/licenses/big2small-LICENSE.txt. Author\u2019s own release build (v1.0.0).' },
  { type:'link', title:'Deadeus', chip:'NAME YOUR PRICE', tile:'DEADEUS', color:'#306230',
    meta:'Horror adventure, 11 endings · 1P · -IZMA- — pay-what-you-want from the maker, then drop it in',
    url:'https://izma.itch.io/deadeus',
    credit:'by -IZMA-, music by Stuart Busby. Pay-what-you-want from the maker; no redistribution license stated, so not hosted here — drop the .gb in above and it plays.' },
  { type:'link', title:'Dangan GB', tile:'DANGAN\nGB', color:'#9bbc0f',
    meta:'Boss-rush bullet-hell shooter · 1P · snorpung — free from the maker, then drop it in',
    url:'https://snorpung.itch.io/dangan-gb',
    credit:'by snorpung and nordloef. Free from the maker; no redistribution license stated, so not hosted here — drop the .gb in above and it plays.' },
  { type:'link', title:'Sheep It Up!', tile:'SHEEP\nIT UP!', color:'#8bac0f',
    meta:'Velcro-climbing arcade · 1P · Dr. Ludos — free from the maker, then drop it in',
    url:'https://drludos.itch.io/sheep-it-up',
    credit:'by Dr. Ludos. Free ROM from the maker; not re-hosted here — drop the .gb in above and it plays.' },
  { type:'link', title:'Soul Void', tile:'SOUL\nVOID', color:'#0f380f',
    meta:'Dark narrative exploration · 1P · Kadabura — free from the maker, then drop it in',
    url:'https://kadabura.itch.io/soul-void',
    credit:'by Kadabura. Free from the maker; no redistribution license stated, so not hosted here — drop the .gb in above and it plays.' },
];

const GENESIS_GAMES = [
  { type:'play', title:'Tank Battle', img:'assets/previews/tank-battle.png', rom:'roms/tank-battle.bin', color:'#2ed573',
    meta:'Top-down tank combat arena · 1–2P · by Luis Montes', url:'https://github.com/monteslu/retro-homebrew-games',
    credit:'by Luis Montes (retro-homebrew-games). MIT license — redistribution permitted with the license notice, which ships in roms/RETRO-HOMEBREW-GAMES-LICENSE.txt. ROM is the author’s own release build (build-26).' },
  { type:'play', title:'Space Shooter', img:'assets/previews/space-shooter.png', rom:'roms/space-shooter.bin', color:'#4b7bec',
    meta:'Vertical shooter with co-op · 1–2P · by Luis Montes', url:'https://github.com/monteslu/retro-homebrew-games',
    credit:'by Luis Montes (retro-homebrew-games). MIT license; author’s own release build (build-26), license notice in roms/.' },
  { type:'play', title:'Battle 4Tris', img:'assets/previews/battle-4tris.png', rom:'roms/battle-4tris.bin', color:'#a55eea',
    meta:'Competitive falling blocks, garbage lines · 1–2P · by Luis Montes', url:'https://github.com/monteslu/retro-homebrew-games',
    credit:'by Luis Montes (retro-homebrew-games). MIT license; author’s own release build (build-26), license notice in roms/.' },
  { type:'play', title:'Snake Arena', img:'assets/previews/snake.png', rom:'roms/snake.bin', color:'#7bed9f',
    meta:'Classic snake, competitive mode · 1–2P · by Luis Montes', url:'https://github.com/monteslu/retro-homebrew-games',
    credit:'by Luis Montes (retro-homebrew-games). MIT license; author’s own release build (build-26), license notice in roms/.' },
  { type:'play', title:'Breakout', img:'assets/previews/breakout.png', rom:'roms/breakout.bin', color:'#ff9f43',
    meta:'Brick-breaking action · 1–2P · by Luis Montes', url:'https://github.com/monteslu/retro-homebrew-games',
    credit:'by Luis Montes (retro-homebrew-games). MIT license; author’s own release build (build-26), license notice in roms/.' },
  { type:'play', title:'Pong', img:'assets/previews/pong.png', rom:'roms/pong.bin', color:'#eccc68',
    meta:'Classic paddle game · 1–2P · by Luis Montes', url:'https://github.com/monteslu/retro-homebrew-games',
    credit:'by Luis Montes (retro-homebrew-games). MIT license; author’s own release build (build-26), license notice in roms/.' },
  { type:'play', title:'Miniplanets REMIX', img:'assets/previews/miniplanets-remix.png', rom:'roms/miniplanets-remix.bin', color:'#a55eea',
    meta:'Tiny-planet platformer · 1P · by Sik', url:'https://sik.itch.io/miniplanets',
    credit:'by Javier Degirolmo (Sik). zlib license — redistribution permitted; license text in roms/licenses/miniplanets-remix-LICENSE.txt. Author’s own REV04 build.' },
  { type:'play', title:'Alex vs Bus: The Race', img:'assets/previews/alex-vs-bus.png', rom:'roms/alex-vs-bus.bin', color:'#ffa502',
    meta:'City platform runner · 1P · by Alexandre Almeida', url:'https://github.com/M374LX/alexvsbus-md',
    credit:'by Alexandre Almeida (M374LX). Code GPL-3.0-or-later, assets CC BY-SA 4.0 — hosted unmodified; source: github.com/M374LX/alexvsbus-md, license summary in roms/licenses/alex-vs-bus-LICENSE.txt. Author’s own pre3 build.' },
  { type:'play', title:'KłełeAtoms MD', img:'assets/previews/kleleatoms-md.png', rom:'roms/kleleatoms-md.bin', color:'#4b7bec',
    meta:'Chain-reaction strategy · 1–4P · by Nightwolf-47', url:'https://github.com/Nightwolf-47/KleleAtoms-MD',
    credit:'by Nightwolf-47, title/menu art by GreffMASTER. MIT license — redistribution permitted with the notice in roms/licenses/kleleatoms-md-LICENSE.txt. Author’s own release build (v1.2.1).' },
  { type:'play', title:'GENBand', img:'assets/previews/genband.png', rom:'roms/genband.bin', color:'#ff4757',
    meta:'Rhythm game, 10 songs · 1–2P · by Xalcker', url:'https://github.com/Xalcker/GENBand',
    credit:'by Xalcker. GPL-2.0-or-later — hosted unmodified under that license; source: github.com/Xalcker/GENBand, license text in roms/licenses/genband-LICENSE.txt. Author’s own release build (v0.5.0); menus in Spanish.' },
  { type:'link', title:'Old Towers', chip:'NAME YOUR PRICE', tile:'OLD\nTOWERS', color:'#2ed573',
    meta:'Trap-filled tower explorer · 1P · RetroSouls — free from the maker, then drop it in',
    url:'https://retrosouls.itch.io/old-towers',
    credit:'by RetroSouls (Denis Grachev). Free (name-your-price) ROM from the maker; no redistribution license stated, so not hosted here — drop the file in above and it plays.' },
  { type:'link', title:'Yazzie', chip:'NAME YOUR PRICE', tile:'YAZZIE', color:'#ffd32a',
    meta:'Gold-seeker platformer · 1P · RetroSouls — free from the maker, then drop it in',
    url:'https://retrosouls.itch.io/yazzie16bit',
    credit:'by RetroSouls. Free (name-your-price) ROM from the maker; no redistribution license stated, so not hosted here — drop the file in above and it plays.' },
];

/* Arcade shelf: no arcade ROM is hosted here. These classics were released
   by their makers for free, non-commercial use through MAMEdev, whose terms
   approve distribution on mamedev.org only — so each card links there.
   Download the .zip, keep its original filename (the emulator boots a set
   by that name, e.g. robby.zip), and drop it in above. */
const ARCADE_GAMES = [
  { type:'link', title:'Robby Roto', tile:'ROBBY\nROTO', color:'#ff0080',
    meta:'Maze chase · 1981 · Jamie Fenton / Bally Midway — free from MAMEdev, keep the name robby.zip, then drop it in',
    url:'https://www.mamedev.org/roms/robby/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Jamie Fenton (Bally/Midway, 1981), who acquired the rights and made the ROM images available for free, non-commercial use through MAMEdev. MAMEdev approves distribution on mamedev.org only, so the set is not hosted here — download robby.zip there and drop it in above.' },
  { type:'link', title:'Gridlee', tile:'GRIDLEE', color:'#00e5ff',
    meta:'Grid-chase prototype · Videa — free from MAMEdev, keep the name gridlee.zip, then drop it in',
    url:'https://www.mamedev.org/roms/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Videa, an unreleased prototype whose makers made the ROM images from the only existing machine available for free, non-commercial use through MAMEdev. Distribution is approved on mamedev.org only, so the set is not hosted here — download gridlee.zip there and drop it in above.' },
  { type:'link', title:'Alien Arena', tile:'ALIEN\nARENA', color:'#7bed9f',
    meta:'Capture-the-flag arena · 1985 · Duncan Brown — free from MAMEdev, keep the name alienar.zip, then drop it in',
    url:'https://www.mamedev.org/roms/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Duncan Brown (1985). Released for free, non-commercial use through MAMEdev; distribution is approved on mamedev.org only, so the set is not hosted here — download alienar.zip there and drop it in above.' },
  { type:'link', title:'Circus', tile:'CIRCUS', color:'#ffd32a',
    meta:'Seesaw-and-balloons classic · 1977 · Exidy — free from MAMEdev, keep the name circus.zip, then drop it in',
    url:'https://www.mamedev.org/roms/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Exidy (1977). One of the Exidy sets released for free, non-commercial use through MAMEdev; distribution is approved on mamedev.org only, so the set is not hosted here — download circus.zip there and drop it in above.' },
  { type:'link', title:'Targ', tile:'TARG', color:'#ff6b81',
    meta:'Crystal-collecting maze chase · 1980 · Exidy — free from MAMEdev, keep the name targ.zip, then drop it in',
    url:'https://www.mamedev.org/roms/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Exidy (1980). Released for free, non-commercial use through MAMEdev; distribution is approved on mamedev.org only, so the set is not hosted here — download targ.zip there and drop it in above.' },
  { type:'link', title:'Spectar', tile:'SPECTAR', color:'#a55eea',
    meta:'Maze shooter, Targ sequel · 1980 · Exidy — free from MAMEdev, keep the name spectar.zip, then drop it in',
    url:'https://www.mamedev.org/roms/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Exidy (1980). Released for free, non-commercial use through MAMEdev; distribution is approved on mamedev.org only, so the set is not hosted here — download spectar.zip there and drop it in above.' },
  { type:'link', title:'Hard Hat', tile:'HARD\nHAT', color:'#ff9f43',
    meta:'Construction-site platformer · 1982 · Exidy — free from MAMEdev, keep the name hardhat.zip, then drop it in',
    url:'https://www.mamedev.org/roms/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Exidy (1982). Released for free, non-commercial use through MAMEdev; distribution is approved on mamedev.org only, so the set is not hosted here — download hardhat.zip there and drop it in above.' },
  { type:'link', title:'Side Trak', tile:'SIDE\nTRAK', color:'#4b7bec',
    meta:'Railway switching puzzler · 1979 · Exidy — free from MAMEdev, keep the name sidetrac.zip, then drop it in',
    url:'https://www.mamedev.org/roms/', linkLabel:'Free from MAMEdev ↗',
    credit:'by Exidy (1979). Released for free, non-commercial use through MAMEdev; distribution is approved on mamedev.org only, so the set is not hosted here — download sidetrac.zip there and drop it in above.' },
];

const TURBOGRAFX_GAMES = [
  { type:'play', title:'Star Catcher', img:'assets/previews/star-catcher.png', rom:'roms/star-catcher.pce', color:'#ff7b1c',
    meta:'Catch the falling stars · 1P · written for this room', url:'https://github.com/ApoorvRusia/pocket-retro',
    credit:'written from scratch for Pocket Retro (no clearly redistribution-licensed PCE homebrew ROM was available to bundle, so the room ships with its own mini HuCard). MIT license — license text in roms/licenses/star-catcher-LICENSE.txt, full source in roms/licenses/star-catcher-source.py.' },
  { type:'link', title:'Santatlantean', tile:'SANTA-\nTLANTEAN', color:'#2ed573',
    meta:'Festive Defender-style shooter · 1P · Aetherbyte — free from the maker, then drop it in',
    url:'https://www.aetherbyte.com/aetherbyte-santatlantean_for_pc-engine_and_turbografx-16.html',
    credit:'by Aetherbyte (coding and music by Andrew Darovich, artwork by Paul Weller). Free to download from the maker; no redistribution license stated, so not hosted here — unzip the .pce and drop it in above.' },
  { type:'link', title:'Reflectron', chip:'NAME YOUR PRICE', tile:'REFLECTRON', color:'#00e5ff',
    meta:'Laser-rebound high-score arcade · 1P · Aetherbyte — free from the maker, then drop it in',
    url:'https://aetherbyte.itch.io/reflectron',
    credit:'by Aetherbyte Studios. Free (name-your-price) from the maker; no redistribution license stated, so not hosted here — drop the .pce in above and it plays.' },
  { type:'link', title:'Nantettatte Engine', chip:'NAME YOUR PRICE', tile:'NANTETTATTE\nENGINE', color:'#ffd32a',
    meta:'PC Engine tribute shooter · 1P · Aetherbyte — free from the maker, then drop it in',
    url:'https://aetherbyte.itch.io/nantettatte-engine',
    credit:'by Aetherbyte Studios, made for the PC Engine 30th anniversary. Free (name-your-price) from the maker; no redistribution license stated, so not hosted here — drop the .pce in above and it plays.' },
  { type:'link', title:'Shmoop & Sk1b: Yarn Patrol', tile:'YARN\nPATROL', color:'#ff6b81',
    meta:'Cute shoot-’em-up · 1P · damijin — free from the maker, then drop it in',
    url:'https://damijin.itch.io/yarn-patrol',
    credit:'by damijin (NECHudson Timelabs). Free .pce ROM from the maker; no redistribution license stated, so not hosted here — drop the .pce in above and it plays.' },
];

const ATARI_GAMES = [
  { type:'play', title:'2048 2600', img:'assets/previews/2048-2600.png', rom:'roms/2048-2600.a26', color:'#eccc68',
    meta:'Sliding-tile number puzzle · 1–2P · by Chester', url:'https://github.com/chesterbr/2048-2600',
    credit:'by Carlos Duarte do Nascimento (Chester), a port of 2048 by Gabriele Cirulli. MIT license — license text in roms/licenses/2048-2600-LICENSE.txt. ROM is the maker’s own build, unchanged. Cartridge label art by Jenn Harrison is not part of the ROM and is not hosted here.' },
  { type:'play', title:'Berta and Butterflies', img:'assets/previews/berta-and-butterflies.png', rom:'roms/berta-and-butterflies.a26', color:'#ff6b81',
    meta:'Catch-the-butterflies reflex game · 1P · by vandalton', url:'https://github.com/vandalton/BertaAndButterflies',
    credit:'by vandalton. MIT license — license text in roms/licenses/berta-and-butterflies-LICENSE.txt. ROM is the maker’s v1.00 NTSC English release, unchanged.' },
  { type:'play', title:'Core Escape', img:'assets/previews/core-escape.png', rom:'roms/core-escape.a26', color:'#ff4757',
    meta:'Outclimb the rising lava · 1P · by Murilo M. Grosso', url:'https://github.com/MuriloMGrosso/Core-Escape',
    credit:'by Murilo M. Grosso. CC0 1.0 (public domain dedication) — license text in roms/licenses/core-escape-LICENSE.txt. ROM is the maker’s build, unchanged.' },
  { type:'play', title:'Dungeon Deck', img:'assets/previews/dungeon-deck.png', rom:'roms/dungeon-deck.a26', color:'#a55eea',
    meta:'Card-dungeon crawler · 1P · by dragonsploder', url:'https://github.com/dragonsploder/DungeonDeck',
    credit:'by Joshua Pierre Bourgeot (dragonsploder), based on the card game Scoundrel. MIT license — license text in roms/licenses/dungeon-deck-LICENSE.txt. ROM is the maker’s build, unchanged.' },
  { type:'play', title:'Pipes 2600', img:'assets/previews/pipes-2600.png', rom:'roms/pipes-2600.a26', color:'#2ed573',
    meta:'Lay the pipes before the water flows · 1P · by albf', url:'https://github.com/albf/pipes-2600',
    credit:'by Alexandre Brisighello Filho (albf), written in batari Basic. MIT license — license text in roms/licenses/pipes-2600-LICENSE.txt. ROM is the maker’s build, unchanged.' },
  { type:'play', title:'Legendary Spear', img:'assets/previews/legendary-spear.png', rom:'roms/legendary-spear.a26', color:'#ffa502',
    meta:'Samurai spear defense · 1P · by DChristianson', url:'https://github.com/DChristianson/legendary-spear',
    credit:'by DChristianson. MIT license — license text in roms/licenses/legendary-spear-LICENSE.txt. ROM is the maker’s v1.1 NTSC release, unchanged.' },
  { type:'link', title:'AStar', tile:'ASTAR', color:'#4b7bec',
    meta:'Sliding maze puzzle, 8 free levels · 1P · Aaron Curtis — free edition from the maker, then drop it in',
    url:'https://github.com/hippopotamus-prime/astar-free',
    credit:'by Aaron Curtis. The free edition is GPL-3.0-or-later, but its AtariVox driver code is not covered by that license, so it is not hosted here — build the free edition from the maker’s source (without the AtariVox drivers) and drop the .a26 in above. The 24-level cartridge edition is sold by AtariAge.' },
  { type:'link', title:'Spider Web', tile:'SPIDER\nWEB', color:'#00e5ff',
    meta:'Guard your web, stun the bugs · 1P · D Cooper Dalrymple — free from the maker, then drop it in',
    url:'https://github.com/relic-se/vcs-spider',
    credit:'by D Cooper Dalrymple. LGPL-3.0 — free from the maker’s releases; not hosted here so the exact source stays with the maker. Download the NTSC .bin there, then drop it in above (inside this room, .bin plays as Atari).' },
];

/* BUY & DROP IN shelf (2026-12-15): top paid homebrew picks per room —
   legitimately buyable digital ROMs from their makers only. Nothing
   here is hosted or sold by this page; each card links to the maker,
   and the buyer drops the file in above. Prices checked 2026-12-15
   in the maker's native currency; sales fluctuate. Previews are the
   makers' own cover/screenshot art, resized and bundled same-origin
   (see CREDITS.md) — never hotlinked. */
const PAID_GAMES = {
  nes: [
    { type:'link', paid:true, title:'Micro Mages', img:'assets/previews/micro-mages.webp', color:'#ff6b81', price:'$9.99',
      meta:'Co-op platformer · 1–4P · Morphcat Games — mapper 0, ideal drop-in',
      url:'https://morphcatgames.itch.io/micromages',
      credit:'by Morphcat Games. Paid game, so not hosted here — buy it from the maker and drop the .nes in. Mapper 0 (NROM), which this room plays.' },
    { type:'link', paid:true, title:'Alwa\'s Awakening: The 8-Bit Edition', img:'assets/previews/alwas-awakening.webp', color:'#2ed573', price:'$9.99',
      meta:'Metroidvania platformer · 1P · Elden Pixels — buy the 8-Bit Edition ROM, not the PC version',
      url:'https://eldenpixels.itch.io/alwas-awakening-the-8-bit-edition',
      credit:'by Elden Pixels, NES port by Brad Smith. Paid game, so not hosted here — buy the 8-Bit Edition (mapper 2) from the maker and drop the .nes in. The PC version of the same name has no ROM.' },
    { type:'link', paid:true, title:'Project Blue', img:'assets/previews/project-blue.webp', color:'#4b7bec', price:'$10.00',
      meta:'Action platformer · 1P · toggleswitch — English + Japanese ROMs included',
      url:'https://toggleswitch.itch.io/projectblue',
      credit:'by toggleswitch and FrankenGraphics. Paid game, so not hosted here — buy it from the maker and drop the .nes in.' },
    { type:'link', paid:true, title:'Witch n\' Wiz', img:'assets/previews/witch-n-wiz.webp', color:'#a55eea', price:'$9.99',
      meta:'Puzzle adventure · 1P · Matt Hughson',
      url:'https://mhughson.itch.io/witch-n-wiz',
      credit:'by Matt Hughson. Paid game, so not hosted here — buy it from the maker and drop the .nes in.' },
    { type:'link', paid:true, title:'Lizard', img:'assets/previews/lizard.webp', color:'#7bed9f', price:'$10.00',
      meta:'Action-adventure platformer · 1P · Brad Smith — ROM + Steam key',
      url:'https://rainwarrior.itch.io/lizard',
      credit:'by Brad Smith (rainwarrior). Paid game, so not hosted here — buy it from the maker and drop the .nes in.' },
    { type:'link', paid:true, title:'Battle Kid: Fortress of Peril', img:'assets/previews/battle-kid.webp', color:'#ff4757', price:'$10.00',
      meta:'Hardcore platformer · 1P · Sivak Games — ROM + manual PDF',
      url:'https://8bitlegit.itch.io/battle-kid-fortress-of-peril',
      credit:'by Sivak Games. Paid game, so not hosted here — buy it from the maker and drop the .nes in.' },
    { type:'link', paid:true, title:'Trophy', img:'assets/previews/trophy.webp', color:'#ffa502', price:'$10.00',
      meta:'Mega Man-style action, 9 levels · 1P · Gradual Games — MMC3',
      url:'https://6502collective.itch.io/trophy',
      credit:'by Gradual Games. Paid game, so not hosted here — buy it from the maker and drop the .nes in. MMC3 (mapper 4), which this room plays.' },
    { type:'link', paid:true, title:'Twin Dragons', img:'assets/previews/twin-dragons.webp', color:'#eccc68', price:'$9.00',
      meta:'Platformer · 1P · Broke Studio — two switchable dragons',
      url:'https://broke-studio.itch.io/twin-dragons',
      credit:'by Broke Studio. Paid game, so not hosted here — buy it from the maker and drop the .nes in.' },
    { type:'link', paid:true, title:'Orebody: Binder\'s Tale', img:'assets/previews/orebody.webp', color:'#70a1ff', price:'$9.99',
      meta:'Platform shooter · 1P · Orebody Inc. — unzip, then drop the .nes in',
      url:'https://orebodyinc.itch.io/orebody-binders-tale',
      credit:'by Orebody Inc. Paid game, so not hosted here — buy it from the maker, unzip it, and drop the .nes in.' },
    { type:'link', paid:true, title:'Nebs \'n Debs', img:'assets/previews/nebs-n-debs.webp', color:'#ff9f43', price:'$9.99',
      meta:'Run-jump-dash platformer · 1P · Dullahan Software',
      url:'https://dullahan-software.itch.io/nebs-n-debs',
      credit:'by Dullahan Software. Paid game, so not hosted here — buy it from the maker and drop the .nes in.' },
    { type:'link', paid:true, title:'Eyra, the Crow Maiden', img:'assets/previews/eyra-nes.webp', color:'#a55eea', price:'$10.00',
      meta:'Sword-and-sorcery action platformer · 1P · Second Dimension — pick the NES ROM option',
      url:'https://www.second-dimension.com/store/eyra-the-crow-maiden',
      credit:'by Second Dimension. Paid game, so not hosted here — buy the NES ROM option from the maker and drop the .nes in.' },
    { type:'link', paid:true, title:'NEScape!', img:'assets/previews/nescape.webp', color:'#2ed573', price:'$10.00',
      meta:'Escape-room adventure · 1P · KHAN Games — optional mouse won\'t work on touch',
      url:'https://khangames.itch.io/nescape',
      credit:'by KHAN Games. Paid game, so not hosted here — buy it from the maker and drop the .nes in. Its optional SNES-mouse support does not work on touch here.' },
  ],
  snes: [
    { type:'link', paid:true, title:'Yo-Yo Shuriken', img:'assets/previews/yo-yo-shuriken-snes.webp', color:'#ff6b81', price:'$5.00',
      meta:'Arcade action · 1–2P · Dr. Ludos — the paid SNES ROM pick; drop the .sfc in',
      url:'https://drludos.itch.io/yo-yo-shuriken',
      credit:'by Dr. Ludos. Paid game (also on cartridge), so not hosted here — buy the ROM from the maker and drop the .sfc in.' },
  ],
  gameboy: [
    { type:'link', paid:true, title:'Infinity', img:'assets/previews/infinity-gbc.webp', color:'#4b7bec', price:'$22.99',
      meta:'Tactical RPG, ~15 hours · 1P · Affinix / Incube8 — Game Boy Color',
      url:'https://incube8games.com/products/infinity-gbc-digital-edition',
      credit:'by Affinix, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gbc in.' },
    { type:'link', paid:true, title:'The Machine', img:'assets/previews/the-machine.webp', color:'#9bbc0f', price:'$14.99',
      meta:'Non-linear adventure · 1P · Ben Jelter / Incube8 — drop the .gbc, not the .pocket',
      url:'https://incube8games.com/products/the-machine-gbc-digital-edition',
      credit:'by Ben Jelter, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gbc in (the .gb forces monochrome; ignore the .pocket file).' },
    { type:'link', paid:true, title:'Zephyr\'s Pass', img:'assets/previews/zephyrs-pass.webp', color:'#70a1ff', price:'$13.99',
      meta:'Zelda-like action-adventure · 1P · Providential Innovations / Incube8',
      url:'https://incube8games.com/products/zephyrs-pass-gbc-digital-edition',
      credit:'by Providential Innovations, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gbc in.' },
    { type:'link', paid:true, title:'Metamorphosis Collection', img:'assets/previews/metamorphosis-collection.webp', color:'#306230', price:'$13.99',
      meta:'Horror anthology, 3 games in 1 ROM · 1P · Ben Jelter / Incube8',
      url:'https://incube8games.com/products/metamorphosis-collection-gbc-digital-edition',
      credit:'by Ben Jelter, digital edition by Incube8. Paid games, so not hosted here — buy the digital edition from Incube8 and drop the single .gbc in.' },
    { type:'link', paid:true, title:'The Mayor of Sanctuary', img:'assets/previews/mayor-of-sanctuary.webp', color:'#2ed573', price:'$12.99',
      meta:'Exploration adventure · 1P · Nara Makes Games / Incube8',
      url:'https://incube8games.com/products/the-mayor-of-sanctuary-gbc-digital-edition',
      credit:'by Nara Makes Games, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gbc in.' },
    { type:'link', paid:true, title:'UNEARTHED', img:'assets/previews/unearthed.webp', color:'#eccc68', price:'$12.00',
      meta:'Sci-fi puzzle adventure · 1P · Ben Jelter + Gumpy Function',
      url:'https://benjelter.itch.io/unearthed',
      credit:'by Ben Jelter and Gumpy Function. Paid game, so not hosted here — buy it from the maker and drop the colour ROM in.' },
    { type:'link', paid:true, title:'Hermano', img:'assets/previews/hermano.webp', color:'#ff6b81', price:'€9.99',
      meta:'Multi-scrolling platformer · 1P · Pat Morita Team — ROM + manual PDF',
      url:'https://patmorita.itch.io/hermano-game-boy',
      credit:'by Pat Morita Team. Paid game, so not hosted here — buy it from the maker and drop the .gb in.' },
    { type:'link', paid:true, title:'Dango Dash', img:'assets/previews/dango-dash.webp', color:'#ff9f43', price:'$8.99',
      meta:'Platformer-adventure · 1P · Rebusmind / Incube8',
      url:'https://incube8games.com/products/dango-dash-gbc-digital-edition',
      credit:'by Rebusmind, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gbc in.' },
    { type:'link', paid:true, title:'Wing Warriors', img:'assets/previews/wing-warriors.webp', color:'#00e5ff', price:'$6.99',
      meta:'Shoot-\'em-up, 6 stages · 1P · Fran Matsusaka / Incube8',
      url:'https://incube8games.com/collections/digital-editions/products/wing-warriors-gbc-digital-edition',
      credit:'by Fran Matsusaka, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gbc in.' },
    { type:'link', paid:true, title:'My Friendly Little Island', img:'assets/previews/my-friendly-little-island.webp', color:'#7bed9f', price:'$3.00',
      meta:'Cozy adventure-platformer · 1P · playinstinct — Deluxe ROM',
      url:'https://playinstinct.itch.io/my-friendly-little-island',
      credit:'by playinstinct. Paid Deluxe ROM, so not hosted here — buy it from the maker and drop the .gb in.' },
  ],
  gba: [
    { type:'link', paid:true, title:'Goodboy Galaxy', img:'assets/previews/goodboy-galaxy.webp', color:'#4b7bec', price:'$20.00',
      meta:'Exploration platformer · 1P · exelotl — full game; free demo is on the PLAY FREE tab',
      url:'https://goodboygalaxy.itch.io/goodboy-galaxy-gba',
      credit:'by Rik Nicol (exelotl) and team. Paid game, so not hosted here — buy the full .gba ROM from the maker and drop it in. A free Chapter Zero demo is linked on the PLAY FREE tab.' },
    { type:'link', paid:true, title:'Xeno Crisis', img:'assets/previews/xeno-crisis-gba.webp', color:'#ff4757', price:'£17.99',
      meta:'Twin-stick arena shooter · 1–2P · Bitmap Bureau — GBA ROM download',
      url:'https://shop.bitmapbureau.com/products/xeno-crisis-gba-rom-download',
      credit:'by Bitmap Bureau. Paid game, so not hosted here — buy the GBA ROM download from the maker and drop the .gba in.' },
    { type:'link', paid:true, title:'Inky and the Alien Aquarium', img:'assets/previews/inky-alien-aquarium.webp', color:'#00e5ff', price:'$12.00',
      meta:'Block-pushing puzzle · 1P · Pocket Pulp',
      url:'https://pocket-pulp.itch.io/inky-and-the-alien-aquarium',
      credit:'by Pocket Pulp. Paid game, so not hosted here — buy it from the maker and drop the .gba in.' },
    { type:'link', paid:true, title:'Discrete Orange', img:'assets/previews/discrete-orange.webp', color:'#ff9f43', price:'$12.99',
      meta:'Turn-based puzzle-platformer, 20 levels · 1P · Tardigrade / Incube8',
      url:'https://incube8games.com/products/discrete-orange-gba-digital-edition',
      credit:'by Tardigrade, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gba in.' },
    { type:'link', paid:true, title:'Kien', img:'assets/previews/kien.webp', color:'#a55eea', price:'$9.99',
      meta:'Action-platformer / RPG, 23 levels · 1P · AgeOfGames / Incube8 — the lost GBA game',
      url:'https://incube8games.com/products/kien-gba-digital-edition',
      credit:'by AgeOfGames, digital edition by Incube8. Paid game, so not hosted here — buy the digital edition from Incube8 and drop the .gba in.' },
  ],
  genesis: [
    { type:'link', paid:true, title:'Xeno Crisis', img:'assets/previews/xeno-crisis-genesis.webp', color:'#ff4757', price:'£17.99',
      meta:'Twin-stick arena shooter · 1–2P · Bitmap Bureau — buy this ROM SKU; Steam/GOG copies have no Genesis ROM',
      url:'https://shop.bitmapbureau.com/collections/mega-drive/products/xeno-crisis-sega-mega-drive-genesis-rom-download',
      credit:'by Bitmap Bureau. Paid game, so not hosted here — buy the Mega Drive / Genesis ROM download from the maker and drop it in. The Steam/GOG versions do not include the Genesis ROM.' },
    { type:'link', paid:true, title:'Tanglewood', img:'assets/previews/tanglewood.webp', color:'#2ed573', price:'$17.99',
      meta:'Cinematic puzzle-platformer · 1P · Big Evil Corporation — Mega Drive ROM is in the GOG Goodies',
      url:'https://www.gog.com/en/game/tanglewoodr',
      credit:'by Big Evil Corporation. Paid game, so not hosted here — buy it on GOG, take the DRM-free Mega Drive ROM from the Goodies, and drop it in.' },
    { type:'link', paid:true, title:'Demons of Asteborg', img:'assets/previews/demons-of-asteborg.webp', color:'#a55eea', price:'€17.99',
      meta:'Action-platformer / metroidvania · 1P · Neofid Studios — needs the maker\'s BlastEm patch for this room\'s engine',
      url:'https://neofid-studios.com/products/demons-of-asteborg-rom-file',
      credit:'by Neofid Studios. Paid game, so not hosted here — buy the ROM from the maker and drop it in.' },
    { type:'link', paid:true, title:'Astebros', img:'assets/previews/astebros.webp', color:'#ff9f43', price:'€17.99',
      meta:'Roguelite platformer · 1–2P co-op · Neofid Studios — needs the maker\'s BlastEm patch',
      url:'https://neofid-studios.com/products/pre-order-astebros-rom-file',
      credit:'by Neofid Studios. Paid game, so not hosted here — buy the ROM file from the maker and drop it in.' },
    { type:'link', paid:true, title:'Arkagis Revolution', img:'assets/previews/arkagis-revolution.webp', color:'#00e5ff', price:'$9.99',
      meta:'Top-down shooter with Mode-7 rotation · 1P · Sik — free trial ROM on the maker\'s site',
      url:'https://arkagis.itch.io/arkagis-revolution',
      credit:'by Sik (Arkagis). Paid game, so not hosted here — buy it from the maker and drop the ROM in; a free trial ROM there tests the drop-in first.' },
    { type:'link', paid:true, title:'The Curse of Illmoore Bay', img:'assets/previews/curse-of-illmoore-bay.webp', color:'#70a1ff', price:'$20.00',
      meta:'Adventure-platformer · 1P · Second Dimension — pick the Genesis ROM package',
      url:'https://seconddimensionllc.itch.io/the-curse-of-illmoore-bay',
      credit:'by Second Dimension. Paid game, so not hosted here — buy the Genesis ROM package from the maker and drop it in.' },
    { type:'link', paid:true, title:'The Cursed Legacy', img:'assets/previews/cursed-legacy.webp', color:'#eccc68', price:'$9.99',
      meta:'Action / platform / shmup, 6 stages · 1P · GGS / Broke Studio',
      url:'https://broke-studio.itch.io/the-cursed-legacy',
      credit:'by GGS, published by Broke Studio. Paid game, so not hosted here — buy it from the maker and drop the Genesis ROM in.' },
    { type:'link', paid:true, title:'Alice Sisters', img:'assets/previews/alice-sisters.webp', color:'#ff6b81', price:'$12.00',
      meta:'Puzzle-platformer · 1–2P co-op · OrionSoft — bundle includes the Genesis ROM; unzip first',
      url:'https://orionsoft.itch.io/alice-sisters',
      credit:'by OrionSoft. Paid game, so not hosted here — buy the bundle from the maker, unzip the Genesis ROM, and drop it in.' },
    { type:'link', paid:true, title:'Mega Slow Mole', img:'assets/previews/mega-slow-mole.webp', color:'#9bbc0f', price:'$12.00',
      meta:'Precision platformer · 1P · SlowMoleStudio — free demo ROM on the maker page',
      url:'https://slowmolestudio.itch.io/mega-slow-mole',
      credit:'by SlowMoleStudio. Paid game, so not hosted here — buy it from the maker and drop the ROM in; the free demo ROM there tests the drop-in first.' },
  ],
  turbografx: [
    { type:'link', paid:true, title:'Atlantean', img:'assets/previews/atlantean.webp', color:'#4b7bec', price:'$10.00',
      meta:'Underwater Defender-style shooter · 1P · Aetherbyte — the first new HuCard in 20 years (2014)',
      url:'https://aetherbyte.itch.io/atlantean',
      credit:'by Aetherbyte Studios — the first new HuCard release in 20 years when it landed in 2014. Paid game, so not hosted here — buy the ROM from the maker and drop the .pce in above.' },
    { type:'link', paid:true, title:'Strife Sisters', img:'assets/previews/strife-sisters.webp', color:'#ff6b81', price:'$10.00',
      meta:'Strategy RPG, 15 maps · 1P · Laconic Software — 1MB HuCard, right at this room\'s ceiling',
      url:'https://laconic-software.itch.io/strife-sisters',
      credit:'by Laconic Software. Paid game, so not hosted here — buy it from the maker and drop the .pce in. At exactly 1MB it sits at this room\'s HuCard ceiling.' },
  ],
  atari: [
    { type:'link', paid:true, title:'Lady Bug', img:'assets/previews/lady-bug.webp', color:'#ff4757', price:'$10.00',
      meta:'Maze chase, 99 levels · 1P · Champ Games — the 2006 original; Lady Bug Arcade will NOT run here',
      url:'https://champ.games/store/ols/products/rom-lady-bug',
      credit:'by Champ Games. Paid game, so not hosted here — buy the ROM from Champ Games and drop it in. This is the 2006 original (16K), which the maker lists for Javatari; the later Lady Bug Arcade uses CDFJ bankswitching and will not run in this room.' },
    { type:'link', paid:true, title:'Squish \'Em Deluxe', img:'assets/previews/squish-em-deluxe.webp', color:'#2ed573', price:'$10.00',
      meta:'Climbing action · 1P · Bob Montgomery / Champ Games — maker lists Javatari',
      url:'https://champ.games/store/ols/products/rom-squish-em-deluxe',
      credit:'by Bob Montgomery, via Champ Games. Paid game, so not hosted here — buy the ROM from Champ Games and drop it in. 8K F8 bankswitching, listed by the maker for Javatari.' },
    { type:'link', paid:true, title:'Juno First', img:'assets/previews/juno-first.webp', color:'#00e5ff', price:'$10.00',
      meta:'Vertical pseudo-3D shooter · 1P · Chris Walton / Champ Games — 32K F4',
      url:'https://champ.games/store/ols/products/rom-juno-first',
      credit:'by Chris Walton, via Champ Games. Paid game, so not hosted here — buy the ROM from Champ Games and drop it in. 32K F4 bankswitching, a format this room\'s engine supports.' },
    { type:'link', paid:true, title:'Star Castle Arcade', img:'assets/previews/star-castle-arcade.webp', color:'#eccc68', price:'$10.00',
      meta:'Arcade shooter · 1P · Walton & Jentzsch / Champ Games — 32K FA2',
      url:'https://champ.games/store/ols/products/rom-star-castle-arcade',
      credit:'by Chris Walton and Thomas Jentzsch, via Champ Games. Paid game, so not hosted here — buy the ROM from Champ Games and drop it in. 32K FA2 bankswitching, a format this room\'s engine supports.' },
    { type:'link', paid:true, title:'Bobby Is Home', img:'assets/previews/bobby-is-home.webp', color:'#ffa502', price:'$4.99',
      meta:'Platform/action · 1P · hammersdev — free demo on the maker page',
      url:'https://hammersdev.itch.io/bobby-is-home',
      credit:'by hammersdev. Paid game, so not hosted here — buy it from the maker and drop the ROM in. 32K F4, no DPC+ needed; the free demo tests the drop-in first.' },
    { type:'link', paid:true, title:'Fate of a Bait', img:'assets/previews/fate-of-a-bait.webp', color:'#70a1ff', price:'$4.99',
      meta:'Fishing/survival action, 9 stages · 1P · hammersdev — you are the worm',
      url:'https://hammersdev.itch.io/fate-of-a-bait',
      credit:'by hammersdev. Paid game, so not hosted here — buy it from the maker and drop the ROM in. 32K F4 bankswitching.' },
    { type:'link', paid:true, title:'Minigun Miner', img:'assets/previews/minigun-miner.webp', color:'#ff9f43', price:'$4.99',
      meta:'Recoil-digging action · 1P · Dr. Ludos — 32K SuperChip',
      url:'https://drludos.itch.io/minigun-miner',
      credit:'by Dr. Ludos. Paid game, so not hosted here — buy it from the maker and drop the ROM in. 32K SuperChip format.' },
    { type:'link', paid:true, title:'Mission ARK', img:'assets/previews/mission-ark.webp', color:'#a55eea', price:'$7.99',
      meta:'Platformer/exploration · 1P · artefacto games — 32KB',
      url:'https://artefacto.itch.io/mission-ark',
      credit:'by artefacto games. Paid game, so not hosted here — buy it from the maker and drop the ROM in. 32KB; the bankswitching scheme is not stated on the maker page, so if it will not boot, that is why — this room has no DPC+/CDF support.' },
    { type:'link', paid:true, title:'Harry Peril', img:'assets/previews/harry-peril.webp', color:'#2ed573', price:'$7.99',
      meta:'Adventure platformer, 4 worlds · 1P · artefacto games — 32KB',
      url:'https://artefacto.itch.io/harry-peril',
      credit:'by artefacto games. Paid game, so not hosted here — buy it from the maker and drop the ROM in. 32KB; the bankswitching scheme is not stated on the maker page, so if it will not boot, that is why — this room has no DPC+/CDF support.' },
    { type:'link', paid:true, title:'Alpha Fighter', img:'assets/previews/alpha-fighter.webp', color:'#ff6b81', price:'$3.99',
      meta:'Vertical arcade shooter · 1P · artefacto games — 16KB',
      url:'https://artefacto.itch.io/alpha-fighter',
      credit:'by artefacto games. Paid game, so not hosted here — buy it from the maker and drop the ROM in. 16KB; the bankswitching scheme is not stated on the maker page, so if it will not boot, that is why — this room has no DPC+/CDF support.' },
  ],
  arcade: [
    { type:'link', paid:true, title:'Xeno Crisis (Neo Geo)', img:'assets/previews/xeno-crisis-neogeo.webp', color:'#ff4757', price:'£17.99',
      meta:'Twin-stick arena shooter · 1–2P · Bitmap Bureau — needs your own neogeo.zip BIOS dropped in with it',
      url:'https://shop.bitmapbureau.com/collections/neo-geo-mvs/products/xeno-crisis-neo-geo-aes-mvs-rom-download',
      credit:'by Bitmap Bureau. Paid game, so not hosted here — buy the Neo Geo ROM download from the maker, keep the set filename, and drop it in together with your own neogeo.zip BIOS.' },
    { type:'link', paid:true, title:'Cyborg Force', img:'assets/previews/cyborg-force.webp', color:'#00e5ff', price:'$9.97+',
      meta:'Run-and-gun · 1–2P co-op · Neo Byte Force — maker lists FBNeo support; needs neogeo.zip BIOS',
      url:'https://ozzyouzo.itch.io/cyborg-force',
      credit:'by Neo Byte Force. Paid game, so not hosted here — buy it from the maker, extract the Neo Geo set (keep its filename), and drop it in together with your own neogeo.zip BIOS.' },
    { type:'link', paid:true, title:'Captain Barrel', img:'assets/previews/captain-barrel.webp', color:'#ffa502', price:'$9.97+',
      meta:'Single-screen puzzle/platform · 1–2P · Neo Byte Force — needs neogeo.zip BIOS',
      url:'https://ozzyouzo.itch.io/captain-barrel',
      credit:'by Neo Byte Force. Paid game, so not hosted here — buy it from the maker, extract the Neo Geo set (keep its filename), and drop it in together with your own neogeo.zip BIOS.' },
    { type:'link', paid:true, title:'Yo-Yo Shuriken (Neo Geo)', img:'assets/previews/yo-yo-shuriken-neogeo.webp', color:'#ff6b81', price:'$6.99',
      meta:'Arcade action · 1–2P · Dr. Ludos — needs your own neogeo.zip BIOS dropped in with it',
      url:'https://drludos.itch.io/yo-yo-shuriken-neo-geo',
      credit:'by Dr. Ludos. Paid game, so not hosted here — buy the Neo Geo version from the maker, keep the set filename, and drop it in together with your own neogeo.zip BIOS.' },
  ],
};

const CONSOLES = {
  nes: {
    name:'NES', title:'NES ROOM', accent:'#e60012', exts:['nes'], accept:'.nes',
    dropTitle:'🎮 Got your own cartridge? Drop your .nes here',
    freeSub:'These run right here in your browser — tap a PLAY card and play, nothing to download. GET IT cards are free or name-your-price from their makers: grab the .nes there, then drop it in above.',
    buySub:'Top picks from their makers — buy the .nes there, then drop it in above and it plays here. Mapper 30 (NESmaker) and mapper 69 ROMs won\'t run in this room; if a maker offers a mapper-2 build, drop that file. Prices checked Dec 2026 — the maker\'s page has the final word.',
    paid:PAID_GAMES.nes,
    games:NES_GAMES, channel:'CH 3 · 4:3 · CRT',
    help:'<span><b>← ↑ ↓ →</b> D-PAD</span><span><b>Z</b> B BUTTON</span><span><b>X</b> A BUTTON</span><span><b>ENTER</b> START</span><span><b>SHIFT</b> SELECT</span><span><b>P</b> PAUSE</span><span><b>P2:</b> WASD + F/G</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Pick a game from the shelf, or drop in your own .nes file.',
  },
  snes: {
    name:'SNES', title:'SNES ROOM', accent:'#4b7bec', exts:['sfc','smc'], accept:'.sfc,.smc',
    dropTitle:'🎮 Got your own cartridge? Drop your .sfc here',
    freeSub:'This room is bring-your-own: these are free from their makers — grab the .sfc there, then drop it in above and it plays. Enhancement chips (Super FX, SA-1, DSP…) are emulated, no extra files needed.',
    buySub:'Paid SNES ROMs are genuinely scarce — one clean pick here, no padding. Buy the .sfc from its maker, drop it in above, and it plays. The free maker row below is where this room shines. Prices checked Dec 2026.',
    paid:PAID_GAMES.snes,
    thinBuy:true,
    games:SNES_GAMES, channel:'CH 3 · 4:3 · 16-BIT',
    help:'<span><b>← ↑ ↓ →</b> D-PAD</span><span><b>Z / X</b> Y / B</span><span><b>A / S</b> X / A</span><span><b>Q / W</b> L / R</span><span><b>ENTER</b> START</span><span><b>SHIFT</b> SELECT</span><span><b>P</b> PAUSE</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Drop in your own .sfc cartridge, or get a homebrew game from its maker below.',
  },
  gameboy: {
    name:'GAME BOY', title:'GAME BOY ROOM', accent:'#9bbc0f', exts:['gb','gbc'], accept:'.gb,.gbc',
    dropTitle:'🎮 Got your own cartridge? Drop your .gb / .gbc here',
    freeSub:'Six games play right here — four shades of green, plus Game Boy Color titles in full color. GET IT cards are free or pay-what-you-want from their makers: grab the file there, then drop it in above.',
    buySub:'Top picks from their makers — mostly Incube8 Digital Editions (ROM + manual + cover art). Buy there, drop the .gb / .gbc in above, and it plays here. Prices checked Dec 2026 — the maker\'s page has the final word.',
    paid:PAID_GAMES.gameboy,
    games:GAMEBOY_GAMES, channel:'HANDHELD · 10:9 · LCD',
    help:'<span><b>← ↑ ↓ →</b> D-PAD</span><span><b>Z</b> B BUTTON</span><span><b>X</b> A BUTTON</span><span><b>ENTER</b> START</span><span><b>SHIFT</b> SELECT</span><span><b>P</b> PAUSE</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Pick a game from the shelf, or drop in your own .gb / .gbc file.',
  },
  gba: {
    name:'GBA', title:'GBA ROOM', accent:'#9147ff', exts:['gba'], accept:'.gba',
    dropTitle:'🎮 Got your own cartridge? Drop your .gba here',
    freeSub:'Four games play right here. GET IT cards are free from their makers — grab the .gba there, then drop it in above. Game Boy (.gb) and Game Boy Color (.gbc) cartridges have their own room.',
    buySub:'The famous GBA homebrew is mostly free, so this paid shelf is short and honest — five picks, no padding. Buy the .gba from its maker, drop it in above, and it plays. Prices checked Dec 2026.',
    paid:PAID_GAMES.gba,
    thinBuy:true,
    games:GBA_GAMES, channel:'HANDHELD · 3:2 · LCD',
    help:'<span><b>← ↑ ↓ →</b> D-PAD</span><span><b>Z</b> B BUTTON</span><span><b>X</b> A BUTTON</span><span><b>A / S</b> L / R</span><span><b>ENTER</b> START</span><span><b>SHIFT</b> SELECT</span><span><b>P</b> PAUSE</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Pick a game from the shelf, or drop in your own .gba file.',
  },
  genesis: {
    name:'GENESIS', title:'GENESIS ROOM', accent:'#00c853', exts:['md','gen','smd','bin'], accept:'.md,.gen,.smd,.bin',
    dropTitle:'🎮 Got your own cartridge? Drop your .md here',
    freeSub:'Ten open-source games play right here. GET IT cards are free (name-your-price) from their makers — grab the ROM there, then drop it in above. Mega Drive cartridges from any region play; the 6-button pad is emulated.',
    buySub:'Top picks from their makers — buy the ROM there, unzip it if it arrives zipped, then drop it in above and it plays here. Prices checked Dec 2026 in native currency — the maker\'s page has the final word.',
    paid:PAID_GAMES.genesis,
    games:GENESIS_GAMES, channel:'CH 3 · 4:3 · 16-BIT',
    help:'<span><b>← ↑ ↓ →</b> D-PAD</span><span><b>A / S / D</b> A / B / C</span><span><b>Q / W / E</b> X / Y / Z</span><span><b>F</b> MODE</span><span><b>ENTER</b> START</span><span><b>P</b> PAUSE</span><span><b>P2:</b> SECOND GAMEPAD</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Pick a game from the shelf, or drop in your own .md / .gen / .smd / .bin cartridge.',
  },
  turbografx: {
    name:'TURBOGRAFX', title:'TURBOGRAFX ROOM', accent:'#ff7b1c', exts:['pce'], accept:'.pce',
    dropTitle:'🎮 Got your own HuCard? Drop your .pce here',
    dropSub:'or tap to browse — add a fan patch (.ips · .bps · .ups) with it and we patch locally. HuCard games only: CD-ROM² / TurboGrafx-CD games need a System Card and disc image, which this room does not play. It never leaves your browser',
    freeSub:'One mini HuCard plays right here — written for this room. GET IT cards are free or name-your-price from their makers: grab the .pce there, then drop it in above. HuCard only: CD games are not supported in this room.',
    buySub:'Only two paid HuCard ROMs are legitimately on sale — thin is the honest count here. Buy the .pce from its maker, drop it in above, and it plays. HuCards up to 1MB only; CD games don\'t play in this room. Prices checked Dec 2026.',
    paid:PAID_GAMES.turbografx,
    thinBuy:true,
    games:TURBOGRAFX_GAMES, channel:'CH 3 · 4:3 · HUCARD',
    help:'<span><b>← ↑ ↓ →</b> D-PAD</span><span><b>Z</b> II BUTTON</span><span><b>X</b> I BUTTON</span><span><b>ENTER</b> RUN</span><span><b>SHIFT</b> SELECT</span><span><b>P</b> PAUSE</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Pick a game from the shelf, or drop in your own .pce HuCard. CD games are not supported here — HuCards only.',
  },
  atari: {
    name:'ATARI 2600', title:'ATARI 2600 ROOM', accent:'#e67e22', exts:['a26','bin'], accept:'.a26,.bin',
    dropTitle:'🎮 Got your own cartridge? Drop your .a26 here',
    dropSub:'or tap to browse — .a26 routes here from the lobby too; a .bin dropped inside this room plays as Atari (in the lobby .bin stays ambiguous, so it never auto-routes). Add a fan patch (.ips · .bps · .ups) with it and we patch locally. Joystick games only: paddle-dial games need a controller this room does not emulate. It never leaves your browser',
    freeSub:'Six homebrew games play right here — MIT and CC0 licensed, hosted with their license texts. GET IT cards are free from their makers: grab the file there, then drop it in above. Joystick only — paddle-dial games need a controller this room doesn\'t emulate.',
    buySub:'Top picks from their makers — buy the ROM there, then drop it in above. This room\'s engine has no DPC+/CDF bankswitching, so most modern Champ Games flagships won\'t run here; these picks use formats it supports, and cards say where that\'s unconfirmed. Prices checked Dec 2026.',
    paid:PAID_GAMES.atari,
    games:ATARI_GAMES, channel:'CH 3 · 4:3 · WOODGRAIN',
    help:'<span><b>← ↑ ↓ →</b> JOYSTICK</span><span><b>X / SPACE</b> FIRE</span><span><b>ENTER</b> RESET SWITCH</span><span><b>SHIFT</b> SELECT SWITCH</span><span><b>F4</b> DIFFICULTY P1</span><span><b>P</b> PAUSE</span><span><b>P2:</b> WASD + G</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Pick a game from the shelf, or drop in your own .a26 cartridge (a .bin dropped in this room plays as Atari). Most games start with the RESET switch or FIRE.',
  },
  arcade: {
    name:'ARCADE', title:'ARCADE ROOM', accent:'#ff0080', exts:['zip','7z'], accept:'.zip,.7z',
    dropTitle:'🕹️ Got your own arcade set? Drop the .zip here',
    dropSub:'keep the set’s original filename (e.g. robby.zip) — that name tells the cabinet which game it is. Neo Geo sets also need your own neogeo.zip BIOS: drop both together. Nothing is uploaded or stored',
    freeSub:'This room is bring-your-own: no arcade ROMs or BIOS files are hosted here. These classics were released by their makers for free, non-commercial use — grab the .zip from MAMEdev, keep its original filename, then drop it in above and coin up.',
    buySub:'No classic arcade ROMs are legitimately sold as files, so this shelf is original Neo Geo homebrew only. Every pick needs your own neogeo.zip BIOS dropped in with the game, set filename kept. Prices checked Dec 2026.',
    paid:PAID_GAMES.arcade,
    thinBuy:true,
    games:ARCADE_GAMES, channel:'CABINET · COIN-OP · CRT',
    help:'<span><b>← ↑ ↓ →</b> JOYSTICK</span><span><b>Z X C V</b> BUTTONS 1–4</span><span><b>5</b> COIN</span><span><b>1</b> START</span><span><b>P</b> PAUSE</span><span><b>🎮 GAMEPAD</b> CONNECT BEFORE COIN-UP · SELECT+START PAUSE</span><span><b>🎮 GAMEPAD</b> D-PAD + A/B · SELECT+START PAUSE</span><span><b>TOUCH</b> ON-SCREEN PAD</span>',
    ready:'Drop in your own arcade set (.zip, original filename kept) — or grab a free classic from the shelf below. Neo Geo sets: drop your neogeo.zip BIOS in with the game.',
    pickText:'INSERT COIN',
  },
};
const EXT_TO_CONSOLE = { nes:'nes', sfc:'snes', smc:'snes', gba:'gba', gb:'gameboy', gbc:'gameboy',
  md:'genesis', gen:'genesis', smd:'genesis', pce:'turbografx', a26:'atari' };
/* .bin is used by many systems (Genesis and Atari both accept it
   in-room), so it never auto-routes from the lobby. */

let currentConsole = null;
let currentTitle = null;
let paused = false, muted = false, hasSave = false;
let wasmPlay = null;         /* Snes9x / mGBA session */
let pce = null, pceBytes = null, pceCanvas = null, pceWidthRaf = null;
let atariNode = null, atariBytes = null, atariDiffExpert = false;
let nes = null, nesRaf = null, nesRunning = false, nesRomString = null, nesSavedState = null;
let pendingFile = null;      /* {consoleId, bytes, title, note} from the lobby drop */
let pendingPatch = null;     /* {name, bytes, format} waiting for its base ROM */
let pendingBios = null;      /* {name, bytes} arcade BIOS zip, tab memory only */
let loadGen = 0;             /* stale loads (a slow bad set) must not clobber the next game */
/* Arcade touch: FBNeo reads SDL keyboard events, which synthetic key events
   from an on-screen pad never reach. So on touch devices the pad is exposed
   as a gamepad before the game starts (FBNeo then makes it player 1: coin =
   Select, start = Start, buttons 1-4 = A/B/X/Y) and the touch buttons drive
   that pad directly. Removed again when the game stops, so other rooms and
   desktop keyboard play are untouched. */
let arcadePad = null, arcadePadRestore = null;
function installArcadePad() {
  if (arcadePad || !navigator.getGamepads) return;
  const pad = {
    id: 'Pocket Retro touch pad', index: 0, connected: true, mapping: 'standard',
    timestamp: performance.now(), axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
  };
  const original = navigator.getGamepads.bind(navigator);
  navigator.getGamepads = () => [pad, ...Array.from(original() || []).filter(Boolean)];
  arcadePad = pad;
  arcadePadRestore = () => { navigator.getGamepads = original; };
  const ev = new Event('gamepadconnected');
  Object.defineProperty(ev, 'gamepad', { value: pad });
  window.dispatchEvent(ev);
}
function uninstallArcadePad() {
  if (!arcadePad) return;
  const pad = arcadePad;
  arcadePad = null;
  if (arcadePadRestore) arcadePadRestore();
  arcadePadRestore = null;
  pad.connected = false;
  const ev = new Event('gamepaddisconnected');
  Object.defineProperty(ev, 'gamepad', { value: pad });
  window.dispatchEvent(ev);
}
const ARCADE_PAD_BUTTONS = { A:0, B:1, C:2, D:3, COIN:8, START:9, UP:12, DOWN:13, LEFT:14, RIGHT:15 };

function setStatus(msg, isError) {
  statusEl.textContent = msg;
  statusEl.className = 'status' + (isError ? ' error' : '');
}
function setLobbyStatus(msg, isError) {
  lobbyStatus.textContent = msg;
  lobbyStatus.className = 'status' + (isError ? ' error' : '');
}
function updateButtons() {
  const active = !!currentTitle;
  btnPause.disabled = !active; btnReset.disabled = !active;
  btnMute.disabled = !active; btnSave.disabled = !active;
  btnLoad.disabled = !active || !hasSave;
  if (currentConsole === 'turbografx') {
    /* JSPCE has no save-state support — say so instead of faking it. */
    btnSave.disabled = true; btnLoad.disabled = true;
    btnSave.title = btnLoad.title = 'Save states are not supported in the TurboGrafx room yet';
  } else {
    btnSave.title = btnLoad.title = '';
  }
  btnPause.textContent = paused ? '▶ RESUME' : '❚❚ PAUSE';
  btnMute.textContent = muted ? '🔇 MUTED' : '🔊 SOUND';
  /* short labels for the compact fullscreen chrome row (NES/Game Boy) */
  btnPause.dataset.short = paused ? '▶' : '❚❚';
  btnMute.dataset.short = muted ? '🔇' : '🔊';
}

/* ---------- NES engine (JSNES) ---------- */
const NES_MAPPERS = [0,1,2,3,4,5,7,9,11,34,38,66,71,79,94,118,119,140,180,240,241];
let audioCtx = null, audioNode = null;
const AUDIO_CAP = 16384;
const audioL = new Float32Array(AUDIO_CAP), audioR = new Float32Array(AUDIO_CAP);
let audioRead = 0, audioWrite = 0;
function audioPush(l, r) {
  const next = (audioWrite + 1) % AUDIO_CAP;
  if (next === audioRead) return;
  audioL[audioWrite] = l; audioR[audioWrite] = r; audioWrite = next;
}
function ensureAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { audioCtx = new AC({ sampleRate: 48000 }); } catch (e) { audioCtx = new AC(); }
  audioNode = audioCtx.createScriptProcessor(1024, 0, 2);
  audioNode.onaudioprocess = (e) => {
    const outL = e.outputBuffer.getChannelData(0);
    const outR = e.outputBuffer.getChannelData(1);
    for (let i = 0; i < outL.length; i++) {
      if (muted || audioRead === audioWrite) { outL[i] = 0; outR[i] = 0; }
      else { outL[i] = audioL[audioRead]; outR[i] = audioR[audioRead]; audioRead = (audioRead + 1) % AUDIO_CAP; }
    }
  };
  audioNode.connect(audioCtx.destination);
}
let nesCtx = null, nesImage = null, nesBuf32 = null, nesBuf8 = null;
function makeNes() {
  return new window.jsnes.NES({
    sampleRate: audioCtx ? audioCtx.sampleRate : 48000,
    onFrame: (frameBuffer) => {
      for (let i = 0; i < 256 * 240; i++) nesBuf32[i] = 0xff000000 | frameBuffer[i];
      nesImage.data.set(nesBuf8);
      nesCtx.putImageData(nesImage, 0, 0);
    },
    onAudioSample: audioPush,
  });
}
let lastFrameTime = 0, frameAcc = 0;
const FRAME_MS = 1000 / 60.0988;
function nesLoop(now) {
  if (!nesRunning) return;
  nesRaf = requestAnimationFrame(nesLoop);
  if (paused || !nes) { lastFrameTime = now; frameAcc = 0; return; }
  if (!lastFrameTime) lastFrameTime = now;
  frameAcc += now - lastFrameTime;
  lastFrameTime = now;
  let steps = Math.floor(frameAcc / FRAME_MS);
  if (steps > 3) steps = 3;
  frameAcc -= steps * FRAME_MS;
  if (frameAcc > FRAME_MS) frameAcc = 0;
  try { for (let i = 0; i < steps; i++) nes.frame(); }
  catch (e) { stopWithError('The emulator hit a snag running this cartridge: ' + e.message); }
}
function bytesToBinaryString(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return out;
}
function loadNes(bytes, title) {
  if (bytes.length < 16 || bytes[0] !== 0x4e || bytes[1] !== 0x45 || bytes[2] !== 0x53 || bytes[3] !== 0x1a) {
    setStatus('That file is not an NES cartridge — a valid .nes file starts with the iNES header. If it came in a .zip, unzip it first.', true);
    return false;
  }
  const mapper = (bytes[6] >> 4) | (bytes[7] & 0xf0);
  if (!NES_MAPPERS.includes(mapper)) {
    setStatus('"' + title + '" uses mapper ' + mapper + ', which this browser emulator does not support yet — it would boot to a black screen, so I have not loaded it.' +
      (mapper === 30 || mapper === 69
        ? ' Mapper ' + mapper + ' is the usual culprit (NESmaker / FME-7): if the maker offers a mapper-2 build, drop that file instead, or use a desktop emulator like Mesen.'
        : ' Try a desktop emulator like Mesen instead.'), true);
    return false;
  }
  ensureAudio();
  mountEl.innerHTML = '';
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 240;
  mountEl.appendChild(canvas);
  nesCtx = canvas.getContext('2d');
  nesImage = nesCtx.createImageData(256, 240);
  const buf = new ArrayBuffer(nesImage.data.length);
  nesBuf8 = new Uint8ClampedArray(buf);
  nesBuf32 = new Uint32Array(buf);
  nes = makeNes();
  nesRomString = bytesToBinaryString(bytes);
  try { nes.loadROM(nesRomString); }
  catch (e) { setStatus('Could not load "' + title + '": ' + e.message, true); return false; }
  if (!nesRunning) { nesRunning = true; nesRaf = requestAnimationFrame(nesLoop); }
  return true;
}
function nesPress(btn, down, player) {
  if (!nes || !nesRunning) return;
  const code = window.jsnes.Controller['BUTTON_' + btn];
  if (code === undefined) return;
  if (down) nes.buttonDown(player || 1, code); else nes.buttonUp(player || 1, code);
}

/* ---------- TurboGrafx engine (JSPCE, pure JS, lazy-loaded) ----------
   vendor/jspce/PCE.js is byte-identical to upstream (MIT, yhzmr442).
   Audit: no localStorage / IndexedDB / cookies / network calls in the
   engine; backup RAM is disabled upstream (BRAMUse=false), so nothing
   persists. The wrapper below is the only adaptation, no engine patch:
   - its built-in keyboard listeners are replaced (JoystickEventInit /
     Release become no-ops) so the room's unified keyboard + touch pad
     drive the pad through the engine's own Set/UnsetButton* methods;
   - the canvas width follows the engine's intended display width per
     dot-clock mode (320 / 428 / 640) so 256px games are not squished;
   - mute rides the engine's WaveVolume gain.
   HuCard only: no CD-ROM², no System Card/BIOS, no save states, and
   no Street Fighter II'-style bank switching (upstream Mapper0 only),
   so cartridges over 1 MB are refused with an explanation. */
let jspceLoading = null;
function loadJspce() {
  if (typeof PCE !== 'undefined') return Promise.resolve(); /* class decl: global lexical, not on window */
  if (!jspceLoading) {
    jspceLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'vendor/jspce/PCE.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('could not load the TurboGrafx engine'));
      document.head.appendChild(script);
    });
  }
  return jspceLoading;
}
async function loadPce(bytes, title) {
  if (bytes.length < 8192) {
    setStatus('That file is too small to be a HuCard — a .pce cartridge is at least 8 KB. If it came in a .zip, unzip it first.', true);
    return false;
  }
  if (bytes.length > 1024 * 1024 + 512) {
    setStatus('"' + title + '" is over 1 MB — cartridges that big use bank-switching hardware (like Street Fighter II\') that this browser emulator does not support yet, so I have not loaded it. CD-ROM² games are not supported in this room either; HuCards up to 1 MB play.', true);
    return false;
  }
  await loadJspce();
  mountEl.innerHTML = '';
  pceCanvas = document.createElement('canvas');
  pceCanvas.id = 'pceCanvas';
  pceCanvas.width = 320; pceCanvas.height = 262;
  mountEl.appendChild(pceCanvas);
  pce = new PCE();
  pce.JoystickEventInit = () => {};
  pce.JoystickEventRelease = () => {};
  if (!pce.SetCanvas('pceCanvas')) {
    setStatus('Your browser could not create the TurboGrafx screen (canvas unsupported).', true);
    return false;
  }
  pceBytes = bytes;
  pce.Init();
  pce.SetROM(Array.from(bytes));
  pce.WaveVolume = muted ? 0 : 1;
  if (pce.WebAudioCtx && pce.WebAudioCtx.state === 'suspended') pce.WebAudioCtx.resume();
  pce.Start();
  const watchWidth = () => {
    if (!pce) return;
    pceWidthRaf = requestAnimationFrame(watchWidth);
    const w = pce.PutScreenSize[pce.VCEBaseClock] || 320;
    if (pceCanvas && pceCanvas.width !== w) pceCanvas.width = w;
  };
  watchWidth();
  return true;
}
const PCE_BUTTONS = { UP:'UP', DOWN:'DOWN', LEFT:'LEFT', RIGHT:'RIGHT',
  I:'SHOT1', II:'SHOT2', SELECT:'SELECT', START:'RUN' };
const pcePressAt = {};
function pcePress(btn, down) {
  if (!pce) return;
  const name = PCE_BUTTONS[btn];
  if (!name) return;
  if (pce.WebAudioCtx && pce.WebAudioCtx.state === 'suspended') pce.WebAudioCtx.resume();
  if (down) {
    pcePressAt[btn] = performance.now();
    pce['SetButton' + name](0);
  } else {
    /* The pad is polled once per frame; latch quick taps for ~3 frames
       so a fast RUN/I tap is never missed between polls. */
    const held = performance.now() - (pcePressAt[btn] || 0);
    const target = pce;
    if (held < 50) setTimeout(() => { if (pce === target) target['UnsetButton' + name](0); }, 50 - held);
    else pce['UnsetButton' + name](0);
  }
}
function destroyPce() {
  if (pceWidthRaf) cancelAnimationFrame(pceWidthRaf);
  pceWidthRaf = null;
  if (pce) { try { pce.Pause(); } catch (e) { /* already stopped */ } }
  pce = null; pceBytes = null; pceCanvas = null;
}

/* ---------- Atari 2600 engine (Javatari, pure JS, lazy-loaded) ----------
   vendor/javatari/javatari.js is upstream Javatari 5.0.4 (AGPL-3.0,
   Paulo Augusto Peccin) with two documented privacy modifications
   (vendor/javatari/MODIFICATIONS.md): every localStorage reference
   renamed to an in-memory object (preferences, recent cartridges,
   and save states live in tab memory only — nothing persists), and
   the NetPlay server address blanked so the engine can never open
   a network connection. The wrapper below is the only other
   adaptation: URL parameters, the recent-cartridge dialog, the
   engine touch overlay, its console panel/menu bar (hidden in CSS),
   and its fullscreen are disabled; the arcade's unified keyboard +
   touch pad drive the joystick and console switches through the
   engine's own control socket. Javatari starts once per page load,
   so the session is kept (paused, powered off, DOM detached) when
   leaving the room and reattached on return — dropped cartridges
   stay in tab memory either way. Paddle dials are not emulated in
   this room (PADDLES_MODE off, said plainly on the shelf). */
let javatariLoading = null;
function loadJavatari() {
  if (window.Javatari && window.Javatari.room) return Promise.resolve();
  if (!javatariLoading) {
    javatariLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'vendor/javatari/javatari.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('could not load the Atari engine'));
      document.head.appendChild(script);
    });
  }
  return javatariLoading;
}
async function loadAtari(bytes, title) {
  if (bytes.length < 1024) {
    setStatus('That file is too small to be an Atari 2600 cartridge — they start at 2 KB. If it came in a .zip, unzip it first.', true);
    return false;
  }
  if (bytes.length > 1024 * 1024) {
    setStatus('"' + title + '" is over 1 MB — no Atari 2600 cartridge is that big, so this is probably a file for another system. I have not loaded it.', true);
    return false;
  }
  await loadJavatari();
  if (!atariNode) {
    atariNode = document.createElement('div');
    atariNode.id = 'javatari-screen';
    mountEl.innerHTML = '';
    mountEl.appendChild(atariNode);
    /* The engine registers its own drag-and-drop on the screen;
       route drops through the arcade's handler instead (console
       detection, patcher pairs, honest errors). */
    atariNode.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      document.querySelectorAll('.drop').forEach((d) => d.classList.remove('over'));
      if (e.dataTransfer && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
    }, true);
    const J = window.Javatari;
    J.ALLOW_URL_PARAMETERS = false;
    J.CARTRIDGE_SHOW_RECENT = false;
    J.SCREEN_CONSOLE_PANEL_DISABLED = true;
    J.TOUCH_MODE = 0;
    J.PADDLES_MODE = 0;
    J.SCREEN_FULLSCREEN_MODE = -2;
    J.SCREEN_CONTROL_BAR = 0;
    J.AUTO_POWER_ON_DELAY = 0;
    J.SCREEN_ELEMENT_ID = 'javatari-screen';
    J.start();
    /* The engine detects the host refresh rate before starting its
       clock; give it a beat so the first cartridge boots powered. */
    await new Promise((r) => setTimeout(r, 900));
  } else {
    mountEl.innerHTML = '';
    mountEl.appendChild(atariNode);
  }
  const room = window.Javatari.room;
  if (!room || !room.console) throw new Error('the Atari engine did not start');
  room.console.userPause(false);
  const name = title.replace(/[^\w .-]+/g, '_') + '.a26';
  room.fileLoader.loadFromContent(name, bytes, 'ROM', 0, false, false);
  if (!room.console.getCartridgeSocket().inserted()) {
    setStatus('"' + title + '" did not load as an Atari 2600 cartridge — its size or bank-switching format is not one this emulator recognizes. I have not loaded it.', true);
    return false;
  }
  if (!room.console.powerIsOn) room.console.userPowerOn();
  atariBytes = bytes;
  if (muted) room.speaker.mute(); else room.speaker.unMute();
  return true;
}
const ATARI_BUTTONS = { UP:11, DOWN:12, LEFT:13, RIGHT:14, FIRE:15,
  SELECT:53, START:54, DIFF:55,
  P2UP:21, P2DOWN:22, P2LEFT:23, P2RIGHT:24, P2FIRE:25 };
const atariPressAt = {};
function atariSocket() {
  return window.Javatari && window.Javatari.room
    ? window.Javatari.room.console.getConsoleControlsSocket() : null;
}
function atariPress(btn, down) {
  const sock = atariSocket();
  if (!sock) return;
  const code = ATARI_BUTTONS[btn];
  if (code === undefined) return;
  if (btn === 'DIFF') {
    /* Difficulty is a toggle switch on the console, not a button. */
    if (!down) return;
    atariDiffExpert = !atariDiffExpert;
    sock.controlStateChanged(code, true);
    sock.controlStateChanged(code, false);
    setStatus('P1 difficulty switch: ' + (atariDiffExpert ? 'A (expert)' : 'B (novice)') +
      (currentTitle ? ' — ' + currentTitle : ''));
    return;
  }
  if (down) {
    atariPressAt[btn] = performance.now();
    sock.controlStateChanged(code, true);
  } else {
    /* The switches/joystick are polled per frame; latch quick taps
       so a fast SELECT/RESET/FIRE tap is never missed. */
    const held = performance.now() - (atariPressAt[btn] || 0);
    if (held < 50) setTimeout(() => sock.controlStateChanged(code, false), 50 - held);
    else sock.controlStateChanged(code, false);
  }
}
function parkAtari() {
  /* Leaving the room (or loading another system): pause + power off
     and detach. The one-shot engine session stays in tab memory so
     returning to the room reattaches it instead of restarting. */
  if (window.Javatari && window.Javatari.room) {
    try {
      window.Javatari.room.console.userPause(true);
      window.Javatari.room.console.powerOff();
    } catch (e) { /* already parked */ }
  }
  if (atariNode && atariNode.parentNode) atariNode.parentNode.removeChild(atariNode);
}

/* ---------- WASM engines (Snes9x / mGBA), loaded on demand ---------- */
async function loadWasm(consoleId, bytes, title, opts, gen) {
  mountEl.innerHTML = '';
  const stage = document.createElement('div');
  stage.style.cssText = 'position:absolute;inset:0';
  mountEl.appendChild(stage);
  let SDK;
  if (consoleId === 'snes') {
    SDK = (await import('./vendor/snes9x/snes9x.sdk.js')).default;
  } else if (consoleId === 'genesis') {
    SDK = (await import('./vendor/blastem/blastem.sdk.js')).default;
  } else if (consoleId === 'arcade') {
    SDK = (await import('./vendor/fbneo/fbneo.sdk.js')).default;
  } else {
    SDK = (await import('./vendor/mgba/mgba.sdk.js')).default;
  }
  const builder = new SDK();
  if (consoleId === 'arcade') {
    if (window.matchMedia('(pointer: coarse)').matches) installArcadePad();
    builder.config({ renderFilter: 'pixelated' });
    builder.options({ driver: (opts && opts.driver) || '', romFileName: (opts && opts.fileName) || '' });
  } else if (consoleId === 'genesis') {
    builder.config({ region: 'auto', renderFilter: 'pixelated' });
  } else {
    const options = { volume: muted ? 0 : 1 };
    if (consoleId === 'snes') options.escMenu = false;
    if (consoleId === 'gameboy') { options.system = 'gb'; options.gbModel = 'auto'; }
    builder.options(options);
  }
  const assets = { rom: bytes.slice().buffer };
  if (consoleId === 'arcade' && opts && opts.biosBytes) assets.bios = opts.biosBytes.slice().buffer;
  const play = await builder
    .assets(assets)
    .storage({ namespace: 'pocket-retro', persist: null })
    .mount(stage)
    .start();
  if (gen !== undefined && gen !== loadGen) {
    try { await play.destroy(); } catch (e) { /* already gone */ }
    return false;
  }
  wasmPlay = play;
  if (play.setMuted) play.setMuted(muted);
  return true;
}

/* ---------- shared player ---------- */
async function destroyCurrent() {
  loadGen++;
  nesRunning = false;
  if (nesRaf) cancelAnimationFrame(nesRaf);
  nes = null; nesRomString = null; nesSavedState = null;
  destroyPce();
  parkAtari();
  if (wasmPlay) { const p = wasmPlay; wasmPlay = null; try { await p.destroy(); } catch (e) { /* already gone */ } }
  uninstallArcadePad();
  currentTitle = null; paused = false; hasSave = false;
  led.className = 'led';
  updateButtons();
}
function stopWithError(msg) {
  destroyCurrent();
  splash.hidden = false;
  pressEl.textContent = 'PICK ANOTHER CARTRIDGE';
  setStatus(msg, true);
}
async function loadBytes(consoleId, bytes, title, note, opts) {
  await destroyCurrent();
  const gen = ++loadGen;
  splash.hidden = false;
  gameNameEl.textContent = title.toUpperCase();
  pressEl.textContent = 'LOADING…';
  setStatus(consoleId === 'arcade'
    ? 'Loading ' + title + '… the first coin can take a little while (the cabinet engine is a big download, then it stays cached by your browser).'
    : 'Loading ' + title + '…');
  let ok = false;
  try {
    ok = consoleId === 'nes' ? loadNes(bytes, title)
      : consoleId === 'turbografx' ? await loadPce(bytes, title)
      : consoleId === 'atari' ? await loadAtari(bytes, title)
      : await loadWasm(consoleId, bytes, title, opts, gen);
  } catch (e) {
    if (gen !== loadGen) return false; /* a newer game owns the screen now */
    let msg = 'Could not load "' + title + '": ' + (e && e.message ? e.message : e);
    if (consoleId === 'arcade') {
      msg += ' Check the set keeps its original filename (the cabinet boots it by that name), ' +
        'that it is a complete set for this emulator, and — for Neo Geo games — that you dropped ' +
        'your own neogeo.zip BIOS in together with the game. No BIOS is hosted here.';
    }
    setStatus(msg, true);
  }
  if (!ok) {
    if (gen !== loadGen) return false;
    if (note && consoleId === 'nes') {
      setStatus(statusEl.textContent + ' Note: many NES patches expect the ROM with its 16-byte iNES header (some expect it without) — if the patch applied but the game will not boot, a header mismatch is the usual cause.', true);
    }
    pressEl.textContent = 'PICK A CARTRIDGE';
    gameNameEl.textContent = (CONSOLES[consoleId] && CONSOLES[consoleId].pickText) || 'PICK A CARTRIDGE';
    updateButtons();
    return false;
  }
  currentTitle = title;
  paused = false; hasSave = false;
  splash.hidden = true;
  led.className = 'led on';
  const hints = {
    nes: 'Arrows = D-pad, Z = B, X = A, Enter = Start. P2: WASD + F/G.',
    snes: 'Arrows = D-pad, Z/X = Y/B, A/S = X/A, Q/W = L/R, Enter = Start.',
    gameboy: 'Arrows = D-pad, Z = B, X = A, Enter = Start, Shift = Select.',
    gba: 'Arrows = D-pad, Z = B, X = A, A/S = L/R, Enter = Start.',
    genesis: 'Arrows = D-pad, A/S/D = A/B/C, Q/W/E = X/Y/Z, F = Mode, Enter = Start.',
    turbografx: 'Arrows = D-pad, Z = II, X = I, Enter = Run, Shift = Select. No save states in this room yet.',
    atari: 'Arrows = joystick, X/Space = fire, Enter = RESET switch, Shift = SELECT switch, F4 = difficulty. Many games start with RESET or FIRE.',
    arcade: window.matchMedia('(pointer: coarse)').matches
      ? 'Tap COIN, then START. D-pad = joystick, A B C D = buttons 1–4.'
      : 'Press 5 for coin, 1 for start. Arrows = joystick, Z X C V = buttons 1–4.',
  };
  setStatus('Now playing: ' + title + (note ? '  ·  ' + note : '') + '  ·  ' + hints[consoleId]);
  updateButtons();
  return true;
}
async function loadShelfGame(consoleId, game, card) {
  pendingPatch = null;
  setStatus('Loading ' + game.title + '…');
  try {
    const r = await fetch(game.rom);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (await loadBytes(consoleId, bytes, game.title)) {
      document.querySelectorAll('.card.active').forEach((c) => c.classList.remove('active'));
      if (card) { card.classList.add('active'); card.blur(); } /* Enter = START, not re-click */
      screenEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  } catch (e) {
    setStatus('Could not fetch ' + game.title + ' (' + e.message + ').', true);
  }
}

/* ---------- file handling + routing ---------- */
function consoleForFile(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  return EXT_TO_CONSOLE[ext] || null;
}
function say(msg, isError) {
  if (currentConsole) setStatus(msg, isError); else setLobbyStatus(msg, isError);
}
const PATCH_EXTS = ['ips', 'bps', 'ups'];
async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  if (files.length > 2) {
    say('Drop one cartridge, a cartridge plus one fan patch (.ips / .bps / .ups), or — in the Arcade room — ' +
      'an arcade set plus its BIOS zip. ' + files.length + ' files is too many.', true);
    return;
  }
  const items = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const format = detectPatchFormat(bytes);
    items.push({ file, bytes, ext, format,
      isPatch: !!format || PATCH_EXTS.includes(ext) });
  }
  const arcadeSets = items.filter((i) => i.ext === 'zip' || i.ext === '7z');
  if (arcadeSets.length) { await handleArcadeFiles(items, arcadeSets); return; }
  const patches = items.filter((i) => i.isPatch);
  const roms = items.filter((i) => !i.isPatch);
  if (patches.length > 1) {
    say('That is two patches — drop one patch plus its base ROM.', true);
    return;
  }
  if (roms.length > 1) {
    say('That is two cartridges — drop one cartridge, or a cartridge plus one fan patch.', true);
    return;
  }
  let patch = patches[0] || null;
  if (patch && !patch.format) {
    say('"' + patch.file.name + '" is not a valid IPS, BPS, or UPS patch (its header does not match). ' +
      'If it came in a .zip, unzip it first.', true);
    return;
  }
  if (!roms.length) { /* patch alone: keep it ready for the base ROM */
    pendingPatch = { name: patch.file.name, bytes: patch.bytes, format: patch.format };
    say('🧩 Patch ready: ' + patch.file.name + ' (' + patch.format.toUpperCase() +
      '). Now drop the base ROM it was made for — the patch is applied locally in your browser, nothing is uploaded.');
    return;
  }
  const rom = roms[0];
  if (!patch && pendingPatch) {
    patch = { file: { name: pendingPatch.name }, bytes: pendingPatch.bytes, format: pendingPatch.format };
  }
  let consoleId = consoleForFile(rom.file.name);
  if (!consoleId && rom.ext === 'bin' && (currentConsole === 'genesis' || currentConsole === 'atari')) consoleId = currentConsole;
  if (!consoleId) {
    if (patch) pendingPatch = { name: patch.file.name, bytes: patch.bytes, format: patch.format };
    const kept = patch ? ' The patch is kept ready — drop the base ROM and it will be applied.' : '';
    const msg = rom.ext === 'bin'
      ? '".bin" files are used by many consoles, so I can’t tell which room this belongs in. If it’s a Genesis / Mega Drive cartridge, enter the Genesis room first and drop it there.' + kept
      : '"' + rom.file.name + '" is not a cartridge this arcade plays yet. Supported: .nes, .sfc, .smc, .gba, .gb, .gbc, .md, .gen, .smd, .pce, .a26 — and arcade .zip sets in the Arcade room.' + kept;
    say(msg, true);
    return;
  }
  let bytes = rom.bytes;
  let title = rom.file.name.replace(/\.[^.]+$/, '');
  let note = null;
  if (patch) {
    try {
      const result = applyPatch(rom.bytes, patch.bytes);
      bytes = result.bytes;
      title += ' (patched)';
      note = '🧩 Patch applied: ' + patch.file.name + ' (' + result.format.toUpperCase() +
        '), applied locally in your browser.';
      pendingPatch = null;
    } catch (e) {
      pendingPatch = { name: patch.file.name, bytes: patch.bytes, format: patch.format };
      say(e.message + ' The patch is kept ready — drop the correct base ROM and it will be applied.', true);
      return;
    }
  }
  if (currentConsole === consoleId) {
    if (await loadBytes(consoleId, bytes, title, note)) {
      document.querySelectorAll('.card.active').forEach((c) => c.classList.remove('active'));
      screenEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  } else {
    pendingFile = { consoleId, bytes, title, note };
    location.hash = '#/' + consoleId;
    render();
  }
}
/* Arcade sets: .zip/.7z only boot inside the Arcade room — a zip could be
   anything, so the lobby never auto-routes one. The set's filename is its
   identity (robby.zip boots the robby driver), and a BIOS zip
   (neogeo.zip) dropped with the game — or just before it — is handed to
   the emulator alongside. Everything stays in tab memory. */
function arcadeDriver(fileName) {
  return fileName.replace(/\.(zip|7z)$/i, '')
    .replace(/\s*\(\d+\)\s*$/, '').replace(/\s*-\s*copy\s*$/i, '')
    .trim().toLowerCase();
}
function isBiosSet(item) {
  const driver = arcadeDriver(item.file.name);
  return driver === 'neogeo' || /(^|[-_])bios$/.test(driver);
}
async function handleArcadeFiles(items, sets) {
  if (currentConsole !== 'arcade') {
    say('That looks like an arcade set — enter the Arcade room first, then drop the .zip there. ' +
      'A .zip could hold anything, so the lobby does not route it for you.', true);
    return;
  }
  if (items.length !== sets.length) {
    say('Fan patches do not apply to arcade sets here — drop the game .zip on its own, ' +
      'or together with its BIOS zip (neogeo.zip for Neo Geo).', true);
    return;
  }
  for (const item of sets) {
    const b = item.bytes;
    const isZip = b.length > 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
    const is7z = b.length > 6 && b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf;
    if ((item.ext === 'zip' && !isZip) || (item.ext === '7z' && !is7z)) {
      say('"' + item.file.name + '" is not really a .' + item.ext + ' archive (its header does not match). ' +
        'Drop the arcade set exactly as it came, zipped, with its original filename.', true);
      return;
    }
  }
  const biosSets = sets.filter(isBiosSet);
  const games = sets.filter((i) => !isBiosSet(i));
  if (biosSets.length > 1) {
    say('That is two BIOS zips — drop one game set plus at most one BIOS zip (neogeo.zip).', true);
    return;
  }
  if (!games.length) {
    pendingBios = { name: biosSets[0].file.name, bytes: biosSets[0].bytes };
    say('🧩 BIOS ready: ' + biosSets[0].file.name + ' (kept in this tab only, never uploaded). ' +
      'Now drop the game set it belongs to and both will load together.');
    return;
  }
  if (games.length > 1) {
    say('That is two arcade sets — drop one game at a time, plus its BIOS zip if it needs one.', true);
    return;
  }
  const game = games[0];
  const driver = arcadeDriver(game.file.name);
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(driver)) {
    say('"' + game.file.name + '" does not look like an arcade set name. Keep the set’s original ' +
      'filename (for example robby.zip or mslug.zip) — that name tells the cabinet which game it is.', true);
    return;
  }
  let bios = biosSets[0]
    ? { name: biosSets[0].file.name, bytes: biosSets[0].bytes }
    : pendingBios;
  if (biosSets[0]) pendingBios = bios;
  const title = game.file.name.replace(/\.(zip|7z)$/i, '');
  const note = bios ? 'BIOS supplied by you: ' + bios.name + '.' : null;
  if (await loadBytes('arcade', game.bytes, title, note,
      { driver, fileName: game.file.name, biosBytes: bios ? bios.bytes : null })) {
    document.querySelectorAll('.card.active').forEach((c) => c.classList.remove('active'));
    screenEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
function wireDrop(dropEl, inputEl) {
  dropEl.addEventListener('click', () => inputEl.click());
  dropEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputEl.click(); }
  });
  inputEl.addEventListener('change', () => { handleFiles(inputEl.files); inputEl.value = ''; });
}
wireDrop($('lobbyDrop'), $('lobbyFile'));
wireDrop($('roomDrop'), $('roomFile'));
['dragenter', 'dragover'].forEach((ev) => document.addEventListener(ev, (e) => {
  e.preventDefault();
  document.querySelectorAll('.drop').forEach((d) => d.classList.add('over'));
}));
['dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, (e) => {
  e.preventDefault();
  document.querySelectorAll('.drop').forEach((d) => d.classList.remove('over'));
}));
document.addEventListener('drop', (e) => {
  if (e.dataTransfer && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
});

/* ---------- shelf + credits ----------
   Two tabs per room: PLAY FREE (default — hosted games plus free /
   pay-what-you-want maker links, honestly chipped) and BUY & DROP IN
   (only truly paid maker picks, price-chipped). Thin paid rooms
   (SNES, GBA, TurboGrafx, Arcade) pair the BUY tab with a clearly
   labelled FREE / PWYW row repeating that room's free maker links —
   never counted in the BUY count, never padded with cart-only or
   beta filler. Tab choice is not stored; every room opens on
   PLAY FREE. */
let shelfTab = 'free';
function shelfCard(consoleId, g) {
  let card;
  if (g.type === 'play') {
    card = document.createElement('button');
    card.type = 'button';
    card.addEventListener('click', () => loadShelfGame(consoleId, g, card));
  } else {
    card = document.createElement('a');
    card.href = g.url; card.target = '_blank'; card.rel = 'noopener';
  }
  card.className = 'card';
  card.style.setProperty('--c', g.color);
  const chip = g.paid ? g.price : (g.type === 'link' ? (g.chip || 'FREE') : null);
  const art = g.img
    ? '<img class="card-img" alt="" loading="lazy" width="256" height="192">'
    : '<span class="card-tile"></span>';
  card.innerHTML = art +
    '<span class="card-title"></span><span class="card-meta"></span>' +
    (chip ? '<span class="price-chip"></span>' : '') +
    '<span class="badge' + (g.type === 'play' ? '' : ' link') + '">' +
    (g.type === 'play' ? '▶ PLAY' : 'GET IT ↗') + '</span>';
  if (g.img) {
    const img = card.querySelector('.card-img');
    img.src = g.img;
    img.alt = g.title + (g.type === 'play' ? ' gameplay screenshot'
      : g.paid ? ' cover art from the maker' : ' original illustration (not a screenshot)');
  } else {
    const tile = card.querySelector('.card-tile');
    tile.textContent = g.tile;
    tile.style.background = 'linear-gradient(150deg,' + g.color + ',#141736)';
    tile.style.whiteSpace = 'pre-line';
  }
  if (chip) card.querySelector('.price-chip').textContent = chip;
  card.querySelector('.card-title').textContent = g.title;
  card.querySelector('.card-meta').textContent = g.meta;
  return card;
}
function renderShelf(consoleId) {
  const cfg = CONSOLES[consoleId];
  const shelf = $('shelf');
  const freeRow = $('freeRow'), freeShelf = $('freeShelf');
  shelf.innerHTML = '';
  freeShelf.innerHTML = '';
  const buy = shelfTab === 'buy';
  $('tabFree').classList.toggle('active', !buy);
  $('tabBuy').classList.toggle('active', buy);
  $('tabFree').setAttribute('aria-selected', String(!buy));
  $('tabBuy').setAttribute('aria-selected', String(buy));
  $('tabFreeCount').textContent = cfg.games.length;
  $('tabBuyCount').textContent = cfg.paid.length;
  $('shelfSub').textContent = buy ? cfg.buySub : cfg.freeSub;
  (buy ? cfg.paid : cfg.games).forEach((g) => shelf.appendChild(shelfCard(consoleId, g)));
  const showFreeRow = buy && cfg.thinBuy;
  freeRow.hidden = !showFreeRow;
  if (showFreeRow) {
    cfg.games.filter((g) => g.type === 'link')
      .forEach((g) => freeShelf.appendChild(shelfCard(consoleId, g)));
  }
}
$('tabFree').addEventListener('click', () => {
  if (shelfTab !== 'free' && currentConsole) { shelfTab = 'free'; renderShelf(currentConsole); }
});
$('tabBuy').addEventListener('click', () => {
  if (shelfTab !== 'buy' && currentConsole) { shelfTab = 'buy'; renderShelf(currentConsole); }
});
function renderCredits() {
  const list = $('creditList');
  list.innerHTML = '';
  Object.values(CONSOLES).forEach((cfg) => {
    const h = document.createElement('h3');
    h.textContent = cfg.name;
    list.appendChild(h);
    const ul = document.createElement('ul');
    cfg.games.concat(cfg.paid).forEach((g) => {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = g.title;
      li.appendChild(b);
      li.appendChild(document.createTextNode(' — ' + g.credit + ' '));
      const a = document.createElement('a');
      a.href = g.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = g.linkLabel || (g.type === 'play' ? 'Maker’s page ↗' : g.paid ? 'Buy it from the maker (' + g.price + ') ↗' : 'Get it from the maker ↗');
      li.appendChild(a);
      ul.appendChild(li);
    });
    list.appendChild(ul);
  });
  $('engineCredits').innerHTML =
    'Emulation: <b>JSNES</b> (NES, Apache-2.0), <b>Snes9x</b> (SNES, its own non-commercial license — ' +
    'this arcade is free and carries no ads or sales), <b>mGBA</b> (Game Boy / Game Boy Color / GBA, MPL-2.0), and ' +
    '<b>FBNeo</b> (Arcade, its own non-commercial license — no profit, no donations; this arcade is ' +
    'free and carries no ads, sales, or donations, and ships no ROMs or BIOS files — source: ' +
    '<a href="https://github.com/finalburnneo/FBNeo" target="_blank" rel="noopener">finalburnneo/FBNeo</a> and ' +
    '<a href="https://github.com/wasm-gaming/fbneo-wasm" target="_blank" rel="noopener">wasm-gaming/fbneo-wasm</a>), and ' +
    '<b>Javatari</b> (Atari 2600, AGPL-3.0 — source: ' +
    '<a href="https://github.com/ppeccin/javatari.js" target="_blank" rel="noopener">ppeccin/javatari.js</a>; ' +
    'bundled with two documented privacy modifications — persistence redirected to tab memory and the NetPlay server address blanked, see vendor/javatari/MODIFICATIONS.md in the repo — lazy-loaded only in that room), and ' +
    '<b>JSPCE</b> (TurboGrafx-16 / PC Engine HuCards, MIT — source: ' +
    '<a href="https://github.com/yhzmr442/jspce" target="_blank" rel="noopener">yhzmr442/jspce</a>; ' +
    'bundled unmodified, lazy-loaded only in that room, no storage or network use), and ' +
    '<b>BlastEm</b> (Genesis/Mega Drive, GPL-3.0-or-later — source: ' +
    '<a href="https://www.retrodev.com/blastem/" target="_blank" rel="noopener">retrodev.com/blastem</a> and ' +
    '<a href="https://github.com/wasm-gaming/blastem-wasm" target="_blank" rel="noopener">wasm-gaming/blastem-wasm</a>), ' +
    'compiled to WebAssembly and bundled locally in <code>vendor/</code> with license texts. ' +
    'This page makes no external requests.';
}

/* ---------- touch pad ---------- */
const TOUCH = {
  nes:  { shoulders: [], sys: ['SELECT', 'START'], face: [['B', 'only-b'], ['A', 'only-a']] },
  snes: { shoulders: ['L', 'R'], sys: ['SELECT', 'START'],
    face: [['X', 'face-x'], ['Y', 'face-y'], ['A', 'face-a'], ['B', 'face-b']] },
  gameboy: { shoulders: [], sys: ['SELECT', 'START'], face: [['B', 'only-b'], ['A', 'only-a']] },
  gba:  { shoulders: ['L', 'R'], sys: ['SELECT', 'START'], face: [['B', 'only-b'], ['A', 'only-a']] },
  genesis: { shoulders: [], sys: ['MODE', 'START'], faceClass: 'face6',
    face: [['X', 'face-x'], ['Y', 'face-y'], ['Z', 'face-z'],
           ['A', 'face-a'], ['B', 'face-b'], ['C', 'face-c']] },
  /* Arcade pad: COIN + START, A/B/C/D neon diamond (A left, B
     bottom, C right, D top) — same pentagon pad + slide cluster. */
  arcade: { shoulders: [], sys: ['COIN', 'START'], faceClass: 'face4',
    face: [['A', 'face-a'], ['B', 'face-b'], ['C', 'face-c'], ['D', 'face-d']] },
  /* TurboGrafx pad: SELECT + RUN (the START slot shows RUN), II/I in
     the B/A spots — same pentagon pad + slide cluster as NES. */
  turbografx: { shoulders: [], sys: [['SELECT', 'SELECT'], ['START', 'RUN']],
    face: [['II', 'only-b'], ['I', 'only-a']] },
  /* Atari pad: SELECT + RESET (the START slot shows RESET) + the P1
     difficulty toggle in the sys row, one big FIRE button. */
  atari: { shoulders: [], sys: [['SELECT', 'SELECT'], ['START', 'RESET'], ['DIFF', 'DIFF']],
    face: [['FIRE', 'only-a']] },
};
const TOUCH_CODES = {
  snes: { UP:'ArrowUp', DOWN:'ArrowDown', LEFT:'ArrowLeft', RIGHT:'ArrowRight',
          Y:'KeyZ', B:'KeyX', X:'KeyA', A:'KeyS', L:'KeyQ', R:'KeyW', START:'Enter', SELECT:'ShiftRight' },
  gameboy: { UP:'ArrowUp', DOWN:'ArrowDown', LEFT:'ArrowLeft', RIGHT:'ArrowRight',
          B:'KeyZ', A:'KeyX', START:'Enter', SELECT:'ShiftRight' },
  gba:  { UP:'ArrowUp', DOWN:'ArrowDown', LEFT:'ArrowLeft', RIGHT:'ArrowRight',
          B:'KeyZ', A:'KeyX', L:'KeyA', R:'KeyS', START:'Enter', SELECT:'ShiftRight' },
  genesis: { UP:'ArrowUp', DOWN:'ArrowDown', LEFT:'ArrowLeft', RIGHT:'ArrowRight',
          A:'KeyA', B:'KeyS', C:'KeyD', X:'KeyQ', Y:'KeyW', Z:'KeyE', MODE:'KeyF', START:'Enter' },
  arcade: { UP:'ArrowUp', DOWN:'ArrowDown', LEFT:'ArrowLeft', RIGHT:'ArrowRight',
          A:'KeyZ', B:'KeyX', C:'KeyC', D:'KeyV', COIN:'Digit5', START:'Digit1' },
};
function touchPress(btn, down) {
  if (currentConsole === 'nes') { ensureAudio(); nesPress(btn, down, 1); return; }
  if (currentConsole === 'turbografx') { pcePress(btn, down); return; }
  if (currentConsole === 'atari') { atariPress(btn, down); return; }
  if (currentConsole === 'arcade' && arcadePad) {
    const i = ARCADE_PAD_BUTTONS[btn];
    if (i === undefined) return;
    arcadePad.buttons[i] = { pressed: down, touched: down, value: down ? 1 : 0 };
    arcadePad.timestamp = performance.now();
    return;
  }
  const code = (TOUCH_CODES[currentConsole] || {})[btn];
  if (!code) return;
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',
    { code, key: code, bubbles: true, cancelable: true }));
}
/* D-pad is 4-way by default; the D-PAD toggle switches to 8-way, where
   the corner zones send both directions from one touch (diagonal aim
   in run-and-gun games). The choice is the only thing this page
   stores, and only once the visitor toggles it.
   NES and Game Boy rooms (same A/B pad) additionally get the pentagon
   D-pad approved in Pocket NES (PR #25/#26 there): the four cardinal
   buttons keep their full cell and stretch inward as pentagons
   meeting at the center point — no dead center square — so the thumb
   slides between directions without lifting, plus A/B slide-to-press
   (PR #23/#24 there). Other rooms keep the plain grid pad and
   tap buttons until their individual turns. */
let dpad8 = false;
try { dpad8 = localStorage.getItem('pocket-retro-dpad') === '8'; } catch (e) {}
/* Held-direction refcounts: a corner and its cardinal can overlap
   (two thumbs), so a direction releases only when every holder lets go. */
const touchHeld = {};
function touchSet(btn, down) {
  btn.split('+').forEach((part) => {
    let n = (touchHeld[part] || 0) + (down ? 1 : -1);
    if (n < 0) n = 0;
    touchHeld[part] = n;
    if (down && n === 1) touchPress(part, true);
    if (!down && n === 0) touchPress(part, false);
    /* Light the on-screen button too — touch, keyboard-path, and
       gamepad presses all show on the pad. */
    document.querySelectorAll('#touchPad [data-btn="' + part + '"]')
      .forEach((el) => el.classList.toggle('pressed', n > 0));
  });
}
function bindTouch(el, btn) {
  let held = false;
  const on = (e) => {
    e.preventDefault();
    if (held) return;
    held = true;
    el.classList.add('pressed');
    touchSet(btn, true);
  };
  const off = (e) => {
    e.preventDefault();
    if (!held) return;
    held = false;
    el.classList.remove('pressed');
    touchSet(btn, false);
  };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
/* Pentagon pad (NES/Game Boy): button zone for a point on the pad,
   hit-tested against the same polygons the CSS clip-paths draw
   (normalized 0..1 coordinates): corner squares are the diagonals
   (8-way only; inactive in 4-way, as in the original grid), each
   cardinal is its outer cell plus a triangular point reaching the
   exact center, so the four cardinals tile the middle cell with no
   dead zone. Returns e.g. 'UP' or 'UP+RIGHT', or null off the pad /
   on an inactive corner. */
const DPAD_ZONES = [
  ['UP+LEFT',    [[0,0],[1/3,0],[1/3,1/3],[0,1/3]]],
  ['UP+RIGHT',   [[2/3,0],[1,0],[1,1/3],[2/3,1/3]]],
  ['DOWN+LEFT',  [[0,2/3],[1/3,2/3],[1/3,1],[0,1]]],
  ['DOWN+RIGHT', [[2/3,2/3],[1,2/3],[1,1],[2/3,1]]],
  ['UP',    [[1/3,0],[2/3,0],[2/3,1/3],[1/2,1/2],[1/3,1/3]]],
  ['DOWN',  [[1/3,1],[2/3,1],[2/3,2/3],[1/2,1/2],[1/3,2/3]]],
  ['LEFT',  [[0,1/3],[1/3,1/3],[1/2,1/2],[1/3,2/3],[0,2/3]]],
  ['RIGHT', [[1,1/3],[2/3,1/3],[1/2,1/2],[2/3,2/3],[1,2/3]]]
];
function pointInPolygon(u, v, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > v) !== (yj > v) &&
        u < (xj - xi) * (v - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const dpadPointers = new Map(); /* pointerId -> {btn, x, y} on the pad */
const abPointers = new Map(); /* pointerId -> [btn, ...] on the A/B cluster */
function dpadZoneAt(dpadEl, x, y) {
  const r = dpadEl.getBoundingClientRect();
  const u = (x - r.left) / r.width, v = (y - r.top) / r.height;
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;
  for (const zone of DPAD_ZONES) {
    if (zone[0].indexOf('+') > 0 && !dpad8) continue; /* inactive corner */
    if (pointInPolygon(u, v, zone[1])) return zone[0];
  }
  /* Exactly on a shared boundary (incl. the center point): resolve to
     the nearest cardinal by dominant axis from the center. */
  if (u < 1/3 || u > 2/3 || v < 1/3 || v > 2/3) return null;
  const dx = u - 1/2, dy = v - 1/2;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'RIGHT' : dx < 0 ? 'LEFT' : 'UP';
  return dy > 0 ? 'DOWN' : 'UP';
}
function bindPentagonPad(dpadEl) {
  const highlight = () => {
    const active = {};
    dpadPointers.forEach((p) => { if (p.btn) active[p.btn] = true; });
    dpadEl.querySelectorAll('button').forEach((el) => {
      el.classList.toggle('zone-active', !!active[el.getAttribute('data-btn')]);
    });
  };
  const update = (id, x, y) => {
    const p = dpadPointers.get(id);
    if (!p) return;
    p.x = x; p.y = y;
    const btn = dpadZoneAt(dpadEl, x, y);
    if (btn !== p.btn) {
      /* Diff the parts so sliding diagonal -> cardinal (or back) never
         drops the shared direction for a frame. */
      const oldParts = p.btn ? p.btn.split('+') : [];
      const newParts = btn ? btn.split('+') : [];
      oldParts.forEach((part) => {
        if (newParts.indexOf(part) < 0) touchSet(part, false);
      });
      newParts.forEach((part) => {
        if (oldParts.indexOf(part) < 0) touchSet(part, true);
      });
      p.btn = btn;
      highlight();
    }
  };
  dpadEl._pentagonUpdate = update; /* toggle re-reads held thumbs */
  dpadEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { dpadEl.setPointerCapture(e.pointerId); } catch (err) {}
    dpadPointers.set(e.pointerId, {btn: null, x: e.clientX, y: e.clientY});
    update(e.pointerId, e.clientX, e.clientY);
  });
  dpadEl.addEventListener('pointermove', (e) => {
    if (dpadPointers.has(e.pointerId)) {
      e.preventDefault();
      update(e.pointerId, e.clientX, e.clientY);
    }
  });
  const release = (e) => {
    const p = dpadPointers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    if (p.btn) touchSet(p.btn, false);
    dpadPointers.delete(e.pointerId);
    highlight();
  };
  dpadEl.addEventListener('pointerup', release);
  dpadEl.addEventListener('pointercancel', release);
  dpadEl.addEventListener('contextmenu', (e) => e.preventDefault());
}
/* A/B cluster slide-to-press (NES/Game Boy) and the SNES ABXY
   diamond: same slide tracking as the pad. A held thumb sliding
   from one face button onto another presses it and releases the
   first (unless another touch holds it — touchSet refcounts);
   sliding off all releases, sliding back re-presses. Hit radius is
   a touch wider than the button face so the handoff is direct,
   with the nearer center winning. SELECT/START stay plain tap
   buttons. Bridge zones (approved in Pocket NES, PR #27/#28
   there): the band between two faces where the thumb is within
   the bridge radius of BOTH centers presses both together — one
   thumb holds B firing, rolls into the bridge to add A (jump),
   rolls back to release A only. Pure aim at a button center is
   well outside the other button's bridge radius, so no accidental
   doubles. Only named pairs bridge: A+B on NES/Game Boy; on SNES
   Y+B (run+jump) and A+B, while X-Y/X-A stay slide-only. */
const AB_BRIDGE_R = 0.72; /* bridge radius, in button diameters (landscape) */
const AB_BRIDGE_R_PORTRAIT = 0.78; /* wider bridge with the bigger portrait
   cluster (Pocket NES PR #33/#34): pure center aim (other center 1.15d
   away) and a 30% roll (0.81d) still don't trigger; A joins from ~32% */
const SNES_BRIDGE_R = 0.68; /* landscape diamond centers sit ~1.06
   diameters apart, so a tighter radius keeps the same feel: pure
   center and a 30% roll don't trigger, the second button joins
   from ~36% of the roll */
const SNES_BRIDGE_R_PORTRAIT = 0.75; /* portrait diamond expanded
   toward the center (centers ~1.17 diameters apart): same feel —
   pure center and 30% roll don't trigger, joins from ~36% */
function snesBridgeR() {
  return window.matchMedia('(pointer:coarse) and (orientation:portrait)').matches
    ? SNES_BRIDGE_R_PORTRAIT : SNES_BRIDGE_R;
}
function snesHitR() {
  /* Expanded portrait diamond: wider single-button hit radius so
     sliding across the breathing gap (e.g. X->A) never crosses a
     dead spot at the midpoint. */
  return window.matchMedia('(pointer:coarse) and (orientation:portrait)').matches
    ? 0.62 : 0.58;
}
const GENESIS_BRIDGE_R = 0.65; /* 6-button centers sit ~1.04 diameters
   apart along the slant, so a tighter radius keeps the same feel:
   pure center aim and a 30% roll don't trigger, the second button
   joins from ~38% of the roll between A-B / B-C */
function genesisBridgeR() { return GENESIS_BRIDGE_R; }
function abBridgeR() {
  return window.matchMedia('(pointer:coarse) and (orientation:portrait)').matches
    ? AB_BRIDGE_R_PORTRAIT : AB_BRIDGE_R;
}
function bindAbCluster(faceEl, bridgePairs, bridgeR, hitR) {
  const btnsAt = (x, y) => {
    const hits = [];
    let best = null, bestDist = Infinity;
    faceEl.querySelectorAll('[data-btn]').forEach((el) => {
      const r = el.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= r.width * bridgeR()) hits.push(el.getAttribute('data-btn'));
      if (dist <= r.width * (hitR ? hitR() : 0.58) && dist < bestDist) {
        best = el.getAttribute('data-btn'); bestDist = dist;
      }
    });
    /* Bridge only for the named pairs; any other overlap (e.g.
       sliding X->A on the SNES diamond, or the diamond center)
       resolves to the nearest single button. */
    for (const pair of bridgePairs) {
      if (hits.indexOf(pair[0]) >= 0 && hits.indexOf(pair[1]) >= 0) return pair.slice();
    }
    return best ? [best] : [];
  };
  const highlight = () => {
    faceEl.querySelectorAll('[data-btn]').forEach((el) => {
      el.classList.toggle('pressed', (touchHeld[el.getAttribute('data-btn')] || 0) > 0);
    });
    faceEl.querySelectorAll('.ab-bridge').forEach((pill) => {
      const pair = (pill.getAttribute('data-pair') || '').split('+');
      let active = false;
      abPointers.forEach((btns) => {
        if (btns.indexOf(pair[0]) >= 0 && btns.indexOf(pair[1]) >= 0) active = true;
      });
      pill.classList.toggle('active', active);
    });
  };
  const update = (id, x, y) => {
    if (!abPointers.has(id)) return;
    const btns = btnsAt(x, y), old = abPointers.get(id);
    old.forEach((b) => { if (btns.indexOf(b) < 0) touchSet(b, false); });
    btns.forEach((b) => { if (old.indexOf(b) < 0) touchSet(b, true); });
    abPointers.set(id, btns);
    highlight();
  };
  faceEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { faceEl.setPointerCapture(e.pointerId); } catch (err) {}
    abPointers.set(e.pointerId, []);
    update(e.pointerId, e.clientX, e.clientY);
  });
  faceEl.addEventListener('pointermove', (e) => {
    if (abPointers.has(e.pointerId)) {
      e.preventDefault();
      update(e.pointerId, e.clientX, e.clientY);
    }
  });
  const release = (e) => {
    if (!abPointers.has(e.pointerId)) return;
    e.preventDefault();
    abPointers.get(e.pointerId).forEach((b) => touchSet(b, false));
    abPointers.delete(e.pointerId);
    highlight();
  };
  faceEl.addEventListener('pointerup', release);
  faceEl.addEventListener('pointercancel', release);
  faceEl.addEventListener('contextmenu', (e) => e.preventDefault());
}
function renderTouch(consoleId) {
  const cfg = TOUCH[consoleId];
  const shoulderRow = $('shoulderRow');
  shoulderRow.innerHTML = '';
  /* SNES/GBA: L/R ride in the system row (SELECT, START, toggle,
     then L/R below in portrait; top corners in landscape) so the
     SELECT row hugs the screen with a moat above the shoulders. */
  const sysShoulders = consoleId === 'snes' || consoleId === 'gba';
  if (!sysShoulders) cfg.shoulders.forEach((b) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = b; btn.setAttribute('aria-label', b + ' button');
    btn.dataset.btn = b;
    bindTouch(btn, b);
    shoulderRow.appendChild(btn);
  });
  const pad = $('touchPad');
  /* Every room: pentagon pad (cardinals meeting at the
     center, corner diagonals in 8-way) + face slide-to-press. */
  const pentagon = consoleId === 'nes' || consoleId === 'gameboy' || consoleId === 'snes' || consoleId === 'gba' || consoleId === 'turbografx' || consoleId === 'atari' || consoleId === 'genesis' || consoleId === 'arcade';
  dpadPointers.clear();
  abPointers.clear();
  pad.innerHTML =
    (pentagon
      ? '<div class="dpad pentagon' + (dpad8 ? ' dpad8' : '') + '">' +
        '<button class="diag ul" data-btn="UP+LEFT" aria-label="Up-left diagonal"><span>↖</span></button>' +
        '<button class="up" data-btn="UP" aria-label="Up"><span>▲</span></button>' +
        '<button class="diag ur" data-btn="UP+RIGHT" aria-label="Up-right diagonal"><span>↗</span></button>' +
        '<button class="left" data-btn="LEFT" aria-label="Left"><span>◀</span></button>' +
        '<button class="right" data-btn="RIGHT" aria-label="Right"><span>▶</span></button>' +
        '<button class="diag dl" data-btn="DOWN+LEFT" aria-label="Down-left diagonal"><span>↙</span></button>' +
        '<button class="down" data-btn="DOWN" aria-label="Down"><span>▼</span></button>' +
        '<button class="diag dr" data-btn="DOWN+RIGHT" aria-label="Down-right diagonal"><span>↘</span></button>' +
        '<svg class="pad-lines" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0V100L150 150L200 100V0M100 300V200L150 150L200 200V300M0 100H100L150 150L100 200H0M300 100H200L150 150L200 200H300"/><circle cx="150" cy="150" r="4"/></svg></div>'
      : '<div class="dpad' + (dpad8 ? ' dpad8' : '') + '">' +
        '<button class="diag ul" data-btn="UP+LEFT" aria-label="Up-left diagonal">↖</button>' +
        '<button class="up" data-btn="UP" aria-label="Up">▲</button>' +
        '<button class="diag ur" data-btn="UP+RIGHT" aria-label="Up-right diagonal">↗</button>' +
        '<button class="left" data-btn="LEFT" aria-label="Left">◀</button><span class="mid"></span>' +
        '<button class="right" data-btn="RIGHT" aria-label="Right">▶</button>' +
        '<button class="diag dl" data-btn="DOWN+LEFT" aria-label="Down-left diagonal">↙</button>' +
        '<button class="down" data-btn="DOWN" aria-label="Down">▼</button>' +
        '<button class="diag dr" data-btn="DOWN+RIGHT" aria-label="Down-right diagonal">↘</button></div>') +
    '<div class="sys">' +
    (sysShoulders ? '<button class="shoulder-btn" data-btn="L" aria-label="L button">L</button>' : '') +
    cfg.sys.map((b) => {
      const name = Array.isArray(b) ? b[0] : b;
      const label = Array.isArray(b) ? b[1] : b;
      return '<button data-btn="' + name + '">' + label + '</button>';
    }).join('') +
    (sysShoulders ? '<button class="shoulder-btn" data-btn="R" aria-label="R button">R</button>' : '') +
    '<button class="dpad-toggle" type="button" aria-pressed="' + dpad8 + '"' +
    ' title="8-way adds diagonal corner zones to the D-pad">D-PAD ' +
    (dpad8 ? '8-WAY' : '4-WAY') + '</button></div>' +
    '<div class="face' + (cfg.faceClass ? ' ' + cfg.faceClass : '') + '"></div>';
  const toggle = pad.querySelector('.dpad-toggle');
  toggle.addEventListener('click', () => {
    dpad8 = !dpad8;
    try { localStorage.setItem('pocket-retro-dpad', dpad8 ? '8' : '4'); } catch (e) {}
    pad.querySelector('.dpad').classList.toggle('dpad8', dpad8);
    toggle.textContent = 'D-PAD ' + (dpad8 ? '8-WAY' : '4-WAY');
    toggle.setAttribute('aria-pressed', String(dpad8));
    /* A thumb already on the pentagon pad re-reads its zone. */
    const dpadEl = pad.querySelector('.dpad');
    if (dpadEl._pentagonUpdate) {
      dpadPointers.forEach((p, id) => dpadEl._pentagonUpdate(id, p.x, p.y));
    }
    toggle.blur();
  });
  const face = pad.querySelector('.face');
  cfg.face.forEach(([label, cls]) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = label; btn.className = cls;
    btn.dataset.btn = label;
    btn.setAttribute('aria-label', label + ' button');
    face.appendChild(btn);
  });
  if (pentagon) {
    /* Bridge hints in the gaps between the faces: A+B everywhere;
       SNES also gets Y+B (run+jump). X-Y/X-A stay slide-only. */
    const pairs = consoleId === 'snes' ? [['Y', 'B'], ['A', 'B']]
      : consoleId === 'genesis' || consoleId === 'arcade' ? [['A', 'B'], ['B', 'C']]
      : consoleId === 'turbografx' ? [['I', 'II']]
      : consoleId === 'atari' ? [] : [['A', 'B']];
    pairs.forEach((pair) => {
      const pill = document.createElement('span');
      pill.className = 'ab-bridge bridge-' + pair.join('').toLowerCase();
      pill.setAttribute('data-pair', pair.join('+'));
      pill.setAttribute('aria-hidden', 'true');
      pill.textContent = pair.join('+');
      face.appendChild(pill);
    });
    bindPentagonPad(pad.querySelector('.dpad'));
    bindAbCluster(face, pairs,
      consoleId === 'snes' || consoleId === 'arcade' ? snesBridgeR
      : consoleId === 'genesis' ? genesisBridgeR : abBridgeR,
      consoleId === 'snes' || consoleId === 'arcade' ? snesHitR : null);
    pad.querySelectorAll('.sys [data-btn]').forEach((el) => bindTouch(el, el.dataset.btn));
  } else {
    pad.querySelectorAll('[data-btn]').forEach((el) => bindTouch(el, el.dataset.btn));
  }
}

/* ---------- keyboard (NES room; WASM engines listen themselves) ---------- */
const NES_KEYS = { ArrowUp:'UP', ArrowDown:'DOWN', ArrowLeft:'LEFT', ArrowRight:'RIGHT',
  KeyZ:'B', KeyX:'A', Enter:'START', ShiftLeft:'SELECT', ShiftRight:'SELECT' };
const NES_KEYS2 = { KeyW:'UP', KeyS:'DOWN', KeyA:'LEFT', KeyD:'RIGHT', KeyF:'B', KeyG:'A' };
const PCE_KEYS = { ArrowUp:'UP', ArrowDown:'DOWN', ArrowLeft:'LEFT', ArrowRight:'RIGHT',
  KeyZ:'II', KeyX:'I', Enter:'START', ShiftLeft:'SELECT', ShiftRight:'SELECT',
  KeyA:'SELECT', KeyS:'START' };
const ATARI_KEYS = { ArrowUp:'UP', ArrowDown:'DOWN', ArrowLeft:'LEFT', ArrowRight:'RIGHT',
  KeyX:'FIRE', KeyZ:'FIRE', Space:'FIRE', Enter:'START',
  ShiftLeft:'SELECT', ShiftRight:'SELECT' };
const ATARI_KEYS2 = { KeyW:'P2UP', KeyS:'P2DOWN', KeyA:'P2LEFT', KeyD:'P2RIGHT', KeyG:'P2FIRE' };
/* The engine's own hotkeys (F1 power, F5 load-file, F6 load-URL,
   F7 remove cartridge...) must never fire: block F-keys in the
   capture phase whenever the Atari session exists, and turn F4
   into the difficulty switch in the Atari room. */
document.addEventListener('keydown', (e) => {
  if (!atariNode || !/^F\d{1,2}$/.test(e.code)) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.code === 'F4' && currentConsole === 'atari' && !e.repeat) atariPress('DIFF', true);
}, true);
document.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' && currentConsole && currentTitle) { togglePause(); return; }
  if (currentConsole === 'turbografx') {
    const btn = PCE_KEYS[e.code];
    if (btn) { e.preventDefault(); if (!e.repeat) pcePress(btn, true); }
    return;
  }
  if (currentConsole === 'atari') {
    const btn = ATARI_KEYS[e.code] || ATARI_KEYS2[e.code];
    if (btn) { e.preventDefault(); if (!e.repeat) atariPress(btn, true); }
    return;
  }
  if (currentConsole !== 'nes') return;
  const btn = NES_KEYS[e.code];
  if (btn) { e.preventDefault(); if (!e.repeat) nesPress(btn, true, 1); return; }
  const btn2 = NES_KEYS2[e.code];
  if (btn2) { e.preventDefault(); if (!e.repeat) nesPress(btn2, true, 2); }
});
document.addEventListener('keyup', (e) => {
  if (currentConsole === 'turbografx') {
    const btn = PCE_KEYS[e.code];
    if (btn) { e.preventDefault(); pcePress(btn, false); }
    return;
  }
  if (currentConsole === 'atari') {
    const btn = ATARI_KEYS[e.code] || ATARI_KEYS2[e.code];
    if (btn) { e.preventDefault(); atariPress(btn, false); }
    return;
  }
  if (currentConsole !== 'nes') return;
  const btn = NES_KEYS[e.code];
  if (btn) { e.preventDefault(); nesPress(btn, false, 1); return; }
  const btn2 = NES_KEYS2[e.code];
  if (btn2) { e.preventDefault(); nesPress(btn2, false, 2); }
});

/* ---------- TV buttons ---------- */
function togglePause() {
  if (!currentTitle) return;
  paused = !paused;
  if (wasmPlay) { if (paused) wasmPlay.pause('host'); else wasmPlay.resume('host'); }
  if (pce) { if (paused) pce.Pause(); else pce.Start(); }
  if (currentConsole === 'atari' && window.Javatari && window.Javatari.room) {
    window.Javatari.room.console.userPause(paused);
  }
  setStatus(paused ? 'Paused — ' + currentTitle : 'Now playing: ' + currentTitle);
  updateButtons();
}
btnPause.addEventListener('click', togglePause);
btnReset.addEventListener('click', async () => {
  if (!currentTitle) return;
  paused = false;
  if (currentConsole === 'nes' && nesRomString) {
    nes = makeNes();
    nes.loadROM(nesRomString);
  } else if (currentConsole === 'atari' && atariBytes) {
    const ok = await loadAtari(atariBytes, currentTitle);
    if (!ok) return;
  } else if (currentConsole === 'turbografx' && pce && pceBytes) {
    pce.Pause();
    pce.Init();
    pce.SetROM(Array.from(pceBytes));
    pce.WaveVolume = muted ? 0 : 1;
    pce.Start();
  } else if (wasmPlay) {
    try { await wasmPlay.restart(); } catch (e) { setStatus('Reset failed: ' + e.message, true); return; }
  }
  splash.hidden = true;
  setStatus('Reset — ' + currentTitle);
  updateButtons();
});
btnMute.addEventListener('click', () => {
  muted = !muted;
  if (pce) pce.WaveVolume = muted ? 0 : 1;
  if (window.Javatari && window.Javatari.room) {
    if (muted) window.Javatari.room.speaker.mute();
    else window.Javatari.room.speaker.unMute();
  }
  if (wasmPlay && wasmPlay.setMuted) {
    try { wasmPlay.setMuted(muted); } catch (e) { /* mute unsupported */ }
  } else if (wasmPlay && wasmPlay.options) {
    try { wasmPlay.options({ volume: muted ? 0 : 1 }); } catch (e) { /* volume unsupported */ }
  }
  updateButtons();
});
btnSave.addEventListener('click', async () => {
  if (!currentTitle) return;
  try {
    if (currentConsole === 'nes') {
      nesSavedState = JSON.stringify(nes.toJSON());
    } else if (currentConsole === 'atari') {
      /* Engine save slot 0 — tab memory only (persistence patched off). */
      const sock = atariSocket();
      if (!sock) throw new Error('the Atari engine is not running');
      sock.controlStateChanged(256, true);
      sock.controlStateChanged(256, false);
    } else if (wasmPlay) {
      await wasmPlay.states.save(0);
    }
    hasSave = true;
    setStatus('State saved for ' + currentTitle + ' (kept in this tab only).');
  } catch (e) { setStatus('Could not save state: ' + e.message, true); }
  updateButtons();
});
btnLoad.addEventListener('click', async () => {
  if (!currentTitle || !hasSave) return;
  try {
    if (currentConsole === 'nes') {
      nes.fromJSON(JSON.parse(nesSavedState));
    } else if (currentConsole === 'atari') {
      const sock = atariSocket();
      if (!sock) throw new Error('the Atari engine is not running');
      sock.controlStateChanged(512, true);
      sock.controlStateChanged(512, false);
      window.Javatari.room.console.userPause(false);
    } else if (wasmPlay) {
      const ok = wasmPlay.states.load(0);
      if (ok === false) throw new Error('the emulator refused that state');
    }
    paused = false;
    setStatus('State loaded — ' + currentTitle);
  } catch (e) { setStatus('Could not load state: ' + e.message, true); }
  updateButtons();
});

/* ---------- fullscreen + theater ---------- */
const playCol = $('playCol'), btnFull = $('btnFull'), btnTheater = $('btnTheater');
function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function updateFullBtn() {
  const on = isFullscreen() || playCol.classList.contains('maximized');
  btnFull.textContent = on ? '⛶ EXIT FULL' : '⛶ FULL SCREEN';
  btnFull.dataset.short = on ? '⛶ EXIT' : '⛶ FULL';
}
btnFull.addEventListener('click', () => {
  if (playCol.classList.contains('maximized')) {
    playCol.classList.remove('maximized'); updateFullBtn(); btnFull.blur(); return;
  }
  if (isFullscreen()) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    const req = playCol.requestFullscreen || playCol.webkitRequestFullscreen;
    if (req) {
      let p;
      try { p = req.call(playCol); } catch (e) { p = null; }
      if (p && p.catch) p.catch(() => { playCol.classList.add('maximized'); updateFullBtn(); });
    } else {
      playCol.classList.add('maximized');
    }
  }
  updateFullBtn();
  btnFull.blur();
});
document.addEventListener('fullscreenchange', updateFullBtn);
document.addEventListener('webkitfullscreenchange', updateFullBtn);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && playCol.classList.contains('maximized')) {
    playCol.classList.remove('maximized'); updateFullBtn();
  }
});
btnTheater.addEventListener('click', () => {
  const on = document.body.classList.toggle('theater');
  btnTheater.textContent = on ? '⤢ SHELF' : '⤢ THEATER';
  btnTheater.blur();
});

/* ---------- gamepad polish (TV play) ----------
   One layer for every room, standard Gamepad API mapping (Xbox /
   Switch Pro / 8BitDo): 0=A 1=B 2=X 3=Y 4=LB 5=RB 8=Select
   9=Start 12-15=D-pad, left stick with a deadzone. Note: the
   standard mapping is positional, so on a Switch Pro pad the
   printed A/B labels sit swapped versus these indices — the
   bottom button always confirms in menus.
   NES / SNES / Game Boy / GBA / TurboGrafx / Atari engines have no
   native pad reading, so this layer drives them through the same
   press paths as touch and keyboard (player 2 on NES and Atari,
   the rooms whose engines expose a second pad here). Genesis
   (BlastEm) and Arcade (FBNeo) read real pads natively through
   SDL with sensible defaults, so this layer leaves their gameplay
   input alone — no double presses — and only adds the toast,
   menu navigation, and system combos there. SNES / GBA / Game Boy
   / TurboGrafx are single-pad in this build, honestly: a second
   controller still navigates menus but does not drive player 2.
   Combos (hold Select): +Start pause, +LB mute, +RB reset,
   +B back to lobby. Menu mode (lobby, or a room with no game
   loaded): D-pad/stick moves a visible focus over doors and
   shelf cards, A launches, B goes back. */
const PAD_MAP = {
  nes:       { A:[0], B:[1], SELECT:[8], START:[9] },
  gameboy:   { A:[0], B:[1], SELECT:[8], START:[9] },
  snes:      { A:[0], B:[1], X:[2], Y:[3], L:[4], R:[5], SELECT:[8], START:[9] },
  gba:       { A:[0], B:[1], L:[4], R:[5], SELECT:[8], START:[9] },
  turbografx:{ I:[0], II:[1], SELECT:[8], START:[9] },
  atari:     { FIRE:[0,1], SELECT:[8], START:[9], DIFF:[3] },
  /* genesis + arcade: native engine pad reading, see above */
};
const PAD_P2_ROOMS = { nes:true, atari:true };
const PAD_DEADZONE = 0.35;
const padToast = document.createElement('div');
padToast.id = 'padToast';
padToast.setAttribute('role', 'status');
document.body.appendChild(padToast);
let padToastTimer = null;
function showPadToast(msg) {
  padToast.textContent = msg;
  padToast.classList.add('show');
  clearTimeout(padToastTimer);
  padToastTimer = setTimeout(() => padToast.classList.remove('show'), 3200);
}
function padName(id) {
  return String(id || 'Gamepad').replace(/\s*\(.*\)\s*$/, '').trim() || 'Gamepad';
}
function realPads() {
  if (!navigator.getGamepads) return [];
  return Array.from(navigator.getGamepads() || [])
    .filter((p) => p && p.connected && p.id !== 'Pocket Retro touch pad')
    .sort((a, b) => a.index - b.index);
}
function padPress(btn, down, player) {
  if (!currentConsole) return;
  if (player === 2) {
    if (currentConsole === 'nes') { ensureAudio(); nesPress(btn, down, 2); }
    else if (currentConsole === 'atari') {
      const p2 = { UP:'P2UP', DOWN:'P2DOWN', LEFT:'P2LEFT', RIGHT:'P2RIGHT', FIRE:'P2FIRE' }[btn];
      if (p2) atariPress(p2, down);
    }
    return;
  }
  /* Player 1 rides the touch path: same routing, same pressed
     visuals on the on-screen pad. */
  touchSet(btn, down);
}
/* Menu navigation */
let padFocusEl = null;
function padFocusables() {
  if (!currentConsole) return Array.from(document.querySelectorAll('#lobbyView .door'));
  return Array.from(document.querySelectorAll('#shelfTabs .shelf-tab, #shelf .card, #freeShelf .card'));
}
function setPadFocus(el) {
  if (padFocusEl) padFocusEl.classList.remove('pad-focus');
  padFocusEl = el || null;
  if (padFocusEl) {
    padFocusEl.classList.add('pad-focus');
    padFocusEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}
function padNav(dir) {
  const items = padFocusables().filter((el) => el.offsetParent !== null);
  if (!items.length) return;
  if (!padFocusEl || !items.includes(padFocusEl)) { setPadFocus(items[0]); return; }
  const r = padFocusEl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bestScore = Infinity;
  items.forEach((el) => {
    if (el === padFocusEl) return;
    const q = el.getBoundingClientRect();
    const dx = (q.left + q.width / 2) - cx, dy = (q.top + q.height / 2) - cy;
    const along = dir === 'RIGHT' ? dx : dir === 'LEFT' ? -dx : dir === 'DOWN' ? dy : -dy;
    if (along <= 4) return;
    const across = (dir === 'LEFT' || dir === 'RIGHT') ? Math.abs(dy) : Math.abs(dx);
    const score = along + across * 2;
    if (score < bestScore) { bestScore = score; best = el; }
  });
  if (best) setPadFocus(best);
}
function padMenuMode() { return !currentConsole || !currentTitle; }
/* Per-pad previous state for edge detection + nav repeat. */
const padState = new Map(); /* index -> {buttons:Set, dirs:Set, navAt, navDir} */
let padRaf = null;
function padDirs(pad) {
  const dirs = new Set();
  const b = pad.buttons || [];
  if (b[12] && b[12].pressed) dirs.add('UP');
  if (b[13] && b[13].pressed) dirs.add('DOWN');
  if (b[14] && b[14].pressed) dirs.add('LEFT');
  if (b[15] && b[15].pressed) dirs.add('RIGHT');
  const ax = (pad.axes && pad.axes[0]) || 0, ay = (pad.axes && pad.axes[1]) || 0;
  if (ax < -PAD_DEADZONE) dirs.add('LEFT');
  if (ax > PAD_DEADZONE) dirs.add('RIGHT');
  if (ay < -PAD_DEADZONE) dirs.add('UP');
  if (ay > PAD_DEADZONE) dirs.add('DOWN');
  return dirs;
}
function padPoll() {
  const pads = realPads();
  const seen = new Set();
  pads.forEach((pad, order) => {
    seen.add(pad.index);
    const player = order + 1;
    let st = padState.get(pad.index);
    if (!st) { st = { buttons:new Set(), dirs:new Set(), navAt:0, navDir:null }; padState.set(pad.index, st); }
    const pressed = new Set();
    (pad.buttons || []).forEach((btn, i) => { if (btn && btn.pressed) pressed.add(i); });
    const dirs = padDirs(pad);
    const menu = padMenuMode();
    const selectHeld = pressed.has(8);
    /* System combos: Select + Start/LB/RB/B. The combo button is
       swallowed so it never reaches the game. */
    const combo = (i) => selectHeld && pressed.has(i) && !st.buttons.has(i);
    let swallowed = new Set();
    if (currentTitle && combo(9)) { togglePause(); swallowed.add(9); }
    if (currentTitle && combo(4)) { btnMute.click(); swallowed.add(4); }
    if (currentTitle && combo(5)) { btnReset.click(); swallowed.add(5); }
    if (currentConsole && combo(1)) { swallowed.add(1); setPadFocus(null); location.hash = '#/'; }
    if (menu) {
      /* Navigation with key-repeat feel: first step, then repeat. */
      const dir = ['UP','DOWN','LEFT','RIGHT'].find((d) => dirs.has(d));
      const now = performance.now();
      if (dir && (dir !== st.navDir || now - st.navAt > (st.navRepeat ? 160 : 420))) {
        padNav(dir);
        st.navAt = now; st.navRepeat = dir === st.navDir;
      }
      if (!dir) st.navRepeat = false;
      st.navDir = dir || null;
      if (pressed.has(0) && !st.buttons.has(0) && padFocusEl) padFocusEl.click();
      if (pressed.has(1) && !st.buttons.has(1) && currentConsole && !selectHeld) {
        setPadFocus(null); location.hash = '#/';
      }
    } else if (currentConsole && PAD_MAP[currentConsole] &&
               (player === 1 || PAD_P2_ROOMS[currentConsole])) {
      const map = PAD_MAP[currentConsole];
      Object.keys(map).forEach((btn) => {
        const down = map[btn].some((i) => pressed.has(i) && !swallowed.has(i));
        const was = map[btn].some((i) => st.buttons.has(i));
        if (down !== was) padPress(btn, down, player);
      });
      ['UP','DOWN','LEFT','RIGHT'].forEach((d) => {
        if (dirs.has(d) !== st.dirs.has(d)) padPress(d, dirs.has(d), player);
      });
    }
    st.buttons = pressed;
    st.dirs = dirs;
  });
  /* Release anything held by a pad that vanished mid-press. */
  Array.from(padState.keys()).forEach((idx) => {
    if (seen.has(idx)) return;
    const st = padState.get(idx);
    if (currentConsole && PAD_MAP[currentConsole]) {
      Object.keys(PAD_MAP[currentConsole]).forEach((btn) => {
        if (PAD_MAP[currentConsole][btn].some((i) => st.buttons.has(i))) padPress(btn, false, 1);
      });
      st.dirs.forEach((d) => padPress(d, false, 1));
    }
    padState.delete(idx);
  });
  if (!pads.length && padRaf) { clearInterval(padRaf); padRaf = null; }
}
/* Interval, not rAF: keeps polling steady on TV browsers and
   while the intro/fullscreen transitions run. */
function padStartPolling() { if (!padRaf) padRaf = setInterval(padPoll, 16); }
window.addEventListener('gamepadconnected', (e) => {
  if (!e.gamepad || e.gamepad.id === 'Pocket Retro touch pad') return;
  const pads = realPads();
  const player = pads.findIndex((p) => p.index === e.gamepad.index) + 1;
  showPadToast('🎮 ' + padName(e.gamepad.id) + ' connected' +
    (player > 0 ? ' — Player ' + player : '') +
    (padMenuMode() ? ' · D-pad + A to pick' : ''));
  padStartPolling();
});
window.addEventListener('gamepaddisconnected', (e) => {
  if (!e.gamepad || e.gamepad.id === 'Pocket Retro touch pad') return;
  showPadToast('🎮 ' + padName(e.gamepad.id) + ' disconnected');
});
if (realPads().length) padStartPolling();

/* ---------- entry intro (lobby first load + all rooms) ----------
   Entering: era art full-bleed, name pops in the accent color,
   INSERT COIN blinks, then the content settles (1.25s). Tap
   anywhere skips; reduced motion never sees it; a drop-routed
   entry with a game loading skips it so the game is ready
   immediately. The lobby plays it on first load only — coming
   back from a room is a quick fade, never a replay. */
const roomIntro = $('roomIntro');
let introTimer = null, introDoneTimer = null, introSeq = 0;
function finishIntro() {
  introSeq++; /* cancel a pending intro still waiting on art */
  if (introTimer) { clearTimeout(introTimer); introTimer = null; }
  document.body.classList.remove('intro-playing');
  if (roomIntro.hidden) return;
  roomIntro.classList.remove('playing');
  roomIntro.classList.add('done');
  if (introDoneTimer) clearTimeout(introDoneTimer);
  introDoneTimer = setTimeout(() => {
    roomIntro.hidden = true;
    roomIntro.classList.remove('done');
  }, 170);
}
async function playRoomIntro(consoleId) {
  if (reducedMotion.matches) return;
  const seq = ++introSeq;
  /* The art is the intro: don't start the clock until the first
     art paint (the static frame) has loaded/decoded — cap the
     wait so a slow network never holds the room hostage. On a
     cold cache the animated WebP can take longer than the whole
     1.25s intro; it swaps in mid-intro when it has decoded. */
  await Promise.race([
    bgReady,
    new Promise((r) => setTimeout(r, 1200)),
  ]);
  if (seq !== introSeq || reducedMotion.matches) return;
  if (document.body.dataset.view !== consoleId) return;
  $('introName').textContent = consoleId === 'lobby'
    ? 'POCKET RETRO' : CONSOLES[consoleId].title;
  /* Never show another room's art: if this room's art failed to
     load entirely, the intro plays name-only over the solid
     backdrop instead of a stale image or a broken-image icon. */
  if (introImg) {
    introImg.style.display =
      introImg.src.includes('backgrounds/' + consoleId) ? '' : 'none';
  }
  if (introDoneTimer) { clearTimeout(introDoneTimer); introDoneTimer = null; }
  roomIntro.hidden = false;
  roomIntro.classList.remove('done', 'playing');
  void roomIntro.offsetWidth; /* restart the CSS animation */
  document.body.classList.add('intro-playing');
  roomIntro.classList.add('playing');
  if (introTimer) clearTimeout(introTimer);
  introTimer = setTimeout(finishIntro, 1250);
}
roomIntro.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  finishIntro();
});

/* ---------- routing ---------- */
function routeFromHash() {
  const m = location.hash.match(/^#\/(nes|gameboy|snes|gba|genesis|turbografx|atari|arcade)\/?$/);
  return m ? m[1] : null;
}
let firstRender = true;
async function render() {
  const consoleId = routeFromHash();
  const isFirstLoad = firstRender;
  firstRender = false;
  if (!consoleId) {
    const fromRoom = !!currentConsole;
    finishIntro();
    if (currentConsole) await destroyCurrent();
    currentConsole = null;
    document.body.dataset.view = 'lobby';
    document.body.classList.toggle('lobby-fade', fromRoom);
    setBackground('lobby');
    roomView.hidden = true;
    lobbyView.hidden = false;
    document.documentElement.style.setProperty('--accent', '#e60012');
    $('siteTitle').innerHTML = 'POCKET <span class="accent">RETRO</span>';
    document.title = 'Pocket Retro — retro homebrew arcade in your browser';
    /* Lobby intro on first load only; returning from a room (or
       a drop-routed entry) never replays it. */
    if (isFirstLoad && !pendingFile) playRoomIntro('lobby');
    return;
  }
  const changed = currentConsole !== consoleId;
  if (changed) finishIntro();
  if (changed && currentConsole) await destroyCurrent();
  currentConsole = consoleId;
  document.body.dataset.view = consoleId;
  document.body.classList.remove('lobby-fade');
  const cfg = CONSOLES[consoleId];
  setBackground(consoleId);
  lobbyView.hidden = true;
  roomView.hidden = false;
  document.documentElement.style.setProperty('--accent', cfg.accent);
  $('siteTitle').innerHTML = 'POCKET <span class="accent">' + cfg.name + '</span>';
  document.title = 'Pocket Retro — ' + cfg.name + ' room';
  $('roomTitle').textContent = cfg.title;
  $('tvChannel').textContent = cfg.channel;
  $('roomDropTitle').textContent = cfg.dropTitle;
  if (cfg.dropSub) $('roomDropSub').textContent = cfg.dropSub;
  else $('roomDropSub').textContent = 'or tap to browse — add a fan patch (.ips · .bps · .ups) with it and we patch locally. It never leaves your browser';
  $('roomFile').accept = cfg.accept + (consoleId === 'arcade' ? '' : ',.ips,.bps,.ups');
  $('shelfTitle').textContent = '★ THE SHELF';
  $('controlsHelp').innerHTML = cfg.help;
  /* Desktop chips under the console: same per-console keys, minus
     the touch chip (fine-pointer devices have no touch pad). */
  $('kbdHints').innerHTML = cfg.help.replace(/<span><b>TOUCH<\/b>[^<]*<\/span>/, '');
  playCol.dataset.room = consoleId;
  screenEl.className = 'screen' + (consoleId === 'gba' ? ' gba' : consoleId === 'gameboy' ? ' gameboy' : consoleId === 'arcade' ? ' arcade' : '');
  if (changed || !$('shelf').children.length) {
    shelfTab = 'free';
    renderShelf(consoleId);
    renderTouch(consoleId);
    splash.hidden = false;
    gameNameEl.textContent = cfg.pickText || 'PICK A CARTRIDGE';
    pressEl.textContent = consoleId === 'arcade' ? '🪙 COIN UP' : '▶ PRESS START';
    $('splashNow').textContent = cfg.name + ' ROOM';
    setStatus(cfg.ready);
    updateButtons();
  }
  /* Entering a room always lands at the top — without this the lobby
     scroll position carries into the room (lower doors landed deeper).
     Lobby return is untouched, so back restores lobby scroll. Runs
     before pendingFile so its smooth scrollIntoView still wins. */
  if (changed) window.scrollTo(0, 0);
  /* Room-entry intro: play on entry to any room (lobby door or
     direct load), but not when a dropped cartridge is about to
     load. */
  if (changed &&
      !(pendingFile && pendingFile.consoleId === consoleId)) {
    playRoomIntro(consoleId);
  }
  if (pendingFile && pendingFile.consoleId === consoleId) {
    const pf = pendingFile;
    pendingFile = null;
    const ext = pf.title; /* title already stripped */
    await loadBytes(consoleId, pf.bytes, pf.title, pf.note);
    screenEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}
$('btnLobby').addEventListener('click', () => { location.hash = '#/'; });
window.addEventListener('hashchange', render);
renderCredits();
render();
updateButtons();
