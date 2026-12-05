
/* =========================================================
   AETHER — V2.2
   CONSOLIDATED DATA & STORAGE FOUNDATION
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether = window.Aether || {};

    const VERSION = 2;
    const LEGACY_KEY = "aether-worldbuilding";
    const DB_NAME = "aether-worldbuilding";
    const STORE = "worlds";
    const MAIN = "main";
    const RECOVERY = "recovery";

    const extensions = new Map();
    const migrations = new Map();
    const normalizers = new Map();
    const validators = new Map();

    const now = () => new Date().toISOString();
    const uid = () => crypto.randomUUID();
    const clone = value => structuredClone(value);

    const object = value =>
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value);

    const array = value =>
        Array.isArray(value) ? value : [];

    const string = (value, fallback = "") =>
        typeof value === "string" ? value : fallback;

    const date = value =>
        Number.isFinite(Date.parse(value)) ? value : now();

    const fail = message => {
        throw new Error(message);
    };

    /* =====================================================
       01 — APPLICATION CONFIGURATION
       ===================================================== */

    A.config = {
        name: "Aether",
        version: "2.2",
        schemaVersion: VERSION,
        storageKey: LEGACY_KEY,
        subtitle: "A world in the making",
        footer: "Every world begins somewhere",
        edition: "Vol. I"
    };

    A.palette = {
        ink: "#0f1217",
        ocean: "#27606c",
        aqua: "#7baaab",
        shell: "#c68d5d",
        gold: "#e6bd8b",
        ivory: "#eee5d6",
        midnight: "#102435",
        deepOcean: "#17434f",
        paleAqua: "#b9d7d3"
    };

    A.menu = [
        {
            id: "archive",
            index: "01",
            category: "The Compendium",
            title: "World",
            italicTitle: "Archive.",
            description: "The fragments of an unwritten universe.",
            className: "panel-hero",
            enabled: true
        },
        {
            id: "collections",
            index: "02",
            category: "Curate",
            title: "Collections",
            description: "Gather the fragments.",
            className: "panel-collections",
            enabled: true
        },
        {
            id: "export",
            index: "03",
            category: "Save",
            title: "Preserve",
            description: "Keep what was created.",
            className: "panel-export",
            enabled: true
        },
        {
            id: "import",
            index: "04",
            category: "Import",
            title: "Restore",
            description: "Return to your world.",
            className: "panel-import",
            enabled: true
        },
        {
            id: "settings",
            index: "05",
            category: "Configure",
            title: "Settings",
            description: "Make it your own.",
            className: "panel-settings",
            enabled: true
        }
    ];

    /* =====================================================
       02 — DEFAULT APPEARANCE
       ===================================================== */

    const DEFAULT_APPEARANCE = {
        font: "modern",
        textColor: "#d0dedc",
        accent: "#e6bd8b",

        background: "",
        backgroundImage: "",

        banner: "",
        bannerHeight: 220,
        bannerFade: 70,

        titleFont: "editorial",
        titleSize: 48,
        titleWeight: 400,
        titleAlign: "left",
        titleColor: "#e6bd8b",

        subtitleFont: "editorial",
        subtitleSize: 22,
        subtitleColor: "#7baaab",

        width: "normal",
        divider: "ornamental",

        showDates: false,
        showBreadcrumb: true,
        showBacklinks: true
    };

    const DEFAULT_STYLE = {
        font: "",
        size: 0,
        weight: 0,
        color: "",
        highlight: "",
        align: "",
        italic: false,
        underline: false,
        strike: false,
        shadow: false,
        shadowColor: "#000000",
        shadowBlur: 8,
        letterSpacing: 0,
        lineHeight: 1.65,
        padding: 0,
        margin: 10,
        border: false,
        uppercase: false,
        smallCaps: false
    };

    const BLOCK_TYPES = [
        "heading",
        "subheading",
        "text",
        "quote",
        "bullet",
        "numbered",
        "information",
        "informationGrid",
        "columns2",
        "columns3",
        "table",
        "divider",
        "collapse",
        "spacer",
        "image",
        "gallery",
        "banner",
        "frame",
        "callout",
        "reference",
        "preview",
        "related",
        "subarticles"
    ];

    const SORT_TYPES = [
        "original",
        "alphabetical",
        "reverse",
        "created",
        "edited",
        "manual"
    ];

    /* =====================================================
       03 — EMPTY DATABASE
       ===================================================== */

    function createArchive() {

        return {
            categories: [],
            articles: [],
            folders: [],
            presets: [],

            preferences: {
                expanded: [],
                sort: "original",
                includeDescendants: false
            }
        };

    }

    function createDatabase() {

        const database = {
            format: "aether-worldbuilding",
            schemaVersion: VERSION,
            appVersion: A.config.version,

            id: uid(),

            createdAt: now(),
            updatedAt: now(),

            modules: {
                archive: createArchive()
            }
        };

        initializeModules(database);

        return database;

    }

    /* =====================================================
       04 — EXTENSIBLE MODULE SYSTEM
       ===================================================== */

    function initializeModules(database) {

        for (const [name, definition] of extensions) {

            if (database.modules[name] === undefined) {

                database.modules[name] =
                    clone(definition.create());

            }

        }

        return database;

    }

    function registerExtension(name, definition) {

        if (
            typeof name !== "string" ||
            !name.trim() ||
            ["archive", "__proto__", "constructor", "prototype"]
                .includes(name)
        ) {
            fail("Invalid extension name.");
        }

        const factory =
            typeof definition === "function"
                ? definition
                : definition?.create;

        if (typeof factory !== "function") {
            fail("Extensions require a create function.");
        }

        extensions.set(name, {
            ...(object(definition) ? definition : {}),
            create: factory
        });

    }

    function registerMigration(version, callback) {

        if (!Number.isInteger(version) ||
            typeof callback !== "function") {
            fail("Invalid database migration.");
        }

        migrations.set(version, callback);

    }

    function registerNormalizer(name, callback) {

        if (typeof callback !== "function") {
            fail("Invalid normalizer.");
        }

        normalizers.set(name, callback);

    }

    function registerValidator(name, callback) {

        if (typeof callback !== "function") {
            fail("Invalid validator.");
        }

        validators.set(name, callback);

    }

    /* =====================================================
       05 — NORMALIZATION
       ===================================================== */

    function normalizeCategory(category) {

        if (!object(category)) {
            fail("Invalid category entry.");
        }

        return {
            ...category,

            id: category.id || uid(),

            name: string(
                category.name,
                string(category.title)
            ).trim(),

            parentId: category.parentId || null,

            createdAt: date(category.createdAt),

            updatedAt: date(
                category.updatedAt || category.createdAt
            )
        };

    }

    function normalizeBlock(block) {

        if (!object(block)) {
            fail("Invalid article content block.");
        }

        const typeAliases = {
            paragraph: "text",
            field: "information"
        };

        const type =
            typeAliases[block.type] ||
            string(block.type, "text");

        const result = {
            ...block,

            id: block.id || uid(),

            type,

            text: string(
                block.text,
                string(block.content, string(block.value))
            ),

            label: string(
                block.label,
                string(block.heading)
            ),

            rich: object(block.rich)
                ? clone(block.rich)
                : {},

            style: object(block.style)
                ? clone(block.style)
                : {},

            images: array(block.images).map(image => {

                if (typeof image === "string") {
                    return {
                        src: image,
                        caption: ""
                    };
                }

                return {
                    ...image,
                    src: string(image?.src),
                    caption: string(image?.caption)
                };

            }),

            references: array(block.references).map(ref => {

                if (typeof ref === "string") {
                    return {
                        id: ref,
                        name: "",
                        mode: "preview"
                    };
                }

                return {
                    ...ref,
                    id: string(ref?.id),
                    name: string(ref?.name),
                    mode: ref?.mode === "direct"
                        ? "direct"
                        : "preview"
                };

            })
        };

        if (
            !result.images.length &&
            typeof block.src === "string" &&
            block.src
        ) {
            result.images.push({
                src: block.src,
                caption: string(block.caption)
            });
        }

        if (
            type === "table" ||
            type === "informationGrid"
        ) {

            const rows = array(block.rows);

            result.rows = rows.length
                ? rows.map(row =>
                    array(row).map(cell =>
                        String(cell ?? "")
                    )
                )
                : [["", ""], ["", ""]];

            const width = Math.max(
                1,
                ...result.rows.map(row => row.length)
            );

            result.rows.forEach(row => {

                while (row.length < width) {
                    row.push("");
                }

            });

        }

        if (
            type === "columns2" ||
            type === "columns3"
        ) {

            const count = type === "columns2" ? 2 : 3;

            result.columns = Array.from(
                {length: count},
                (_, i) => string(block.columns?.[i])
            );

            result.columns.forEach((value, i) => {

                const key = "column" + i;

                if (result[key] === undefined) {
                    result[key] = value;
                }

            });

        }

        if (type === "divider") {
            result.variant = block.variant || "ornamental";
        }

        if (type === "spacer") {

            result.height = Number.isFinite(Number(block.height))
                ? Number(block.height)
                : 24;

        }

        return result;

    }

    function normalizeAppearance(value, article = {}) {

        const appearance = {
            ...DEFAULT_APPEARANCE,
            ...(object(value) ? value : {})
        };

        if (!appearance.banner && typeof article.banner === "string") {
            appearance.banner = article.banner;
        }

        return appearance;

    }

    function normalizeArticle(article, index) {

        if (!object(article)) {
            fail("Invalid article entry.");
        }

        return {
            ...article,

            id: article.id || uid(),

            name: string(
                article.name,
                string(article.title)
            ).trim(),

            subtitle: string(article.subtitle),

            categoryId: article.categoryId || null,

            parentArticleId: article.parentArticleId || null,

            folderId: article.folderId || null,

            order: Number.isFinite(Number(article.order))
                && article.order != null
                ? Number(article.order)
                : index,

            blocks: array(article.blocks)
                .map(normalizeBlock),

            appearance: normalizeAppearance(
                article.appearance,
                article
            ),

            createdAt: date(article.createdAt),

            updatedAt: date(
                article.updatedAt || article.createdAt
            )
        };

    }

    function normalizeFolder(folder) {

        if (!object(folder)) {
            fail("Invalid article folder.");
        }

        return {
            ...folder,

            id: folder.id || uid(),

            name: string(folder.name).trim(),

            parentArticleId: folder.parentArticleId || null,

            createdAt: date(folder.createdAt),

            updatedAt: date(
                folder.updatedAt || folder.createdAt
            )
        };

    }

    function normalizePreset(preset) {

        if (!object(preset)) {
            fail("Invalid appearance preset.");
        }

        return {
            ...preset,

            id: preset.id || uid(),

            name: string(preset.name).trim(),

            appearance: normalizeAppearance(
                preset.appearance
            ),

            createdAt: date(preset.createdAt)
        };

    }

    function normalizeArchive(archive) {

        if (!object(archive)) {
            fail("Invalid archive module.");
        }

        const preferences = object(archive.preferences)
            ? archive.preferences
            : {};

        return {
            ...archive,

            categories: array(archive.categories)
                .map(normalizeCategory),

            articles: array(archive.articles)
                .map(normalizeArticle),

            folders: array(archive.folders)
                .map(normalizeFolder),

            presets: array(archive.presets)
                .map(normalizePreset),

            preferences: {
                ...preferences,

                expanded: [
                    ...new Set(
                        array(preferences.expanded)
                    )
                ],

                sort: SORT_TYPES.includes(preferences.sort)
                    ? preferences.sort
                    : "original",

                includeDescendants:
                    Boolean(preferences.includeDescendants)
            }
        };

    }

    /* =====================================================
       06 — VERSION MIGRATION
       ===================================================== */

    registerMigration(2, database => {

        database.modules.archive =
            normalizeArchive(database.modules.archive);

        database.modules.archive.preferences.sort =
            "original";

        database.schemaVersion = 2;

        return database;

    });

    function unwrapBackup(input) {

        if (!object(input)) {
            fail("The backup is not a valid database.");
        }

        if (object(input.database)) {
            return input.database;
        }

        if (object(input.data?.modules)) {
            return input.data;
        }

        if (object(input.world?.modules)) {
            return input.world;
        }

        return input;

    }

    function normalizeDatabase(input) {

        const source = clone(unwrapBackup(input));

        if (!object(source.modules)) {

            if (
                Array.isArray(source.categories) &&
                Array.isArray(source.articles)
            ) {

                source.modules = {
                    archive: {
                        categories: source.categories,
                        articles: source.articles,
                        folders: source.folders || [],
                        presets: source.presets || [],
                        preferences: source.preferences || {}
                    }
                };

            } else {

                fail("This file does not contain an Aether archive.");

            }

        }

        if (!object(source.modules.archive)) {
            fail("The archive module is missing.");
        }

        const version = Number(
            source.schemaVersion ??
            source.meta?.schemaVersion ??
            1
        );

        if (!Number.isInteger(version) || version < 1) {
            fail("Invalid backup version.");
        }

        if (version > VERSION) {

            fail(
                "This backup was created by a newer version of Aether."
            );

        }

        let database = {
            ...source,

            schemaVersion: version,

            id: source.id || source.worldId || uid(),

            createdAt: date(source.createdAt),

            updatedAt: date(
                source.updatedAt || source.createdAt
            )
        };

        while (database.schemaVersion < VERSION) {

            const next = database.schemaVersion + 1;
            const migrate = migrations.get(next);

            if (!migrate) {
                fail("Missing migration for version " + next);
            }

            database = migrate(database) || database;
            database.schemaVersion = next;

        }

        database.format = "aether-worldbuilding";
        database.appVersion = A.config.version;

        database.modules.archive =
            normalizeArchive(database.modules.archive);

        initializeModules(database);

        for (const [name, definition] of extensions) {

            if (typeof definition.normalize === "function") {

                database.modules[name] =
                    definition.normalize(
                        database.modules[name],
                        database
                    ) ?? database.modules[name];

            }

        }

        for (const callback of normalizers.values()) {
            callback(database);
        }

        return database;

    }

    /* =====================================================
       07 — DATABASE VALIDATION
       ===================================================== */

    function validateId(id, label) {

        if (
            typeof id !== "string" ||
            !/^[a-zA-Z0-9_-]+$/.test(id)
        ) {
            fail("Invalid " + label + " ID.");
        }

    }

    function validateName(name, label) {

        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.length > 250
        ) {
            fail("Invalid " + label + " name.");
        }

    }

    function indexItems(items, label) {

        const index = new Map();

        for (const item of items) {

            validateId(item.id, label);

            if (index.has(item.id)) {
                fail("Duplicate " + label + " ID: " + item.id);
            }

            index.set(item.id, item);

        }

        return index;

    }

    function validateHierarchy(items, parentKey, label) {

        const completed = new Set();

        for (const item of items.values()) {

            const path = new Set();

            let current = item;

            while (current) {

                if (completed.has(current.id)) break;

                if (path.has(current.id)) {

                    fail(
                        "Circular " + label +
                        " relationship detected."
                    );

                }

                path.add(current.id);

                const parentId = current[parentKey];

                if (!parentId) break;

                current = items.get(parentId);

                if (!current) {
                    fail("Missing parent " + label + ".");
                }

            }

            path.forEach(id => completed.add(id));

        }

    }

    function validateBlocks(blocks) {

        if (!Array.isArray(blocks)) {
            fail("Invalid article content.");
        }

        indexItems(blocks, "block");

        for (const block of blocks) {

            if (
                typeof block.type !== "string" ||
                !block.type.trim()
            ) {
                fail("Invalid block type.");
            }

            if (!object(block.rich)) {
                fail("Invalid rich text content.");
            }

            for (const value of Object.values(block.rich)) {

                if (typeof value !== "string") {
                    fail("Invalid formatted text.");
                }

            }

            if (!object(block.style)) {
                fail("Invalid block appearance.");
            }

        }

    }

    function validateArchive(archive) {

        const categories =
            indexItems(archive.categories, "category");

        const articles =
            indexItems(archive.articles, "article");

        const folders =
            indexItems(archive.folders, "folder");

        indexItems(archive.presets, "preset");

        for (const category of categories.values()) {

            validateName(category.name, "category");

            if (
                category.parentId &&
                !categories.has(category.parentId)
            ) {
                fail("A category has a missing parent.");
            }

        }

        validateHierarchy(
            categories,
            "parentId",
            "category"
        );

        for (const article of articles.values()) {

            validateName(article.name, "article");

            if (!categories.has(article.categoryId)) {
                fail("An article has a missing category.");
            }

            if (article.parentArticleId) {

                const parent =
                    articles.get(article.parentArticleId);

                if (!parent) {
                    fail("A subarticle has a missing parent.");
                }

                if (parent.categoryId !== article.categoryId) {

                    fail(
                        "Subarticles must belong to their parent's category."
                    );

                }

            }

            if (article.folderId) {

                const folder = folders.get(article.folderId);

                if (!folder) {
                    fail("An article has a missing folder.");
                }

                if (
                    folder.parentArticleId !==
                    article.parentArticleId
                ) {
                    fail("Invalid article folder relationship.");
                }

            }

            validateBlocks(article.blocks);

        }

        validateHierarchy(
            articles,
            "parentArticleId",
            "article"
        );

        for (const folder of folders.values()) {

            validateName(folder.name, "folder");

            if (!articles.has(folder.parentArticleId)) {
                fail("A folder has a missing parent article.");
            }

        }

        for (const preset of archive.presets) {

            validateName(preset.name, "preset");

        }

        return true;

    }

    function validateDatabase(database) {

        if (!object(database)) {
            fail("Invalid database.");
        }

        if (database.schemaVersion !== VERSION) {
            fail("Unsupported database version.");
        }

        if (!object(database.modules)) {
            fail("Database modules are missing.");
        }

        validateArchive(database.modules.archive);

        for (const [name, definition] of extensions) {

            if (typeof definition.validate === "function") {

                const result = definition.validate(
                    database.modules[name],
                    database
                );

                if (result === false) {
                    fail("Invalid module: " + name);
                }

            }

        }

        for (const [name, callback] of validators) {

            if (callback(database) === false) {
                fail("Validation failed: " + name);
            }

        }

        return true;

    }

    function prepareDatabase(input) {

        const database = normalizeDatabase(input);

        validateDatabase(database);

        return database;

    }

    /* =====================================================
       08 — INDEXEDDB CONNECTION
       ===================================================== */

    let connectionPromise = null;

    function connect() {

        if (connectionPromise) {
            return connectionPromise;
        }

        connectionPromise = new Promise((resolve, reject) => {

            if (!window.indexedDB) {

                reject(
                    new Error("IndexedDB is unavailable.")
                );

                return;

            }

            const request = indexedDB.open(DB_NAME, 1);

            request.onupgradeneeded = () => {

                const db = request.result;

                if (!db.objectStoreNames.contains(STORE)) {
                    db.createObjectStore(STORE);
                }

            };

            request.onsuccess = () => {

                const db = request.result;

                db.onversionchange = () => {
                    db.close();
                    connectionPromise = null;
                };

                resolve(db);

            };

            request.onerror = () => {

                reject(
                    request.error ||
                    new Error("Storage could not be opened.")
                );

            };

            request.onblocked = () => {

                reject(
                    new Error(
                        "Storage is blocked by another open Aether tab."
                    )
                );

            };

        }).catch(error => {

            connectionPromise = null;
            throw error;

        });

        return connectionPromise;

    }

    async function readRecord(key) {

        const db = await connect();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                STORE,
                "readonly"
            );

            const request =
                transaction.objectStore(STORE).get(key);

            let result = null;

            request.onsuccess = () => {
                result = request.result ?? null;
            };

            transaction.oncomplete = () => resolve(result);

            transaction.onerror = () =>
                reject(transaction.error);

            transaction.onabort = () =>
                reject(
                    transaction.error ||
                    new Error("Storage read aborted.")
                );

        });

    }

    async function writeRecord(key, value) {

        const db = await connect();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                STORE,
                "readwrite"
            );

            transaction.objectStore(STORE).put(
                value,
                key
            );

            transaction.oncomplete = () => resolve(value);

            transaction.onerror = () => {

                reject(
                    transaction.error ||
                    new Error("Storage write failed.")
                );

            };

            transaction.onabort = () => {

                reject(
                    transaction.error ||
                    new Error("Storage write aborted.")
                );

            };

        });

    }

    /* =====================================================
       09 — PERSISTENCE & LEGACY MIGRATION
       ===================================================== */

    function readLegacy() {

        return localStorage.getItem(LEGACY_KEY);

    }

    async function load() {

        const existing = await readRecord(MAIN);

        if (existing !== null) {

            return prepareDatabase(existing);

        }

        const legacy = readLegacy();

        if (legacy !== null) {

            let parsed;

            try {

                parsed = JSON.parse(legacy);

            } catch {

                fail(
                    "The existing world could not be read. " +
                    "Your original data has been retained."
                );

            }

            const prepared = prepareDatabase(parsed);

            // Preserve the original before migration.

            await writeRecord(RECOVERY, parsed);

            await writeRecord(MAIN, prepared);

            // The original localStorage entry is deliberately
            // retained as an additional migration safeguard.

            return prepared;

        }

        return null;

    }

    async function save(database) {

        const prepared = prepareDatabase(database);

        prepared.updatedAt = now();

        await writeRecord(MAIN, prepared);

        return clone(prepared);

    }

    async function createRecovery(database) {

        if (!database) {
            fail("No world available for recovery.");
        }

        await writeRecord(
            RECOVERY,
            clone(database)
        );

        return true;

    }

    async function rawRecovery() {

        try {

            const recovery = await readRecord(RECOVERY);

            if (recovery !== null) return recovery;

            const current = await readRecord(MAIN);

            if (current !== null) return current;

        } catch (error) {

            console.error(error);

        }

        return localStorage.getItem(
            LEGACY_KEY + "-recovery"
        ) || readLegacy();

    }

    async function exists() {

        return (
            await readRecord(MAIN) !== null ||
            readLegacy() !== null
        );

    }

    async function estimate() {

        if (!navigator.storage?.estimate) {
            return null;
        }

        return navigator.storage.estimate();

    }

    /* =====================================================
       10 — BACKUP FORMAT
       ===================================================== */

    function serialize(database) {

        const prepared = prepareDatabase(database);

        return JSON.stringify(
            {
                ...prepared,
                exportedAt: now()
            },
            null,
            2
        );

    }

    function deserialize(input) {

        let parsed;

        try {

            parsed = typeof input === "string"
                ? JSON.parse(input)
                : clone(input);

        } catch {

            fail("This file is not valid JSON.");

        }

        return prepareDatabase(parsed);

    }

    function backupFilename() {

        const timestamp = now()
            .replace(/[:.]/g, "-")
            .slice(0, 19);

        return `Aether-V2.2-${timestamp}.json`;

    }

    function inspectBackup(input) {

        const database = deserialize(input);
        const archive = database.modules.archive;

        return {
            schemaVersion: database.schemaVersion,
            appVersion: database.appVersion,

            categories: archive.categories.length,
            articles: archive.articles.length,
            folders: archive.folders.length,
            presets: archive.presets.length,

            modules: Object.keys(database.modules),

            createdAt: database.createdAt,
            updatedAt: database.updatedAt
        };

    }

    /* =====================================================
       11 — ARCHIVE UTILITIES
       ===================================================== */

    function createArchiveIndex(archive) {

        const categories = new Map(
            archive.categories.map(c => [c.id, c])
        );

        const articles = new Map(
            archive.articles.map(a => [a.id, a])
        );

        const folders = new Map(
            archive.folders.map(f => [f.id, f])
        );

        const categoryChildren = new Map();
        const articleChildren = new Map();
        const categoryArticles = new Map();
        const folderArticles = new Map();

        function add(map, key, value) {

            if (!map.has(key)) {
                map.set(key, []);
            }

            map.get(key).push(value);

        }

        archive.categories.forEach(category => {

            add(
                categoryChildren,
                category.parentId,
                category
            );

        });

        archive.articles.forEach(article => {

            add(
                articleChildren,
                article.parentArticleId,
                article
            );

            add(
                categoryArticles,
                article.categoryId,
                article
            );

            if (article.folderId) {

                add(
                    folderArticles,
                    article.folderId,
                    article
                );

            }

        });

        return {
            categories,
            articles,
            folders,
            categoryChildren,
            articleChildren,
            categoryArticles,
            folderArticles
        };

    }

    function descendants(items, id, parentKey) {

        const result = new Set([id]);

        let changed = true;

        while (changed) {

            changed = false;

            for (const item of items) {

                if (
                    result.has(item[parentKey]) &&
                    !result.has(item.id)
                ) {

                    result.add(item.id);
                    changed = true;

                }

            }

        }

        return [...result];

    }

    function categoryPath(archive, id) {

        const result = [];
        const seen = new Set();

        const index = new Map(
            archive.categories.map(c => [c.id, c])
        );

        while (id && !seen.has(id)) {

            seen.add(id);

            const category = index.get(id);

            if (!category) break;

            result.unshift(category);

            id = category.parentId;

        }

        return result;

    }

    /* =====================================================
       12 — PUBLIC DATA API
       ===================================================== */

    A.data = {

        create: createDatabase,

        prepare: prepareDatabase,

        normalize: normalizeDatabase,

        validate: validateDatabase,

        serialize,

        deserialize,

        inspectBackup,

        backupFilename,

        registerExtension,

        registerMigration,

        registerNormalizer,

        registerValidator,

        createArchive,

        createArchiveIndex,

        categoryPath,

        categoryDescendants(archive, id) {

            return descendants(
                archive.categories,
                id,
                "parentId"
            );

        },

        articleDescendants(archive, id) {

            return descendants(
                archive.articles,
                id,
                "parentArticleId"
            );

        },

        defaultAppearance() {
            return clone(DEFAULT_APPEARANCE);
        },

        defaultBlockStyle() {
            return clone(DEFAULT_STYLE);
        },

        blockTypes: [...BLOCK_TYPES],

        sortTypes: [...SORT_TYPES],

        uid,

        now,

        clone,

        get schemaVersion() {
            return VERSION;
        }

    };

    A.storage = {

        connect,

        load,

        save,

        exists,

        createRecovery,

        rawRecovery,

        estimate

    };

})();

