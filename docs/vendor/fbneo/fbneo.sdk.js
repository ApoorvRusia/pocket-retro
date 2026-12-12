/**
 * Pocket Retro patch (FBNeo non-commercial license, same terms): added
 * FbneoPlay.setMuted() — a GainNode spliced into SDL2's audio graph —
 * because upstream exposes no volume/mute option. No other changes.
 * The change is public in this repo, as the FBNeo license requires.
 *

 * The engine package's entry point: an `EngineSDK` for FBNeo (FinalBurn Neo), the
 * arcade emulator.
 *
 * ```js
 * import FbneoSDK from '@wasm-gaming/fbneo-wasm';
 *
 * const play = await new FbneoSDK()
 *   .options({ driver: 'mslug' })                       // or romFileName: 'mslug.zip'
 *   .assets({ rom: () => readZip(), bios: () => readBios() })
 *   .storage({ namespace: 'mslug' })                    // → OPFS fbneo/mslug/
 *   .mount(document.querySelector('#stage'))
 *   .start();
 *
 * play.pause('menu'); play.resume('menu');
 * await play.restart();                                  // soft reset
 * await play.destroy();                                  // saves flushed, loop stopped
 * ```
 *
 * Everything a host drives is the contract's (`@wasm-gaming/engine-specs`); what is
 * this engine's own: {@link FbneoConfig} and friends, owner-aware
 * {@link FbneoPlay.pause} / {@link FbneoPlay.resume}, {@link FbneoPlay.states},
 * {@link FbneoPlay.storagePath} and the `saves` event.
 *
 * Saves: the build points FBNeo's NVRAM/EEPROM and hiscore paths at MEMFS `/save`.
 * The SDK seeds it from OPFS `fbneo/<namespace>/` before boot and mirrors it back
 * after asking FBNeo to write (`web_persist`): every 10 s, on pause, when the page is
 * hidden and on destroy. Upstream only wrote at exit, which a web page never reaches.
 */
import { EnginePlayBase, EngineSDKBase, EventEmitter, } from './engine-specs.js';
import { FBNEO_SPEC, FBNEO_VIDEO, } from './fbneo.options.js';
export { FBNEO_SPEC, FBNEO_VIDEO } from './fbneo.options.js';
export { FBNEO_CONTROLS, controlTables, remapPad } from './fbneo.controls.js';
import { controlTables, keyCodeOf, remapPad } from './fbneo.controls.js';
import { parseZipEntries } from './romset.js';
const ENGINE_ID = 'fbneo';
const DEFAULT_STORAGE_NAMESPACE = 'default';
const SAVE_DIR = '/save';
/**
 * FBNeo's ROM search paths (src/burner/sdl/drv.cpp): the absolute one is always
 * searched; `/roms` covers the cwd-relative `roms/` with the cwd at `/`.
 */
const ROM_DIRS = ['/usr/local/share/roms', '/roms'];
const SAVE_INTERVAL_MS = 10_000;
/** How long a ROM set may take to load before start() gives up. */
const LOAD_TIMEOUT_MS = 30_000;
/**
 * Where an engine keeps one namespace: `<engineId>/<namespace>`, relative to the OPFS
 * root. Identical to the other engines': segments cleaned, `.` and `..` dropped,
 * anything outside `[A-Za-z0-9._-]` → `_`, nothing usable → `default`; a leading
 * `<engineId>/` is stripped once.
 */
export function storagePath(engineId, namespace) {
    const segments = typeof namespace === 'string'
        ? namespace
            .split('/')
            .map((segment) => segment.trim())
            .filter((segment) => segment && segment !== '.' && segment !== '..')
            .map((segment) => segment.replace(/[^A-Za-z0-9._-]/g, '_'))
        : [];
    const prefixed = segments.length > 1 && segments[0] === engineId;
    if (prefixed)
        segments.shift();
    const cleaned = segments.join('/') || DEFAULT_STORAGE_NAMESPACE;
    return { namespace: cleaned, path: `${engineId}/${cleaned}`, prefixed };
}
/**
 * The FBNeo driver for a session: `driver` when given, else the ROM file name's stem
 * (`mslug.zip`, `C:\roms\mslug.7z` → `mslug`). Empty when neither says.
 */
