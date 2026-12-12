/** The canvas's backing size; FBNeo scales each game's picture into it. */
export const FBNEO_VIDEO = { width: 640, height: 480, aspect: '4:3' };
export const FBNEO_SPEC = {
    config: {
        renderFilter: {
            default: 'pixelated',
            enum: ['pixelated', 'smooth'],
            live: true,
            description: 'Scaling: crisp pixels or linear filtering.',
            label: { en: 'Smoothing', es: 'Suavizado' },
            group: 'video',
            valueLabels: [{ en: 'Sharp pixels', es: 'Píxeles nítidos' }, { en: 'Smooth', es: 'Suavizado' }],
        },
        jsUrl: { live: false, description: 'Emscripten glue URL. Defaults to ./fbneo.js.' },
        wasmUrl: { live: false, description: 'WASM URL. Defaults to ./fbneo.wasm.' },
    },
    options: {
        driver: {
            default: '',
            live: false,
            description: 'FBNeo driver (ROM-set short name, e.g. "mslug"). Empty: taken from romFileName.',
        },
        romFileName: {
            default: '',
            live: false,
            description: 'The ROM zip file name; its stem is the driver when driver is empty.',
        },
        neogeo: {
            default: 'mvs',
            enum: ['mvs', 'aes'],
            live: false,
            description: 'Neo Geo sets: mvs (arcade, FBNeo default) or aes (home console: AES BIOS, memory card).',
        },
    },
    assets: {
        rom: {
            allowedTypes: ['.zip', '.7z'],
            live: false,
            description: 'The arcade ROM set, named after its driver. Required to start.',
        },
        bios: {
            allowedTypes: ['.zip'],
            live: false,
            description: 'Optional system BIOS set (neogeo.zip for Neo Geo).',
        },
    },
    storage: {
        namespace: {
            default: 'default',
            live: false,
            description: "Folder for this game's saves, inside the engine's own fbneo/ folder (OPFS fbneo/<namespace>/).",
        },
        persist: {
            enum: ['opfs', null],
            live: false,
            description: 'null keeps nothing; otherwise saves are mirrored to OPFS.',
        },
    },
};
//# sourceMappingURL=fbneo.options.js.map