/* =========================================================
   END — AETHER V2.2 DATA FOUNDATION

   FUTURE EXTENSIONS MAY BE APPENDED BELOW.

   Example:

   Aether.data.registerExtension("characters", {
       create: () => ({
           entries: [],
           preferences: {}
       })
   });

   Existing modules are preserved when new modules are added.
   ========================================================= */


/* =========================================================
   AETHER — V2.7
   WORLDBUILDING DATA EXTENSION

   Append below the existing V2.2 data.js.
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether;

    /* =====================================================
       01 — VERSION CONFIGURATION
       ===================================================== */

    A.config.version = "2.7";

    A.config.features = {
        archive: true,
        composer: true,
        intelligence: true,
        collections: true,
        nexus: true,
        chronicle: true,
        codex: true,
        templates: true
    };

    /*
       Retain schema version 2.

       The existing database architecture supports additional
       modules without requiring a destructive migration.
    */

    const MODULE = "worldbuilding";

    const object = value =>
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value);

    const array = value =>
        Array.isArray(value) ? value : [];

    const string = (value, fallback = "") =>
        typeof value === "string" ? value : fallback;

    const uid = () => A.data.uid();

    const now = () => A.data.now();

    const clone = value => A.data.clone(value);

    const number = (value, fallback = 0) => {

        if (value === "" || value === null ||
            value === undefined) return fallback;

        const result = Number(value);

        return Number.isFinite(result)
            ? result
            : fallback;

    };

    const clamp = (value, min, max, fallback) =>
        Math.min(
            max,
            Math.max(min, number(value, fallback))
        );

    const validId = value =>
        typeof value === "string" &&
        /^[a-zA-Z0-9_-]+$/.test(value) &&
        !["__proto__", "constructor", "prototype"]
            .includes(value);

    const id = value =>
        validId(value) ? value : uid();

    const date = value =>
        Number.isFinite(Date.parse(value))
            ? value
            : now();

    const unique = values =>
        [...new Set(values)];

    const strings = values =>
        unique(
            array(values)
                .filter(value => typeof value === "string")
                .map(value => value.trim())
                .filter(Boolean)
        );

    const fail = message => {
        throw new Error(message);
    };

    /* =====================================================
       02 — SUPPORTED DATA TYPES
       ===================================================== */

    const PROPERTY_TYPES = [
        "text",
        "number",
        "percentage",
        "measurement",
        "choice",
        "boolean",
        "date",
        "color",
        "reference"
    ];

    const COLLECTION_MODES = [
        "manual",
        "dynamic"
    ];

    const RULE_OPERATORS = [
        "equals",
        "contains",
        "greater",
        "less",
        "exists"
    ];

    const DENSITIES = [
        "seamless",
        "compact",
        "standard",
        "spacious"
    ];

    const CERTAINTIES = [
        "exact",
        "approximate",
        "disputed"
    ];

    const RELATIONSHIP_TYPES = [
        "Parent of",
        "Sibling of",
        "Partner of",
        "Friend of",
        "Enemy of",
        "Member of",
        "Rules",
        "Allied with",
        "Located in",
        "Descended from",
        "Created",
        "Influenced",
        "Custom"
    ];

    /* =====================================================
       03 — DEFAULT WORLD DATA
       ===================================================== */

    function createWorldbuilding() {

        return {

            version: 1,

            properties: [],

            profiles: {},

            collections: [],

            templates: [],

            relationships: [],

            networks: [],

            calendars: [],

            eras: [],

            events: [],

            preferences: {

                density: "compact"

            }

        };

    }

    function createProfile() {

        return {

            aliases: [],

            tags: [],

            values: {},

            layout: {

                density: "compact",

                margin: 20,

                lineHeight: 1.5,

                paragraph: "",

                gap: ""

            }

        };

    }

    /* =====================================================
       04 — EDITORIAL LAYOUT
       ===================================================== */

    function normalizeLayout(input) {

        const layout = object(input)
            ? input
            : {};

        return {

            ...layout,

            density: DENSITIES.includes(layout.density)
                ? layout.density
                : "compact",

            margin: clamp(
                layout.margin,
                0,
                80,
                20
            ),

            lineHeight: clamp(
                layout.lineHeight,
                1,
                3,
                1.5
            ),

            paragraph:
                layout.paragraph === "" ||
                layout.paragraph === undefined

                    ? ""

                    : clamp(
                        layout.paragraph,
                        0,
                        100,
                        4
                    ),

            gap:
                layout.gap === "" ||
                layout.gap === undefined

                    ? ""

                    : clamp(
                        layout.gap,
                        0,
                        100,
                        4
                    )

        };

    }

    /* =====================================================
       05 — STRUCTURED PROPERTIES
       ===================================================== */

    function normalizeProperty(input) {

        if (!object(input)) {
            fail("Invalid property definition.");
        }

        return {

            ...input,

            id: id(input.id),

            name: string(input.name).trim(),

            type: PROPERTY_TYPES.includes(input.type)
                ? input.type
                : "text",

            unit: string(input.unit).trim(),

            options: strings(input.options)

        };

    }

    function normalizePropertyValues(input) {

        const result = {};

        if (!object(input)) return result;

        for (const [key, value] of Object.entries(input)) {

            if (!validId(key)) continue;

            if (typeof value === "string") {

                result[key] = value;

            } else if (
                typeof value === "number" &&
                Number.isFinite(value)
            ) {

                result[key] = String(value);

            } else if (typeof value === "boolean") {

                result[key] = value ? "yes" : "no";

            }

        }

        return result;

    }

    function normalizeProfile(input) {

        const profile = object(input)
            ? input
            : {};

        return {

            ...profile,

            aliases: strings(profile.aliases),

            tags: strings(profile.tags),

            values: normalizePropertyValues(
                profile.values
            ),

            layout: normalizeLayout(profile.layout)

        };

    }

    function normalizeProfiles(input) {

        const result = {};

        if (!object(input)) return result;

        for (const [key, value] of Object.entries(input)) {

            if (!validId(key)) continue;

            result[key] = normalizeProfile(value);

        }

        return result;

    }

    /* =====================================================
       06 — MANUAL & DYNAMIC COLLECTIONS
       ===================================================== */

    function normalizeRule(input) {

        if (!object(input)) {
            fail("Invalid collection rule.");
        }

        return {

            ...input,

            id: id(input.id),

            property: string(input.property, "name"),

            operator: RULE_OPERATORS.includes(
                input.operator
            )
                ? input.operator
                : "contains",

            value: String(input.value ?? "")

        };

    }

    function normalizeCollection(input) {

        if (!object(input)) {
            fail("Invalid collection.");
        }

        return {

            ...input,

            id: id(input.id),

            name: string(input.name).trim(),

            description: string(input.description),

            mode: COLLECTION_MODES.includes(input.mode)
                ? input.mode
                : "manual",

            members: unique(
                array(input.members).filter(validId)
            ),

            rules: array(input.rules)
                .map(normalizeRule)

        };

    }

    /* =====================================================
       07 — ARTICLE TEMPLATES
       ===================================================== */

    function normalizeTemplateBlock(input) {

        if (!object(input)) {
            fail("Invalid template block.");
        }

        return {

            ...input,

            id: id(input.id),

            type: string(input.type, "text"),

            text: string(input.text),

            label: string(input.label),

            rich: object(input.rich)
                ? clone(input.rich)
                : {},

            style: object(input.style)
                ? clone(input.style)
                : {},

            images: array(input.images),

            references: array(input.references)

        };

    }

    function normalizeTemplate(input) {

        if (!object(input)) {
            fail("Invalid article template.");
        }

        return {

            ...input,

            id: id(input.id),

            name: string(input.name).trim(),

            blocks: array(input.blocks)
                .map(normalizeTemplateBlock),

            appearance: {

                ...A.data.defaultAppearance(),

                ...(object(input.appearance)
                    ? input.appearance
                    : {})

            },

            createdAt: date(input.createdAt)

        };

    }

    /* =====================================================
       08 — RELATIONSHIP DATA
       ===================================================== */

    function normalizeRelationship(input) {

        if (!object(input)) {
            fail("Invalid relationship.");
        }

        return {

            ...input,

            id: id(input.id),

            source: string(input.source),

            target: string(input.target),

            type: string(input.type, "Custom"),

            custom: string(input.custom),

            start: string(input.start),

            end: string(input.end),

            description: string(input.description)

        };

    }

    function normalizeNetworkNode(input) {

        if (!object(input)) {
            fail("Invalid relationship map node.");
        }

        return {

            ...input,

            articleId: string(input.articleId),

            x: clamp(
                input.x,
                80,
                100000,
                110
            ),

            y: clamp(
                input.y,
                30,
                100000,
                70
            )

        };

    }

    function normalizeNetwork(input) {

        if (!object(input)) {
            fail("Invalid relationship map.");
        }

        return {

            ...input,

            id: id(input.id),

            name: string(input.name).trim(),

            nodes: array(input.nodes)
                .map(normalizeNetworkNode)

        };

    }

    /* =====================================================
       09 — CUSTOM CALENDARS
       ===================================================== */

    function normalizeMonth(input) {

        if (!object(input)) {
            fail("Invalid calendar month.");
        }

        return {

            ...input,

            name: string(input.name).trim(),

            days: Number(input.days)

        };

    }

    function normalizeCalendar(input) {

        if (!object(input)) {
            fail("Invalid calendar.");
        }

        return {

            ...input,

            id: id(input.id),

            name: string(input.name).trim(),

            designation: string(
                input.designation,
                "AE"
            ),

            months: array(input.months)
                .map(normalizeMonth)

        };

    }

    function normalizeWorldDate(input) {

        if (!object(input)) {
            fail("Invalid historical date.");
        }

        return {

            year: Number(input.year),

            month: Number(input.month),

            day: Number(input.day)

        };

    }

    function normalizeEra(input) {

        if (!object(input)) {
            fail("Invalid historical era.");
        }

        return {

            ...input,

            id: id(input.id),

            calendarId: string(input.calendarId),

            name: string(input.name).trim(),

            start: Number(input.start),

            end: Number(input.end),

            description: string(input.description)

        };

    }

    function normalizeEvent(input) {

        if (!object(input)) {
            fail("Invalid historical event.");
        }

        return {

            ...input,

            id: id(input.id),

            calendarId: string(input.calendarId),

            name: string(input.name).trim(),

            group: string(
                input.group,
                "General"
            ) || "General",

            certainty: CERTAINTIES.includes(
                input.certainty
            )
                ? input.certainty
                : "exact",

            start: normalizeWorldDate(input.start),

            end: input.end
                ? normalizeWorldDate(input.end)
                : null,

            articleId: string(input.articleId),

            description: string(input.description)

        };

    }

    /* =====================================================
       10 — MODULE NORMALIZATION
       ===================================================== */

    function normalizeWorldbuilding(input) {

        if (input === undefined) {
            return createWorldbuilding();
        }

        if (!object(input)) {
            fail("Invalid worldbuilding module.");
        }

        if (Number(input.version || 1) > 1) {

            fail(
                "This worldbuilding module requires " +
                "a newer version of Aether."
            );

        }

        const preferences = object(input.preferences)
            ? input.preferences
            : {};

        return {

            ...input,

            version: 1,

            properties: array(input.properties)
                .map(normalizeProperty),

            profiles: normalizeProfiles(
                input.profiles
            ),

            collections: array(input.collections)
                .map(normalizeCollection),

            templates: array(input.templates)
                .map(normalizeTemplate),

            relationships: array(input.relationships)
                .map(normalizeRelationship),

            networks: array(input.networks)
                .map(normalizeNetwork),

            calendars: array(input.calendars)
                .map(normalizeCalendar),

            eras: array(input.eras)
                .map(normalizeEra),

            events: array(input.events)
                .map(normalizeEvent),

            preferences: {

                ...preferences,

                density: DENSITIES.includes(
                    preferences.density
                )
                    ? preferences.density
                    : "compact"

            }

        };

    }

    /* =====================================================
       11 — DATA VALIDATION
       ===================================================== */

    function validateName(value, label) {

        if (
            typeof value !== "string" ||
            !value.trim() ||
            value.length > 250
        ) {

            fail("Invalid " + label + " name.");

        }

    }

    function validateEntries(entries, label) {

        const ids = new Set();

        for (const entry of entries) {

            if (!validId(entry.id)) {
                fail("Invalid " + label + " ID.");
            }

            if (ids.has(entry.id)) {
                fail("Duplicate " + label + " ID.");
            }

            ids.add(entry.id);

        }

    }

    function calendarYearLength(calendar) {

        return calendar.months.reduce(
            (sum, month) => sum + month.days,
            0
        );

    }

    function calendarDateNumber(calendar, value) {

        if (
            !Number.isSafeInteger(value.year) ||
            !Number.isInteger(value.month) ||
            !Number.isInteger(value.day)
        ) {

            fail("Invalid date in " + calendar.name + ".");

        }

        const month =
            calendar.months[value.month - 1];

        if (
            !month ||
            value.day < 1 ||
            value.day > month.days
        ) {

            fail(
                "A historical date is outside " +
                "the limits of its calendar."
            );

        }

        const result =

            value.year * calendarYearLength(calendar) +

            calendar.months
                .slice(0, value.month - 1)
                .reduce(
                    (sum, month) => sum + month.days,
                    0
                ) +

            value.day - 1;

        if (!Number.isSafeInteger(result)) {

            fail("Historical date is too large.");

        }

        return result;

    }

    function validateParentRelationships(relationships) {

        const parents = new Map();

        relationships
            .filter(r => r.type === "Parent of")
            .forEach(r => {

                if (!parents.has(r.target)) {

                    parents.set(r.target, []);

                }

                parents.get(r.target).push(r.source);

            });

        const completed = new Set();
        const active = new Set();

        function visit(articleId) {

            if (active.has(articleId)) {

                fail(
                    "Circular family relationship detected. " +
                    "An ancestor cannot be their own descendant."
                );

            }

            if (completed.has(articleId)) return;

            active.add(articleId);

            for (const parent of parents.get(articleId) || []) {

                visit(parent);

            }

            active.delete(articleId);
            completed.add(articleId);

        }

        for (const articleId of parents.keys()) {

            visit(articleId);

        }

    }

    function validateWorldbuilding(data) {

        const groups = [

            ["properties", "property"],

            ["collections", "collection"],

            ["templates", "template"],

            ["relationships", "relationship"],

            ["networks", "network"],

            ["calendars", "calendar"],

            ["eras", "era"],

            ["events", "event"]

        ];

        for (const [key, label] of groups) {

            validateEntries(data[key], label);

        }

        for (const property of data.properties) {

            validateName(property.name, "property");

        }

        for (const collection of data.collections) {

            validateName(collection.name, "collection");

            validateEntries(
                collection.rules,
                "collection rule"
            );

        }

        for (const template of data.templates) {

            validateName(template.name, "template");

            validateEntries(
                template.blocks,
                "template block"
            );

            for (const block of template.blocks) {

                if (!block.type.trim()) {

                    fail("Invalid template block type.");

                }

                for (const value of Object.values(block.rich)) {

                    if (typeof value !== "string") {

                        fail("Invalid template rich text.");

                    }

                }

            }

        }

        for (const relationship of data.relationships) {

            if (
                !validId(relationship.source) ||
                !validId(relationship.target)
            ) {

                fail("Invalid relationship article reference.");

            }

            if (
                relationship.source === relationship.target
            ) {

                fail(
                    "An article cannot have a relationship " +
                    "with itself."
                );

            }

            if (
                relationship.type === "Custom" &&
                !relationship.custom.trim()
            ) {

                fail("Custom relationships require a name.");

            }

        }

        validateParentRelationships(data.relationships);

        for (const network of data.networks) {

            validateName(network.name, "network");

            const nodes = new Set();

            for (const node of network.nodes) {

                if (!validId(node.articleId)) {

                    fail("Invalid network article reference.");

                }

                if (nodes.has(node.articleId)) {

                    fail("Duplicate article in relationship map.");

                }

                nodes.add(node.articleId);

            }

        }

        const calendars = new Map();

        for (const calendar of data.calendars) {

            validateName(calendar.name, "calendar");

            if (!calendar.months.length) {

                fail("Calendars require at least one month.");

            }

            for (const month of calendar.months) {

                validateName(month.name, "month");

                if (
                    !Number.isInteger(month.days) ||
                    month.days < 1 ||
                    month.days > 100000
                ) {

                    fail("Invalid number of days in a month.");

                }

            }

            calendars.set(calendar.id, calendar);

        }

        for (const era of data.eras) {

            validateName(era.name, "era");

            if (!calendars.has(era.calendarId)) {

                fail("A historical era has no calendar.");

            }

            if (
                !Number.isSafeInteger(era.start) ||
                !Number.isSafeInteger(era.end) ||
                era.end < era.start
            ) {

                fail("Invalid historical era range.");

            }

        }

        for (const event of data.events) {

            validateName(event.name, "event");

            const calendar = calendars.get(
                event.calendarId
            );

            if (!calendar) {

                fail("A historical event has no calendar.");

            }

            const start = calendarDateNumber(
                calendar,
                event.start
            );

            if (event.end) {

                const end = calendarDateNumber(
                    calendar,
                    event.end
                );

                if (end < start) {

                    fail(
                        "A historical event ends before " +
                        "it begins."
                    );

                }

            }

        }

        return true;

    }

    /* =====================================================
       12 — ARCHIVE INTEGRATION

       Retain historical references when an article is deleted.

       This prevents historical records and relationships
       from disappearing automatically.
       ===================================================== */

    function integrateArchive(database) {

        const data = database.modules[MODULE];

        if (!data) return;

        const archive = database.modules.archive;

        const articleIds = new Set(
            archive.articles.map(article => article.id)
        );

        for (const collection of data.collections) {

            collection.members = collection.members
                .filter(articleId =>
                    articleIds.has(articleId)
                );

        }

        /*
           Profiles, relationships and historical events
           are deliberately retained.

           Missing articles can be identified by their IDs
           and may be restored through a previous backup.
        */

    }

    /* =====================================================
       13 — MODULE REGISTRATION
       ===================================================== */

    A.data.registerExtension(MODULE, {

        create: createWorldbuilding

    });

    /*
       Use independent normalizer and validator registrations.

       The V2.7 app.js extension also registers the module.
       These callbacks therefore remain active even if the
       module's create function is registered again.
    */

    A.data.registerNormalizer(

        "worldbuilding-v27",

        database => {

            database.modules[MODULE] =
                normalizeWorldbuilding(
                    database.modules[MODULE]
                );

            integrateArchive(database);

        }

    );

    A.data.registerValidator(

        "worldbuilding-v27",

        database => {

            return validateWorldbuilding(
                database.modules[MODULE]
            );

        }

    );

    /* =====================================================
       14 — BACKUP CONFIGURATION
       ===================================================== */

    A.data.backupFilename = function () {

        const timestamp = now()

            .replace(/[:.]/g, "-")

            .slice(0, 19);

        return `Aether-V2.7-${timestamp}.json`;

    };

    const originalInspectBackup =
        A.data.inspectBackup;

    A.data.inspectBackup = function (input) {

        const summary = originalInspectBackup(input);

        const database = A.data.deserialize(input);

        const data = database.modules[MODULE];

        return {

            ...summary,

            properties: data.properties.length,

            profiles: Object.keys(data.profiles).length,

            collections: data.collections.length,

            templates: data.templates.length,

            relationships: data.relationships.length,

            networks: data.networks.length,

            calendars: data.calendars.length,

            eras: data.eras.length,

            events: data.events.length

        };

    };

    /* =====================================================
       15 — PUBLIC DATA UTILITIES
       ===================================================== */

    A.worldData = {

        create: createWorldbuilding,

        createProfile,

        normalize: normalizeWorldbuilding,

        validate: validateWorldbuilding,

        normalizeLayout,

        normalizeProfile,

        calendarYearLength,

        calendarDateNumber,

        propertyTypes: [...PROPERTY_TYPES],

        relationshipTypes: [...RELATIONSHIP_TYPES],

        collectionModes: [...COLLECTION_MODES],

        ruleOperators: [...RULE_OPERATORS],

        densities: [...DENSITIES],

        certainties: [...CERTAINTIES],

        get version() {

            return 1;

        }

    };

})();