export function driverName(options) {
    const explicit = options.driver?.trim();
    if (explicit)
        return explicit;
    const base = (options.romFileName ?? '').replace(/^.*[\\/]/, '');
    return base.replace(/\.(zip|7z)$/i, '').trim();
}
async function opfsDir(path, create) {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory)
        return null;
    try {
        let dir = await navigator.storage.getDirectory();
        for (const segment of path.split('/').filter(Boolean)) {
            dir = await dir.getDirectoryHandle(segment, { create });
        }
        return dir;
    }
    catch {
        return null;
    }
}
async function resolveAsset(asset) {
    const value = typeof asset === 'function' ? await asset() : asset;
    if (value == null)
        return null;
    if (value instanceof Uint8Array)
        return value;
    if (value instanceof ArrayBuffer)
        return new Uint8Array(value);
    throw new TypeError('fbneo: an asset must be a Uint8Array, an ArrayBuffer or a thunk returning one');
}
function sameBytes(a, b) {
    if (!a || a.length !== b.length)
        return false;
    for (let i = 0; i < a.length; i++)
        if (a[i] !== b[i])
            return false;
    return true;
}
const AES_WORLD_CRC = 'd27a71f1'; // neo-epo.bin
const UNIBIOS_40_CRC = 'a7aab458'; // uni-bios_4_0.rom
/**
 * How to boot a Neo Geo as the AES (the home console) with the BIOS zip at hand: the
 * real AES World BIOS when it is there, else Universe BIOS 4.0 in AES mode, else null.
 */
export function neoGeoAesBios(entries) {
    const crcs = new Set(entries.map((entry) => entry.crc.toLowerCase()));
    if (crcs.has(AES_WORLD_CRC))
        return { bios: 'aes', dips: [['BIOS', 'AES World']] };
    if (crcs.has(UNIBIOS_40_CRC)) {
        return { bios: 'unibios', dips: [['BIOS', 'Universe BIOS (Hack, Ver. 4.0)'], ['Unibios mode', 'AES']] };
    }
    return null;
}
/**
 * FBNeo's command line, and who plays player 1.
 *
 * FBNeo binds each game input to **one** device. Without `-joy` (its default),
 * player 1 is the keyboard and the first pad is player 2 — whose Start and Coin are
 * keys only, so a pad's Start / Select reach nothing. With `-joy`, player N is pad
 * N-1 through SDL's game-controller layer (directions, fire 1–6 = A B X Y LB RB,
 * Coin = Back / Select, Start = Start) and player 1 has no keyboard. With `-joy` and
 * no pad, nothing would play — so `-joy` goes in only when a pad is there at start
 * (FBNeo enumerates pads once, when it starts).
 */
export function fbneoArgs(driver, gamepads) {
    const pad = Array.from(gamepads ?? []).some((entry) => !!entry && entry.connected !== false);
    return pad ? { args: [driver, '-joy'], controller: 'gamepad' } : { args: [driver], controller: 'keyboard' };
}
/** The player's save-state slots: 0-3. */
export const STATE_SLOTS = 4;
/**
 * The *unsaved* suspend point: written when the player leaves, offered when they come
 * back, and saved into a numbered slot only when they ask.
 */
export const AUTO_STATE_SLOT = 9;
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
const mtimeOf = (value) => value instanceof Date ? value.getTime() : typeof value === 'number' ? value : 0;
/** The live engine: one booted FBNeo and its session. */
export class FbneoPlay extends EnginePlayBase {
    #module = null;
    #destroyed = false;
    #pauseOwner = null;
    #driver = '';
    #controller = 'keyboard';
    #neogeo = null;
    #canvas = null;
    #ownsCanvas = false;
    #box = null;
    #boxObserver = null;
    #canvasObserver = null;
    #namespace = DEFAULT_STORAGE_NAMESPACE;
    #storagePath = `${ENGINE_ID}/${DEFAULT_STORAGE_NAMESPACE}`;
    #persist = true;
    #saveTimer = null;
    #lastSaved = new Map();
    #flushing = null;
    #onHidden = () => {
        if (document.visibilityState === 'hidden')
            void this.flushSaves();
    };
    #controls = {};
    #tables = controlTables();
    #getGamepads = null;
    /* Pocket Retro patch: mute support. Upstream has no volume option, so a
       GainNode is spliced between SDL2's script processor and the destination;
       the audio callback keeps being pulled, only the gain changes. */
    #gainNode = null;
    #muted = false;
    setMuted(muted) {
        this.#muted = !!muted;
        this.#applyMute();
    }
    #applyMute() {
        const sdl = this.#module?.SDL2;
        const node = sdl?.audio?.scriptProcessorNode;
        const ctx = sdl?.audioContext;
        if (!node || !ctx) {
            if (this.#module && !this.#destroyed)
                setTimeout(() => this.#applyMute(), 250);
            return;
        }
        if (!this.#gainNode) {
            this.#gainNode = ctx.createGain();
            try { node.disconnect(); } catch { /* not connected yet */ }
            node.connect(this.#gainNode);
            this.#gainNode.connect(ctx.destination);
        }
        this.#gainNode.gain.value = this.#muted ? 0 : 1;
    }
    /**
     * The keyboard, remapped (see `fbneo.controls.ts`): a physical key bound to a control
     * reaches FBNeo as that control's default key; a default key no control has any more is
     * swallowed. Real presses only: the ones replayed here pass through.
     */
    #onKey = (event) => {
        if (!event.isTrusted || this.#pauseOwner || !this.#module)
            return;
        const control = this.#tables.keys.get(event.code);
        if (!control && !this.#tables.blocked.has(event.code))
            return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!control || event.repeat)
            return;
        const replay = new KeyboardEvent(event.type, { code: control.code, key: control.key, bubbles: true, cancelable: true });
        for (const name of ['keyCode', 'which'])
            Object.defineProperty(replay, name, { get: () => keyCodeOf(control) });
        (this.#canvas ?? window).dispatchEvent(replay);
    };
    constructor(init, events) {
        super(FBNEO_SPEC, init, events);
    }
    /** The normalised namespace this session uses. */
    get namespace() {
        return this.#namespace;
    }
    /** Where this session's saves live, relative to the OPFS root: `fbneo/<namespace>`. */
    get storagePath() {
        return this.#storagePath;
    }
    /**
     * What plays player 1, decided when the game started: the first gamepad when one
     * was connected then (the browser lists a pad once a button on it was pressed on
     * the page; a touch pad once the host exposed it), else the keyboard.
     */
    get controller() {
        return this.#controller;
    }
    /** The driver (ROM-set short name) this session booted. */
    get driver() {
        return this.#driver;
    }
    /** How a Neo Geo set was booted as the AES: `{ mode, bios, card }`; null otherwise. */
    get neogeo() {
        return this.#neogeo;
    }
    /** Who holds the pause, or null while running. */
    get pausedBy() {
        return this.#pauseOwner;
    }
    /**
     * The current frame as a PNG (also while paused: the picture is kept). Null when
     * there is nothing to read.
     */
    async snapshot() {
        const canvas = this.#canvas;
        if (!canvas || !this.#module)
            return null;
        await nextFrame();
        const copy = document.createElement('canvas');
        copy.width = canvas.width || FBNEO_VIDEO.width;
        copy.height = canvas.height || FBNEO_VIDEO.height;
        copy.getContext('2d')?.drawImage(canvas, 0, 0, copy.width, copy.height);
        return new Promise((resolve) => copy.toBlob((blob) => resolve(blob), 'image/png'));
    }
    /** Save states — see {@link FbneoStates}. */
    get states() {
        const Module = this.#requireModule();
        const { FS } = Module;
        const file = (name) => `${SAVE_DIR}/${name}`;
        const exists = (name) => {
            try {
                FS.stat(file(name));
                return true;
            }
            catch {
                return false;
            }
        };
        const stateName = (slot) => `slot_${slot}.fs`;
        const mtime = (name) => {
            try {
                return mtimeOf(FS.stat(file(name)).mtime);
            }
            catch {
                return null;
            }
        };
        const checkSlot = (slot) => {
            if (slot === AUTO_STATE_SLOT || (Number.isInteger(slot) && slot >= 0 && slot < STATE_SLOTS))
                return slot;
            throw new RangeError(`fbneo: a state slot is 0-${STATE_SLOTS - 1} or ${AUTO_STATE_SLOT}, not ${slot}`);
        };
        const isLocked = (slot) => exists(`slot_${slot}.lock`);
        const refuseLocked = (slot) => {
            if (isLocked(slot))
                throw new Error(`fbneo: state slot ${slot} is locked`);
        };
        // Removed files have to leave OPFS too: the mirror only ever writes.
        const forget = async (names) => {
            for (const name of names) {
                try {
                    FS.unlink(file(name));
                }
                catch {
                    /* not there */
                }
                this.#lastSaved.delete(name);
            }
            const dir = this.#persist ? await opfsDir(this.#storagePath, false) : null;
            for (const name of names)
                await dir?.removeEntry(name).catch(() => { });
        };
        const get = (slot) => {
            checkSlot(slot);
            const savedAt = mtime(stateName(slot));
            let thumbnail = null;
            if (savedAt !== null && exists(`slot_${slot}.png`)) {
                thumbnail = new Blob([new Uint8Array(FS.readFile(file(`slot_${slot}.png`)))], { type: 'image/png' });
            }
            return { slot, savedAt: savedAt === null ? null : new Date(savedAt), thumbnail, locked: isLocked(slot) };
        };
        return {
            list: () => Array.from({ length: STATE_SLOTS }, (_, slot) => get(slot)),
            get,
            save: async (slot, options = {}) => {
                checkSlot(slot);
                refuseLocked(slot);
                // FBNeo writes the state at once (between frames: JS only runs while its loop sleeps).
                if (!Module._web_save_state(slot))
                    throw new Error('fbneo: the state could not be saved (no game running?)');
                if (options.thumbnail) {
                    FS.writeFile(file(`slot_${slot}.png`), new Uint8Array(await options.thumbnail.arrayBuffer()));
                }
                else
                    await forget([`slot_${slot}.png`]);
                await this.flushSaves();
            },
            load: (slot) => {
                checkSlot(slot);
                if (mtime(stateName(slot)) === null)
                    return false;
                return Module._web_load_state(slot) !== 0;
            },
            copy: async (from, to) => {
                checkSlot(from);
                checkSlot(to);
                refuseLocked(to);
                if (mtime(stateName(from)) === null)
                    throw new Error(`fbneo: state slot ${from} is empty`);
                await forget([stateName(to), `slot_${to}.png`]);
                FS.writeFile(file(stateName(to)), new Uint8Array(FS.readFile(file(stateName(from)))));
                if (exists(`slot_${from}.png`)) {
                    FS.writeFile(file(`slot_${to}.png`), new Uint8Array(FS.readFile(file(`slot_${from}.png`))));
                }
                await this.flushSaves();
            },
            lock: async (slot, locked) => {
                checkSlot(slot);
                if (locked) {
                    if (mtime(stateName(slot)) === null)
                        throw new Error(`fbneo: state slot ${slot} is empty`);
                    FS.writeFile(file(`slot_${slot}.lock`), new Uint8Array([1]));
                    await this.flushSaves();
                }
                else {
                    await forget([`slot_${slot}.lock`]);
                    this.emit('saves', { files: [`slot_${slot}.lock`] });
                }
            },
            remove: async (slot) => {
                checkSlot(slot);
                refuseLocked(slot);
                const names = [stateName(slot), `slot_${slot}.png`];
                await forget(names);
                this.emit('saves', { files: names });
            },
        };
    }
    #requireModule() {
        if (!this.#module)
            throw new Error('fbneo: the engine is not running — start() it first');
        return this.#module;
    }
    /**
     * Rebind player 1's controls (ids from {@link FBNEO_CONTROLS}): physical keys
     * (`KeyboardEvent.code`) and every pad's buttons (standard mapping). What is left out keeps
     * FBNeo's default. Live.
     */
    setControls(controls) {
        this.#controls = controls;
        this.#tables = controlTables(controls);
    }
    /**
     * Freeze emulation and sound. The first caller owns the pause, and only that
     * owner's {@link resume} lifts it, so an overlay cannot resume a game the host had
     * already frozen. Saves are flushed, since a paused game is often a closed one.
     */
    pause(owner = 'host') {
        const Module = this.#module;
        if (!Module || this.#pauseOwner)
            return;
        this.#pauseOwner = owner;
        Module._web_set_paused(1);
        void Module.SDL2?.audioContext?.suspend();
        void this.flushSaves();
        this.emit('pause', { owner });
    }
    resume(owner = 'host') {
        const Module = this.#module;
        if (!Module || this.#pauseOwner !== owner)
            return;
        this.#pauseOwner = null;
        void Module.SDL2?.audioContext?.resume();
        Module._web_set_paused(0);
        this.emit('resume', { owner });
    }
    /**
     * Ask FBNeo to write its NVRAM, then copy whatever changed in `/save` to OPFS
     * `fbneo/<namespace>/`. Emits `saves` with the files that moved. Safe to call any
     * time; overlapping calls share one flush.
     */
    flushSaves() {
        this.#flushing ??= this.#flush().finally(() => {
            this.#flushing = null;
        });
        return this.#flushing;
    }
    // ---- Contract hooks ----
    mounted(target) {
        if (target instanceof HTMLCanvasElement) {
            this.#canvas = target;
            this.#ownsCanvas = false;
            this.#box = target.parentElement;
        }
        else {
            this.#canvas = document.createElement('canvas');
            this.#ownsCanvas = true;
            this.#box = target;
            target.appendChild(this.#canvas);
        }
        const canvas = this.#canvas;
        // Emscripten's SDL2 finds its window by id, and measures the element: no border or
        // padding on the canvas itself, or SDL creates a tiny window.
        canvas.id = 'canvas';
        if (!canvas.width)
            canvas.width = FBNEO_VIDEO.width;
        if (!canvas.height)
            canvas.height = FBNEO_VIDEO.height;
        canvas.tabIndex = 0;
        canvas.style.border = '0';
        canvas.style.padding = '0';
        canvas.style.display = 'block';
        canvas.addEventListener('contextmenu', (event) => event.preventDefault());
        void this.#applyFilter();
        if (this.#box && this.#ownsCanvas) {
            this.#boxObserver?.disconnect();
            this.#boxObserver = new ResizeObserver(() => this.#fit());
            this.#boxObserver.observe(this.#box);
            // FBNeo sizes the canvas to each game's picture (vertical games too): refit then.
            this.#canvasObserver?.disconnect();
            this.#canvasObserver = new MutationObserver(() => this.#fit());
            this.#canvasObserver.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });
            this.#fit();
        }
    }
    async open(_options) {
        if (this.#destroyed) {
            throw new Error('fbneo: this engine has been destroyed and cannot be started again in this page — build a new FbneoSDK in a new page');
        }
        if (this.#module) {
            // Already running: a restart is the machine's soft reset.
            if (this.#pauseOwner)
                this.resume(this.#pauseOwner);
            this.#module._web_reset();
            return;
        }
        await this.#boot();
    }
    patched(kind, patch) {
        if (kind === 'config' && 'renderFilter' in patch)
            void this.#applyFilter();
    }
    async close() {
        window.removeEventListener('keydown', this.#onKey, true);
        window.removeEventListener('keyup', this.#onKey, true);
        if (this.#getGamepads)
            navigator.getGamepads = this.#getGamepads;
        this.#getGamepads = null;
        if (this.#saveTimer)
            clearInterval(this.#saveTimer);
        this.#saveTimer = null;
        document.removeEventListener('visibilitychange', this.#onHidden);
        window.removeEventListener('pagehide', this.#onHidden);
        const Module = this.#module;
        if (Module) {
            await this.flushSaves();
            const context = Module.SDL2?.audioContext;
            try {
                Module._web_set_paused(1);
                // Ends FBNeo's loop: it exits the game its own way (NVRAM written, sound closed).
                Module._web_quit();
            }
            catch {
                /* already gone */
            }
            // FBNeo's exit closes the AudioContext on the loop's next turn; close it here only
            // if it didn't (closing it first makes FBNeo's own close throw).
            const deadline = performance.now() + 1000;
            while (context && context.state !== 'closed' && performance.now() < deadline) {
                await new Promise((resolve) => setTimeout(resolve, 50));
            }
            if (context && context.state !== 'closed')
                await context.close().catch(() => { });
        }
        this.#boxObserver?.disconnect();
        this.#boxObserver = null;
        this.#canvasObserver?.disconnect();
        this.#canvasObserver = null;
        if (this.#ownsCanvas)
            this.#canvas?.remove();
        this.#canvas = null;
        this.#module = null;
        this.#pauseOwner = null;
        this.#destroyed = true;
    }
    // ---- Boot ----
    async #boot() {
        const config = await this.#values('config');
        const options = await this.#values('options');
        const assets = await this.#values('assets');
        const storage = await this.#values('storage');
        if (!this.#canvas) {
            throw new Error('fbneo: mount() an element (or a canvas) before start()');
        }
        const driver = driverName(options);
        if (!driver) {
            throw new Error('fbneo: which game is it? Pass options.driver (the FBNeo short name, e.g. "mslug") ' +
                'or options.romFileName named after it (mslug.zip).');
        }
        const rom = await resolveAsset(assets.rom);
        if (!rom)
            throw new Error('fbneo: no ROM set — hand one over as assets.rom (bytes or a thunk)');
        const bios = await resolveAsset(assets.bios);
        this.#driver = driver;
        const resolved = storagePath(ENGINE_ID, storage.namespace);
        this.#namespace = resolved.namespace;
        this.#storagePath = resolved.path;
        this.#persist = storage.persist !== null;
        const jsUrl = config.jsUrl ?? new URL('./fbneo.js', import.meta.url).href;
        const wasmUrl = config.wasmUrl ?? new URL('./fbneo.wasm', import.meta.url).href;
        const { default: createFbneoModule } = (await import(/* @vite-ignore */ jsUrl));
        // The context SDL will use, made first so it keeps its picture between frames:
        // FBNeo draws from timers, not animation frames, so without this snapshot() (the
        // app's suspend-point frames) reads a cleared buffer. SDL gets this one back.
        this.#canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
        let failed = null;
        // FBNeo reports a set it could not load only on stdout (then main() returns).
        let refused = null;
        const Module = await createFbneoModule({
            canvas: this.#canvas,
            noInitialRun: true,
            locateFile: (path) => (path.endsWith('.wasm') ? wasmUrl : new URL(path, jsUrl).href),
            print: (text) => {
                if (/error loading your selected game/i.test(text))
                    refused = text;
                console.log('[fbneo]', text);
            },
            printErr: (text) => console.warn('[fbneo]', text),
            onAbort: (what) => failed?.(new Error(`fbneo: aborted — ${String(what)}`)),
        });
        this.#module = Module;
        failed = (error) => this.emit('error', error);
        const { FS } = Module;
        // FBNeo finds a game by `<driver>.zip` in its ROM paths, and matches the files
        // inside by name/CRC: whatever the player named the file, it lands as that.
        for (const dir of ROM_DIRS) {
            FS.mkdirTree(dir);
            FS.writeFile(`${dir}/${driver}.zip`, rom);
            if (bios)
                FS.writeFile(`${dir}/neogeo.zip`, bios);
        }
        FS.mkdirTree(SAVE_DIR);
        if (this.#persist)
            await this.#restoreSaves();
        // callMain() returns at FBNeo's first yield, before the set is loaded: wait for
        // the game to run, or for FBNeo to say it refused the set, so a bad set is an
        // error here and not a black screen.
        const { args, controller } = fbneoArgs(driver, globalThis.navigator?.getGamepads?.());
        this.#controller = controller;
        console.log(`[fbneo] player 1: ${controller}`);
        // The player's bindings sit in front of SDL: keys on the window (capture), pads through
        // a wrapped navigator.getGamepads().
        this.#tables = controlTables(this.#controls);
        window.addEventListener('keydown', this.#onKey, true);
        window.addEventListener('keyup', this.#onKey, true);
        const nav = navigator;
        if (nav.getGamepads) {
            const original = nav.getGamepads.bind(nav);
            this.#getGamepads = nav.getGamepads;
            nav.getGamepads = () => original().map((pad) => (pad ? remapPad(pad, this.#tables.pad) : pad));
        }
        Module.callMain(args);
        const deadline = performance.now() + LOAD_TIMEOUT_MS;
        while (!Module._web_running() && !refused && performance.now() < deadline) {
            await new Promise((resolve) => setTimeout(resolve, 50));
        }
        if (!Module._web_running()) {
            throw new Error(refused
                ? `fbneo: FBNeo could not load "${driver}" — the ROM set is incomplete, is not that driver, or needs a BIOS (neogeo.zip for Neo Geo)`
                : `fbneo: "${driver}" did not start within ${LOAD_TIMEOUT_MS / 1000} s`);
        }
        if (options.neogeo === 'aes')
            await this.#bootAes(Module, bios);
        if (this.#persist) {
            this.#saveTimer = setInterval(() => void this.flushSaves(), SAVE_INTERVAL_MS);
            document.addEventListener('visibilitychange', this.#onHidden);
            window.addEventListener('pagehide', this.#onHidden);
        }
        this.#fit();
    }
    /**
     * Neo Geo as the AES: pick the BIOS from the BIOS zip, set the driver's BIOS settings,
     * insert the game's memory card and reset, so the machine boots that BIOS (FBNeo
     * loads it at reset). A set that isn't Neo Geo has no "BIOS" setting: left as is.
     */
    async #bootAes(Module, bios) {
        let choice = null;
        try {
            choice = bios ? neoGeoAesBios(parseZipEntries(bios)) : null;
        }
        catch {
            choice = null; // not a zip: no BIOS to choose from
        }
        const setDip = (group, option) => Module.ccall('web_set_dip', 'number', ['string', 'string'], [group, option]) === 1;
        if (!choice) {
            // Only a Neo Geo driver has the setting; anything else plays as it always has.
            if (!setDip('BIOS', 'AES World'))
                return;
            throw new Error('fbneo: Neo Geo as the AES needs a BIOS zip (neogeo.zip) with the AES BIOS (neo-epo.bin) or Universe BIOS 4.0');
        }
        for (const [group, option] of choice.dips) {
            if (!setDip(group, option)) {
                if (group === 'BIOS')
                    return; // not a Neo Geo set
                throw new Error(`fbneo: this FBNeo build has no "${group}: ${option}" setting`);
            }
        }
        const card = Module._web_memcard_insert() === 1;
        // The settings reach the driver on the next frame; the BIOS is loaded at reset.
        await new Promise((resolve) => setTimeout(resolve, 100));
        Module._web_reset();
        this.#neogeo = { mode: 'aes', bios: choice.bios, card };
    }
    /** The plain values behind one payload's descriptors. */
    async #values(kind) {
        const described = (await this[kind]());
        const out = {};
        for (const [key, property] of Object.entries(described))
            out[key] = property.value;
        return out;
    }
    // ---- Saves ----
    async #restoreSaves() {
        const dir = await opfsDir(this.#storagePath, false);
        if (!dir || !this.#module)
            return;
        const iterable = dir;
        for await (const [name, handle] of iterable.entries()) {
            if (handle.kind !== 'file')
                continue;
            const bytes = new Uint8Array(await (await handle.getFile()).arrayBuffer());
            this.#module.FS.writeFile(`${SAVE_DIR}/${name}`, bytes);
            this.#lastSaved.set(name, bytes);
        }
    }
    async #flush() {
        const Module = this.#module;
        if (!Module || !this.#persist)
            return;
        try {
            Module._web_persist();
        }
        catch (e) {
            console.warn('[fbneo] persist failed', e);
            return;
        }
        const changed = [];
        for (const name of Module.FS.readdir(SAVE_DIR)) {
            if (name === '.' || name === '..')
                continue;
            const path = `${SAVE_DIR}/${name}`;
            if (!Module.FS.isFile(Module.FS.stat(path).mode))
                continue;
            const bytes = new Uint8Array(Module.FS.readFile(path));
            if (!sameBytes(this.#lastSaved.get(name), bytes))
                changed.push([name, bytes]);
        }
        if (changed.length === 0)
            return;
        const dir = await opfsDir(this.#storagePath, true);
        if (!dir)
            return;
        const written = [];
        for (const [name, bytes] of changed) {
            try {
                const writable = await (await dir.getFileHandle(name, { create: true })).createWritable();
                await writable.write(bytes);
                await writable.close();
                this.#lastSaved.set(name, bytes);
                written.push(name);
            }
            catch (e) {
                console.warn(`[fbneo] could not persist ${name}`, e);
            }
        }
        if (written.length)
            this.emit('saves', { files: written });
    }
    // ---- Picture ----
    /** Scale the canvas to fit its box, keeping the picture's own proportions. */
    #fit() {
        const canvas = this.#canvas;
        const box = this.#box;
        if (!canvas || !box || !this.#ownsCanvas)
            return;
        const { width, height } = box.getBoundingClientRect();
        const w = canvas.width || FBNEO_VIDEO.width;
        const h = canvas.height || FBNEO_VIDEO.height;
        if (!width || !height)
            return;
        const scale = Math.min(width / w, height / h);
        canvas.style.width = `${Math.floor(w * scale)}px`;
        canvas.style.height = `${Math.floor(h * scale)}px`;
    }
    async #applyFilter() {
        const canvas = this.#canvas;
        if (!canvas)
            return;
        const { renderFilter } = await this.#values('config');
        canvas.style.imageRendering = renderFilter === 'smooth' ? 'auto' : 'pixelated';
    }
}
/**
 * The factory a host constructs: static identity, the configuration chain, and a
 * `start()` that boots FBNeo and opens a session.
 */
export class FbneoSDK extends EngineSDKBase {
    static id = ENGINE_ID;
    /** Kept in step with package.json by `node scripts/sync-version.mjs`. */
    static version = '0.4.1';
    static name = 'FinalBurn Neo';
    static description = 'FBNeo, the arcade emulator (Capcom CPS-1/2/3, SNK Neo Geo, Sega System 16 and more), compiled to WebAssembly. Ships no games: the player provides the ROM sets, and they never leave their browser.';
    createPlay(init, events) {
        return new FbneoPlay(init, events);
    }
}
/** CI's conformance line: if this class stops satisfying the contract, `make test` fails. */
export const FBNEO_ENGINE = FbneoSDK;
export default FbneoSDK;
//# sourceMappingURL=fbneo.sdk.js.map