/* =========================================================
   END — AETHER V2.7 DATA EXTENSION

   Storage location: unchanged
   Database schema: 2
   Application version: 2.7
   Worldbuilding module version: 1

   Future data extensions may be appended below.
   ========================================================= */

/* =========================================================
   AETHER V3.0 — ATLAS DATA ARCHITECTURE
   Append after the existing V2.7 data.js.
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether;
    const MODULE = "atlas";
    const VERSION = 1;

    /* =====================================================
       01 — UTILITIES
       ===================================================== */

    const uid = () => crypto.randomUUID();

    const now = () => new Date().toISOString();

    const clone = value => structuredClone(value);

    const array = value =>
        Array.isArray(value) ? value : [];

    const object = value =>
        value &&
        typeof value === "object" &&
        !Array.isArray(value)
            ? value
            : {};

    function text(value, fallback = "", max = 100000) {

        return typeof value === "string"
            ? value.slice(0, max)
            : fallback;

    }

    function name(value, fallback = "Untitled") {

        return text(value, "", 250).trim() || fallback;

    }

    function number(value, fallback = 0) {

        if (
            value === null ||
            value === undefined ||
            value === ""
        ) return fallback;

        const result = Number(value);

        return Number.isFinite(result)
            ? result
            : fallback;

    }

    function clamp(value, min, max, fallback = min) {

        return Math.max(
            min,
            Math.min(max, number(value, fallback))
        );

    }

    function integer(value, min, max, fallback = 0) {

        return Math.round(
            clamp(value, min, max, fallback)
        );

    }

    function id(value) {

        return (
            typeof value === "string" &&
            /^[a-zA-Z0-9_-]{1,200}$/.test(value)
        ) ? value : uid();

    }

    function reference(value) {

        return (
            typeof value === "string" &&
            /^[a-zA-Z0-9_-]{1,200}$/.test(value)
        ) ? value : null;

    }

    function references(values) {

        return [...new Set(
            array(values)
                .map(reference)
                .filter(Boolean)
        )];

    }

    function color(value, fallback = "#718c59") {

        return (
            typeof value === "string" &&
            /^#[0-9a-f]{6}$/i.test(value)
        ) ? value : fallback;

    }

    function choice(value, options, fallback) {

        return options.includes(value)
            ? value
            : fallback;

    }

    function boolean(value, fallback = true) {

        return typeof value === "boolean"
            ? value
            : fallback;

    }

    function date(value) {

        if (
            typeof value === "string" &&
            Number.isFinite(Date.parse(value))
        ) {

            return value;

        }

        return now();

    }

    function unique(items) {

        const seen = new Set();

        return items.filter(item => {

            if (seen.has(item.id)) {

                return false;

            }

            seen.add(item.id);

            return true;

        });

    }

    function imageSource(value) {

        if (typeof value !== "string") {

            return "";

        }

        const allowed =
            /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i;

        return allowed.test(value)
            ? value
            : "";

    }

    /* =====================================================
       02 — CONFIGURATION
       ===================================================== */

    const ATLAS_CONFIG = Object.freeze({

        version: "3.0.0",

        schemaVersion: VERSION,

        coordinateLimit: 1000000,

        maxElevation: 30,

        perspectives: [

            "2d",
            "2.5d"

        ],

        elevationModes: [

            "terraced",
            "blended"

        ],

        territoryTypes: [

            "Political",
            "Religious",
            "Cultural",
            "Linguistic",
            "Economic",
            "Military",
            "Custom"

        ],

        assetTypes: [

            "Texture",
            "Mountain",
            "Vegetation",
            "Settlement",
            "Landmark",
            "Decoration",
            "Other"

        ],

        settlementTypes: [

            "Capital",
            "City",
            "Town",
            "Village",
            "Fortress",
            "Port",
            "Ruins",
            "Landmark"

        ],

        pathTypes: [

            "road",
            "river",
            "bridge"

        ],

        fonts: [

            "Cormorant Garamond",
            "Jost",
            "Cinzel",
            "Libre Baskerville",
            "IM Fell English",
            "Great Vibes",
            "JetBrains Mono"

        ]

    });

    /* =====================================================
       03 — DEFAULT TERRAINS
       ===================================================== */

    function createTerrains() {

        return [

            ["grassland", "Grassland", "#718c59"],
            ["forest", "Forest", "#345c46"],
            ["desert", "Desert", "#c5a473"],
            ["mountain", "Mountain", "#777d80"],
            ["snow", "Snow", "#d0dddd"],
            ["tundra", "Tundra", "#969e89"],
            ["swamp", "Swamp", "#596951"],
            ["ocean", "Ocean", "#254f68"],
            ["shallows", "Shallow water", "#49888d"],
            ["volcanic", "Volcanic", "#55474a"]

        ].map(([id, name, color]) => ({

            id,
            name,
            color,

            variants: []

        }));

    }

    function createLayers() {

        return {

            terrain: true,
            elevation: true,
            assets: true,
            infrastructure: true,
            territories: true,
            settlements: true,
            labels: true,
            fog: true

        };

    }

    function createAtlas() {

        return {

            version: VERSION,

            maps: [],

            terrains: createTerrains(),

            assets: [],

            folders: [],

            preferences: {

                lastMapId: null

            }

        };

    }

    /* =====================================================
       04 — COORDINATES
       ===================================================== */

    function coordinate(value) {

        return integer(

            value,

            -ATLAS_CONFIG.coordinateLimit,

            ATLAS_CONFIG.coordinateLimit,

            0

        );

    }

    function coordinateKey(q, r) {

        return `${q},${r}`;

    }

    function validCoordinateKey(value) {

        if (
            typeof value !== "string" ||
            !/^-?\d+,-?\d+$/.test(value)
        ) return false;

        const [q, r] = value.split(",").map(Number);

        return (

            Number.isSafeInteger(q) &&
            Number.isSafeInteger(r) &&

            Math.abs(q) <=
                ATLAS_CONFIG.coordinateLimit &&

            Math.abs(r) <=
                ATLAS_CONFIG.coordinateLimit

        );

    }

    /* =====================================================
       05 — TERRAIN NORMALIZATION
       ===================================================== */

    function normalizeVariant(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(source.name, "Texture"),

            assetId: reference(source.assetId)

        };

    }

    function normalizeTerrain(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(source.name, "Terrain"),

            color: color(source.color),

            variants: unique(

                array(source.variants)
                    .map(normalizeVariant)
                    .filter(item => item.assetId)

            )

        };

    }

    /* =====================================================
       06 — ASSET NORMALIZATION
       ===================================================== */

    function normalizeAsset(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(source.name, "Asset"),

            type: choice(

                source.type,

                ATLAS_CONFIG.assetTypes,

                "Other"

            ),

            src: imageSource(source.src),

            createdAt: date(source.createdAt)

        };

    }

    function normalizePlacement(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            assetId: reference(source.assetId),

            scale: clamp(
                source.scale,
                0.1,
                10,
                1
            ),

            rotation: number(
                source.rotation,
                0
            ),

            opacity: clamp(
                source.opacity,
                0,
                1,
                1
            ),

            offsetX: number(
                source.offsetX,
                0
            ),

            offsetY: number(
                source.offsetY,
                0
            ),

            anchor: choice(

                source.anchor,

                ["bottom", "center"],

                "bottom"

            )

        };

    }

    /* =====================================================
       07 — HEXAGONAL TILE NORMALIZATION
       ===================================================== */

    function normalizeTile(raw, q, r) {

        const source = object(raw);

        return {

            q: coordinate(q),

            r: coordinate(r),

            terrainId:
                reference(source.terrainId) ||
                "grassland",

            variantId:
                reference(source.variantId) ||
                "",

            elevation: clamp(

                source.elevation,

                0,

                ATLAS_CONFIG.maxElevation,

                0

            ),

            elevationMode: choice(

                source.elevationMode,

                ATLAS_CONFIG.elevationModes,

                "terraced"

            ),

            assets: unique(

                array(source.assets)
                    .map(normalizePlacement)
                    .filter(item => item.assetId)

            ),

            claims: references(source.claims),

            hiddenFrom: references(source.hiddenFrom),

            articleId: reference(source.articleId),

            name: text(source.name, "", 250),

            notes: text(source.notes)

        };

    }

    function normalizeTiles(raw) {

        const result = {};

        Object.entries(object(raw))
            .forEach(([key, value]) => {

                if (!validCoordinateKey(key)) {

                    return;

                }

                const [q, r] =
                    key.split(",").map(Number);

                const tile = normalizeTile(

                    value,

                    q,

                    r

                );

                result[coordinateKey(q, r)] = tile;

            });

        return result;

    }

    /* =====================================================
       08 — INFRASTRUCTURE
       ===================================================== */

    function normalizePath(raw) {

        const source = object(raw);

        const type = choice(

            source.type,

            ATLAS_CONFIG.pathTypes,

            "road"

        );

        const defaults = {

            road: "#d0b38a",

            river: "#66b5ce",

            bridge: "#e4d3b6"

        };

        return {

            id: id(source.id),

            name: text(source.name, "", 250),

            type,

            points: array(source.points)
                .filter(point =>

                    point &&
                    Number.isSafeInteger(point.q) &&
                    Number.isSafeInteger(point.r)

                )
                .map(point => ({

                    q: coordinate(point.q),

                    r: coordinate(point.r)

                })),

            color: color(

                source.color,

                defaults[type]

            ),

            width: clamp(

                source.width,

                0.5,

                20,

                type === "river" ? 4 : 3

            )

        };

    }

    /* =====================================================
       09 — GEOGRAPHICAL LABELS
       ===================================================== */

    function normalizeLabel(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            q: coordinate(source.q),

            r: coordinate(source.r),

            text: name(source.text, "Label"),

            font: choice(

                source.font,

                ATLAS_CONFIG.fonts,

                "Cormorant Garamond"

            ),

            size: clamp(
                source.size,
                5,
                200,
                22
            ),

            color: color(
                source.color,
                "#eee5d6"
            ),

            weight: integer(
                source.weight,
                100,
                900,
                400
            ),

            rotation: number(
                source.rotation,
                0
            ),

            offsetX: number(
                source.offsetX,
                0
            ),

            offsetY: number(
                source.offsetY,
                0
            ),

            opacity: clamp(
                source.opacity,
                0,
                1,
                1
            )

        };

    }

    /* =====================================================
       10 — SETTLEMENTS
       ===================================================== */

    function normalizeSettlement(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            q: coordinate(source.q),

            r: coordinate(source.r),

            name: name(
                source.name,
                "Unnamed settlement"
            ),

            type: choice(

                source.type,

                ATLAS_CONFIG.settlementTypes,

                "City"

            ),

            color: color(

                source.color,

                "#e6bd8b"

            ),

            population:

                source.population === null ||
                source.population === undefined ||
                source.population === ""

                    ? null

                    : integer(

                        source.population,

                        0,

                        Number.MAX_SAFE_INTEGER,

                        0

                    ),

            articleId: reference(source.articleId),

            notes: text(source.notes)

        };

    }

    /* =====================================================
       11 — TERRITORIAL LAYERS
       ===================================================== */

    function normalizeTerritory(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(source.name, "Territory"),

            type: choice(

                source.type,

                ATLAS_CONFIG.territoryTypes,

                "Political"

            ),

            color: color(

                source.color,

                "#b88b58"

            ),

            opacity: clamp(

                source.opacity,

                0,

                1,

                0.35

            ),

            visible: boolean(

                source.visible,

                true

            ),

            articleId: reference(source.articleId)

        };

    }

    /* =====================================================
       12 — CIVILIZATION KNOWLEDGE LAYERS
       ===================================================== */

    function normalizeCivilization(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(

                source.name,

                "Civilization"

            ),

            articleId: reference(source.articleId)

        };

    }

    /* =====================================================
       13 — SNAPSHOT CONTENT
       ===================================================== */

    function createContent() {

        return {

            tiles: {

                "0,0": normalizeTile({}, 0, 0)

            },

            paths: [],

            labels: [],

            settlements: []

        };

    }

    function normalizeContent(raw) {

        const source = object(raw);

        const tiles = normalizeTiles(

            source.tiles === undefined

                ? createContent().tiles

                : source.tiles

        );

        const exists = point =>

            Object.prototype.hasOwnProperty.call(

                tiles,

                coordinateKey(point.q, point.r)

            );

        return {

            tiles,

            paths: unique(

                array(source.paths)

                    .map(normalizePath)

                    .filter(path =>

                        path.points.length >= 2 &&

                        path.points.every(exists)

                    )

            ),

            labels: unique(

                array(source.labels)

                    .map(normalizeLabel)

                    .filter(exists)

            ),

            settlements: unique(

                array(source.settlements)

                    .map(normalizeSettlement)

                    .filter(exists)

            )

        };

    }

    /* =====================================================
       14 — HISTORICAL SNAPSHOTS
       ===================================================== */

    function createSnapshot() {

        return {

            id: uid(),

            name: "Foundation",

            date: 0,

            calendarId: null,

            chronicleEventId: null,

            content: createContent()

        };

    }

    function normalizeSnapshot(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(

                source.name,

                "Historical state"

            ),

            date: number(

                source.date,

                0

            ),

            calendarId: reference(

                source.calendarId

            ),

            chronicleEventId: reference(

                source.chronicleEventId

            ),

            content: normalizeContent(

                source.content

            )

        };

    }

    /* =====================================================
       15 — CAMERA BOOKMARKS
       ===================================================== */

    function normalizeCamera(raw) {

        const source = object(raw);

        return {

            x: number(source.x, 0),

            y: number(source.y, 0),

            zoom: clamp(

                source.zoom,

                0.08,

                8,

                1

            )

        };

    }

    function normalizeBookmark(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(

                source.name,

                "Map view"

            ),

            camera: normalizeCamera(

                source.camera

            ),

            perspective: choice(

                source.perspective,

                ATLAS_CONFIG.perspectives,

                "2d"

            ),

            snapshotId: reference(

                source.snapshotId

            ),

            civilizationId: reference(

                source.civilizationId

            ) || ""

        };

    }

    /* =====================================================
       16 — MAP NORMALIZATION
       ===================================================== */

    function normalizeMap(raw) {

        const source = object(raw);

        const snapshots = unique(

            array(source.snapshots)
                .map(normalizeSnapshot)

        );

        if (!snapshots.length) {

            snapshots.push(createSnapshot());

        }

        const layers = createLayers();

        Object.keys(layers).forEach(key => {

            layers[key] = boolean(

                source.layers?.[key],

                true

            );

        });

        const levels = [

            ...new Set(

                array(source.elevationLevels)

                    .map(value => integer(

                        value,

                        0,

                        ATLAS_CONFIG.maxElevation,

                        0

                    ))

            )

        ].sort((a, b) => a - b);

        if (!levels.length) {

            levels.push(

                0, 1, 2, 3, 4, 5,

                6, 7, 8, 9, 10

            );

        }

        if (!levels.includes(0)) {

            levels.unshift(0);

        }

        const activeSnapshotId =

            snapshots.some(item =>

                item.id === source.activeSnapshotId

            )

                ? source.activeSnapshotId

                : snapshots[0].id;

        return {

            id: id(source.id),

            name: name(source.name, "Unnamed map"),

            description: text(source.description),

            createdAt: date(source.createdAt),

            updatedAt: date(source.updatedAt),

            folderId: reference(source.folderId),

            parentMapId: reference(source.parentMapId),

            parentSnapshotId: reference(

                source.parentSnapshotId

            ),

            parentTiles: [

                ...new Set(

                    array(source.parentTiles)

                        .filter(validCoordinateKey)

                )

            ],

            articleId: reference(source.articleId),

            scale: clamp(

                source.scale,

                0.001,

                Number.MAX_SAFE_INTEGER,

                100

            ),

            scaleUnit: name(

                source.scaleUnit,

                "km"

            ).slice(0, 40),

            perspective: choice(

                source.perspective,

                ATLAS_CONFIG.perspectives,

                "2d"

            ),

            background: color(

                source.background,

                "#101c25"

            ),

            grid: boolean(source.grid, true),

            elevationLevels: levels,

            layers,

            territories: unique(

                array(source.territories)

                    .map(normalizeTerritory)

            ),

            civilizations: unique(

                array(source.civilizations)

                    .map(normalizeCivilization)

            ),

            bookmarks: unique(

                array(source.bookmarks)

                    .map(normalizeBookmark)

            ),

            activeSnapshotId,

            snapshots

        };

    }

    /* =====================================================
       17 — MAP FOLDERS
       ===================================================== */

    function normalizeFolder(raw) {

        const source = object(raw);

        return {

            id: id(source.id),

            name: name(source.name, "Folder")

        };

    }

    /* =====================================================
       18 — INTERNAL REFERENCE INTEGRITY
       ===================================================== */

    function repairReferences(module) {

        const assets = new Set(

            module.assets.map(item => item.id)

        );

        const terrains = new Map(

            module.terrains.map(item => [

                item.id,

                item

            ])

        );

        const maps = new Map(

            module.maps.map(item => [

                item.id,

                item

            ])

        );

        const folders = new Set(

            module.folders.map(item => item.id)

        );

        const fallbackTerrain =

            terrains.has("grassland")

                ? "grassland"

                : module.terrains[0].id;

        module.terrains.forEach(terrain => {

            terrain.variants =

                terrain.variants.filter(variant =>

                    assets.has(variant.assetId)

                );

        });

        module.maps.forEach(map => {

            if (!folders.has(map.folderId)) {

                map.folderId = null;

            }

            if (

                !maps.has(map.parentMapId) ||

                map.parentMapId === map.id

            ) {

                map.parentMapId = null;

                map.parentSnapshotId = null;

                map.parentTiles = [];

            }

            const territoryIds = new Set(

                map.territories.map(item => item.id)

            );

            const civilizationIds = new Set(

                map.civilizations.map(item => item.id)

            );

            const snapshotIds = new Set(

                map.snapshots.map(item => item.id)

            );

            map.bookmarks = map.bookmarks.filter(

                item => snapshotIds.has(item.snapshotId)

            );

            map.bookmarks.forEach(bookmark => {

                if (

                    !civilizationIds.has(

                        bookmark.civilizationId

                    )

                ) {

                    bookmark.civilizationId = "";

                }

            });

            map.snapshots.forEach(snapshot => {

                Object.values(snapshot.content.tiles)

                    .forEach(tile => {

                        if (!terrains.has(tile.terrainId)) {

                            tile.terrainId = fallbackTerrain;

                        }

                        const terrain = terrains.get(

                            tile.terrainId

                        );

                        if (

                            !terrain.variants.some(

                                item => item.id ===

                                    tile.variantId

                            )

                        ) {

                            tile.variantId = "";

                        }

                        tile.assets = tile.assets.filter(

                            item => assets.has(item.assetId)

                        );

                        tile.claims = tile.claims.filter(

                            id => territoryIds.has(id)

                        );

                        tile.hiddenFrom =

                            tile.hiddenFrom.filter(

                                id => civilizationIds.has(id)

                            );

                    });

            });

        });

        /*
           Prevent circular parent-map hierarchies.
        */

        module.maps.forEach(map => {

            const visited = new Set([map.id]);

            let current = map;

            while (current.parentMapId) {

                if (visited.has(current.parentMapId)) {

                    map.parentMapId = null;

                    map.parentSnapshotId = null;

                    map.parentTiles = [];

                    break;

                }

                visited.add(current.parentMapId);

                current = maps.get(current.parentMapId);

                if (!current) break;

            }

        });

        if (

            !maps.has(

                module.preferences.lastMapId

            )

        ) {

            module.preferences.lastMapId = null;

        }

        return module;

    }

    /* =====================================================
       19 — COMPLETE MODULE NORMALIZATION
       ===================================================== */

    function normalizeAtlas(raw) {

        const source = object(raw);

        const terrains = unique(

            array(source.terrains)

                .map(normalizeTerrain)

        );

        if (!terrains.length) {

            terrains.push(...createTerrains());

        }

        const module = {

            version: VERSION,

            maps: unique(

                array(source.maps)

                    .map(normalizeMap)

            ),

            terrains,

            assets: unique(

                array(source.assets)

                    .map(normalizeAsset)

                    .filter(item => item.src)

            ),

            folders: unique(

                array(source.folders)

                    .map(normalizeFolder)

            ),

            preferences: {

                lastMapId: reference(

                    source.preferences?.lastMapId

                )

            }

        };

        return repairReferences(module);

    }

    /* =====================================================
       20 — VALIDATION
       ===================================================== */

    function validateAtlas(module) {

        function assert(condition, message) {

            if (!condition) {

                throw new Error(

                    "Atlas: " + message

                );

            }

        }

        function validateCollection(items, label) {

            assert(

                Array.isArray(items),

                `Invalid ${label} collection.`

            );

            const ids = new Set();

            items.forEach(item => {

                assert(

                    item && reference(item.id),

                    `Invalid ${label} ID.`

                );

                assert(

                    !ids.has(item.id),

                    `Duplicate ${label} ID.`

                );

                ids.add(item.id);

            });

        }

        assert(

            module && typeof module === "object",

            "Missing module."

        );

        assert(

            module.version === VERSION,

            "Unsupported Atlas schema."

        );

        validateCollection(module.maps, "map");

        validateCollection(module.terrains, "terrain");

        validateCollection(module.assets, "asset");

        validateCollection(module.folders, "folder");

        assert(

            module.terrains.length > 0,

            "At least one terrain is required."

        );

        module.terrains.forEach(terrain => {

            validateCollection(

                terrain.variants,

                "terrain variant"

            );

            assert(

                /^#[0-9a-f]{6}$/i.test(terrain.color),

                "Invalid terrain colour."

            );

        });

        module.assets.forEach(asset => {

            assert(

                imageSource(asset.src),

                "Unsupported asset image."

            );

        });

        module.maps.forEach(map => {

            validateCollection(

                map.snapshots,

                "historical state"

            );

            validateCollection(

                map.territories,

                "territory"

            );

            validateCollection(

                map.civilizations,

                "civilization"

            );

            validateCollection(

                map.bookmarks,

                "bookmark"

            );

            assert(

                map.snapshots.length > 0,

                "Map has no historical states."

            );

            assert(

                map.snapshots.some(item =>

                    item.id === map.activeSnapshotId

                ),

                "Invalid active historical state."

            );

            assert(

                Number.isFinite(map.scale) &&

                map.scale > 0,

                "Invalid map scale."

            );

            map.snapshots.forEach(snapshot => {

                const content = snapshot.content;

                assert(

                    content &&

                    content.tiles &&

                    typeof content.tiles === "object",

                    "Invalid map content."

                );

                validateCollection(

                    content.paths,

                    "infrastructure"

                );

                validateCollection(

                    content.labels,

                    "label"

                );

                validateCollection(

                    content.settlements,

                    "settlement"

                );

                Object.entries(content.tiles)

                    .forEach(([key, tile]) => {

                        assert(

                            validCoordinateKey(key),

                            "Invalid hex coordinates."

                        );

                        assert(

                            key === coordinateKey(

                                tile.q,

                                tile.r

                            ),

                            "Hex coordinate mismatch."

                        );

                        validateCollection(

                            tile.assets,

                            "asset placement"

                        );

                        assert(

                            Array.isArray(tile.claims),

                            "Invalid territorial claims."

                        );

                        assert(

                            Array.isArray(tile.hiddenFrom),

                            "Invalid knowledge layer."

                        );

                    });

            });

        });

        return true;

    }

    /* =====================================================
       21 — MODULE REGISTRATION
       ===================================================== */

    A.data.registerExtension(MODULE, {

        create: createAtlas

    });

    /*
       Independent registrations ensure that the Atlas
       app.js extension can register its own factory
       without replacing normalization or validation.
    */

    A.data.registerNormalizer(

        "atlas-v30",

        database => {

            database.modules[MODULE] =

                normalizeAtlas(

                    database.modules[MODULE]

                );

        }

    );

    A.data.registerValidator(

        "atlas-v30",

        database => {

            return validateAtlas(

                database.modules[MODULE]

            );

        }

    );

    /* =====================================================
       22 — BACKUP NAMING
       ===================================================== */

    A.data.backupFilename = function () {

        const timestamp = now()

            .replace(/[:.]/g, "-")

            .slice(0, 19);

        return `Aether-V3.0-${timestamp}.json`;

    };

    /* =====================================================
       23 — ATLAS STATISTICS FOUNDATION

       Available to future Codex integrations.
       ===================================================== */

    function calculateMapStatistics(map, snapshotId) {

        if (!map) return null;

        const snapshot =

            map.snapshots.find(item =>

                item.id === snapshotId

            ) ||

            map.snapshots.find(item =>

                item.id === map.activeSnapshotId

            ) ||

            map.snapshots[0];

        if (!snapshot) return null;

        const content = snapshot.content;

        const tiles = Object.values(content.tiles);

        const terrains = {};

        const territories = {};

        const elevations = {};

        const settlements = {};

        const infrastructure = {};

        let population = 0;

        let populationRecords = 0;

        let contestedTiles = 0;

        let assetPlacements = 0;

        const increment = (target, key, amount = 1) => {

            if (

                ["__proto__", "constructor", "prototype"]

                    .includes(String(key))

            ) return;

            target[key] =

                (target[key] || 0) + amount;

        };

        tiles.forEach(tile => {

            increment(

                terrains,

                tile.terrainId

            );

            increment(

                elevations,

                String(tile.elevation)

            );

            assetPlacements += tile.assets.length;

            const types = new Map();

            tile.claims.forEach(id => {

                increment(territories, id);

                const territory = map.territories.find(

                    item => item.id === id

                );

                if (!territory) return;

                types.set(

                    territory.type,

                    (types.get(territory.type) || 0) + 1

                );

            });

            if (

                [...types.values()].some(

                    count => count > 1

                )

            ) {

                contestedTiles++;

            }

        });

        content.settlements.forEach(item => {

            increment(settlements, item.type);

            if (Number.isFinite(item.population)) {

                population += item.population;

                populationRecords++;

            }

        });

        content.paths.forEach(path => {

            increment(

                infrastructure,

                path.type

            );

        });

        /*
           Hex area calculation:

           scale = distance between neighboring centers.

           area = sqrt(3) / 2 × scale²
        */

        const hexArea =

            Math.sqrt(3) / 2 *

            map.scale ** 2;

        return {

            mapId: map.id,

            snapshotId: snapshot.id,

            tileCount: tiles.length,

            hexArea,

            totalArea: hexArea * tiles.length,

            areaUnit: map.scaleUnit + "²",

            terrainDistribution: terrains,

            territoryDistribution: territories,

            elevationDistribution: elevations,

            settlementDistribution: settlements,

            infrastructureDistribution: infrastructure,

            settlementCount:

                content.settlements.length,

            labelCount:

                content.labels.length,

            pathCount:

                content.paths.length,

            assetPlacements,

            contestedTiles,

            population,

            populationRecords,

            historicalStates:

                map.snapshots.length

        };

    }

    /* =====================================================
       24 — PUBLIC DATA API
       ===================================================== */

    A.atlasData = {

        version: "3.0.0",

        config: ATLAS_CONFIG,

        create: createAtlas,

        createTerrains,

        createLayers,

        createContent,

        createSnapshot,

        normalize: normalizeAtlas,

        normalizeMap,

        normalizeTile,

        normalizeContent,

        normalizeSnapshot,

        normalizeAsset,

        normalizeTerrain,

        validate: validateAtlas,

        statistics: calculateMapStatistics,

        coordinateKey,

        validCoordinateKey

    };

})();

/* =========================================================
   END — AETHER V3.0 ATLAS DATA

   Existing Archive and Worldbuilding modules remain intact.

   Future extensions:
   - Advanced terrain metadata
   - Geographical statistics
   - Biome classifications
   - Climate layers
   - Historical transitions
   - Procedural generation parameters
   ========================================================= */

/* =========================================================
   AETHER V3.1 — CARTOGRAPHIC STUDIO DATA
   Append after the complete V3.0 data.js.
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether;

    const MODULE = "atlasStudio";

    const VERSION = 1;

    A.config.version = "3.1";

    A.config.features = {

        ...(A.config.features || {}),

        atlas: true,

        cartographicStudio: true,

        terrainBlending: true,

        geographicalStatistics: true,

        historicalComparison: true,

        discoveryDates: true,

        advancedMapExport: true

    };

    /* =====================================================
       01 — GENERAL UTILITIES
       ===================================================== */

    const clone = value =>
        structuredClone(value);

    const object = value =>

        value &&
        typeof value === "object" &&
        !Array.isArray(value)

            ? value

            : {};

    const array = value =>

        Array.isArray(value) ? value : [];

    const string = (value, fallback = "") =>

        typeof value === "string"

            ? value

            : fallback;

    const bool = (value, fallback = false) =>

        typeof value === "boolean"

            ? value

            : fallback;

    const number = (value, fallback = 0) => {

        if (

            value === null ||

            value === undefined ||

            value === ""

        ) return fallback;

        const result = Number(value);

        return Number.isFinite(result)

            ? result

            : fallback;

    };

    const clamp = (value, min, max, fallback) =>

        Math.max(

            min,

            Math.min(

                max,

                number(value, fallback)

            )

        );

    const integer = (value, min, max, fallback) =>

        Math.round(

            clamp(value, min, max, fallback)

        );

    const choice = (value, options, fallback) =>

        options.includes(value)

            ? value

            : fallback;

    const validId = value =>

        typeof value === "string" &&

        /^[a-zA-Z0-9_-]{1,200}$/.test(value) &&

        ![

            "__proto__",

            "constructor",

            "prototype"

        ].includes(value);

    const id = value =>

        validId(value) ? value : "";

    const color = (value, fallback) =>

        typeof value === "string" &&

        /^#[0-9a-f]{6}$/i.test(value)

            ? value.toLowerCase()

            : fallback;

    const coordinate = value =>

        typeof value === "string" &&

        /^-?\d+,-?\d+$/.test(value) &&

        value.split(",").every(part =>

            Number.isSafeInteger(Number(part))

        );

    function fail(message) {

        throw new Error(

            "Cartographic Studio: " + message

        );

    }

    /* =====================================================
       02 — CONFIGURATION
       ===================================================== */

    const STUDIO_CONFIG = {

        version: VERSION,

        presets: [

            "realistic",

            "political",

            "parchment",

            "technical",

            "custom"

        ],

        elevationModes: [

            "terraced",

            "blended"

        ],

        seasons: [

            "spring",

            "summer",

            "autumn",

            "winter"

        ],

        contestedPatterns: [

            "stripes",

            "dots",

            "mixed"

        ],

        layers: [

            "terrain",

            "assets",

            "infrastructure",

            "territories",

            "settlements",

            "labels",

            "fog"

        ],

        tools: [

            "pan",

            "select",

            "measure",

            "inspect"

        ],

        export: {

            format: "image/png",

            minimumDimension: 256,

            maximumDimension: 4096,

            defaultWidth: 2400,

            defaultHeight: 1800

        },

        assets: {

            recommendedTextureSize: 512,

            recommendedSpriteSize: 512,

            recommendedHexWidth: 512,

            recommendedHexHeight: 592,

            preferredFormats: [

                "image/png",

                "image/webp"

            ]

        }

    };

    /* =====================================================
       03 — DEFAULT PRESENTATION SETTINGS
       ===================================================== */

    function createSettings() {

        return {

            preset: "realistic",

            background: "#172b37",

            blend: true,

            blendStrength: 0.65,

            elevation: true,

            elevationMode: "blended",

            elevationStrength: 0.55,

            tilt: 0.78,

            lighting: true,

            lightAngle: 315,

            lightIntensity: 0.65,

            ambient: 0.45,

            shadows: true,

            shadowStrength: 0.35,

            textures: true,

            textureStrength: 0.4,

            vegetation: true,

            forestDensity: 0.45,

            animatedWater: false,

            season: "summer",

            terrain: true,

            assets: true,

            infrastructure: true,

            territories: true,

            settlements: true,

            labels: true,

            fog: true,

            grid: false,

            territoryOpacity: 0.25,

            borderWidth: 1.8,

            contestedPattern: "stripes",

            labelScale: 1,

            labelMinZoom: 0.35,

            curvedLabels: false,

            compass: true,

            legend: false,

            scaleBar: true,

            decorativeBorder: false,

            minimap: true,

            civilizationId: "",

            comparisonId: "",

            comparisonTerritory: "",

            playbackSpeed: 1200,

            favourites: [],

            exportWidth: 2400,

            exportHeight: 1800,

            transparent: false

        };

    }

    /* =====================================================
       04 — METADATA DEFAULTS
       ===================================================== */

    function createMetadata() {

        return {

            labels: {},

            territories: {},

            discoveries: {},

            routes: [],

            branches: [],

            variants: {},

            structures: []

        };

    }

    function createRecord() {

        return {

            settings: createSettings(),

            metadata: createMetadata()

        };

    }

    function createStudio() {

        return {

            version: VERSION,

            maps: {}

        };

    }

    /* =====================================================
       05 — NORMALIZE PRESENTATION SETTINGS
       ===================================================== */

    function normalizeSettings(value) {

        const source = object(value);

        const defaults = createSettings();

        const result = {

            ...source,

            ...defaults

        };

        Object.keys(defaults).forEach(name => {

            if (typeof defaults[name] === "boolean") {

                result[name] = bool(

                    source[name],

                    defaults[name]

                );

            }

        });

        result.preset = choice(

            source.preset,

            STUDIO_CONFIG.presets,

            defaults.preset

        );

        result.background = color(

            source.background,

            defaults.background

        );

        result.elevationMode = choice(

            source.elevationMode,

            STUDIO_CONFIG.elevationModes,

            defaults.elevationMode

        );

        result.season = choice(

            source.season,

            STUDIO_CONFIG.seasons,

            defaults.season

        );

        result.contestedPattern = choice(

            source.contestedPattern,

            STUDIO_CONFIG.contestedPatterns,

            defaults.contestedPattern

        );

        const ranges = {

            blendStrength: [0.1, 1.5],

            elevationStrength: [0.05, 1.5],

            tilt: [0.4, 1],

            lightAngle: [0, 360],

            lightIntensity: [0, 1.5],

            ambient: [0, 1],

            shadowStrength: [0, 1],

            textureStrength: [0, 1],

            forestDensity: [0, 1],

            territoryOpacity: [0, 1],

            borderWidth: [0.2, 5],

            labelScale: [0.25, 3],

            labelMinZoom: [0.05, 2]

        };

        Object.entries(ranges).forEach(

            ([name, [min, max]]) => {

                result[name] = clamp(

                    source[name],

                    min,

                    max,

                    defaults[name]

                );

            }

        );

        result.civilizationId = id(

            source.civilizationId

        );

        result.comparisonId = id(

            source.comparisonId

        );

        result.comparisonTerritory = id(

            source.comparisonTerritory

        );

        result.playbackSpeed = integer(

            source.playbackSpeed,

            300,

            4000,

            defaults.playbackSpeed

        );

        result.exportWidth = integer(

            source.exportWidth,

            256,

            4096,

            defaults.exportWidth

        );

        result.exportHeight = integer(

            source.exportHeight,

            256,

            4096,

            defaults.exportHeight

        );

        result.favourites = [...new Set(

            array(source.favourites).filter(value =>

                STUDIO_CONFIG.tools.includes(value)

            )

        )];

        return result;

    }

    /* =====================================================
       06 — SAFE METADATA DICTIONARIES
       ===================================================== */

    function normalizeDictionary(value, normalizer) {

        const result = {};

        Object.entries(object(value)).forEach(

            ([key, entry]) => {

                if (!validId(key)) return;

                result[key] = normalizer(

                    entry,

                    key

                );

            }

        );

        return result;

    }

    /* =====================================================
       07 — ADVANCED LABEL METADATA
       ===================================================== */

    function normalizeLabel(value) {

        const source = object(value);

        const minZoom = clamp(

            source.minZoom,

            0.01,

            100,

            0.35

        );

        const result = {

            ...source,

            radius: clamp(

                source.radius,

                5,

                10000,

                65

            ),

            spread: clamp(

                source.spread,

                0.05,

                Math.PI * 2,

                1.2

            ),

            pathId: id(source.pathId),

            offset: number(source.offset, 0),

            letterSpacing: clamp(

                source.letterSpacing,

                -10,

                100,

                0

            ),

            priority: integer(

                source.priority,

                0,

                100,

                50

            )

        };

        if (source.minZoom !== undefined) {

            result.minZoom = minZoom;

        }

        if (source.maxZoom !== undefined) {

            result.maxZoom = clamp(

                source.maxZoom,

                minZoom,

                100,

                100

            );

        }

        if (typeof source.curved === "boolean") {

            result.curved = source.curved;

        } else {

            delete result.curved;

        }

        return result;

    }

    /* =====================================================
       08 — TERRITORIAL METADATA
       ===================================================== */

    function normalizeTerritory(value) {

        const source = object(value);

        return {

            ...source,

            influence: clamp(

                source.influence,

                0,

                1,

                1

            ),

            borderStyle: choice(

                source.borderStyle,

                [

                    "solid",

                    "dashed",

                    "dotted",

                    "double"

                ],

                "solid"

            ),

            occupation: bool(

                source.occupation,

                false

            ),

            occupiedBy: id(

                source.occupiedBy

            ),

            dependencyOf: id(

                source.dependencyOf

            ),

            contestedPattern: choice(

                source.contestedPattern,

                STUDIO_CONFIG.contestedPatterns,

                "stripes"

            ),

            notes: string(source.notes)

        };

    }

    /* =====================================================
       09 — DISCOVERY DATES
       ===================================================== */

    function normalizeDiscoveries(value) {

        return normalizeDictionary(

            value,

            records => {

                const result = {};

                Object.entries(object(records))

                    .forEach(([key, date]) => {

                        if (!coordinate(key)) return;

                        const ordinal = number(

                            date,

                            NaN

                        );

                        if (

                            !Number.isFinite(ordinal)

                        ) return;

                        result[key] = ordinal;

                    });

                return result;

            }

        );

    }

    /* =====================================================
       10 — TERRAIN VARIANT CONFIGURATION
       ===================================================== */

    function normalizeVariant(value) {

        const source = object(value);

        return {

            ...source,

            weight: clamp(

                source.weight,

                0,

                100,

                1

            ),

            scale: clamp(

                source.scale,

                0.25,

                4,

                1

            ),

            randomRotation: bool(

                source.randomRotation,

                false

            ),

            randomScale: bool(

                source.randomScale,

                false

            ),

            minimumScale: clamp(

                source.minimumScale,

                0.25,

                4,

                0.8

            ),

            maximumScale: clamp(

                source.maximumScale,

                0.25,

                4,

                1.2

            ),

            vegetationDensity: clamp(

                source.vegetationDensity,

                0,

                1,

                0.45

            )

        };

    }

    /* =====================================================
       11 — COORDINATE LISTS
       ===================================================== */

    function normalizePoints(value) {

        return array(value)

            .filter(point =>

                point &&

                Number.isSafeInteger(Number(point.q)) &&

                Number.isSafeInteger(Number(point.r))

            )

            .map(point => ({

                ...point,

                q: Number(point.q),

                r: Number(point.r)

            }));

    }

    /* =====================================================
       12 — EXPLORATION ROUTE RECORDS

       Reserved for future route editing.
       ===================================================== */

    function normalizeRoute(value) {

        const source = object(value);

        return {

            ...source,

            id: id(source.id),

            name: string(

                source.name,

                "Exploration route"

            ),

            civilizationId: id(

                source.civilizationId

            ),

            snapshotId: id(

                source.snapshotId

            ),

            startDate: number(

                source.startDate,

                0

            ),

            endDate: number(

                source.endDate,

                0

            ),

            color: color(

                source.color,

                "#e6bd8b"

            ),

            points: normalizePoints(

                source.points

            ),

            notes: string(source.notes)

        };

    }

    /* =====================================================
       13 — ALTERNATIVE TIMELINE RECORDS

       Reserved for future branching history.
       ===================================================== */

    function normalizeBranch(value) {

        const source = object(value);

        return {

            ...source,

            id: id(source.id),

            name: string(

                source.name,

                "Alternative timeline"

            ),

            parentBranchId: id(

                source.parentBranchId

            ),

            originSnapshotId: id(

                source.originSnapshotId

            ),

            snapshotIds: [...new Set(

                array(source.snapshotIds)

                    .filter(validId)

            )],

            description: string(

                source.description

            )

        };

    }

    /* =====================================================
       14 — MULTI-HEXAGON STRUCTURES
       ===================================================== */

    function normalizeStructure(value) {

        const source = object(value);

        return {

            ...source,

            id: id(source.id),

            name: string(

                source.name,

                "Structure"

            ),

            assetId: id(source.assetId),

            snapshotId: id(

                source.snapshotId

            ),

            articleId: id(source.articleId),

            q: integer(

                source.q,

                -1000000,

                1000000,

                0

            ),

            r: integer(

                source.r,

                -1000000,

                1000000,

                0

            ),

            scale: clamp(

                source.scale,

                0.05,

                100,

                1

            ),

            rotation: number(

                source.rotation,

                0

            ) % 360,

            opacity: clamp(

                source.opacity,

                0,

                1,

                1

            ),

            anchor: choice(

                source.anchor,

                ["center", "bottom"],

                "bottom"

            ),

            offsetX: number(

                source.offsetX,

                0

            ),

            offsetY: number(

                source.offsetY,

                0

            ),

            footprint: normalizePoints(

                source.footprint

            ),

            notes: string(source.notes)

        };

    }

    /* =====================================================
       15 — NORMALIZE ALL METADATA
       ===================================================== */

    function normalizeMetadata(value) {

        const source = object(value);

        return {

            ...source,

            labels: normalizeDictionary(

                source.labels,

                normalizeLabel

            ),

            territories: normalizeDictionary(

                source.territories,

                normalizeTerritory

            ),

            discoveries: normalizeDiscoveries(

                source.discoveries

            ),

            variants: normalizeDictionary(

                source.variants,

                normalizeVariant

            ),

            routes: array(source.routes)

                .map(normalizeRoute)

                .filter(item => validId(item.id)),

            branches: array(source.branches)

                .map(normalizeBranch)

                .filter(item => validId(item.id)),

            structures: array(source.structures)

                .map(normalizeStructure)

                .filter(item => validId(item.id))

        };

    }

    /* =====================================================
       16 — NORMALIZE MAP STUDIO RECORD
       ===================================================== */

    function normalizeRecord(value) {

        const source = object(value);

        return {

            ...source,

            settings: normalizeSettings(

                source.settings

            ),

            metadata: normalizeMetadata(

                source.metadata

            )

        };

    }

    /* =====================================================
       17 — NORMALIZE STUDIO MODULE
       ===================================================== */

    function normalizeStudio(value) {

        if (

            value &&

            number(value.version, 1) > VERSION

        ) {

            fail(

                "This backup contains a newer Studio format."

            );

        }

        const source = object(value);

        return {

            ...source,

            version: VERSION,

            maps: normalizeDictionary(

                source.maps,

                normalizeRecord

            )

        };

    }

    /* =====================================================
       18 — VALIDATION
       ===================================================== */

    function validateUnique(items, name) {

        const seen = new Set();

        items.forEach(item => {

            if (!validId(item.id)) {

                fail(name + " contains an invalid ID.");

            }

            if (seen.has(item.id)) {

                fail(name + " contains duplicate IDs.");

            }

            seen.add(item.id);

        });

    }

    function validateSettings(settings) {

        if (

            !settings ||

            typeof settings !== "object"

        ) {

            fail("Invalid presentation settings.");

        }

        if (

            !STUDIO_CONFIG.presets.includes(

                settings.preset

            )

        ) {

            fail("Unknown presentation preset.");

        }

        if (

            !STUDIO_CONFIG.elevationModes.includes(

                settings.elevationMode

            )

        ) {

            fail("Unknown elevation mode.");

        }

        if (

            !STUDIO_CONFIG.seasons.includes(

                settings.season

            )

        ) {

            fail("Unknown season.");

        }

        [

            settings.exportWidth,

            settings.exportHeight

        ].forEach(dimension => {

            if (

                !Number.isInteger(dimension) ||

                dimension < 256 ||

                dimension > 4096

            ) {

                fail("Invalid export dimensions.");

            }

        });

        if (

            !Number.isFinite(settings.tilt) ||

            settings.tilt <= 0

        ) {

            fail("Invalid perspective value.");

        }

    }

    function validateMetadata(metadata) {

        if (

            !metadata ||

            typeof metadata !== "object"

        ) {

            fail("Invalid geographical metadata.");

        }

        validateUnique(

            metadata.routes,

            "Exploration routes"

        );

        validateUnique(

            metadata.branches,

            "Alternative timelines"

        );

        validateUnique(

            metadata.structures,

            "Structures"

        );

        Object.values(metadata.discoveries)

            .forEach(records => {

                Object.entries(records)

                    .forEach(([key, date]) => {

                        if (!coordinate(key)) {

                            fail(

                                "Invalid discovery coordinate."

                            );

                        }

                        if (!Number.isFinite(date)) {

                            fail(

                                "Invalid discovery date."

                            );

                        }

                    });

            });

        Object.values(metadata.variants)

            .forEach(variant => {

                if (

                    !Number.isFinite(variant.weight) ||

                    variant.weight < 0

                ) {

                    fail("Invalid terrain variant weight.");

                }

                if (

                    variant.maximumScale <

                    variant.minimumScale

                ) {

                    fail("Invalid variant scale range.");

                }

            });

    }

    function validateStudio(value) {

        if (

            !value ||

            value.version !== VERSION

        ) {

            fail("Invalid Studio data version.");

        }

        Object.entries(value.maps).forEach(

            ([mapId, record]) => {

                if (!validId(mapId)) {

                    fail("Invalid map identifier.");

                }

                validateSettings(

                    record.settings

                );

                validateMetadata(

                    record.metadata

                );

            }

        );

        return true;

    }

    /* =====================================================
       19 — EXISTING ATLAS INTEGRATION
       ===================================================== */

    function integrateAtlas(database) {

        const atlas = database.modules?.atlas;

        const studio = database.modules?.[MODULE];

        if (!atlas || !studio) return;

        const maps = array(atlas.maps);

        maps.forEach(map => {

            const record = studio.maps[map.id];

            if (!record) return;

            const settings = record.settings;

            const snapshots = array(map.snapshots);

            const territories = array(map.territories);

            const civilizations = array(map.civilizations);

            if (

                settings.comparisonId &&

                !snapshots.some(item =>

                    item.id === settings.comparisonId

                )

            ) {

                settings.comparisonId = "";

            }

            if (

                settings.comparisonTerritory &&

                !territories.some(item =>

                    item.id === settings.comparisonTerritory

                )

            ) {

                settings.comparisonTerritory = "";

            }

            if (

                settings.civilizationId &&

                !civilizations.some(item =>

                    item.id === settings.civilizationId

                )

            ) {

                settings.civilizationId = "";

            }

        });

        /*
           Do not automatically delete orphaned Studio
           records or historical metadata.

           This preserves settings when maps are
           temporarily removed or restored from backups.
        */

    }

    /* =====================================================
       20 — GEOGRAPHICAL CALCULATIONS

       Scale represents the distance between the
       centres of two adjacent hexagons.
       ===================================================== */

    const DIRECTIONS = [

        [1, 0],

        [0, 1],

        [-1, 1],

        [-1, 0],

        [0, -1],

        [1, -1]

    ];

    function hexArea(scale = 1) {

        const distance = Math.max(

            0,

            number(scale, 1)

        );

        return Math.sqrt(3) / 2 *

            distance ** 2;

    }

    function hexSideLength(scale = 1) {

        return Math.max(

            0,

            number(scale, 1)

        ) / Math.sqrt(3);

    }

    function hexDistance(a, b) {

        const dq = Number(a.q) - Number(b.q);

        const dr = Number(a.r) - Number(b.r);

        return (

            Math.abs(dq) +

            Math.abs(dr) +

            Math.abs(dq + dr)

        ) / 2;

    }

    function straightDistance(a, b, scale = 1) {

        const dq = Number(a.q) - Number(b.q);

        const dr = Number(a.r) - Number(b.r);

        return Math.sqrt(

            dq * dq +

            dq * dr +

            dr * dr

        ) * number(scale, 1);

    }

    function regionStatistics(keys, scale = 1) {

        const selected = new Set(

            Array.from(keys || [])

                .filter(coordinate)

        );

        let borderEdges = 0;

        selected.forEach(key => {

            const [q, r] = key

                .split(",")

                .map(Number);

            DIRECTIONS.forEach(([dq, dr]) => {

                const neighbor =

                    `${q + dq},${r + dr}`;

                if (!selected.has(neighbor)) {

                    borderEdges++;

                }

            });

        });

        return {

            tileCount: selected.size,

            area:

                selected.size *

                hexArea(scale),

            borderEdges,

            perimeter:

                borderEdges *

                hexSideLength(scale)

        };

    }

    /* =====================================================
       21 — HISTORICAL COMPARISON
       ===================================================== */

    function compareSnapshots(

        before,

        after,

        territoryId = ""

    ) {

        const first = object(

            before?.content?.tiles

        );

        const second = object(

            after?.content?.tiles

        );

        const keys = new Set([

            ...Object.keys(first),

            ...Object.keys(second)

        ]);

        const result = {

            gained: [],

            lost: [],

            changed: [],

            unchanged: []

        };

        keys.forEach(key => {

            const a = first[key];

            const b = second[key];

            if (territoryId) {

                const had = array(a?.claims)

                    .includes(territoryId);

                const has = array(b?.claims)

                    .includes(territoryId);

                if (!had && has) {

                    result.gained.push(key);

                } else if (had && !has) {

                    result.lost.push(key);

                } else if (had && has) {

                    result.unchanged.push(key);

                }

                return;

            }

            if (!a && b) {

                result.gained.push(key);

                return;

            }

            if (a && !b) {

                result.lost.push(key);

                return;

            }

            const claimsA = array(a.claims)

                .slice()

                .sort()

                .join("|");

            const claimsB = array(b.claims)

                .slice()

                .sort()

                .join("|");

            if (

                a.terrainId !== b.terrainId ||

                a.elevation !== b.elevation ||

                claimsA !== claimsB

            ) {

                result.changed.push(key);

            } else {

                result.unchanged.push(key);

            }

        });

        return result;

    }

    /* =====================================================
       22 — TERRITORIAL DEVELOPMENT
       ===================================================== */

    function territorialDevelopment(map, territoryId) {

        const snapshots = array(map.snapshots)

            .slice()

            .sort((a, b) =>

                number(a.date) - number(b.date)

            );

        const area = hexArea(map.scale);

        let previous = null;

        return snapshots.map(snapshot => {

            const tiles = Object.values(

                object(snapshot.content?.tiles)

            );

            const count = tiles.filter(tile =>

                array(tile.claims)

                    .includes(territoryId)

            ).length;

            const comparison = previous

                ? compareSnapshots(

                    previous,

                    snapshot,

                    territoryId

                )

                : null;

            previous = snapshot;

            return {

                snapshotId: snapshot.id,

                name: snapshot.name,

                date: snapshot.date,

                tileCount: count,

                area: count * area,

                gainedArea:

                    (comparison?.gained.length || 0) *

                    area,

                lostArea:

                    (comparison?.lost.length || 0) *

                    area

            };

        });

    }

    /* =====================================================
       23 — REGISTER DATABASE EXTENSION
       ===================================================== */

    A.data.registerExtension(

        MODULE,

        {

            create: createStudio

        }

    );

    A.data.registerNormalizer(

        "atlas-studio-v31",

        database => {

            database.modules ||= {};

            database.modules[MODULE] =

                normalizeStudio(

                    database.modules[MODULE]

                );

            integrateAtlas(database);

        }

    );

    A.data.registerValidator(

        "atlas-studio-v31",

        database => {

            validateStudio(

                database.modules[MODULE]

            );

        }

    );

    /* =====================================================
       24 — BACKUP COMPATIBILITY
       ===================================================== */

    if (typeof A.data.backupFilename === "function") {

        const previousBackupFilename =

            A.data.backupFilename;

        A.data.backupFilename = function(...args) {

            const filename =

                previousBackupFilename.apply(

                    this,

                    args

                );

            return typeof filename === "string"

                ? filename.replace(

                    /v?3[._-]0(?:[._-]0)?/i,

                    "V3.1"

                )

                : filename;

        };

    }

    /* =====================================================
       25 — PUBLIC DATA API
       ===================================================== */

    A.atlasStudioData = {

        version: "3.1.0",

        config: clone(STUDIO_CONFIG),

        create: createStudio,

        createRecord,

        createSettings,

        createMetadata,

        normalize: normalizeStudio,

        normalizeSettings,

        normalizeMetadata,

        normalizeRecord,

        validate: validateStudio,

        hexArea,

        hexSideLength,

        hexDistance,

        straightDistance,

        regionStatistics,

        compareSnapshots,

        territorialDevelopment

    };

})();

/* =========================================================
   END — AETHER V3.1 CARTOGRAPHIC STUDIO DATA
   ========================================================= */
