
/* =========================================================
   AETHER — V2.2
   EDITORIAL ARCHIVE & ARTICLE COMPOSER
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether;

    const $ = (s, root = document) => root.querySelector(s);
    const $$ = (s, root = document) => [...root.querySelectorAll(s)];

    const esc = value => String(value ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]
    );

    const clone = value => structuredClone(value);
    const uid = () => crypto.randomUUID();
    const now = () => new Date().toISOString();

    const actions = new Map();
    const forms = new Map();
    const pages = new Map();
    const menuActions = new Map();
    const startupHooks = new Map();
    const subscribers = new Set();
    const customBlocks = new Map();

    const state = {
        database: null,
        page: "menu",
        categoryId: null,
        articleId: null,
        draft: null,
        editing: false,
        dirty: false,
        revision: 0,
        saveTimer: null,
        saveQueue: Promise.resolve(),
        search: "",
        collectionSearch: "",
        sort: "original",
        descendants: false,
        expandedArticles: new Set(),
        expandedFolders: new Set(),
        history: [],
        imageCallback: null,
        selection: null,
        activeEditor: null,
        mention: null,
        initialized: false
    };

    let menuRoot;
    let pageRoot;
    let dialog;
    let notifications;

    /* =====================================================
       01 — CONSTANTS
       ===================================================== */

    const FONTS = {
        editorial: '"Cormorant Garamond", Georgia, serif',
        modern: '"Jost", Arial, sans-serif',
        classical: '"Libre Baskerville", Georgia, serif',
        monumental: '"Cinzel", Georgia, serif',
        historical: '"IM Fell English", Georgia, serif',
        handwritten: '"Great Vibes", cursive',
        monospace: '"JetBrains Mono", monospace'
    };

    const FONT_NAMES = {
        editorial: "Cormorant",
        modern: "Jost",
        classical: "Baskerville",
        monumental: "Cinzel",
        historical: "IM Fell English",
        handwritten: "Great Vibes",
        monospace: "JetBrains Mono"
    };

    const BLOCK_GROUPS = {
        Writing: {
            heading: "Heading",
            subheading: "Subheading",
            text: "Rich text",
            quote: "Quotation",
            bullet: "Bullet list",
            numbered: "Numbered list"
        },
        Structure: {
            information: "Information row",
            informationGrid: "Information grid",
            columns2: "Two columns",
            columns3: "Three columns",
            table: "Table",
            divider: "Divider",
            collapse: "Collapsible section",
            spacer: "Spacer"
        },
        Visuals: {
            image: "Image",
            gallery: "Gallery",
            banner: "Banner",
            frame: "Decorative frame",
            callout: "Callout"
        },
        Connections: {
            reference: "Article reference",
            preview: "Article preview",
            related: "Related articles",
            subarticles: "Subarticle list"
        }
    };

    const BLOCK_LABELS = Object.assign(
        {},
        ...Object.values(BLOCK_GROUPS)
    );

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

    /* =====================================================
       02 — SHARED UI
       ===================================================== */

    const ICONS = {
        arrow: '<path d="M5 19 19 5M5 5h14v14"/>',
        back: '<path d="m12 5-7 7 7 7M5 12h14"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        close: '<path d="m6 6 12 12M18 6 6 18"/>',
        search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
        chevron: '<path d="m9 5 7 7-7 7"/>',
        more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
        up: '<path d="m6 15 6-6 6 6"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        check: '<path d="m5 12 4 4L19 6"/>',
        edit: '<path d="m4 16 12-12 4 4L8 20H4z"/>',
        trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
        folder: '<path d="M3 6h7l2 3h9v11H3z"/>',
        file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5"/>',
        link: '<path d="m10 13 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M13 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"/>',
        image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 3-3 5 5"/>',
        copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V4H4v12h4"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
        book: '<path d="M12 5v15M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z"/>'
    };

    function icon(name, size = 18) {
        return `<svg width="${size}" height="${size}"
            viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.5"
            stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true">${ICONS[name] || ""}</svg>`;
    }

    function button(label, action, id = "", css = "archive-button") {
        return `<button type="button" class="${esc(css)}"
            data-action="${esc(action)}"
            data-id="${esc(id)}">${esc(label)}</button>`;
    }

    function iconButton(symbol, action, id = "", label = "", css = "") {
        return `<button type="button"
            class="archive-icon-button ${esc(css)}"
            data-action="${esc(action)}"
            data-id="${esc(id)}"
            aria-label="${esc(label || symbol)}"
            title="${esc(label || symbol)}">
            ${icon(symbol, 17)}
        </button>`;
    }

    function empty(title, description = "") {
        return `<div class="archive-empty">
            <div class="archive-empty-symbol">◇</div>
            <h3>${esc(title)}</h3>
            <p>${esc(description)}</p>
        </div>`;
    }

    function dateLabel(value) {
        const date = new Date(value);
        return Number.isFinite(date.getTime())
            ? date.toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
                year: "numeric"
            })
            : "";
    }

    function field(label, name, value = "", type = "text", extra = "") {
        return `<label class="ae-form-field">
            <span>${esc(label)}</span>
            <input class="archive-field"
                type="${esc(type)}"
                name="${esc(name)}"
                value="${esc(value)}" ${extra}>
        </label>`;
    }

    function select(label, name, options, value) {
        return `<label class="ae-form-field">
            <span>${esc(label)}</span>
            <select class="archive-field" name="${esc(name)}">
                ${options.map(([v, l]) => `
                    <option value="${esc(v)}"
                        ${String(v) === String(value) ? "selected" : ""}>
                        ${esc(l)}
                    </option>
                `).join("")}
            </select>
        </label>`;
    }

    function checkbox(label, name, checked) {
        return `<label class="ae-checkbox">
            <input type="checkbox" name="${esc(name)}"
                ${checked ? "checked" : ""}>
            <span>${esc(label)}</span>
        </label>`;
    }

    function hidden(name, value) {
        return `<input type="hidden"
            name="${esc(name)}" value="${esc(value)}">`;
    }

    function fontSelect(name, value, inherit = false) {
        return select("Typeface", name, [
            ...(inherit ? [["", "Inherit"]] : []),
            ...Object.entries(FONT_NAMES)
        ], value);
    }

    function notify(title, message = "", error = false) {
        const node = document.createElement("div");
        node.className = "aether-notification" +
            (error ? " is-error" : "");

        node.innerHTML = `
            <div class="notification-symbol"></div>
            <div class="notification-content">
                <h3 class="notification-title">${esc(title)}</h3>
                <p class="notification-message">${esc(message)}</p>
            </div>`;

        notifications.append(node);

        while (notifications.children.length > 3) {
            notifications.firstElementChild.remove();
        }

        setTimeout(() => {
            node.classList.add("is-leaving");
            setTimeout(() => node.remove(), 450);
        }, error ? 6500 : 3000);
    }

    function report(error) {
        console.error(error);
        notify("Something went wrong.",
            error?.message || String(error), true);
    }

    function openDialog({
        title,
        kicker = "",
        body = "",
        tools = "",
        footer = "",
        css = ""
    }) {
        dialog.className = `archive-dialog ${css}`;

        dialog.innerHTML = `
            <div class="archive-dialog-inner">
                <header class="archive-dialog-header">
                    <div class="archive-dialog-title-row">
                        <span class="archive-eyebrow">${esc(kicker)}</span>
                        ${iconButton("close", "dialog-close", "", "Close")}
                    </div>
                    <h2>${esc(title)}</h2>
                    ${tools}
                </header>
                <div class="archive-dialog-body">${body}</div>
                ${footer ? `
                    <footer class="archive-dialog-footer">
                        ${footer}
                    </footer>` : ""}
            </div>`;

        if (!dialog.open) dialog.showModal();
    }

    function closeDialog() {
        if (dialog.open) dialog.close();
    }

    function formDialog({
        title,
        kicker = "",
        form,
        body,
        submit = "Save",
        css = ""
    }) {
        openDialog({
            title,
            kicker,
            css,
            body: `<form id="archive-active-form"
                data-form="${esc(form)}">${body}</form>`,
            footer: `
                ${button("Cancel", "dialog-close")}
                <button type="submit"
                    form="archive-active-form"
                    class="archive-button is-primary">
                    ${esc(submit)}
                </button>`
        });
    }

    function confirmDialog(title, message, action, id) {
        openDialog({
            title,
            kicker: "Confirmation",
            body: `<p>${esc(message)}</p>`,
            footer: button("Cancel", "dialog-close") +
                button("Delete", action, id,
                    "archive-button is-danger")
        });
    }

    /* =====================================================
       03 — DATABASE & PERSISTENCE

       V2.2 data.js supplies asynchronous IndexedDB storage.
       ===================================================== */

    function getDatabase() {
        if (!state.database) throw new Error("Archive not initialized.");
        return clone(state.database);
    }

    function getModule(name) {
        return clone(state.database.modules[name]);
    }

    function archive() {
        return state.database.modules.archive;
    }

    function emit(name) {
        subscribers.forEach(listener => {
            try { listener(name); }
            catch (error) { console.error(error); }
        });
    }

    function updateDatabase(updater, moduleName = null) {
        const operation = state.saveQueue.catch(() => {}).then(async () => {
            const candidate = getDatabase();
            const result = updater(candidate);

            if (result?.then) {
                throw new Error("Database mutations must be synchronous.");
            }

            if (result === false) return false;

            const saved = await A.storage.save(candidate);
            state.database = saved || candidate;
            emit(moduleName);

            return true;
        });

        state.saveQueue = operation;
        return operation;
    }

    function updateModule(name, updater) {
        return updateDatabase(db => {
            if (!db.modules[name]) {
                throw new Error("Unknown module: " + name);
            }
            return updater(db.modules[name]);
        }, name);
    }

    async function mutate(updater) {
        return updateModule("archive", updater);
    }

    async function replaceDatabase(database) {
        await state.saveQueue.catch(() => {});
        const prepared = A.data.prepare(database);

        if (state.database) {
            await A.storage.createRecovery(state.database);
        }

        state.database = await A.storage.save(prepared) || prepared;
        emit(null);
    }

    function getCategory(id) {
        return archive().categories.find(c => c.id === id);
    }

    function getArticle(id) {
        return archive().articles.find(a => a.id === id);
    }

    function categoryPath(id) {
        const path = [];
        const visited = new Set();

        while (id && !visited.has(id)) {
            visited.add(id);
            const category = getCategory(id);
            if (!category) break;
            path.unshift(category);
            id = category.parentId;
        }

        return path;
    }

    function categoryDescendants(id) {
        const result = new Set([id]);
        let changed = true;

        while (changed) {
            changed = false;
            archive().categories.forEach(category => {
                if (result.has(category.parentId) &&
                    !result.has(category.id)) {
                    result.add(category.id);
                    changed = true;
                }
            });
        }

        return result;
    }

    function articleDescendants(id) {
        const result = new Set([id]);
        let changed = true;

        while (changed) {
            changed = false;

            archive().articles.forEach(article => {
                if (result.has(article.parentArticleId) &&
                    !result.has(article.id)) {
                    result.add(article.id);
                    changed = true;
                }
            });
        }

        return result;
    }

    function appearance(article) {
        return {
            ...DEFAULT_APPEARANCE,
            ...(article.appearance || {})
        };
    }

    function markDirty() {
        if (!state.draft) return;

        state.dirty = true;
        state.revision++;
        saveStatus("Saving…");

        clearTimeout(state.saveTimer);

        state.saveTimer = setTimeout(() => {
            flushDraft().catch(report);
        }, 650);
    }

    function saveStatus(message) {
        const target = $("#article-save-status");
        if (target) target.textContent = message;
    }

    async function flushDraft() {
        clearTimeout(state.saveTimer);

        if (!state.draft || !state.dirty) {
            await state.saveQueue;
            return;
        }

        const draft = clone(state.draft);
        const revision = state.revision;

        draft.name = draft.name.trim();

        if (!draft.name) {
            saveStatus("Name required");
            throw new Error("The article requires a name.");
        }

        draft.updatedAt = now();

        try {
            await mutate(data => {
                const index = data.articles.findIndex(a => a.id === draft.id);

                if (index < 0) throw new Error("Article no longer exists.");

                data.articles[index] = draft;
            });

            if (state.draft?.id === draft.id &&
                state.revision === revision) {

                state.dirty = false;
                state.draft.updatedAt = draft.updatedAt;
                saveStatus("All changes saved");
            }

        } catch (error) {
            saveStatus("Not saved");
            throw error;
        }
    }

    /* =====================================================
       04 — SAFE CONTENT & STYLE RENDERING
       ===================================================== */

    function safeColor(value, fallback = "") {
        return /^#[0-9a-f]{6}$/i.test(value || "")
            ? value : fallback;
    }

    function number(value, min, max, fallback) {
        const n = Number(value);
        return Number.isFinite(n)
            ? Math.min(max, Math.max(min, n))
            : fallback;
    }

    function safeImage(value) {
        return /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=\s]+$/i
            .test(value || "") ? value : "";
    }

    function cleanHTML(html) {
        const template = document.createElement("template");
        template.innerHTML = String(html || "");

        const allowed = new Set([
            "B", "STRONG", "I", "EM", "U", "S", "STRIKE",
            "SPAN", "P", "DIV", "BR", "UL", "OL", "LI",
            "SUB", "SUP", "FONT"
        ]);

        function clean(node) {
            for (const child of [...node.childNodes]) {
                if (child.nodeType === Node.COMMENT_NODE) {
                    child.remove();
                    continue;
                }

                if (child.nodeType !== Node.ELEMENT_NODE) continue;

                if (["SCRIPT", "STYLE", "IFRAME", "OBJECT",
                     "SVG", "IMG", "LINK", "META"].includes(child.tagName)) {
                    child.remove();
                    continue;
                }

                clean(child);

                if (!allowed.has(child.tagName)) {
                    child.replaceWith(...child.childNodes);
                    continue;
                }

                const style = child.style;
                const accepted = {};

                for (const property of [
                    "color", "background-color", "font-family",
                    "font-size", "font-weight", "font-style",
                    "text-decoration", "text-align",
                    "letter-spacing", "text-shadow",
                    "font-variant", "text-transform"
                ]) {
                    const value = style.getPropertyValue(property);

                    if (value && !/url|expression|var\(/i.test(value)) {
                        accepted[property] = value;
                    }
                }

                const ref = child.getAttribute("data-ref");
                const mode = child.getAttribute("data-ref-mode");

                const oldColor = child.getAttribute("color");
                const oldFace = child.getAttribute("face");

                [...child.attributes].forEach(attr => {
                    child.removeAttribute(attr.name);
                });

                Object.entries(accepted).forEach(([key, value]) => {
                    child.style.setProperty(key, value);
                });

                if (oldColor) child.style.color = oldColor;
                if (oldFace) child.style.fontFamily = oldFace;

                if (ref && /^[a-zA-Z0-9_-]+$/.test(ref)) {
                    child.dataset.ref = ref;
                    child.dataset.refMode =
                        mode === "direct" ? "direct" : "preview";
                    child.className = "ae-mention";
                    child.contentEditable = "false";
                }
            }
        }

        clean(template.content);
        return template.innerHTML;
    }

    function plainHTML(text) {
        return esc(text || "").replace(/\n/g, "<br>");
    }

    function richValue(block, key = "text") {
        return block.rich?.[key] !== undefined
            ? cleanHTML(block.rich[key])
            : plainHTML(block[key]);
    }

    function resolveReferences(html) {
        const template = document.createElement("template");
        template.innerHTML = cleanHTML(html);

        template.content.querySelectorAll("[data-ref]").forEach(node => {
            const article = getArticle(node.dataset.ref);

            if (!article) {
                node.classList.add("is-unresolved");
                node.title = "Referenced article no longer exists";
                return;
            }

            node.textContent = article.name;
            node.dataset.action = "mention-open";
            node.dataset.id = article.id;
            node.setAttribute("role", "link");
            node.tabIndex = 0;
        });

        return template.innerHTML;
    }

    function styleString(style = {}) {
        const s = { ...DEFAULT_STYLE, ...style };
        const result = [];

        if (FONTS[s.font]) result.push(`font-family:${FONTS[s.font]}`);
        if (s.size) result.push(`font-size:${number(s.size, 10, 100, 16)}px`);
        if (s.weight) result.push(`font-weight:${number(s.weight, 100, 900, 400)}`);
        if (safeColor(s.color)) result.push(`color:${s.color}`);
        if (safeColor(s.highlight)) result.push(`background-color:${s.highlight}`);

        if (["left", "center", "right", "justify"].includes(s.align)) {
            result.push(`text-align:${s.align}`);
        }

        if (s.italic) result.push("font-style:italic");

        const decoration = [
            s.underline ? "underline" : "",
            s.strike ? "line-through" : ""
        ].filter(Boolean).join(" ");

        if (decoration) result.push(`text-decoration:${decoration}`);

        if (s.shadow) {
            result.push(`text-shadow:0 2px ${number(s.shadowBlur, 0, 40, 8)}px ${safeColor(s.shadowColor, "#000000")}`);
        }

        if (s.uppercase) result.push("text-transform:uppercase");
        if (s.smallCaps) result.push("font-variant:small-caps");

        result.push(`letter-spacing:${number(s.letterSpacing, -2, 12, 0)}px`);
        result.push(`line-height:${number(s.lineHeight, 1, 3, 1.65)}`);
        result.push(`padding:${number(s.padding, 0, 40, 0)}px`);
        result.push(`margin-block:${number(s.margin, 0, 60, 10)}px`);

        if (s.border) result.push("border:1px solid var(--ae-accent)");

        return result.join(";");
    }

    /* =====================================================
       05 — MAIN MENU & OCEAN ARTWORK
       ===================================================== */

    function artwork() {
        return `<svg xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 800 1100"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true">

            <defs>
                <linearGradient id="sea-base" x2="1" y2="1">
                    <stop stop-color="#0b111b"/>
                    <stop offset=".45" stop-color="#214a57"/>
                    <stop offset="1" stop-color="#0d1925"/>
                </linearGradient>

                <linearGradient id="sea-deep" x2=".8" y2="1">
                    <stop stop-color="#7baaab"/>
                    <stop offset=".28" stop-color="#326c79"/>
                    <stop offset=".7" stop-color="#17364d"/>
                    <stop offset="1" stop-color="#101b2b"/>
                </linearGradient>

                <linearGradient id="sea-light" x2="1" y2="1">
                    <stop stop-color="#d5e4d6"/>
                    <stop offset=".3" stop-color="#8abdbd"/>
                    <stop offset=".7" stop-color="#27606c"/>
                    <stop offset="1" stop-color="#132c40"/>
                </linearGradient>

                <linearGradient id="sea-gold">
                    <stop stop-color="#8b603c"/>
                    <stop offset=".35" stop-color="#f0d5a6"/>
                    <stop offset=".65" stop-color="#c68d5d"/>
                    <stop offset="1" stop-color="#79543d"/>
                </linearGradient>

                <radialGradient id="sea-glow">
                    <stop stop-color="#b4d6cc" stop-opacity=".28"/>
                    <stop offset="1" stop-color="#27606c" stop-opacity="0"/>
                </radialGradient>

                <filter id="sea-grain">
                    <feTurbulence type="fractalNoise"
                        baseFrequency=".65" numOctaves="3"
                        stitchTiles="stitch"/>
                    <feColorMatrix type="saturate" values="0"/>
                </filter>

                <filter id="sea-shadow" x="-20%" y="-20%"
                    width="140%" height="140%">
                    <feDropShadow dx="0" dy="7"
                        stdDeviation="8"
                        flood-color="#040b12"
                        flood-opacity=".6"/>
                </filter>
            </defs>

            <rect width="800" height="1100" fill="url(#sea-base)"/>

            <ellipse class="art-mist"
                cx="560" cy="250" rx="440" ry="380"
                fill="url(#sea-glow)"/>

            <g fill="none" stroke="#7baaab" opacity=".18">
                ${Array.from({length: 5}, (_, i) =>
                    `<path d="M-90 ${170+i*15}
                    C200 ${10+i*15} 390 ${360+i*15} 880 ${70+i*15}"/>`
                ).join("")}
                ${Array.from({length: 3}, (_, i) =>
                    `<path d="M-80 ${870+i*15}
                    C250 ${650+i*15} 470 ${1100+i*15} 900 ${760+i*15}"/>`
                ).join("")}
            </g>

            <g class="art-wave-slow" filter="url(#sea-shadow)">
                <path d="M-80 470 C100 540 240 380 360 270
                    C480 160 650 90 720 180
                    C775 255 695 330 630 290
                    C580 260 602 200 646 218
                    C605 140 485 220 445 330
                    C385 495 165 650-80 540Z"
                    fill="url(#sea-deep)"
                    stroke="url(#sea-gold)" stroke-width="2.5"/>

                <path d="M-70 490 C180 570 320 330 440 240
                    C540 155 655 130 697 190
                    C738 246 683 294 643 267
                    C618 250 627 226 649 231
                    C610 186 515 235 475 320
                    C390 500 130 620-70 525Z"
                    fill="url(#sea-light)"
                    stroke="#b8c9b4" stroke-width="1.4"/>

                <path d="M30 526 C260 495 300 350 460 252
                    C550 197 611 182 663 209
                    C565 174 493 300 443 372
                    C330 534 174 567 30 526Z"
                    fill="#18384c" stroke="url(#sea-gold)"/>
            </g>

            <g class="art-wave" filter="url(#sea-shadow)">
                <path d="M-100 680 C60 580 145 610 260 680
                    C380 755 480 635 540 520
                    C605 395 725 360 795 445
                    C855 525 790 625 724 593
                    C665 565 685 500 725 516
                    C681 454 623 535 600 615
                    C555 800 380 880 220 810
                    C85 750 10 780-100 865Z"
                    fill="url(#sea-deep)"
                    stroke="url(#sea-gold)" stroke-width="3"/>

                <path d="M-80 712 C70 628 170 675 275 725
                    C420 795 520 650 565 535
                    C620 410 750 400 780 470
                    C790 530 770 578 731 560
                    C706 550 712 527 733 530
                    C695 485 650 535 624 623
                    C550 850 390 837 250 778
                    C110 715 30 770-80 810Z"
                    fill="url(#sea-light)"
                    stroke="#d6c69f" stroke-width="1.6"/>

                <path d="M-40 745 C180 710 285 855 445 788
                    C595 720 617 550 682 490"
                    fill="none" stroke="#d2b389" stroke-width="2"/>
            </g>

            <g class="art-wave-slow" filter="url(#sea-shadow)">
                <path d="M-60 1100 C10 920 130 840 230 895
                    C310 940 270 1020 210 1005
                    C160 992 170 960 205 948
                    C160 910 105 960 110 1015
                    C124 1080 250 1060 360 980
                    C480 890 620 850 860 960 L860 1150Z"
                    fill="url(#sea-deep)"
                    stroke="url(#sea-gold)" stroke-width="3"/>

                <path d="M-30 1100 C30 950 130 875 215 910
                    C275 935 250 995 210 958
                    C190 974 195 955 210 958
                    C145 920 100 1000 145 1040
                    C245 1110 400 935 560 935
                    C690 930 760 985 850 1020 L850 1150Z"
                    fill="url(#sea-light)" stroke="#b9b997"/>
            </g>

            <g class="art-current" fill="none"
                stroke="#e6bd8b" opacity=".55">
                <path d="M-20 410C220 490 400 110 700 150"/>
                <path d="M0 650C220 520 390 880 590 550"/>
                <path d="M0 970C180 760 350 1100 800 880"/>
            </g>

            ${Array.from({length: 45}, (_, i) =>
                `<circle class="art-particle"
                    cx="${(i*173+39)%800}"
                    cy="${(i*251+77)%1100}"
                    r="${.6+(i%5)*.35}"
                    fill="${i%3 ? "#9cc8c8" : "#e6bd8b"}"
                    style="animation-delay:-${i%9}s"/>`
            ).join("")}

            <rect width="800" height="1100"
                filter="url(#sea-grain)" opacity=".065"
                style="mix-blend-mode:soft-light"/>
        </svg>`;
    }

    function renderMenu() {
        menuRoot.innerHTML = `
            <div class="main-menu">
                <header class="menu-header">
                    <div class="brand">
                        <p class="brand-kicker">${esc(A.config.subtitle)}</p>
                        <h1 class="brand-title">${esc(A.config.name)}.</h1>
                    </div>
                    <div class="header-edition">
                        <span class="edition-number">${esc(A.config.edition)}</span>
                        <span class="edition-label">Worldbuilding</span>
                    </div>
                </header>

                <div class="menu-composition">
                    <div class="menu-artwork">${artwork()}</div>

                    ${A.menu.map(item => `
                        <button type="button"
                            class="menu-panel ${esc(item.className)}"
                            data-action="menu-select"
                            data-id="${esc(item.id)}"
                            aria-disabled="${!menuActions.has(item.id)}">

                            <div class="panel-top">
                                <span class="panel-index">${esc(item.index)}</span>
                                <span class="panel-category">${esc(item.category)}</span>
                            </div>

                            ${item.id === "archive" ? `
                                <div class="hero-seal">
                                    <svg viewBox="0 0 80 80"
                                        fill="none" stroke="currentColor">
                                        <circle cx="40" cy="40" r="34"/>
                                        <circle cx="40" cy="40" r="28" opacity=".5"/>
                                        <path d="M40 12 68 40 40 68 12 40Z"/>
                                        <path d="M40 23 57 40 40 57 23 40Z"/>
                                        <circle cx="40" cy="40" r="6"/>
                                    </svg>
                                </div>` : ""}

                            <div class="panel-bottom">
                                <h2 class="panel-title">
                                    ${esc(item.title)}
                                    ${item.italicTitle
                                        ? `<em>${esc(item.italicTitle)}</em>`
                                        : ""}
                                </h2>
                                <p class="panel-description">
                                    ${esc(item.description)}
                                </p>
                            </div>

                            <span class="panel-arrow">
                                ${icon("arrow", item.id === "archive" ? 25 : 15)}
                            </span>
                        </button>
                    `).join("")}
                </div>

                <footer class="menu-footer">
                    <span class="footer-phrase">${esc(A.config.footer)}</span>
                    <span class="footer-ornament">
                        <span class="footer-diamond"></span>
                    </span>
                    <span class="footer-version">V2.2</span>
                </footer>
            </div>`;
    }

    async function showMenu() {
        await flushDraft();
        closeDialog();

        state.page = "menu";
        state.draft = null;
        state.articleId = null;
        state.history = [];

        pageRoot.hidden = true;
        pageRoot.innerHTML = "";
        menuRoot.hidden = false;

        renderMenu();
    }

    function showPage(name) {
        const renderer = pages.get(name);
        if (!renderer) throw new Error("Unknown page: " + name);

        state.page = name;
        menuRoot.hidden = true;
        pageRoot.hidden = false;
        renderer();
    }

    /* =====================================================
       06 — IMPORT & EXPORT
       ===================================================== */

    function downloadJSON(json, filename) {
        const url = URL.createObjectURL(
            new Blob([json], {type: "application/json"})
        );

        const link = document.createElement("a");
        link.href = url;
        link.download = filename;

        document.body.append(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 30000);
    }

    async function exportWorld() {
        await flushDraft();

        const database = getDatabase();

        downloadJSON(
            A.data.serialize(database),
            A.data.backupFilename(database)
        );

        notify("Preserved.", "Your world backup is ready.");
    }

    async function importWorld() {
        await flushDraft();

        const input = $("#backup-input");
        input.value = "";
        input.click();
    }

    async function handleImport(file) {
        if (!file) return;

        const database = A.data.deserialize(await file.text());

        if (!confirm(
            "Replace the current world with this backup? " +
            "The existing world will be retained as a recovery copy."
        )) return;

        await flushDraft();
        await replaceDatabase(database);

        state.draft = null;
        state.dirty = false;
        state.articleId = null;
        state.categoryId = null;
        state.search = "";
        state.history = [];

        await showMenu();

        notify("Restored.", "Your world has been imported.");
    }

    /* =====================================================
       07 — MAIN ARCHIVE
       ===================================================== */

    function archiveOrnament() {
        return `<svg class="archive-ornament"
            viewBox="0 0 300 160" fill="none">
            <path d="M-10 135 C80 150 120 10 205 35
                C260 50 240 105 205 90
                C175 75 200 55 212 65
                C175 25 140 105 110 125
                C70 155 20 150-10 135Z"
                fill="#27606c" stroke="#c68d5d" stroke-width="1.5"/>
            <path d="M10 140 C95 125 125 35 200 48
                C230 55 230 85 210 80
                C180 65 165 90 180 95
                C130 140 55 150 10 140Z"
                fill="#7baaab" stroke="#e6bd8b"/>
            <path d="M70 145 C120 140 140 60 215 55"
                stroke="#e6bd8b"/>
        </svg>`;
    }

    function renderArchive() {
        pageRoot.innerHTML = `
            <section class="archive-page">
                <div class="archive-container">
                    <div class="archive-topbar">
                        ${button("← Aether", "home", "", "archive-back")}
                        <span class="archive-eyebrow">01 / The Compendium</span>
                    </div>

                    <header class="archive-heading">
                        ${archiveOrnament()}
                        <h1>The Archive.</h1>
                        <p>A record of your world</p>
                    </header>

                    <div class="archive-toolbar">
                        <label class="archive-search">
                            ${icon("search")}
                            <input type="search"
                                id="archive-search"
                                value="${esc(state.search)}"
                                placeholder="Find a category...">
                        </label>

                        <button class="archive-add-main"
                            data-action="category-create"
                            aria-label="Create category">
                            ${icon("plus", 24)}
                        </button>
                    </div>

                    <div id="archive-category-list"
                        class="archive-list"></div>

                    <footer class="archive-footer">
                        THE FRAGMENTS OF AN UNWRITTEN WORLD
                    </footer>
                </div>
            </section>`;

        renderCategoryList();
    }

    function renderCategoryList() {
        const target = $("#archive-category-list");
        if (!target) return;

        const data = archive();
        const expanded = new Set(data.preferences.expanded || []);
        const query = state.search.trim().toLowerCase();

        let visible = null;

        if (query) {
            visible = new Set();

            data.categories.filter(c =>
                c.name.toLowerCase().includes(query)
            ).forEach(c => {
                categoryPath(c.id).forEach(p => visible.add(p.id));
                categoryDescendants(c.id).forEach(id => visible.add(id));
            });
        }

        function node(category, depth = 0, index = 0) {
            if (visible && !visible.has(category.id)) return "";

            const children = data.categories.filter(c =>
                c.parentId === category.id
            );

            const count = data.articles.filter(a =>
                a.categoryId === category.id
            ).length;

            const open = Boolean(query) || expanded.has(category.id);

            return `<div class="archive-category ${depth === 0 ? "is-root" : ""}">
                <div class="archive-category-row">
                    ${depth === 0 ? `
                        <span class="archive-category-number">
                            ${String(index+1).padStart(2, "0")}
                        </span>` : ""}

                    ${button(category.name, "category-open",
                        category.id, "archive-category-name")}

                    ${count ? `<span class="archive-category-count">${count}</span>` : ""}

                    <div class="archive-category-actions">
                        ${iconButton("plus", "category-create",
                            category.id, "Add subcategory")}
                        ${iconButton("more", "category-options",
                            category.id, "Category options")}

                        ${children.length
                            ? iconButton("chevron", "category-toggle",
                                category.id, "Expand",
                                "archive-chevron" + (open ? " is-open" : ""))
                            : iconButton("arrow", "category-open",
                                category.id, "Open articles")}
                    </div>
                </div>

                ${children.length && open ? `
                    <div class="archive-children">
                        ${children.map(c => node(c, depth+1)).join("")}
                    </div>` : ""}
            </div>`;
        }

        target.innerHTML = data.categories
            .filter(c => !c.parentId)
            .map((c, i) => node(c, 0, i))
            .join("") || empty(
                query ? "No categories found." : "An unwritten world.",
                query ? "Try another name." : "Create your first category."
            );
    }

    function categoryOptionsHTML(selected, exclude = new Set(), root = false) {
        return [
            ...(root ? [["", "Main category"]] : []),
            ...archive().categories
                .filter(c => !exclude.has(c.id))
                .map(c => [
                    c.id,
                    categoryPath(c.id).map(p => p.name).join(" / ")
                ])
        ];
    }

    function categoryCreate(parentId = "") {
        formDialog({
            title: parentId ? "New subcategory." : "New category.",
            kicker: getCategory(parentId)?.name || "The Archive",
            form: "category-create",
            body: hidden("parentId", parentId) +
                field("Category name", "name", "", "text", "required"),
            submit: "Create"
        });
    }

    function categoryOptions(id) {
        const c = getCategory(id);
        if (!c) return;

        openDialog({
            title: c.name,
            kicker: "Category management",
            body: `<div class="archive-action-list">
                ${button("Rename category", "category-rename", id)}
                ${button("Add subcategory", "category-create", id)}
                ${button("Move to another category", "category-move", id)}
                ${button("Move up", "category-up", id)}
                ${button("Move down", "category-down", id)}
                ${button("Delete category", "category-delete-confirm",
                    id, "archive-button is-danger")}
            </div>`
        });
    }

    async function reorderCategory(id, direction) {
        await mutate(data => {
            const c = data.categories.find(c => c.id === id);
            if (!c) return;

            const siblings = data.categories.filter(x =>
                x.parentId === c.parentId
            );

            const index = siblings.findIndex(x => x.id === id);
            const other = siblings[index + direction];
            if (!other) return;

            const a = data.categories.indexOf(c);
            const b = data.categories.indexOf(other);

            [data.categories[a], data.categories[b]] =
                [data.categories[b], data.categories[a]];
        });

        closeDialog();
        renderCategoryList();
    }

    /* =====================================================
       08 — COMPACT ARTICLE COLLECTION
       ===================================================== */

    function openCollection(id, preserve = false) {
        const category = getCategory(id);
        if (!category) return;

        state.categoryId = id;

        if (!preserve) {
            state.collectionSearch = "";
            state.descendants = false;
            state.sort = "original";
        }

        openDialog({
            title: category.name,
            kicker: categoryPath(id).map(c => c.name).join(" / "),
            css: "ae-collection-dialog",

            tools: `<div class="ae-collection-controls">
                <div class="ae-collection-search-row">
                    <label class="archive-search">
                        ${icon("search", 16)}
                        <input id="collection-search"
                            type="search"
                            placeholder="Find article..."
                            value="${esc(state.collectionSearch)}">
                    </label>

                    <select id="collection-sort" class="archive-select">
                        ${[
                            ["original", "Original order"],
                            ["alphabetical", "A–Z"],
                            ["reverse", "Z–A"],
                            ["created", "Recently added"],
                            ["edited", "Recently edited"],
                            ["manual", "Manual order"]
                        ].map(([v,l]) => `
                            <option value="${v}"
                                ${state.sort === v ? "selected" : ""}>
                                ${l}
                            </option>`).join("")}
                    </select>
                </div>

                <label class="ae-checkbox">
                    <input type="checkbox"
                        id="collection-descendants"
                        ${state.descendants ? "checked" : ""}>
                    Include subcategories
                </label>
            </div>`,

            body: `<div id="collection-articles"
                class="ae-article-tree"></div>`,

            footer: `
                <span id="collection-count" class="ae-count"></span>
                ${button("+ New article", "article-create",
                    id, "archive-button is-primary")}`
        });

        renderCollection();
    }

    function sortedArticles(items) {
        const result = [...items];

        const original = (a, b) =>
            String(a.createdAt).localeCompare(String(b.createdAt));

        switch (state.sort) {
            case "alphabetical":
                return result.sort((a,b) => a.name.localeCompare(b.name));
            case "reverse":
                return result.sort((a,b) => b.name.localeCompare(a.name));
            case "created":
                return result.sort((a,b) => original(b,a));
            case "edited":
                return result.sort((a,b) =>
                    String(b.updatedAt).localeCompare(String(a.updatedAt)));
            case "manual":
                return result.sort((a,b) =>
                    (a.order ?? 0) - (b.order ?? 0) || original(a,b));
            default:
                return result.sort(original);
        }
    }

    function renderCollection() {
        const target = $("#collection-articles");
        if (!target) return;

        const ids = state.descendants
            ? categoryDescendants(state.categoryId)
            : new Set([state.categoryId]);

        const all = archive().articles.filter(a => ids.has(a.categoryId));
        const map = new Map(all.map(a => [a.id, a]));
        const folders = archive().folders || [];
        const query = state.collectionSearch.trim().toLowerCase();

        const visible = new Set();

        if (query) {
            all.filter(a =>
                `${a.name} ${a.subtitle || ""}`.toLowerCase().includes(query)
            ).forEach(a => {
                let current = a;
                const seen = new Set();

                while (current && !seen.has(current.id)) {
                    seen.add(current.id);
                    visible.add(current.id);
                    current = map.get(current.parentArticleId);
                }
            });
        }

        function articleNode(article, depth = 0, index = 0, visited = new Set()) {
            if (visited.has(article.id)) return "";
            if (query && !visible.has(article.id)) return "";

            const nextVisited = new Set(visited);
            nextVisited.add(article.id);

            const childArticles = sortedArticles(all.filter(a =>
                a.parentArticleId === article.id && !a.folderId
            ));

            const childFolders = folders.filter(f =>
                f.parentArticleId === article.id
            );

            const hasChildren = childArticles.length || childFolders.length;
            const open = Boolean(query) || state.expandedArticles.has(article.id);

            return `<div class="ae-tree-node">
                <div class="ae-tree-row">
                    ${hasChildren
                        ? iconButton("chevron", "article-toggle", article.id,
                            "Expand", "archive-chevron" + (open ? " is-open" : ""))
                        : `<span class="ae-tree-marker">${depth ? "·" :
                            String(index+1).padStart(2,"0")}</span>`}

                    ${button(article.name, "article-open", article.id,
                        "ae-tree-name")}

                    <div class="ae-tree-actions">
                        ${iconButton("plus", "article-add-child-menu",
                            article.id, "Add subordinate content")}
                        ${iconButton("more", "collection-article-options",
                            article.id, "Article options")}
                    </div>
                </div>

                ${hasChildren && open ? `
                    <div class="ae-tree-children">
                        ${childFolders.map(f =>
                            folderNode(f, depth+1, nextVisited)
                        ).join("")}
                        ${childArticles.map((a,i) =>
                            articleNode(a, depth+1, i, nextVisited)
                        ).join("")}
                    </div>` : ""}
            </div>`;
        }

        function folderNode(folder, depth, visited) {
            const children = sortedArticles(all.filter(a =>
                a.folderId === folder.id
            ));

            const open = Boolean(query) || state.expandedFolders.has(folder.id);

            if (query && !children.some(a => visible.has(a.id))) return "";

            return `<div class="ae-tree-folder">
                <div class="ae-tree-row">
                    ${iconButton("chevron", "folder-toggle", folder.id,
                        "Expand folder", "archive-chevron" + (open ? " is-open" : ""))}
                    <span class="ae-folder-icon">${icon("folder", 15)}</span>
                    ${button(folder.name, "folder-toggle",
                        folder.id, "ae-tree-name is-folder")}
                    ${iconButton("plus", "folder-add-article", folder.id, "New article")}
                    ${iconButton("more", "folder-options", folder.id, "Folder options")}
                </div>
                ${open ? `<div class="ae-tree-children">
                    ${children.map((a,i) =>
                        articleNode(a, depth+1, i, visited)
                    ).join("")}
                </div>` : ""}
            </div>`;
        }

        const roots = sortedArticles(all.filter(a =>
            !a.parentArticleId || !map.has(a.parentArticleId)
        ));

        target.innerHTML = roots.map((a,i) =>
            articleNode(a, 0, i)
        ).join("") || empty("Nothing written yet.", "Create an article to begin.");

        const count = $("#collection-count");
        if (count) count.textContent = `${all.length} articles`;
    }

    function createArticleDialog(categoryId, parentId = "", folderId = "") {
        formDialog({
            title: parentId ? "New subarticle." : "New article.",
            kicker: getArticle(parentId)?.name || getCategory(categoryId)?.name,
            form: "article-create",
            body:
                hidden("categoryId", categoryId) +
                hidden("parentArticleId", parentId) +
                hidden("folderId", folderId) +
                field("Article name", "name", "", "text", "required"),
            submit: "Create"
        });
    }

    function childMenu(id) {
        const article = getArticle(id);
        if (!article) return;

        openDialog({
            title: article.name,
            kicker: "Add subordinate content",
            body: `<div class="archive-action-list">
                ${button("New subarticle", "article-create-child", id)}
                ${button("New subcategory / folder", "folder-create", id)}
                ${button("Return to collection", "collection-return")}
            </div>`
        });
    }

    function collectionArticleOptions(id) {
        const article = getArticle(id);
        if (!article) return;

        openDialog({
            title: article.name,
            kicker: "Article management",
            body: `<div class="archive-action-list">
                ${button("Open article", "article-open", id)}
                ${button("Rename", "article-rename", id)}
                ${button("Add subordinate content", "article-add-child-menu", id)}
                ${button("Move article", "article-move", id)}
                ${button("Move up", "article-up", id)}
                ${button("Move down", "article-down", id)}
                ${button("Delete article", "article-delete-confirm", id,
                    "archive-button is-danger")}
                ${button("Return to collection", "collection-return")}
            </div>`
        });
    }

    async function reorderArticle(id, direction) {
        await mutate(data => {
            const article = data.articles.find(a => a.id === id);
            if (!article) return;

            const siblings = data.articles.filter(a =>
                a.categoryId === article.categoryId &&
                a.parentArticleId === article.parentArticleId &&
                a.folderId === article.folderId
            ).sort((a,b) => (a.order || 0) - (b.order || 0));

            const index = siblings.findIndex(a => a.id === id);
            const next = index + direction;

            if (next < 0 || next >= siblings.length) return;

            [siblings[index], siblings[next]] =
                [siblings[next], siblings[index]];

            siblings.forEach((a,i) => a.order = i);
        });

        state.sort = "manual";
        openCollection(state.categoryId, true);
    }

    /* =====================================================
       09 — ARTICLE NAVIGATION
       ===================================================== */

    async function openArticle(id, edit = false, recordHistory = true) {
        await flushDraft();

        const article = getArticle(id);
        if (!article) throw new Error("Article not found.");

        if (recordHistory && state.articleId && state.articleId !== id) {
            state.history.push(state.articleId);
        }

        closeDialog();

        state.articleId = id;
        state.categoryId = article.categoryId;
        state.draft = clone(article);
        state.editing = edit;
        state.dirty = false;
        state.selection = null;
        state.activeEditor = null;

        showPage("article");
    }

    async function articleBack() {
        await flushDraft();

        while (state.history.length) {
            const id = state.history.pop();

            if (getArticle(id)) {
                await openArticle(id, false, false);
                return;
            }
        }

        await returnToArchive();
    }

    async function returnToArchive(categoryId = state.categoryId) {
        await flushDraft();

        state.draft = null;
        state.articleId = null;
        state.history = [];
        state.editing = false;

        closeDialog();
        showPage("archive");

        if (getCategory(categoryId)) openCollection(categoryId, true);
    }

    async function toggleEdit() {
        if (state.editing) await flushDraft();

        state.editing = !state.editing;
        state.selection = null;
        state.activeEditor = null;

        renderArticle();
    }

    /* =====================================================
       10 — ARTICLE READING & EDITING MODES
       ===================================================== */

    function renderArticle() {
        const article = state.draft;
        if (!article) return showPage("archive");

        const theme = appearance(article);
        const editing = state.editing;

        const pageStyle = [
            `--ae-accent:${safeColor(theme.accent,"#e6bd8b")}`,
            `--ae-text:${safeColor(theme.textColor,"#d0dedc")}`,
            `--ae-font:${FONTS[theme.font] || FONTS.modern}`,
            safeColor(theme.background)
                ? `background-color:${theme.background};background-image:none`
                : "",
            safeImage(theme.backgroundImage)
                ? `background-image:linear-gradient(#0f1217cc,#0f1217ee),url('${theme.backgroundImage}');background-size:cover;background-attachment:fixed`
                : ""
        ].join(";");

        const titleStyle = [
            `font-family:${FONTS[theme.titleFont] || FONTS.editorial}`,
            `font-size:${number(theme.titleSize,20,100,48)}px`,
            `font-weight:${number(theme.titleWeight,100,900,400)}`,
            `color:${safeColor(theme.titleColor,"#e6bd8b")}`,
            `text-align:${["left","center","right"].includes(theme.titleAlign)
                ? theme.titleAlign : "left"}`
        ].join(";");

        const subtitleStyle = [
            `font-family:${FONTS[theme.subtitleFont] || FONTS.editorial}`,
            `font-size:${number(theme.subtitleSize,12,60,22)}px`,
            `color:${safeColor(theme.subtitleColor,"#7baaab")}`,
            `text-align:${["left","center","right"].includes(theme.titleAlign)
                ? theme.titleAlign : "left"}`
        ].join(";");

        pageRoot.innerHTML = `
            <section class="archive-page ae-article-page
                ${editing ? "is-editing" : "is-reading"}"
                style="${esc(pageStyle)}">

                <div class="ae-article-shell ae-width-${esc(theme.width)}">

                    <nav class="ae-article-topbar">
                        ${button("← Back", "article-back", "", "archive-back")}

                        <span class="archive-eyebrow">
                            ${editing ? "COMPOSER" : "THE ARCHIVE"}
                        </span>

                        <div class="ae-topbar-actions">
                            ${iconButton(editing ? "check" : "edit",
                                "article-edit-toggle", "",
                                editing ? "Finish editing" : "Edit article")}
                            ${iconButton("more", "article-options",
                                article.id, "Article options")}
                        </div>
                    </nav>

                    ${safeImage(theme.banner) ? `
                        <div class="ae-article-banner"
                            style="height:${number(theme.bannerHeight,80,600,220)}px">
                            <img src="${esc(theme.banner)}" alt="">
                            <div class="ae-banner-fade"
                                style="height:${number(theme.bannerFade,0,100,70)}%"></div>
                        </div>` : ""}

                    <div class="ae-article-content">

                        ${theme.showBreadcrumb ? `
                            <div class="ae-breadcrumb">
                                ${categoryPath(article.categoryId).map(c =>
                                    button(c.name, "profile-category",
                                        c.id, "archive-back")
                                ).join("<span>/</span>")}

                                ${article.parentArticleId &&
                                  getArticle(article.parentArticleId) ? `
                                    <span>/</span>
                                    ${button(getArticle(article.parentArticleId).name,
                                        "article-open", article.parentArticleId,
                                        "archive-back")}
                                ` : ""}
                            </div>` : ""}

                        <header class="ae-article-heading">

                            ${editing ? `
                                <textarea rows="1"
                                    class="ae-title-input"
                                    data-profile-field="name"
                                    style="${esc(titleStyle)}"
                                    placeholder="Article title">${esc(article.name)}</textarea>

                                <input class="ae-subtitle-input"
                                    data-profile-field="subtitle"
                                    style="${esc(subtitleStyle)}"
                                    value="${esc(article.subtitle || "")}"
                                    placeholder="Subtitle or epithet...">
                            ` : `
                                <h1 style="${esc(titleStyle)}">${esc(article.name)}</h1>
                                ${article.subtitle ? `
                                    <p class="ae-article-subtitle"
                                        style="${esc(subtitleStyle)}">
                                        ${esc(article.subtitle)}
                                    </p>` : ""}
                            `}

                            <div class="ae-title-divider
                                ae-divider-${esc(theme.divider)}">
                                <span>◇</span>
                            </div>

                            ${theme.showDates || editing ? `
                                <div class="ae-article-meta">
                                    ${theme.showDates ? `
                                        <span>Created ${dateLabel(article.createdAt)}</span>
                                    ` : ""}
                                    ${editing ? `
                                        <span id="article-save-status">
                                            ${state.dirty ? "Unsaved changes" : "All changes saved"}
                                        </span>` : ""}
                                </div>` : ""}
                        </header>

                        ${editing ? renderComposerToolbar() : ""}

                        <div id="article-blocks" class="ae-article-blocks"></div>

                        ${editing ? `
                            <button class="ae-add-content"
                                data-action="block-menu">
                                ${icon("plus")} Add content
                            </button>` : ""}

                        ${!editing && !article.blocks.length
                            ? `<div class="ae-unwritten">
                                <span>◇</span>
                                <p>This page is yet to be written.</p>
                                ${button("Begin writing", "article-edit-toggle")}
                            </div>` : ""}

                        ${!editing && theme.showBacklinks
                            ? renderBacklinks(article.id) : ""}

                        ${!editing ? renderSubarticles(article.id) : ""}

                    </div>
                </div>
            </section>`;

        renderBlocks();
        resizeTextareas();
    }

    function renderComposerToolbar() {
        return `<div class="ae-composer-toolbar">

            <div class="ae-composer-top">
                <span class="archive-eyebrow">ARTICLE COMPOSER</span>
                ${button("Appearance", "appearance-menu", "", "ae-tool")}
            </div>

            <div class="ae-format-row">
                <select data-format-select="fontName" aria-label="Font">
                    <option value="">Font</option>
                    ${Object.entries(FONT_NAMES).map(([key,label]) =>
                        `<option value="${esc(FONTS[key])}">${esc(label)}</option>`
                    ).join("")}
                </select>

                <select data-format-select="fontSize" aria-label="Text size">
                    <option value="">Size</option>
                    ${[1,2,3,4,5,6,7].map((n,i) =>
                        `<option value="${n}">${[10,13,16,18,24,32,48][i]} px</option>`
                    ).join("")}
                </select>

                <input type="color"
                    data-format-select="foreColor"
                    value="#e6bd8b" aria-label="Text color">

                <input type="color"
                    data-format-select="hiliteColor"
                    value="#27606c" aria-label="Highlight color">
            </div>

            <div class="ae-format-row">
                ${[
                    ["B","bold"],
                    ["I","italic"],
                    ["U","underline"],
                    ["S","strikeThrough"],
                    ["≡","justifyLeft"],
                    ["≡ C","justifyCenter"],
                    ["≡ R","justifyRight"],
                    ["☰","justifyFull"],
                    ["• List","insertUnorderedList"],
                    ["1. List","insertOrderedList"],
                    ["↶","undo"],
                    ["↷","redo"],
                    ["Clear","removeFormat"]
                ].map(([label,command]) =>
                    button(label,"format-command",command,"ae-tool")
                ).join("")}

                ${button("Effects","inline-effects","","ae-tool")}
                ${button("@ Link","mention-picker","","ae-tool")}
            </div>

        </div>`;
    }

    /* =====================================================
       11 — CONTENT BLOCK SYSTEM
       ===================================================== */

    function newBlock(type) {
        const block = {
            id: uid(),
            type,
            text: "",
            label: "",
            rich: {},
            style: {},
            images: [],
            references: []
        };

        if (type === "columns2" || type === "columns3") {
            block.columns = Array.from(
                {length: type === "columns2" ? 2 : 3},
                () => ""
            );
        }

        if (type === "table" || type === "informationGrid") {
            block.rows = [["", ""], ["", ""]];
        }

        if (type === "spacer") block.height = 24;
        if (type === "collapse") block.label = "Section";
        if (type === "divider") block.variant = "ornamental";

        const custom = customBlocks.get(type);

        return custom?.create
            ? {...block, ...custom.create()}
            : block;
    }

    function getBlock(id) {
        return state.draft?.blocks.find(b => b.id === id);
    }

    function richEditor(block, key = "text", placeholder = "Begin writing...") {
        return `<div class="ae-rich-editor"
            contenteditable="true"
            role="textbox"
            aria-multiline="true"
            data-rich-id="${esc(block.id)}"
            data-rich-key="${esc(key)}"
            data-placeholder="${esc(placeholder)}"
            spellcheck="true">${richValue(block,key)}</div>`;
    }

    function richReader(block, key = "text") {
        return `<div class="ae-rich-reader">
            ${resolveReferences(richValue(block,key))}
        </div>`;
    }

    function richContent(block, key, placeholder) {
        return state.editing
            ? richEditor(block,key,placeholder)
            : richReader(block,key);
    }

    function blockInput(block, key, placeholder = "") {
        return `<input class="ae-block-input"
            data-block-id="${esc(block.id)}"
            data-block-field="${esc(key)}"
            value="${esc(block[key] || "")}"
            placeholder="${esc(placeholder)}">`;
    }

    function renderBlock(block, index, total) {
        const editing = state.editing;
        const custom = customBlocks.get(block.type);
        let content = "";

        if (custom) {
            content = editing
                ? custom.editor(block)
                : custom.render(block);

        } else {

            switch (block.type) {

                case "heading":
                case "subheading":
                case "text":
                case "quote":
                case "frame":
                case "callout":
                    content = richContent(block, "text",
                        BLOCK_LABELS[block.type]);
                    break;

                case "bullet":
                case "numbered":
                    if (editing) {
                        content = richEditor(block, "text",
                            "One list item per line...");
                    } else {
                        const tag = block.type === "bullet" ? "ul" : "ol";
                        const lines = String(block.text || "").split(/\n/);

                        content = `<${tag}>${lines.filter(Boolean)
                            .map(line => `<li>${esc(line)}</li>`)
                            .join("")}</${tag}>`;
                    }
                    break;

                case "information":
                    content = `<div class="ae-information-row">
                        <div>${editing
                            ? blockInput(block,"label","Label")
                            : esc(block.label)}</div>
                        ${richContent(block,"text","Information")}
                    </div>`;
                    break;

                case "columns2":
                case "columns3": {
                    const count = block.type === "columns2" ? 2 : 3;

                    content = `<div class="ae-columns ae-columns-${count}">
                        ${Array.from({length:count},(_,i) =>
                            `<div class="ae-column">
                                ${richContent(block,`column${i}`,
                                    `Column ${i+1}`)}
                            </div>`
                        ).join("")}
                    </div>`;
                    break;
                }

                case "table":
                case "informationGrid":
                    content = renderTable(block);
                    break;

                case "divider":
                    content = `<div class="ae-content-divider
                        ae-divider-${esc(block.variant || "ornamental")}">
                        <span>◇</span>
                    </div>`;

                    if (editing) {
                        content += `<select class="ae-block-select"
                            data-block-id="${esc(block.id)}"
                            data-block-field="variant">
                            ${["plain","ornamental","glowing","double"]
                                .map(v => `<option value="${v}"
                                    ${block.variant === v ? "selected" : ""}>
                                    ${v}</option>`).join("")}
                        </select>`;
                    }
                    break;

                case "spacer":
                    content = `<div style="height:${number(block.height,4,200,24)}px"></div>`;

                    if (editing) {
                        content += `<input type="range"
                            min="4" max="200"
                            value="${number(block.height,4,200,24)}"
                            data-block-id="${esc(block.id)}"
                            data-block-field="height">`;
                    }
                    break;

                case "collapse":
                    content = editing
                        ? blockInput(block,"label","Section title") +
                            richEditor(block,"text","Section content")
                        : `<details class="ae-collapsible">
                            <summary>${esc(block.label || "Section")}</summary>
                            ${richReader(block,"text")}
                        </details>`;
                    break;

                case "image":
                case "banner":
                case "gallery":
                    content = renderImages(block);
                    break;

                case "reference":
                case "preview":
                case "related":
                    content = renderReferenceBlock(block);
                    break;

                case "subarticles":
                    content = renderSubarticles(state.articleId, true);
                    break;

                default:
                    content = richContent(block,"text","Content");
            }
        }

        return `<section class="ae-block ae-block-${esc(block.type)}"
            data-block-container="${esc(block.id)}">

            ${editing ? `
                <div class="ae-block-toolbar">
                    <span class="ae-block-label">
                        ${esc(BLOCK_LABELS[block.type] || block.type)}
                    </span>

                    <div class="ae-block-tools">
                        ${iconButton("settings","block-style",block.id,"Appearance")}
                        ${iconButton("copy","block-duplicate",block.id,"Duplicate")}
                        ${index > 0
                            ? iconButton("up","block-up",block.id,"Move up") : ""}
                        ${index < total-1
                            ? iconButton("down","block-down",block.id,"Move down") : ""}
                        ${iconButton("close","block-delete",block.id,"Remove")}
                    </div>
                </div>` : ""}

            <div class="ae-block-content"
                style="${esc(styleString(block.style))}">
                ${content}
            </div>

        </section>`;
    }

    function renderBlocks() {
        const target = $("#article-blocks");
        if (!target || !state.draft) return;

        target.innerHTML = state.draft.blocks.map((block,index) =>
            renderBlock(block,index,state.draft.blocks.length)
        ).join("");

        state.selection = null;
        state.activeEditor = null;
    }

    function blockMenu() {
        openDialog({
            title: "Compose.",
            kicker: "Add article content",
            css: "ae-block-menu-dialog",
            body: Object.entries(BLOCK_GROUPS).map(([group,types]) =>
                `<section class="ae-block-menu-group">
                    <h3>${esc(group)}</h3>
                    <div class="ae-block-menu-grid">
                        ${Object.entries(types).map(([type,label]) =>
                            button(label,"block-add",type,"ae-block-choice")
                        ).join("")}
                    </div>
                </section>`
            ).join("") +
            [...customBlocks.entries()].map(([type,config]) =>
                button(config.label || type,"block-add",type)
            ).join("")
        });
    }

    function addBlock(type) {
        if (!state.draft || !state.editing) return;

        const block = newBlock(type);
        state.draft.blocks.push(block);

        closeDialog();
        markDirty();
        renderBlocks();

        const element = $$("[data-block-container]").find(
            e => e.dataset.blockContainer === block.id
        );

        element?.scrollIntoView({behavior:"smooth",block:"nearest"});
    }

    function moveBlock(id,direction) {
        const blocks = state.draft.blocks;
        const index = blocks.findIndex(b => b.id === id);
        const target = index + direction;

        if (index < 0 || target < 0 || target >= blocks.length) return;

        [blocks[index],blocks[target]] = [blocks[target],blocks[index]];

        markDirty();
        renderBlocks();
    }

    function duplicateBlock(id) {
        const index = state.draft.blocks.findIndex(b => b.id === id);
        if (index < 0) return;

        const copy = clone(state.draft.blocks[index]);
        copy.id = uid();

        state.draft.blocks.splice(index+1,0,copy);

        markDirty();
        renderBlocks();
    }

    /* =====================================================
       12 — TABLES & INFORMATION GRIDS
       ===================================================== */

    function renderTable(block) {
        const rows = block.rows || [["",""],["",""]];
        const editing = state.editing;

        return `<div class="ae-table-wrapper">
            <table class="ae-content-table
                ${block.type === "informationGrid" ? "is-information" : ""}">
                <tbody>
                    ${rows.map((row,r) => `
                        <tr>
                            ${row.map((cell,c) => `
                                <td>
                                    ${editing ? `
                                        <textarea rows="2"
                                            data-table-id="${esc(block.id)}"
                                            data-row="${r}"
                                            data-column="${c}"
                                            placeholder="…">${esc(cell)}</textarea>
                                    ` : esc(cell).replace(/\n/g,"<br>")}
                                </td>`).join("")}
                        </tr>`).join("")}
                </tbody>
            </table>

            ${editing ? `<div class="ae-table-tools">
                ${button("+ Row","table-add-row",block.id,"ae-tool")}
                ${button("− Row","table-remove-row",block.id,"ae-tool")}
                ${button("+ Column","table-add-column",block.id,"ae-tool")}
                ${button("− Column","table-remove-column",block.id,"ae-tool")}
            </div>` : ""}
        </div>`;
    }

    function modifyTable(id,operation) {
        const block = getBlock(id);
        if (!block) return;

        block.rows ||= [["",""],["",""]];

        const rows = block.rows;
        const width = rows[0]?.length || 2;

        if (operation === "add-row" && rows.length < 100) {
            rows.push(Array(width).fill(""));
        }

        if (operation === "remove-row" && rows.length > 1) rows.pop();

        if (operation === "add-column" && width < 12) {
            rows.forEach(row => row.push(""));
        }

        if (operation === "remove-column" && width > 1) {
            rows.forEach(row => row.pop());
        }

        markDirty();
        renderBlocks();
    }

    /* =====================================================
       13 — IMAGE UPLOADS & GALLERIES
       ===================================================== */

    async function prepareImage(file) {
        if (!file?.type.startsWith("image/")) {
            throw new Error("Please select an image.");
        }

        const url = URL.createObjectURL(file);

        try {
            const image = new Image();
            image.src = url;
            await image.decode();

            const scale = Math.min(
                1,
                1800 / Math.max(image.width,image.height)
            );

            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1,Math.round(image.width*scale));
            canvas.height = Math.max(1,Math.round(image.height*scale));

            const context = canvas.getContext("2d");
            context.drawImage(image,0,0,canvas.width,canvas.height);

            const result = canvas.toDataURL("image/webp",.84);

            if (!safeImage(result)) {
                throw new Error("Image could not be processed.");
            }

            return result;

        } finally {
            URL.revokeObjectURL(url);
        }
    }

    function chooseImage(callback,multiple = false) {
        state.imageCallback = callback;

        const input = $("#image-input");
        input.multiple = multiple;
        input.value = "";
        input.click();
    }

    function renderImages(block) {
        const images = (block.images || []).filter(i => safeImage(i.src));

        return `<div class="ae-image-block
            ${block.type === "gallery" ? "ae-gallery" : ""}">

            ${images.map((image,i) => `
                <figure>
                    <img src="${esc(image.src)}"
                        alt="${esc(image.caption || "")}"
                        loading="lazy">

                    ${state.editing ? `
                        <input class="ae-block-input"
                            data-image-caption="${esc(block.id)}"
                            data-image-index="${i}"
                            value="${esc(image.caption || "")}"
                            placeholder="Image caption...">

                        ${button("Remove image","image-remove",
                            `${block.id}:${i}`,"ae-tool")}
                    ` : image.caption
                        ? `<figcaption>${esc(image.caption)}</figcaption>`
                        : ""}
                </figure>`).join("")}

            ${state.editing ? button(
                block.type === "gallery" ? "+ Add images" : "Choose image",
                "image-add",block.id,"ae-add-image"
            ) : ""}
        </div>`;
    }

    function addImages(id) {
        const articleId = state.articleId;
        const block = getBlock(id);
        if (!block) return;

        chooseImage(async files => {
            if (state.articleId !== articleId) return;

            const current = getBlock(id);
            if (!current) return;

            const images = files.map(src => ({src,caption:""}));

            current.images = current.type === "gallery"
                ? [...(current.images || []),...images]
                : images.slice(0,1);

            markDirty();
            renderBlocks();
        },block.type === "gallery");
    }

    /* =====================================================
       14 — RICH TEXT FORMATTING
       ===================================================== */

    function rememberSelection() {
        const selection = window.getSelection();
        if (!selection?.rangeCount) return;

        const range = selection.getRangeAt(0);
        const node = range.commonAncestorContainer;

        const element = node.nodeType === Node.ELEMENT_NODE
            ? node : node.parentElement;

        const editor = element?.closest(".ae-rich-editor");

        if (!editor) return;

        state.activeEditor = editor;
        state.selection = range.cloneRange();
    }

    function restoreSelection() {
        if (!state.activeEditor?.isConnected ||
            !state.selection?.startContainer.isConnected) {
            return false;
        }

        state.activeEditor.focus({preventScroll:true});

        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(state.selection);

        return true;
    }

    function syncEditor(editor) {
        if (!editor?.isConnected) return;

        const block = getBlock(editor.dataset.richId);
        if (!block) return;

        const key = editor.dataset.richKey;

        block.rich ||= {};
        block.rich[key] = cleanHTML(editor.innerHTML);
        block[key] = editor.innerText;

        markDirty();
    }

    function formatCommand(command,value = null) {
        if (!restoreSelection()) {
            notify("Select some text.",
                "Tap inside a content block before formatting.");
            return;
        }

        document.execCommand("styleWithCSS",false,true);
        document.execCommand(command,false,value);

        syncEditor(state.activeEditor);
        rememberSelection();
    }

    function inlineEffects() {
        if (!state.selection || state.selection.collapsed) {
            notify("Select text first.",
                "Highlight the words you want to customize.");
            return;
        }

        formDialog({
            title: "Text effects.",
            kicker: "Selected text",
            form: "inline-effects",
            body:
                fontSelect("font","",true) +
                field("Font size (0 = inherit)","size",0,"number",
                    'min="0" max="100"') +
                select("Weight","weight",[
                    ["0","Inherit"],["300","Light"],["400","Regular"],
                    ["500","Medium"],["600","Semibold"],["700","Bold"]
                ],"0") +
                field("Text color (optional)","color","") +
                field("Highlight (optional)","highlight","") +
                field("Letter spacing","letterSpacing",0,"number",
                    'min="-2" max="12" step=".1"') +
                checkbox("Text shadow","shadow",false) +
                field("Shadow color","shadowColor","#000000","color") +
                field("Shadow blur","shadowBlur",8,"number",'min="0" max="40"') +
                checkbox("Small caps","smallCaps",false) +
                checkbox("Uppercase","uppercase",false)
        });
    }

    function applyInlineEffects(values) {
        closeDialog();

        if (!restoreSelection()) return;

        const selection = window.getSelection();
        const range = selection.getRangeAt(0);
        if (range.collapsed) return;

        const span = document.createElement("span");

        const style = readStyle(values);
        const css = styleString(style)
            .split(";")
            .filter(s => !/^(padding|margin-block|line-height):/.test(s))
            .join(";");

        span.setAttribute("style",css);
        span.append(range.extractContents());
        range.insertNode(span);

        range.selectNodeContents(span);
        selection.removeAllRanges();
        selection.addRange(range);

        syncEditor(state.activeEditor);
        rememberSelection();
    }

    /* =====================================================
       15 — BLOCK APPEARANCE
       ===================================================== */

    function readStyle(values) {
        return {
            font: values.get("font") || "",
            size: Number(values.get("size") || 0),
            weight: Number(values.get("weight") || 0),
            color: safeColor(values.get("color")),
            highlight: safeColor(values.get("highlight")),
            align: values.get("align") || "",
            italic: values.has("italic"),
            underline: values.has("underline"),
            strike: values.has("strike"),
            shadow: values.has("shadow"),
            shadowColor: safeColor(values.get("shadowColor"),"#000000"),
            shadowBlur: Number(values.get("shadowBlur") || 8),
            letterSpacing: Number(values.get("letterSpacing") || 0),
            lineHeight: Number(values.get("lineHeight") || 1.65),
            padding: Number(values.get("padding") || 0),
            margin: Number(values.get("margin") || 0),
            border: values.has("border"),
            uppercase: values.has("uppercase"),
            smallCaps: values.has("smallCaps")
        };
    }

    function blockStyleDialog(id) {
        const block = getBlock(id);
        if (!block) return;

        const s = {...DEFAULT_STYLE,...block.style};

        formDialog({
            title: "Block appearance.",
            kicker: BLOCK_LABELS[block.type],
            form: "block-style",
            css: "ae-style-dialog",
            body:
                hidden("id",id) +
                fontSelect("font",s.font,true) +
                `<div class="ae-form-grid">` +
                field("Size (0 = default)","size",s.size,"number",
                    'min="0" max="100"') +
                select("Weight","weight",[
                    ["0","Default"],["300","Light"],["400","Regular"],
                    ["500","Medium"],["600","Semibold"],["700","Bold"]
                ],s.weight) +
                field("Text HEX color","color",s.color) +
                field("Background HEX","highlight",s.highlight) +
                `</div>` +
                select("Alignment","align",[
                    ["","Default"],["left","Left"],["center","Center"],
                    ["right","Right"],["justify","Justified"]
                ],s.align) +
                `<div class="ae-checkbox-grid">` +
                checkbox("Italic","italic",s.italic) +
                checkbox("Underline","underline",s.underline) +
                checkbox("Strikethrough","strike",s.strike) +
                checkbox("Small caps","smallCaps",s.smallCaps) +
                checkbox("Uppercase","uppercase",s.uppercase) +
                checkbox("Border","border",s.border) +
                checkbox("Shadow / glow","shadow",s.shadow) +
                `</div><div class="ae-form-grid">` +
                field("Shadow color","shadowColor",s.shadowColor,"color") +
                field("Shadow blur","shadowBlur",s.shadowBlur,"number",
                    'min="0" max="40"') +
                field("Letter spacing","letterSpacing",s.letterSpacing,"number",
                    'min="-2" max="12" step=".1"') +
                field("Line height","lineHeight",s.lineHeight,"number",
                    'min="1" max="3" step=".1"') +
                field("Inner spacing","padding",s.padding,"number",
                    'min="0" max="40"') +
                field("Outer spacing","margin",s.margin,"number",
                    'min="0" max="60"') +
                `</div>`
        });
    }

    /* =====================================================
       16 — ARTICLE MENTIONS
       ===================================================== */

    function detectMention(editor) {
        const selection = window.getSelection();

        if (!selection?.rangeCount || !selection.isCollapsed) {
            removeMentionSuggestions();
            return;
        }

        const range = selection.getRangeAt(0);
        const node = range.startContainer;

        if (node.nodeType !== Node.TEXT_NODE) {
            removeMentionSuggestions();
            return;
        }

        const before = node.textContent.slice(0,range.startOffset);
        const match = before.match(/(?:^|\s)@([^@\n]{0,60})$/);

        if (!match) {
            removeMentionSuggestions();
            return;
        }

        const replacement = range.cloneRange();

        replacement.setStart(
            node,
            range.startOffset - match[1].length - 1
        );

        state.mention = {
            editor,
            range: replacement,
            query: match[1]
        };

        renderMentionSuggestions();
    }

    function removeMentionSuggestions() {
        $("#ae-mention-suggestions")?.remove();
        state.mention = null;
    }

    function renderMentionSuggestions() {
        $("#ae-mention-suggestions")?.remove();

        const mention = state.mention;
        if (!mention?.editor.isConnected) return;

        const query = mention.query.toLowerCase();

        const articles = archive().articles.filter(a =>
            a.id !== state.articleId &&
            a.name.toLowerCase().includes(query)
        ).slice(0,8);

        const panel = document.createElement("div");
        panel.id = "ae-mention-suggestions";
        panel.className = "ae-mention-suggestions";

        panel.innerHTML = `
            <div class="ae-mention-heading">
                LINK AN ARTICLE
                ${iconButton("close","mention-dismiss","","Dismiss")}
            </div>
            ${articles.length ? articles.map(a => `
                <button class="ae-mention-result"
                    data-action="mention-insert"
                    data-id="${esc(a.id)}">
                    <strong>${esc(a.name)}</strong>
                    <small>${esc(categoryPath(a.categoryId)
                        .map(c => c.name).join(" / "))}</small>
                </button>`).join("")
                : `<p>No matching articles.</p>`}`;

        mention.editor.after(panel);
    }

    function insertMention(id,mode = "preview") {
        const article = getArticle(id);
        const mention = state.mention;

        if (!article || !mention?.editor.isConnected ||
            !mention.range.startContainer.isConnected) return;

        const editor = mention.editor;
        const range = mention.range;

        editor.focus({preventScroll:true});

        range.deleteContents();

        const span = document.createElement("span");
        span.className = "ae-mention";
        span.dataset.ref = article.id;
        span.dataset.refMode = mode;
        span.contentEditable = "false";
        span.textContent = article.name;

        range.insertNode(span);

        const space = document.createTextNode("\u00a0");
        span.after(space);

        range.setStartAfter(space);
        range.collapse(true);

        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);

        removeMentionSuggestions();

        state.activeEditor = editor;
        syncEditor(editor);
        rememberSelection();
    }

    function mentionPicker() {
        if (!state.activeEditor?.isConnected || !state.selection) {
            notify("Choose a content block.",
                "Tap where you want to insert a reference.");
            return;
        }

        state.mention = {
            editor: state.activeEditor,
            range: state.selection.cloneRange(),
            query: ""
        };

        articlePicker("mention-picker-select");
    }

    function articlePicker(action,id = "") {
        openDialog({
            title: "Connect.",
            kicker: "Select an article",
            css: "ae-reference-picker",
            tools: `<label class="archive-search">
                ${icon("search",16)}
                <input type="search"
                    id="reference-search"
                    placeholder="Search all articles..."
                    data-picker-action="${esc(action)}"
                    data-picker-id="${esc(id)}">
            </label>`,
            body: `<div id="reference-results"></div>`
        });

        renderReferenceResults("",action,id);
    }

    function renderReferenceResults(query,action,id) {
        const target = $("#reference-results");
        if (!target) return;

        const articles = archive().articles.filter(a =>
            a.id !== state.articleId &&
            a.name.toLowerCase().includes(query.toLowerCase())
        );

        target.innerHTML = articles.map(a => `
            <div class="ae-reference-result">
                <div>
                    <strong>${esc(a.name)}</strong>
                    <small>${esc(categoryPath(a.categoryId)
                        .map(c => c.name).join(" / "))}</small>
                </div>
                ${button("Preview",action,`${id}|${a.id}|preview`,"ae-tool")}
                ${button("Direct",action,`${id}|${a.id}|direct`,"ae-tool")}
            </div>`).join("") || empty("No articles found.");
    }

    /* =====================================================
       17 — REFERENCES, PREVIEWS & BACKLINKS
       ===================================================== */

    function articleExcerpt(article) {
        const block = article.blocks.find(b =>
            ["text","quote","callout","frame"].includes(b.type)
        );

        return String(block?.text || article.subtitle || "")
            .slice(0,320);
    }

    function articlePreview(id) {
        const article = getArticle(id);
        if (!article) return;

        const theme = appearance(article);

        openDialog({
            title: article.name,
            kicker: categoryPath(article.categoryId)
                .map(c => c.name).join(" / "),
            css: "ae-article-preview",
            body: `
                ${safeImage(theme.banner) ? `
                    <img class="ae-preview-banner"
                        src="${esc(theme.banner)}" alt="">
                ` : ""}

                ${article.subtitle ? `
                    <p class="ae-preview-subtitle">
                        ${esc(article.subtitle)}
                    </p>` : ""}

                <p class="ae-preview-excerpt">
                    ${esc(articleExcerpt(article) || "An unwritten page.")}
                </p>`,

            footer:
                button("Close","dialog-close") +
                button("Open article","article-open",id,
                    "archive-button is-primary")
        });
    }

    function referenceIds(article) {
        const result = new Set();

        for (const block of article.blocks || []) {

            for (const html of Object.values(block.rich || {})) {
                const template = document.createElement("template");
                template.innerHTML = cleanHTML(html);

                template.content.querySelectorAll("[data-ref]")
                    .forEach(node => result.add(node.dataset.ref));
            }

            for (const ref of block.references || []) {
                if (ref.id) result.add(ref.id);
            }
        }

        return result;
    }

    function renderBacklinks(id) {
        const article = getArticle(id) || state.draft;
        if (!article) return "";

        const outgoing = [...referenceIds(article)]
            .map(getArticle).filter(Boolean);

        const incoming = archive().articles.filter(a =>
            a.id !== id && referenceIds(a).has(id)
        );

        if (!outgoing.length && !incoming.length) return "";

        function group(title,articles) {
            if (!articles.length) return "";

            return `<section class="ae-backlink-group">
                <h4>${esc(title)} <span>${articles.length}</span></h4>
                <div class="ae-link-chips">
                    ${articles.map(a =>
                        button(a.name,"article-preview",a.id,"ae-link-chip")
                    ).join("")}
                </div>
            </section>`;
        }

        return `<aside class="ae-backlinks">
            <span class="archive-eyebrow">CONNECTIONS</span>
            ${group("References",outgoing)}
            ${group("Referenced by",incoming)}
        </aside>`;
    }

    function renderReferenceBlock(block) {
        const references = block.references || [];

        return `<div class="ae-reference-block">

            ${references.map((ref,i) => {
                const article = getArticle(ref.id);

                return `<div class="ae-reference-card">
                    ${article ? `
                        ${button(article.name,
                            ref.mode === "direct" ? "article-open" : "article-preview",
                            article.id,"ae-reference-title")}

                        ${block.type === "preview"
                            ? `<p>${esc(articleExcerpt(article))}</p>`
                            : ""}
                    ` : `<span class="is-unresolved">
                        ${esc(ref.name || "Missing article")}
                    </span>`}

                    ${state.editing
                        ? iconButton("close","reference-remove",
                            `${block.id}:${i}`,"Remove reference")
                        : ""}
                </div>`;
            }).join("")}

            ${state.editing
                ? button("+ Select article","reference-add",
                    block.id,"ae-tool")
                : ""}
        </div>`;
    }

    function renderSubarticles(id,embedded = false) {
        const children = archive().articles.filter(a =>
            a.parentArticleId === id
        );

        if (!children.length) {
            return embedded ? `<p class="ae-muted">No subarticles.</p>` : "";
        }

        return `<section class="ae-subarticles">
            <span class="archive-eyebrow">SUBARTICLES</span>
            ${sortedArticles(children).map(a => `
                <div class="ae-subarticle-row">
                    ${icon("file",15)}
                    ${button(a.name,"article-open",a.id,"ae-tree-name")}
                </div>`).join("")}
        </section>`;
    }

    /* =====================================================
       18 — INDIVIDUAL ARTICLE APPEARANCE
       ===================================================== */

    function appearanceMenu() {
        openDialog({
            title: "Appearance.",
            kicker: state.draft.name,
            body: `<div class="archive-action-list">
                ${button("Typography & colors","appearance-typography")}
                ${button("Banner & background","appearance-images")}
                ${button("Layout & metadata","appearance-layout")}
                ${button("Save as appearance preset","preset-save")}
                ${button("Apply appearance preset","preset-list")}
                ${button("Reset appearance","appearance-reset")}
            </div>`
        });
    }

    function typographyDialog() {
        const t = appearance(state.draft);

        formDialog({
            title: "Typography.",
            kicker: "Article appearance",
            form: "appearance-typography",
            body:
                select("Body font","font",Object.entries(FONT_NAMES),t.font) +
                field("Body text color","textColor",t.textColor,"color") +
                field("Accent color","accent",t.accent,"color") +

                `<h3 class="ae-form-heading">Title</h3>` +

                select("Title font","titleFont",
                    Object.entries(FONT_NAMES),t.titleFont) +

                `<div class="ae-form-grid">` +
                field("Title size","titleSize",t.titleSize,"number",
                    'min="20" max="100"') +
                field("Title color","titleColor",t.titleColor,"color") +
                `</div>` +

                select("Title weight","titleWeight",[
                    ["300","Light"],["400","Regular"],["500","Medium"],
                    ["600","Semibold"],["700","Bold"]
                ],t.titleWeight) +

                select("Title alignment","titleAlign",[
                    ["left","Left"],["center","Center"],["right","Right"]
                ],t.titleAlign) +

                `<h3 class="ae-form-heading">Subtitle</h3>` +

                select("Subtitle font","subtitleFont",
                    Object.entries(FONT_NAMES),t.subtitleFont) +

                field("Subtitle size","subtitleSize",t.subtitleSize,"number",
                    'min="12" max="60"') +

                field("Subtitle color","subtitleColor",t.subtitleColor,"color")
        });
    }

    function appearanceImages() {
        const t = appearance(state.draft);

        formDialog({
            title: "Atmosphere.",
            kicker: "Banner & background",
            form: "appearance-images",
            body: `
                ${safeImage(t.banner)
                    ? `<img class="ae-preview-banner" src="${esc(t.banner)}" alt="">`
                    : ""}

                <div class="ae-form-grid">
                    ${button("Choose banner","appearance-image-upload","banner")}
                    ${button("Remove banner","appearance-image-remove","banner")}
                </div>

                ${field("Banner height","bannerHeight",t.bannerHeight,
                    "number",'min="80" max="600"')}

                ${field("Banner fade (%)","bannerFade",t.bannerFade,
                    "number",'min="0" max="100"')}

                ${field("Background HEX (blank = default)",
                    "background",t.background)}

                ${safeImage(t.backgroundImage)
                    ? `<img class="ae-preview-banner"
                        src="${esc(t.backgroundImage)}" alt="">`
                    : ""}

                <div class="ae-form-grid">
                    ${button("Background image","appearance-image-upload",
                        "backgroundImage")}
                    ${button("Remove image","appearance-image-remove",
                        "backgroundImage")}
                </div>`
        });
    }

    function appearanceLayout() {
        const t = appearance(state.draft);

        formDialog({
            title: "Composition.",
            kicker: "Article layout",
            form: "appearance-layout",
            body:
                select("Content width","width",[
                    ["narrow","Narrow"],["normal","Normal"],["wide","Wide"]
                ],t.width) +

                select("Title divider","divider",[
                    ["plain","Plain"],["ornamental","Ornamental"],
                    ["glowing","Glowing"],["double","Double"],
                    ["none","Hidden"]
                ],t.divider) +

                checkbox("Show creation date","showDates",t.showDates) +
                checkbox("Show category path","showBreadcrumb",t.showBreadcrumb) +
                checkbox("Show article connections","showBacklinks",t.showBacklinks)
        });
    }

    function setAppearance(patch,rerender = true) {
        state.draft.appearance = {
            ...appearance(state.draft),
            ...patch
        };

        markDirty();

        if (rerender) {
            closeDialog();
            renderArticle();
        }
    }

    function presetList() {
        const presets = archive().presets || [];

        openDialog({
            title: "Presets.",
            kicker: "Reusable article appearances",
            body: presets.map(p => `
                <div class="ae-preset-row">
                    ${button(p.name,"preset-apply",p.id,"ae-tree-name")}
                    ${iconButton("trash","preset-delete",p.id,"Delete preset")}
                </div>`).join("") || empty(
                    "No presets yet.",
                    "Save an article's appearance to reuse it."
                )
        });
    }

    /* =====================================================
       19 — ARTICLE MANAGEMENT
       ===================================================== */

    function articleOptions() {
        const article = state.draft;
        if (!article) return;

        openDialog({
            title: article.name,
            kicker: "Article management",
            body: `<div class="archive-action-list">
                ${button(state.editing ? "Finish editing" : "Edit article",
                    "article-edit-toggle")}
                ${button("Save changes","article-save")}
                ${button("Appearance & layout","appearance-menu")}
                ${button("Add subordinate content","article-add-child-menu",article.id)}
                ${button("Move article","article-move",article.id)}
                ${button("Duplicate article","article-duplicate",article.id)}
                ${button("Delete article","article-delete-confirm",article.id,
                    "archive-button is-danger")}
            </div>`
        });
    }

    function moveArticleDialog(id) {
        const article = getArticle(id);
        if (!article) return;

        const excluded = articleDescendants(id);

        formDialog({
            title: "Move article.",
            kicker: article.name,
            form: "article-move",
            body:
                hidden("id",id) +
                select("Destination category","categoryId",
                    categoryOptionsHTML(article.categoryId),
                    article.categoryId) +

                select("Parent article","parentArticleId",[
                    ["","None — top level"],
                    ...archive().articles.filter(a => !excluded.has(a.id))
                        .map(a => [
                            a.id,
                            `${a.name} — ${getCategory(a.categoryId)?.name || ""}`
                        ])
                ],article.parentArticleId || "") +

                select("Folder","folderId",[
                    ["","None"],
                    ...(archive().folders || []).filter(f =>
                        !excluded.has(f.parentArticleId)
                    ).map(f => [
                        f.id,
                        `${getArticle(f.parentArticleId)?.name || ""} / ${f.name}`
                    ])
                ],article.folderId || ""),
            submit: "Move"
        });
    }

    /* =====================================================
       20 — GLOBAL INDEX & SETTINGS
       ===================================================== */

    function renderIndex() {
        pageRoot.innerHTML = `
            <section class="archive-page">
                <div class="archive-container">
                    <div class="archive-topbar">
                        ${button("← Aether","home","","archive-back")}
                        <span class="archive-eyebrow">THE WORLD INDEX</span>
                    </div>

                    <header class="archive-heading">
                        <h1>Collections.</h1>
                        <p>Every fragment, connected.</p>
                    </header>

                    <div class="ae-index-stats">
                        <div><strong>${archive().articles.length}</strong>Articles</div>
                        <div><strong>${archive().categories.length}</strong>Categories</div>
                        <div><strong>${archive().articles.reduce(
                            (sum,a) => sum+referenceIds(a).size,0
                        )}</strong>Connections</div>
                    </div>

                    <label class="archive-search">
                        ${icon("search")}
                        <input type="search" id="global-search"
                            placeholder="Search your world...">
                    </label>

                    <div id="global-results"></div>
                </div>
            </section>`;

        renderIndexResults("");
    }

    function renderIndexResults(query) {
        const target = $("#global-results");
        if (!target) return;

        query = query.toLowerCase();

        target.innerHTML = [...archive().articles]
            .sort((a,b) => a.name.localeCompare(b.name))
            .filter(a => [
                a.name,a.subtitle,
                ...a.blocks.map(b => b.text || "")
            ].join(" ").toLowerCase().includes(query))
            .map(a => `<div class="ae-index-result">
                ${button(a.name,"article-open",a.id,"ae-tree-name")}
                <small>${esc(categoryPath(a.categoryId)
                    .map(c => c.name).join(" / "))}</small>
            </div>`).join("") || empty("No articles found.");
    }

    function renderSettings() {
        pageRoot.innerHTML = `
            <section class="archive-page">
                <div class="archive-container">
                    <div class="archive-topbar">
                        ${button("← Aether","home","","archive-back")}
                        <span class="archive-eyebrow">SYSTEM</span>
                    </div>

                    <header class="archive-heading">
                        <h1>Settings.</h1>
                        <p>Preserve your world</p>
                    </header>

                    <div class="ae-settings-section">
                        <h3>Archive storage</h3>
                        <p>IndexedDB · Local device</p>
                        ${button("Request persistent storage","storage-persist")}
                        ${button("Export world","world-export")}
                        ${button("Import world","world-import")}
                    </div>

                    <div class="ae-settings-section">
                        <h3>Appearance presets</h3>
                        <p>${(archive().presets || []).length} saved presets</p>
                        ${button("Manage presets","preset-list")}
                    </div>

                    <div class="ae-settings-section">
                        <h3>Aether V2.2</h3>
                        <p>Editorial Archive & Article Composer</p>
                    </div>
                </div>
            </section>`;
    }

    /* =====================================================
       21 — ACTION REGISTRATION
       ===================================================== */

    const on = (name,handler) => actions.set(name,handler);
    const form = (name,handler) => forms.set(name,handler);

    on("home",showMenu);
    on("dialog-close",closeDialog);

    on("menu-select",({id}) => menuActions.get(id)?.());

    on("world-export",exportWorld);
    on("world-import",importWorld);

    on("category-open",({id}) => openCollection(id));
    on("category-create",({id}) => categoryCreate(id));
    on("category-options",({id}) => categoryOptions(id));

    on("category-toggle",async ({id}) => {
        await mutate(data => {
            const set = new Set(data.preferences.expanded || []);
            set.has(id) ? set.delete(id) : set.add(id);
            data.preferences.expanded = [...set];
        });
        renderCategoryList();
    });

    on("category-rename",({id}) => {
        const c = getCategory(id);
        if (!c) return;

        formDialog({
            title:"Rename category.",
            form:"category-rename",
            body:hidden("id",id)+field("Name","name",c.name,"text","required")
        });
    });

    on("category-move",({id}) => {
        const c = getCategory(id);
        if (!c) return;

        formDialog({
            title:"Move category.",
            form:"category-move",
            body:hidden("id",id)+select(
                "Parent category","parentId",
                categoryOptionsHTML(c.parentId,categoryDescendants(id),true),
                c.parentId || ""
            )
        });
    });

    on("category-up",({id}) => reorderCategory(id,-1));
    on("category-down",({id}) => reorderCategory(id,1));

    on("category-delete-confirm",({id}) => {
        confirmDialog(
            "Delete category?",
            "This category, its descendants and all contained articles will be deleted.",
            "category-delete",id
        );
    });

    on("category-delete",async ({id}) => {
        const ids = categoryDescendants(id);

        await mutate(data => {
            const articles = new Set(data.articles
                .filter(a => ids.has(a.categoryId)).map(a => a.id));

            data.categories = data.categories.filter(c => !ids.has(c.id));
            data.articles = data.articles.filter(a => !articles.has(a.id));
            data.folders = (data.folders || []).filter(f =>
                !articles.has(f.parentArticleId));

            data.preferences.expanded =
                (data.preferences.expanded || []).filter(id => !ids.has(id));
        });

        closeDialog();
        renderCategoryList();
    });

    on("article-open",({id}) => openArticle(id));
    on("article-back",articleBack);

    on("profile-category",({id}) => returnToArchive(id));

    on("article-edit-toggle",() => {
        closeDialog();
        return toggleEdit();
    });

    on("article-options",articleOptions);
    on("article-create",({id}) => createArticleDialog(id));

    on("article-create-child",({id}) => {
        const a = getArticle(id);
        if (a) createArticleDialog(a.categoryId,id);
    });

    on("article-add-child-menu",({id}) => childMenu(id));

    on("article-toggle",({id}) => {
        state.expandedArticles.has(id)
            ? state.expandedArticles.delete(id)
            : state.expandedArticles.add(id);

        renderCollection();
    });

    on("collection-return",() => openCollection(state.categoryId,true));

    on("collection-article-options",({id}) => collectionArticleOptions(id));

    on("article-up",({id}) => reorderArticle(id,-1));
    on("article-down",({id}) => reorderArticle(id,1));

    on("article-rename",({id}) => {
        const a = getArticle(id);
        if (!a) return;

        formDialog({
            title:"Rename article.",
            form:"article-rename",
            body:hidden("id",id)+field("Name","name",a.name,"text","required")
        });
    });

    on("article-move",async ({id}) => {
        await flushDraft();
        moveArticleDialog(id || state.articleId);
    });

    on("article-save",async () => {
        await flushDraft();
        closeDialog();
        notify("Preserved.","All article changes saved.");
    });

    on("article-delete-confirm",({id}) => {
        confirmDialog(
            "Delete article?",
            "This article and all subordinate articles and folders will be deleted. Existing references will remain marked as unresolved.",
            "article-delete",id
        );
    });

    on("article-delete",async ({id}) => {
        const ids = articleDescendants(id);

        if (ids.has(state.articleId)) {
            clearTimeout(state.saveTimer);
            state.draft = null;
            state.dirty = false;
            state.articleId = null;
        }

        await mutate(data => {
            data.articles = data.articles.filter(a => !ids.has(a.id));
            data.folders = (data.folders || []).filter(f =>
                !ids.has(f.parentArticleId));
        });

        await returnToArchive();
        notify("Article removed.");
    });

    on("article-duplicate",async ({id}) => {
        await flushDraft();

        const article = getArticle(id);
        if (!article) return;

        const copy = clone(article);
        copy.id = uid();
        copy.name += " — Copy";
        copy.createdAt = now();
        copy.updatedAt = now();
        copy.order = Date.now();

        copy.blocks.forEach(b => b.id = uid());

        await mutate(data => data.articles.push(copy));
        await openArticle(copy.id,true);
    });

    on("folder-create",({id}) => {
        formDialog({
            title:"New subcategory.",
            kicker:getArticle(id)?.name,
            form:"folder-create",
            body:hidden("parentArticleId",id)+
                field("Folder name","name","","text","required"),
            submit:"Create"
        });
    });

    on("folder-toggle",({id}) => {
        state.expandedFolders.has(id)
            ? state.expandedFolders.delete(id)
            : state.expandedFolders.add(id);

        renderCollection();
    });

    on("folder-add-article",({id}) => {
        const folder = (archive().folders || []).find(f => f.id === id);
        const parent = getArticle(folder?.parentArticleId);

        if (folder && parent) {
            createArticleDialog(parent.categoryId,parent.id,folder.id);
        }
    });

    on("folder-options",({id}) => {
        const folder = (archive().folders || []).find(f => f.id === id);
        if (!folder) return;

        openDialog({
            title:folder.name,
            kicker:"Subcategory management",
            body:`<div class="archive-action-list">
                ${button("Rename folder","folder-rename",id)}
                ${button("Add article","folder-add-article",id)}
                ${button("Remove folder","folder-delete-confirm",id)}
                ${button("Return to collection","collection-return")}
            </div>`
        });
    });

    on("folder-rename",({id}) => {
        const f = archive().folders.find(f => f.id === id);
        if (!f) return;

        formDialog({
            title:"Rename folder.",
            form:"folder-rename",
            body:hidden("id",id)+field("Name","name",f.name,"text","required")
        });
    });

    on("folder-delete-confirm",({id}) => {
        confirmDialog(
            "Remove folder?",
            "Articles inside this folder will remain as direct subarticles.",
            "folder-delete",id
        );
    });

    on("folder-delete",async ({id}) => {
        await mutate(data => {
            data.folders = data.folders.filter(f => f.id !== id);

            data.articles.forEach(a => {
                if (a.folderId === id) a.folderId = null;
            });
        });

        openCollection(state.categoryId,true);
    });

    on("block-menu",blockMenu);
    on("block-add",({id}) => addBlock(id));
    on("block-up",({id}) => moveBlock(id,-1));
    on("block-down",({id}) => moveBlock(id,1));
    on("block-duplicate",({id}) => duplicateBlock(id));
    on("block-style",({id}) => blockStyleDialog(id));

    on("block-delete",({id}) => {
        if (!confirm("Remove this content block?")) return;

        state.draft.blocks = state.draft.blocks.filter(b => b.id !== id);

        markDirty();
        renderBlocks();
    });

    ["add-row","remove-row","add-column","remove-column"]
        .forEach(operation => {
            on("table-"+operation,({id}) => modifyTable(id,operation));
        });

    on("image-add",({id}) => addImages(id));

    on("image-remove",({id}) => {
        const [blockId,index] = id.split(":");
        const block = getBlock(blockId);

        if (!block) return;

        block.images.splice(Number(index),1);

        markDirty();
        renderBlocks();
    });

    on("format-command",({id}) => formatCommand(id));
    on("inline-effects",inlineEffects);

    on("mention-picker",mentionPicker);
    on("mention-dismiss",removeMentionSuggestions);
    on("mention-insert",({id}) => insertMention(id));

    on("mention-picker-select",({id}) => {
        const [,articleId,mode] = id.split("|");
        closeDialog();
        insertMention(articleId,mode);
    });

    on("mention-open",({id,element}) => {
        if (state.editing) return;

        return element.dataset.refMode === "direct"
            ? openArticle(id)
            : articlePreview(id);
    });

    on("article-preview",({id}) => articlePreview(id));

    on("reference-add",({id}) => articlePicker("reference-select",id));

    on("reference-select",({id}) => {
        const [blockId,articleId,mode] = id.split("|");

        const block = getBlock(blockId);
        const article = getArticle(articleId);

        if (!block || !article) return;

        block.references ||= [];

        if (!block.references.some(r => r.id === articleId)) {
            block.references.push({
                id:articleId,
                name:article.name,
                mode
            });
        }

        closeDialog();
        markDirty();
        renderBlocks();
    });

    on("reference-remove",({id}) => {
        const [blockId,index] = id.split(":");
        const block = getBlock(blockId);
        if (!block) return;

        block.references.splice(Number(index),1);
        markDirty();
        renderBlocks();
    });

    on("appearance-menu",appearanceMenu);
    on("appearance-typography",typographyDialog);
    on("appearance-images",appearanceImages);
    on("appearance-layout",appearanceLayout);

    on("appearance-image-upload",({id}) => {
        const articleId = state.articleId;

        chooseImage(async files => {
            if (state.articleId !== articleId) return;
            setAppearance({[id]:files[0]},false);
            appearanceImages();
        });
    });

    on("appearance-image-remove",({id}) => {
        setAppearance({[id]:""},false);
        appearanceImages();
    });

    on("appearance-reset",() => {
        if (!confirm("Reset this article's appearance?")) return;

        state.draft.appearance = {...DEFAULT_APPEARANCE};

        closeDialog();
        markDirty();
        renderArticle();
    });

    on("preset-save",() => {
        formDialog({
            title:"Save appearance.",
            kicker:"Reusable preset",
            form:"preset-save",
            body:field("Preset name","name","","text","required")
        });
    });

    on("preset-list",presetList);

    on("preset-apply",({id}) => {
        if (!state.draft) {
            notify("Open an article first.");
            return;
        }

        const preset = (archive().presets || []).find(p => p.id === id);
        if (preset) setAppearance(clone(preset.appearance));
    });

    on("preset-delete",async ({id}) => {
        if (!confirm("Delete this appearance preset?")) return;

        await mutate(data => {
            data.presets = data.presets.filter(p => p.id !== id);
        });

        presetList();
    });

    on("storage-persist",async () => {
        const granted = await navigator.storage?.persist?.();

        notify(
            granted ? "Persistent storage enabled." : "Storage unchanged.",
            granted
                ? "The browser granted persistent storage."
                : "Continue exporting regular backups."
        );
    });

    /* =====================================================
       22 — FORM HANDLERS
       ===================================================== */

    function requiredName(values) {
        const name = String(values.get("name") || "").trim();

        if (!name) throw new Error("A name is required.");
        if (name.length > 250) throw new Error("Name is too long.");

        return name;
    }

    form("category-create",async values => {
        const name = requiredName(values);

        await mutate(data => {
            const parentId = values.get("parentId") || null;

            data.categories.push({
                id:uid(),
                name,
                parentId,
                createdAt:now(),
                updatedAt:now()
            });

            if (parentId) {
                data.preferences.expanded = [...new Set([
                    ...(data.preferences.expanded || []),
                    parentId
                ])];
            }
        });

        closeDialog();
        renderCategoryList();
    });

    form("category-rename",async values => {
        const name = requiredName(values);

        await mutate(data => {
            const category = data.categories.find(c =>
                c.id === values.get("id"));

            if (category) {
                category.name = name;
                category.updatedAt = now();
            }
        });

        closeDialog();
        renderCategoryList();
    });

    form("category-move",async values => {
        const id = values.get("id");
        const parentId = values.get("parentId") || null;

        if (categoryDescendants(id).has(parentId)) {
            throw new Error("A category cannot contain itself.");
        }

        await mutate(data => {
            const category = data.categories.find(c => c.id === id);
            if (category) category.parentId = parentId;
        });

        closeDialog();
        renderCategoryList();
    });

    form("article-create",async values => {
        await flushDraft();

        const article = {
            id:uid(),
            name:requiredName(values),
            subtitle:"",
            categoryId:values.get("categoryId"),
            parentArticleId:values.get("parentArticleId") || null,
            folderId:values.get("folderId") || null,
            order:Date.now(),
            blocks:[],
            appearance:{...DEFAULT_APPEARANCE},
            createdAt:now(),
            updatedAt:now()
        };

        await mutate(data => data.articles.push(article));

        if (article.parentArticleId) {
            state.expandedArticles.add(article.parentArticleId);
        }

        if (article.folderId) {
            state.expandedFolders.add(article.folderId);
        }

        await openArticle(article.id,true);
    });

    form("article-rename",async values => {
        const id = values.get("id");
        const name = requiredName(values);

        await flushDraft();

        await mutate(data => {
            const a = data.articles.find(a => a.id === id);
            if (a) {
                a.name = name;
                a.updatedAt = now();
            }
        });

        if (state.articleId === id) {
            state.draft = clone(getArticle(id));
            closeDialog();
            renderArticle();
        } else {
            openCollection(state.categoryId,true);
        }
    });

    form("article-move",async values => {
        await flushDraft();

        const id = values.get("id");
        const folderId = values.get("folderId") || null;
        let parentId = values.get("parentArticleId") || null;
        let categoryId = values.get("categoryId");

        if (folderId) {
            const folder = archive().folders.find(f => f.id === folderId);
            if (!folder) throw new Error("Folder not found.");

            parentId = folder.parentArticleId;
        }

        if (parentId) {
            const parent = getArticle(parentId);
            if (!parent) throw new Error("Parent article not found.");

            categoryId = parent.categoryId;
        }

        const descendants = articleDescendants(id);

        if (descendants.has(parentId)) {
            throw new Error("An article cannot contain itself.");
        }

        await mutate(data => {
            data.articles.forEach(a => {
                if (descendants.has(a.id)) a.categoryId = categoryId;

                if (a.id === id) {
                    a.parentArticleId = parentId;
                    a.folderId = folderId;
                    a.updatedAt = now();
                }
            });
        });

        if (state.articleId === id) {
            state.draft = clone(getArticle(id));
            state.categoryId = categoryId;

            closeDialog();
            renderArticle();
        } else {
            openCollection(state.categoryId,true);
        }
    });

    form("folder-create",async values => {
        const parentId = values.get("parentArticleId");

        const folder = {
            id:uid(),
            name:requiredName(values),
            parentArticleId:parentId,
            createdAt:now()
        };

        await mutate(data => {
            data.folders ||= [];
            data.folders.push(folder);
        });

        state.expandedArticles.add(parentId);
        state.expandedFolders.add(folder.id);

        closeDialog();

        if (state.page === "article") renderArticle();
        else openCollection(state.categoryId,true);
    });

    form("folder-rename",async values => {
        const name = requiredName(values);

        await mutate(data => {
            const folder = data.folders.find(f => f.id === values.get("id"));
            if (folder) folder.name = name;
        });

        openCollection(state.categoryId,true);
    });

    form("block-style",values => {
        const block = getBlock(values.get("id"));
        if (!block) return;

        block.style = readStyle(values);

        closeDialog();
        markDirty();
        renderBlocks();
    });

    form("inline-effects",applyInlineEffects);

    form("appearance-typography",values => {
        const patch = Object.fromEntries(values);

        patch.titleSize = Number(patch.titleSize);
        patch.subtitleSize = Number(patch.subtitleSize);
        patch.titleWeight = Number(patch.titleWeight);

        setAppearance(patch);
    });

    form("appearance-images",values => {
        setAppearance({
            bannerHeight:Number(values.get("bannerHeight")),
            bannerFade:Number(values.get("bannerFade")),
            background:safeColor(values.get("background"))
        });
    });

    form("appearance-layout",values => {
        setAppearance({
            width:values.get("width"),
            divider:values.get("divider"),
            showDates:values.has("showDates"),
            showBreadcrumb:values.has("showBreadcrumb"),
            showBacklinks:values.has("showBacklinks")
        });
    });

    form("preset-save",async values => {
        const preset = {
            id:uid(),
            name:requiredName(values),
            appearance:appearance(state.draft),
            createdAt:now()
        };

        await mutate(data => {
            data.presets ||= [];
            data.presets.push(preset);
        });

        closeDialog();
        notify("Appearance preserved.","Your preset is ready to reuse.");
    });

    /* =====================================================
       23 — DELEGATED EVENTS
       ===================================================== */

    function resizeTextareas() {
        $$(".ae-title-input").forEach(element => {
            element.style.height = "auto";
            element.style.height = element.scrollHeight+"px";
        });
    }

    function handleInput(event) {
        const element = event.target;

        switch (element.id) {
            case "archive-search":
                state.search = element.value;
                renderCategoryList();
                return;

            case "collection-search":
                state.collectionSearch = element.value;
                renderCollection();
                return;

            case "global-search":
                renderIndexResults(element.value);
                return;

            case "reference-search":
                renderReferenceResults(
                    element.value,
                    element.dataset.pickerAction,
                    element.dataset.pickerId
                );
                return;
        }

        if (!state.draft || !state.editing) return;

        if (element.dataset.profileField) {
            state.draft[element.dataset.profileField] = element.value;
            markDirty();
            resizeTextareas();
            return;
        }

        const editor = element.closest(".ae-rich-editor");

        if (editor) {
            syncEditor(editor);
            rememberSelection();

            if (!event.isComposing) detectMention(editor);
            return;
        }

        if (element.dataset.blockId) {
            const block = getBlock(element.dataset.blockId);
            if (!block) return;

            block[element.dataset.blockField] = element.value;
            markDirty();
        }

        if (element.dataset.tableId) {
            const block = getBlock(element.dataset.tableId);

            if (block) {
                block.rows[Number(element.dataset.row)]
                    [Number(element.dataset.column)] = element.value;

                markDirty();
            }
        }

        if (element.dataset.imageCaption) {
            const block = getBlock(element.dataset.imageCaption);

            if (block) {
                block.images[Number(element.dataset.imageIndex)]
                    .caption = element.value;

                markDirty();
            }
        }
    }

    function handleChange(event) {
        const element = event.target;

        if (element.id === "collection-sort") {
            state.sort = element.value;
            renderCollection();
        }

        if (element.id === "collection-descendants") {
            state.descendants = element.checked;
            renderCollection();
        }

        if (element.dataset.formatSelect && element.value) {
            formatCommand(element.dataset.formatSelect,element.value);
        }

        if (element.dataset.blockId && element.tagName === "SELECT") {
            renderBlocks();
        }

        if (element.dataset.blockField === "height") {
            renderBlocks();
        }
    }

    let actionBusy = false;

    async function handleClick(event) {
        const element = event.target.closest("[data-action]");

        if (!element || element.disabled ||
            element.getAttribute("aria-disabled") === "true") return;

        const handler = actions.get(element.dataset.action);
        if (!handler || actionBusy) return;

        event.preventDefault();

        actionBusy = true;

        try {
            await handler({
                id:element.dataset.id || "",
                element,
                event
            });
        } catch (error) {
            report(error);
        } finally {
            actionBusy = false;
        }
    }

    async function handleSubmit(event) {
        const handler = forms.get(event.target.dataset.form);
        if (!handler) return;

        event.preventDefault();

        if (actionBusy) return;
        actionBusy = true;

        try {
            await handler(new FormData(event.target),event.target);
        } catch (error) {
            report(error);
        } finally {
            actionBusy = false;
        }
    }

    function bindEvents() {
        document.addEventListener("click",handleClick);
        document.addEventListener("submit",handleSubmit);
        document.addEventListener("input",handleInput);
        document.addEventListener("change",handleChange);

        document.addEventListener("selectionchange",rememberSelection);

        document.addEventListener("pointerdown",event => {
            if (event.target.closest(
                ".ae-composer-toolbar,.ae-mention-suggestions"
            )) {
                rememberSelection();

                if (event.target.closest("button")) {
                    event.preventDefault();
                }
            }
        });

        document.addEventListener("paste",event => {
            const editor = event.target.closest(".ae-rich-editor");
            if (!editor) return;

            event.preventDefault();

            const text = event.clipboardData.getData("text/plain");
            document.execCommand("insertText",false,text);

            syncEditor(editor);
        });

        document.addEventListener("keydown",event => {
            if (event.key === "Enter" &&
                event.target.matches('[role="link"][data-action]')) {
                event.preventDefault();
                event.target.click();
            }

            if (event.key === "Escape") {
                removeMentionSuggestions();
            }
        });

        $("#backup-input").addEventListener("change",event => {
            handleImport(event.target.files[0]).catch(report);
        });

        $("#image-input").addEventListener("change",async event => {
            const callback = state.imageCallback;
            state.imageCallback = null;

            if (!callback || !event.target.files.length) return;

            try {
                const images = [];

                for (const file of event.target.files) {
                    images.push(await prepareImage(file));
                }

                await callback(images);
            } catch (error) {
                report(error);
            }
        });

        dialog.addEventListener("click",event => {
            if (event.target !== dialog) return;

            const rect = dialog.getBoundingClientRect();

            if (event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom) {
                closeDialog();
            }
        });

        window.addEventListener("resize",resizeTextareas);

        document.addEventListener("visibilitychange",() => {
            if (document.visibilityState === "hidden") {
                flushDraft().catch(console.error);
            }
        });

        window.addEventListener("pagehide",() => {
            flushDraft().catch(console.error);
        });

        window.addEventListener("beforeunload",event => {
            if (state.dirty) {
                event.preventDefault();
                event.returnValue = "";
            }
        });
    }

    /* =====================================================
       24 — MODULE REGISTRATION
       ===================================================== */

    pages.set("archive",renderArchive);
    pages.set("article",renderArticle);
    pages.set("collections",renderIndex);
    pages.set("settings",renderSettings);

    menuActions.set("archive",() => showPage("archive"));
    menuActions.set("collections",() => showPage("collections"));
    menuActions.set("settings",() => showPage("settings"));
    menuActions.set("export",exportWorld);
    menuActions.set("import",importWorld);

    /* =====================================================
       25 — PUBLIC APPLICATION API

       Future modules can be appended after this file.
       ===================================================== */

    A.app = {
        getDatabase,
        getModule,
        updateDatabase,
        updateModule,
        replaceDatabase,

        save:flushDraft,
        exportWorld,
        importWorld,

        notify,
        report,

        escape:esc,
        icon,
        button,
        iconButton,

        openDialog,
        closeDialog,
        formDialog,

        openArticle,
        openCollection,
        articlePreview,

        getCategory,
        getArticle,
        categoryPath,
        referenceIds,

        prepareImage,
        safeImage,
        cleanHTML,

        showMenu,

        async openArchive() {
            await flushDraft();
            closeDialog();
            showPage("archive");
        },

        async navigate(name) {
            await flushDraft();
            closeDialog();

            if (name === "menu") await showMenu();
            else showPage(name);
        },

        getPage() {
            return state.page;
        },

        getArticleId() {
            return state.articleId;
        },

        registerPage(name,renderer) {
            pages.set(name,renderer);
        },

        registerAction(name,handler) {
            actions.set(name,handler);
        },

        registerForm(name,handler) {
            forms.set(name,handler);
        },

        registerBlock(name,config) {
            customBlocks.set(name,config);
        },

        registerMenuAction(name,handler) {
            menuActions.set(name,handler);
            if (state.initialized) renderMenu();
        },

        registerStartup(name,handler) {
            startupHooks.set(name,handler);
        },

        subscribe(listener) {
            subscribers.add(listener);
            return () => subscribers.delete(listener);
        },

        refresh() {
            if (state.page === "menu") renderMenu();
            else pages.get(state.page)?.();
        }
    };

    /* =====================================================
       26 — STARTUP
       ===================================================== */

    async function init() {
        if (state.initialized) return;

        menuRoot = $("#aether-menu-root");
        pageRoot = $("#aether-page-root");
        dialog = $("#aether-dialog");
        notifications = $("#notification-root");

        try {
            state.database = await A.storage.load();

            if (!state.database) {
                state.database = await A.storage.save(A.data.create());
            }

            for (const handler of startupHooks.values()) {
                await handler(A.app);
            }

            bindEvents();
            renderMenu();

            state.initialized = true;

        } catch (error) {
            console.error(error);

            menuRoot.innerHTML = `
                <div class="archive-container">
                    <header class="archive-heading">
                        <h1>Aether.</h1>
                    </header>

                    ${empty(
                        "The world could not be opened.",
                        error.message
                    )}

                    <p>Existing saved data has not been automatically reset.</p>

                    <button id="aether-retry" class="archive-button">
                        Retry
                    </button>

                    <button id="aether-recovery" class="archive-button">
                        Preserve existing data
                    </button>
                </div>`;

            $("#aether-retry")?.addEventListener("click",() => location.reload());

            $("#aether-recovery")?.addEventListener("click",async () => {
                try {
                    const raw = await A.storage.rawRecovery();

                    if (!raw) throw new Error("No recovery data available.");

                    downloadJSON(
                        typeof raw === "string"
                            ? raw : JSON.stringify(raw,null,2),
                        "Aether-Recovery.json"
                    );
                } catch (error) {
                    report(error);
                }
            });

            report(error);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",init,{once:true});
    } else {
        queueMicrotask(init);
    }

})();

/* =========================================================
   END — AETHER V2.2

   FUTURE MODULE EXTENSION POINT

   Aether.app.registerPage(...)
   Aether.app.registerAction(...)
   Aether.app.registerForm(...)
   Aether.app.registerBlock(...)
   Aether.app.registerMenuAction(...)
   Aether.app.registerStartup(...)

   Additional modules may be appended below.
   ========================================================= */


/* =========================================================
   AETHER — V2.7
   WORLDBUILDING SUITE EXTENSION
   Append below the existing V2.2 application.
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether;
    const app = A.app;

    const MODULE = "worldbuilding";

    const $ = selector =>
        document.querySelector(selector);

    const esc = value =>
        app.escape(String(value ?? ""));

    const clone = value =>
        JSON.parse(JSON.stringify(value));

    const uid = () =>
        globalThis.crypto?.randomUUID?.() ||
        Date.now().toString(36) +
        Math.random().toString(36).slice(2);

    const now = () =>
        new Date().toISOString();

    const defaults = () => ({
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
    });

    A.data.registerExtension(MODULE, {
        create: defaults
    });

    const state = {
        search: "",
        collection: "",
        network: "",
        calendar: "",
        property: "",
        comparison: new Set(),
        zoom: 1,
        chart: "bar",
        relationshipFilter: "",
        timelineFilter: "",
        dragging: null
    };

    const modules = [
        {
            id: "collections",
            number: "01",
            name: "Collections",
            subtitle: "Curated & dynamic libraries",
            symbol: "◇"
        },
        {
            id: "intelligence",
            number: "02",
            name: "Intelligence",
            subtitle: "Properties, aliases & tags",
            symbol: "✧"
        },
        {
            id: "nexus",
            number: "03",
            name: "Nexus",
            subtitle: "Relationships & family trees",
            symbol: "⌘"
        },
        {
            id: "chronicle",
            number: "04",
            name: "Chronicle",
            subtitle: "Calendars, eras & history",
            symbol: "◷"
        },
        {
            id: "codex",
            number: "05",
            name: "Codex",
            subtitle: "Statistics & comparisons",
            symbol: "▥"
        },
        {
            id: "templates",
            number: "06",
            name: "Templates",
            subtitle: "Reusable article compositions",
            symbol: "▤"
        }
    ];

    function database() {
        return app.getDatabase();
    }

    function world() {
        return database().modules[MODULE] || defaults();
    }

    function archive() {
        return database().modules.archive;
    }

    function articles() {
        return archive().articles || [];
    }

    function article(id) {
        return articles().find(a => a.id === id);
    }

    function articleName(id) {
        return article(id)?.name || "Missing article";
    }

    function profile(id) {
        return world().profiles[id] || {
            aliases: [],
            tags: [],
            values: {}
        };
    }

    function ensureProfile(data, id) {

        if (!data.profiles[id]) {

            data.profiles[id] = {
                aliases: [],
                tags: [],
                values: {}
            };

        }

        return data.profiles[id];

    }

    async function change(updater, refresh = true) {

        await app.updateDatabase(db => {

            if (!db.modules[MODULE]) {
                db.modules[MODULE] = defaults();
            }

            updater(db.modules[MODULE], db);

        }, MODULE);

        if (refresh) app.refresh();

    }

    function notify(message) {
        app.notify("Aether", message);
    }

    function btn(label, action, id = "", primary = false) {

        return `
            <button type="button"
                class="archive-button ${primary ? "is-primary" : ""}"
                data-action="wb-${esc(action)}"
                data-id="${esc(id)}">
                ${esc(label)}
            </button>`;

    }

    function field(label, name, value = "", type = "text") {

        return `
            <label class="ae-form-field">
                <span>${esc(label)}</span>
                <input class="archive-field"
                    type="${esc(type)}"
                    name="${esc(name)}"
                    value="${esc(value)}">
            </label>`;

    }

    function textarea(label, name, value = "") {

        return `
            <label class="ae-form-field">
                <span>${esc(label)}</span>
                <textarea class="archive-field"
                    name="${esc(name)}"
                    rows="3">${esc(value)}</textarea>
            </label>`;

    }

    function select(label, name, options, selected = "") {

        return `
            <label class="ae-form-field">
                <span>${esc(label)}</span>
                <select class="archive-select"
                    name="${esc(name)}">

                    ${options.map(option => `
                        <option
                            value="${esc(option.value)}"
                            ${String(option.value) === String(selected)
                                ? "selected" : ""}>
                            ${esc(option.label)}
                        </option>
                    `).join("")}

                </select>
            </label>`;

    }

    function articleOptions(blank = true) {

        return [
            ...(blank ? [{
                value: "",
                label: "Select article"
            }] : []),

            ...articles().map(a => ({
                value: a.id,
                label: a.name
            }))
        ];

    }

    function empty(title, description = "") {

        return `
            <div class="archive-empty">
                <div class="archive-empty-symbol">◇</div>
                <h3>${esc(title)}</h3>
                <p>${esc(description)}</p>
            </div>`;

    }

    function form(title, body, callback) {

        app.closeDialog();

        app.openDialog({
            title,
            kicker: "Worldbuilding Suite",
            body: `
                <form id="wb-dialog-form">
                    ${body}
                    <div class="wb-form-actions">
                        <button type="submit"
                            class="archive-button is-primary">
                            Save
                        </button>
                    </div>
                </form>`
        });

        const element = $("#wb-dialog-form");

        element?.addEventListener("submit", async event => {

            event.preventDefault();

            const submit =
                element.querySelector("[type=submit]");

            submit.disabled = true;

            try {

                await callback(
                    Object.fromEntries(new FormData(element))
                );

                app.closeDialog();
                app.refresh();

            } catch (error) {

                app.report(error);
                submit.disabled = false;

            }

        });

    }

    function requireName(value) {

        const name = String(value || "").trim();

        if (!name) {
            throw new Error("A name is required.");
        }

        return name;

    }

    function removeFrom(list, id) {

        const index = list.findIndex(item => item.id === id);

        if (index >= 0) list.splice(index, 1);

    }

    function confirmRemove(title, callback) {

        form(
            title,
            `<p>This removes the selected entry.
                Your original archive articles remain intact.</p>`,
            callback
        );

    }

    function on(action, handler) {

        app.registerAction(
            "wb-" + action,
            async context => {

                try {
                    await handler(context);
                } catch (error) {
                    app.report(error);
                }

            }
        );

    }

    function navigate(page) {

        state.search = "";

        return app.navigate("wb-" + page);

    }

    /* =====================================================
       01 — SHARED WORKSPACE
       ===================================================== */

    function page(title, subtitle, content, tools = "") {

        $("#aether-page-root").innerHTML = `
            <section class="archive-page wb-page">

                <div class="archive-container wb-container">

                    <div class="archive-topbar">

                        <button class="archive-back"
                            data-action="wb-hub">
                            ‹ Worldbuilding
                        </button>

                        <span class="archive-eyebrow">
                            AETHER / V2.7
                        </span>

                    </div>

                    <header class="archive-heading wb-heading">

                        <h1>${esc(title)}</h1>
                        <p>${esc(subtitle)}</p>

                    </header>

                    ${tools ? `
                        <div class="wb-toolbar">
                            ${tools}
                        </div>
                    ` : ""}

                    ${content}

                    <footer class="archive-footer">
                        AETHER — WORLDBUILDING SUITE
                    </footer>

                </div>

            </section>`;

    }

    function renderHub() {

        const data = world();

        page(
            "Worldbuilding",
            "A thousand stories. One world.",
            `
                <div class="wb-overview">

                    <div>
                        <strong>${articles().length}</strong>
                        <span>Articles</span>
                    </div>

                    <div>
                        <strong>${data.relationships.length}</strong>
                        <span>Connections</span>
                    </div>

                    <div>
                        <strong>${data.events.length}</strong>
                        <span>Events</span>
                    </div>

                </div>

                <div class="wb-module-grid">

                    ${modules.map(module => `
                        <button class="wb-module-card"
                            data-action="wb-navigate"
                            data-id="${module.id}">

                            <div class="wb-module-top">
                                <span>${module.number}</span>
                                <span>${module.symbol}</span>
                            </div>

                            <h2>${module.name}</h2>
                            <p>${module.subtitle}</p>

                        </button>
                    `).join("")}

                </div>
            `,
            btn("Main menu", "menu") +
            btn("Archive", "archive")
        );

    }

    on("hub", () => navigate("hub"));
    on("navigate", ({id}) => navigate(id));
    on("menu", () => app.showMenu());
    on("archive", () => app.openArchive());
    on("article", ({id}) => app.openArticle(id));

    app.registerMenuAction(
        "collections",
        () => navigate("hub")
    );

    /* =====================================================
       02 — ARTICLE SEARCH
       ===================================================== */

    function searchableText(a) {

        const p = profile(a.id);

        const text = (a.blocks || [])
            .map(block => {

                const element =
                    document.createElement("template");

                element.innerHTML =
                    String(block.text || "");

                return [
                    block.label || "",
                    element.content.textContent || ""
                ].join(" ");

            }).join(" ");

        return [
            a.name,
            a.subtitle,
            ...p.aliases,
            ...p.tags,
            ...Object.values(p.values),
            text
        ].join(" ").toLowerCase();

    }

    function searchArticles(query) {

        const words = String(query || "")
            .toLowerCase()
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        return articles().filter(a => {

            const text = searchableText(a);

            return words.every(word =>
                text.includes(word)
            );

        });

    }

    function articleRow(a, tools = "") {

        const p = profile(a.id);

        return `
            <div class="wb-article-row">

                <div class="wb-article-main">

                    <button class="wb-article-name"
                        data-action="wb-article"
                        data-id="${esc(a.id)}">

                        ${esc(a.name)}

                    </button>

                    ${a.subtitle ? `
                        <small>${esc(a.subtitle)}</small>
                    ` : ""}

                    ${p.tags.length ? `
                        <div class="wb-tags">
                            ${p.tags.map(tag => `
                                <span>${esc(tag)}</span>
                            `).join("")}
                        </div>
                    ` : ""}

                </div>

                <div class="wb-row-actions">
                    ${tools}
                </div>

            </div>`;

    }

    function searchBox(placeholder = "Search articles...") {

        return `
            <div class="archive-search wb-search">
                <input id="wb-search"
                    value="${esc(state.search)}"
                    placeholder="${esc(placeholder)}">
            </div>`;

    }

    function bindSearch(renderer) {

        $("#wb-search")?.addEventListener(
            "input",
            event => {

                state.search = event.target.value;
                renderer();

            }
        );

    }

    /* =====================================================
       03 — STRUCTURED PROPERTIES
       ===================================================== */

    const propertyTypes = [
        ["text", "Text"],
        ["number", "Number"],
        ["percentage", "Percentage"],
        ["measurement", "Measurement"],
        ["choice", "Selection"],
        ["boolean", "Yes / No"],
        ["date", "Date"],
        ["color", "Color"],
        ["reference", "Article reference"]
    ];

    function propertyInput(definition, value = "") {

        const name = "property-" + definition.id;

        switch (definition.type) {

            case "choice":

                return select(
                    definition.name,
                    name,
                    [
                        {value: "", label: "Not specified"},
                        ...definition.options.map(option => ({
                            value: option,
                            label: option
                        }))
                    ],
                    value
                );

            case "boolean":

                return select(
                    definition.name,
                    name,
                    [
                        {value: "", label: "Not specified"},
                        {value: "yes", label: "Yes"},
                        {value: "no", label: "No"}
                    ],
                    value
                );

            case "reference":

                return select(
                    definition.name,
                    name,
                    articleOptions(),
                    value
                );

            case "number":
            case "measurement":
            case "percentage":

                return `
                    <label class="ae-form-field">
                        <span>
                            ${esc(definition.name)}
                            ${definition.unit
                                ? `(${esc(definition.unit)})`
                                : ""}
                        </span>

                        <input class="archive-field"
                            type="number"
                            step="any"
                            name="${esc(name)}"
                            value="${esc(value)}">

                    </label>`;

            default:

                return field(
                    definition.name,
                    name,
                    value
                );

        }

    }

    function editProperty(id = "") {

        const old = world().properties
            .find(p => p.id === id);

        form(
            old ? "Edit property" : "New property",
            field("Property name", "name", old?.name) +

            select(
                "Data type",
                "type",
                propertyTypes.map(([value, label]) => ({
                    value,
                    label
                })),
                old?.type || "text"
            ) +

            field("Unit", "unit", old?.unit) +

            textarea(
                "Selection options — one per line",
                "options",
                old?.options?.join("\n")
            ),

            async values => {

                const entry = {
                    id: old?.id || uid(),
                    name: requireName(values.name),
                    type: values.type,
                    unit: values.unit.trim(),
                    options: values.options
                        .split("\n")
                        .map(s => s.trim())
                        .filter(Boolean)
                };

                await change(data => {

                    const index = data.properties
                        .findIndex(p => p.id === entry.id);

                    if (index >= 0) {
                        data.properties[index] = entry;
                    } else {
                        data.properties.push(entry);
                    }

                }, false);

            }
        );

    }

    function editProfile(id) {

        const a = article(id);

        if (!a) return;

        const p = profile(id);
        const definitions = world().properties;

        form(
            a.name,

            textarea(
                "Aliases — one per line",
                "aliases",
                p.aliases.join("\n")
            ) +

            textarea(
                "Tags — one per line",
                "tags",
                p.tags.join("\n")
            ) +

            `<h3 class="ae-form-heading">
                Structured properties
            </h3>` +

            definitions.map(definition =>
                propertyInput(
                    definition,
                    p.values[definition.id] ?? ""
                )
            ).join(""),

            async values => {

                await change(data => {

                    const target =
                        ensureProfile(data, id);

                    target.aliases = [
                        ...new Set(
                            values.aliases
                                .split("\n")
                                .map(s => s.trim())
                                .filter(Boolean)
                        )
                    ];

                    target.tags = [
                        ...new Set(
                            values.tags
                                .split("\n")
                                .map(s => s.trim())
                                .filter(Boolean)
                        )
                    ];

                    definitions.forEach(definition => {

                        const value =
                            values["property-" + definition.id];

                        if (value === "") {

                            delete target.values[definition.id];

                        } else {

                            target.values[definition.id] = value;

                        }

                    });

                }, false);

            }
        );

    }

    function renderIntelligence() {

        const data = world();

        page(
            "Intelligence",
            "Give your world structure.",
            `
                <h3 class="ae-form-heading">
                    Property definitions
                </h3>

                <div class="wb-list">

                    ${data.properties.map(p => `
                        <div class="wb-list-row">

                            <div>
                                <strong>${esc(p.name)}</strong>
                                <small>
                                    ${esc(p.type)}
                                    ${esc(p.unit)}
                                </small>
                            </div>

                            ${btn("Edit", "property-edit", p.id)}
                            ${btn("×", "property-delete", p.id)}

                        </div>
                    `).join("") || empty(
                        "No properties yet",
                        "Create optional properties for your articles."
                    )}

                </div>

                <h3 class="ae-form-heading">
                    Article index
                </h3>

                ${searchBox("Names, aliases, tags or content...")}

                <div id="wb-intelligence-results"></div>
            `,
            btn("New property", "property-new", "", true)
        );

        function results() {

            const found = searchArticles(state.search);

            $("#wb-intelligence-results").innerHTML =
                found.map(a =>
                    articleRow(
                        a,
                        btn("Properties", "profile-edit", a.id)
                    )
                ).join("") || empty("No matching articles");

        }

        results();
        bindSearch(results);

    }

    on("property-new", () => editProperty());

    on("property-edit", ({id}) => editProperty(id));

    on("profile-edit", ({id}) => editProfile(id));

    on("property-delete", ({id}) => {

        confirmRemove("Delete property?", async () => {

            await change(data => {

                removeFrom(data.properties, id);

                Object.values(data.profiles)
                    .forEach(p => delete p.values[id]);

            }, false);

        });

    });

    /* =====================================================
       04 — COLLECTIONS
       ===================================================== */

    function collectionArticles(collection) {

        if (collection.mode === "manual") {

            return articles().filter(a =>
                collection.members.includes(a.id)
            );

        }

        return articles().filter(a => {

            const p = profile(a.id);

            return collection.rules.every(rule => {

                let value = "";

                if (rule.property === "tag") {
                    value = p.tags.join(" ");
                } else if (rule.property === "name") {
                    value = a.name;
                } else {
                    value = p.values[rule.property] ?? "";
                }

                const actual = String(value).toLowerCase();
                const expected = String(rule.value).toLowerCase();

                switch (rule.operator) {

                    case "equals":
                        return actual === expected;

                    case "contains":
                        return actual.includes(expected);

                    case "greater":
                        return actual !== "" &&
                            Number(actual) > Number(expected);

                    case "less":
                        return actual !== "" &&
                            Number(actual) < Number(expected);

                    case "exists":
                        return actual !== "";

                    default:
                        return false;

                }

            });

        });

    }

    function editCollection(id = "") {

        const old = world().collections
            .find(c => c.id === id);

        form(
            old ? "Edit collection" : "New collection",

            field("Name", "name", old?.name) +

            textarea(
                "Description",
                "description",
                old?.description
            ) +

            select(
                "Collection type",
                "mode",
                [
                    {value: "manual", label: "Manual"},
                    {value: "dynamic", label: "Dynamic"}
                ],
                old?.mode || "manual"
            ),

            async values => {

                await change(data => {

                    const entry = {
                        id: old?.id || uid(),
                        name: requireName(values.name),
                        description: values.description,
                        mode: values.mode,
                        members: old?.members || [],
                        rules: old?.rules || []
                    };

                    const index = data.collections
                        .findIndex(c => c.id === entry.id);

                    if (index >= 0) {
                        data.collections[index] = entry;
                    } else {
                        data.collections.push(entry);
                    }

                    state.collection = entry.id;

                }, false);

            }
        );

    }

    function editCollectionMembers(id) {

        const collection = world().collections
            .find(c => c.id === id);

        if (!collection) return;

        form(
            "Collection members",

            articles().map(a => `
                <label class="ae-checkbox">
                    <input type="checkbox"
                        name="member-${esc(a.id)}"
                        ${collection.members.includes(a.id)
                            ? "checked" : ""}>
                    ${esc(a.name)}
                </label>
            `).join(""),

            async values => {

                await change(data => {

                    const target = data.collections
                        .find(c => c.id === id);

                    target.members = articles()
                        .filter(a => values["member-" + a.id])
                        .map(a => a.id);

                }, false);

            }
        );

    }

    function addRule(id) {

        form(
            "Collection rule",

            select(
                "Property",
                "property",
                [
                    {value: "tag", label: "Tags"},
                    {value: "name", label: "Article name"},
                    ...world().properties.map(p => ({
                        value: p.id,
                        label: p.name
                    }))
                ]
            ) +

            select(
                "Condition",
                "operator",
                [
                    {value: "equals", label: "Equals"},
                    {value: "contains", label: "Contains"},
                    {value: "greater", label: "Greater than"},
                    {value: "less", label: "Less than"},
                    {value: "exists", label: "Has a value"}
                ]
            ) +

            field("Value", "value"),

            async values => {

                await change(data => {

                    data.collections
                        .find(c => c.id === id)
                        .rules.push({
                            id: uid(),
                            ...values
                        });

                }, false);

            }
        );

    }

    function renderCollections() {

        const data = world();

        const current = data.collections
            .find(c => c.id === state.collection);

        page(
            "Collections",
            "Libraries without boundaries.",

            `
                <div class="wb-list">

                    ${data.collections.map(c => `
                        <div class="wb-list-row">

                            <button class="wb-article-name"
                                data-action="wb-collection-open"
                                data-id="${esc(c.id)}">

                                ${esc(c.name)}

                                <small>
                                    ${collectionArticles(c).length}
                                    articles · ${esc(c.mode)}
                                </small>

                            </button>

                            ${btn("Edit", "collection-edit", c.id)}
                            ${btn("×", "collection-delete", c.id)}

                        </div>
                    `).join("") || empty("No collections yet")}

                </div>

                ${current ? `

                    <h3 class="ae-form-heading">
                        ${esc(current.name)}
                    </h3>

                    <p>${esc(current.description)}</p>

                    <div class="wb-toolbar">

                        ${current.mode === "manual"
                            ? btn(
                                "Choose articles",
                                "collection-members",
                                current.id
                            )
                            : btn(
                                "Add rule",
                                "collection-rule",
                                current.id
                            )}

                    </div>

                    ${current.mode === "dynamic"
                        ? current.rules.map(rule => `
                            <div class="wb-list-row">

                                <small>
                                    ${esc(
                                        data.properties.find(
                                            p => p.id === rule.property
                                        )?.name || rule.property
                                    )}
                                    ${esc(rule.operator)}
                                    ${esc(rule.value)}
                                </small>

                                ${btn(
                                    "×",
                                    "rule-delete",
                                    current.id + ":" + rule.id
                                )}

                            </div>
                        `).join("")
                        : ""}

                    ${collectionArticles(current)
                        .map(a => articleRow(a))
                        .join("") || empty("No matching articles")}

                ` : ""}
            `,

            btn("New collection", "collection-new", "", true)
        );

    }

    on("collection-new", () => editCollection());

    on("collection-edit", ({id}) => editCollection(id));

    on("collection-open", ({id}) => {

        state.collection = id;
        renderCollections();

    });

    on("collection-members", ({id}) =>
        editCollectionMembers(id)
    );

    on("collection-rule", ({id}) => addRule(id));

    on("collection-delete", ({id}) => {

        confirmRemove("Delete collection?", async () => {

            await change(data => {
                removeFrom(data.collections, id);
            }, false);

            state.collection = "";

        });

    });

    on("rule-delete", async ({id}) => {

        const [collectionId, ruleId] = id.split(":");

        await change(data => {

            const collection = data.collections
                .find(c => c.id === collectionId);

            if (collection) {
                removeFrom(collection.rules, ruleId);
            }

        });

    });

    /* =====================================================
       05 — NEXUS RELATIONSHIPS
       ===================================================== */

    const relationshipTypes = [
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

    function editRelationship(id = "") {

        const old = world().relationships
            .find(r => r.id === id);

        form(
            old ? "Edit relationship" : "New relationship",

            select(
                "Source article",
                "source",
                articleOptions(),
                old?.source
            ) +

            select(
                "Relationship",
                "type",
                relationshipTypes.map(type => ({
                    value: type,
                    label: type
                })),
                old?.type || "Parent of"
            ) +

            field(
                "Custom relationship name",
                "custom",
                old?.custom
            ) +

            select(
                "Target article",
                "target",
                articleOptions(),
                old?.target
            ) +

            field("Start", "start", old?.start) +
            field("End", "end", old?.end) +

            textarea(
                "Description",
                "description",
                old?.description
            ),

            async values => {

                if (!article(values.source) ||
                    !article(values.target)) {

                    throw new Error(
                        "Select two existing articles."
                    );

                }

                if (values.source === values.target) {

                    throw new Error(
                        "Choose two different articles."
                    );

                }

                if (values.type === "Custom") {
                    requireName(values.custom);
                }

                const entry = {
                    id: old?.id || uid(),
                    ...values
                };

                await change(data => {

                    const index = data.relationships
                        .findIndex(r => r.id === entry.id);

                    if (index >= 0) {
                        data.relationships[index] = entry;
                    } else {
                        data.relationships.push(entry);
                    }

                }, false);

            }
        );

    }

    function relationLabel(r) {

        return r.type === "Custom"
            ? r.custom
            : r.type;

    }

    function relationColor(r) {

        if (["Parent of", "Sibling of", "Partner of"]
            .includes(r.type)) return "#c68d5d";

        if (r.type === "Enemy of") return "#bd7777";

        if (r.type === "Allied with") return "#7baaab";

        return "#9291ae";

    }

    function editNetwork() {

        form(
            "New relationship map",

            field("Map name", "name") +

            articles().map(a => `
                <label class="ae-checkbox">

                    <input type="checkbox"
                        name="node-${esc(a.id)}">

                    ${esc(a.name)}

                </label>
            `).join(""),

            async values => {

                const selected = articles()
                    .filter(a => values["node-" + a.id]);

                const entry = {
                    id: uid(),
                    name: requireName(values.name),
                    nodes: selected.map((a, index) => ({
                        articleId: a.id,
                        x: 110 + (index % 3) * 190,
                        y: 70 + Math.floor(index / 3) * 115
                    }))
                };

                await change(data => {

                    data.networks.push(entry);
                    state.network = entry.id;

                }, false);

            }
        );

    }

    function renderNetworkCanvas(network) {

        if (!network) {
            return empty(
                "No relationship map selected",
                "Create a map and choose its articles."
            );
        }

        const nodes = network.nodes.filter(n =>
            article(n.articleId)
        );

        const nodeMap = new Map(
            nodes.map(n => [n.articleId, n])
        );

        const relationships = world().relationships
            .filter(r =>
                nodeMap.has(r.source) &&
                nodeMap.has(r.target) &&
                (!state.relationshipFilter ||
                    r.type === state.relationshipFilter)
            );

        const width = Math.max(
            700,
            ...nodes.map(n => n.x + 130)
        );

        const height = Math.max(
            460,
            ...nodes.map(n => n.y + 90)
        );

        return `
            <div class="wb-canvas-viewport">

                <svg id="wb-network-svg"
                    width="${width * state.zoom}"
                    height="${height * state.zoom}"
                    viewBox="0 0 ${width} ${height}">

                    <defs>

                        <pattern id="wb-dot-pattern"
                            width="22"
                            height="22"
                            patternUnits="userSpaceOnUse">

                            <circle cx="1" cy="1" r="0.8"
                                fill="#7baaab"
                                opacity=".25"/>

                        </pattern>

                        <marker id="wb-arrow"
                            markerWidth="7"
                            markerHeight="7"
                            refX="6"
                            refY="3.5"
                            orient="auto">

                            <path d="M0 0 L7 3.5 L0 7"
                                fill="#7baaab"/>

                        </marker>

                    </defs>

                    <rect width="100%" height="100%"
                        fill="url(#wb-dot-pattern)"/>

                    ${relationships.map(r => {

                        const source = nodeMap.get(r.source);
                        const target = nodeMap.get(r.target);

                        return `
                            <g class="wb-network-edge"
                                data-source="${esc(r.source)}"
                                data-target="${esc(r.target)}">

                                <line
                                    x1="${source.x}"
                                    y1="${source.y}"
                                    x2="${target.x}"
                                    y2="${target.y}"
                                    stroke="${relationColor(r)}"
                                    stroke-width="1.5"/>

                                <text
                                    x="${(source.x + target.x) / 2}"
                                    y="${(source.y + target.y) / 2 - 8}"
                                    text-anchor="middle"
                                    fill="#b8cfcc"
                                    font-size="10">

                                    ${esc(relationLabel(r))}

                                </text>

                            </g>`;

                    }).join("")}

                    ${nodes.map(n => `
                        <g class="wb-network-node"
                            data-node="${esc(n.articleId)}"
                            transform="translate(${n.x} ${n.y})">

                            <rect x="-78" y="-25"
                                width="156" height="50"
                                rx="5"
                                fill="#172c36"
                                stroke="#7baaab"/>

                            <text x="0" y="4"
                                text-anchor="middle"
                                font-size="15"
                                font-family="Georgia"
                                fill="#e6bd8b">

                                ${esc(
                                    articleName(n.articleId)
                                        .slice(0, 22)
                                )}

                            </text>

                        </g>
                    `).join("")}

                </svg>

            </div>`;

    }

    function bindNetworkDrag(network) {

        const svg = $("#wb-network-svg");

        if (!svg || !network) return;

        let active = null;

        function point(event) {

            const p = svg.createSVGPoint();

            p.x = event.clientX;
            p.y = event.clientY;

            return p.matrixTransform(
                svg.getScreenCTM().inverse()
            );

        }

        svg.addEventListener("pointerdown", event => {

            const element = event.target
                .closest("[data-node]");

            if (!element) return;

            const node = network.nodes.find(n =>
                n.articleId === element.dataset.node
            );

            const p = point(event);

            active = {
                element,
                node,
                startX: p.x,
                startY: p.y,
                originalX: node.x,
                originalY: node.y,
                moved: false
            };

            svg.setPointerCapture(event.pointerId);

            event.preventDefault();

        });

        svg.addEventListener("pointermove", event => {

            if (!active) return;

            const p = point(event);

            const dx = p.x - active.startX;
            const dy = p.y - active.startY;

            if (Math.abs(dx) + Math.abs(dy) > 5) {
                active.moved = true;
            }

            active.node.x = Math.max(
                80,
                active.originalX + dx
            );

            active.node.y = Math.max(
                30,
                active.originalY + dy
            );

            active.element.setAttribute(
                "transform",
                `translate(${active.node.x} ${active.node.y})`
            );

            svg.querySelectorAll(".wb-network-edge")
                .forEach(edge => {

                    const source = network.nodes.find(n =>
                        n.articleId === edge.dataset.source
                    );

                    const target = network.nodes.find(n =>
                        n.articleId === edge.dataset.target
                    );

                    const line = edge.querySelector("line");
                    const text = edge.querySelector("text");

                    line.setAttribute("x1", source.x);
                    line.setAttribute("y1", source.y);
                    line.setAttribute("x2", target.x);
                    line.setAttribute("y2", target.y);

                    text.setAttribute(
                        "x",
                        (source.x + target.x) / 2
                    );

                    text.setAttribute(
                        "y",
                        (source.y + target.y) / 2 - 8
                    );

                });

        });

        async function finish() {

            if (!active) return;

            const drag = active;
            active = null;

            try {

                if (!drag.moved) {

                    await app.openArticle(
                        drag.node.articleId
                    );

                    return;

                }

                await change(data => {

                    const target = data.networks.find(n =>
                        n.id === network.id
                    );

                    if (target) {
                        target.nodes = clone(network.nodes);
                    }

                });

            } catch (error) {
                app.report(error);
            }

        }

        svg.addEventListener("pointerup", finish);

        svg.addEventListener("pointercancel", () => {
            active = null;
            renderNexus();
        });

    }

    function renderNexus() {

        const data = world();

        const network = data.networks
            .find(n => n.id === state.network);

        page(
            "Nexus",
            "Every existence is connected.",

            `
                <div class="wb-list">

                    ${data.networks.map(n => `
                        <div class="wb-list-row">

                            <button class="wb-article-name"
                                data-action="wb-network-open"
                                data-id="${esc(n.id)}">

                                ${esc(n.name)}

                            </button>

                            ${btn("×", "network-delete", n.id)}

                        </div>
                    `).join("")}

                </div>

                ${network ? `

                    <h3 class="ae-form-heading">
                        ${esc(network.name)}
                    </h3>

                    <div class="wb-toolbar">
                        ${btn("−", "zoom-out")}
                        ${btn(
                            Math.round(state.zoom * 100) + "%",
                            "zoom-reset"
                        )}
                        ${btn("+", "zoom-in")}
                        ${btn("Add nodes", "network-members", network.id)}
                    </div>

                    <label class="ae-form-field">

                        <span>Relationship filter</span>

                        <select id="wb-relation-filter"
                            class="archive-select">

                            <option value="">All relationships</option>

                            ${relationshipTypes.map(type => `
                                <option value="${esc(type)}"
                                    ${state.relationshipFilter === type
                                        ? "selected" : ""}>

                                    ${esc(type)}

                                </option>
                            `).join("")}

                        </select>

                    </label>

                    ${renderNetworkCanvas(network)}

                ` : ""}

                <h3 class="ae-form-heading">
                    Relationship index
                </h3>

                ${data.relationships.map(r => `
                    <div class="wb-relation-row">

                        <div class="wb-relation-content">

                            <button class="wb-article-name"
                                data-action="wb-article"
                                data-id="${esc(r.source)}">

                                ${esc(articleName(r.source))}

                            </button>

                            <span class="wb-relation-type"
                                style="color:${relationColor(r)}">

                                ${esc(relationLabel(r))} →

                            </span>

                            <button class="wb-article-name"
                                data-action="wb-article"
                                data-id="${esc(r.target)}">

                                ${esc(articleName(r.target))}

                            </button>

                            ${r.description
                                ? `<small>${esc(r.description)}</small>`
                                : ""}

                        </div>

                        ${btn("Edit", "relationship-edit", r.id)}
                        ${btn("×", "relationship-delete", r.id)}

                    </div>
                `).join("") || empty("No relationships yet")}
            `,

            btn("New map", "network-new", "", true) +
            btn("New relationship", "relationship-new")
        );

        $("#wb-relation-filter")?.addEventListener(
            "change",
            event => {

                state.relationshipFilter = event.target.value;
                renderNexus();

            }
        );

        bindNetworkDrag(network);

    }

    on("network-new", editNetwork);

    on("network-open", ({id}) => {

        state.network = id;
        renderNexus();

    });

    on("network-members", ({id}) => {

        const network = world().networks
            .find(n => n.id === id);

        if (!network) return;

        form(
            "Map articles",

            articles().map(a => `
                <label class="ae-checkbox">

                    <input type="checkbox"
                        name="node-${esc(a.id)}"
                        ${network.nodes.some(n =>
                            n.articleId === a.id)
                            ? "checked" : ""}>

                    ${esc(a.name)}

                </label>
            `).join(""),

            async values => {

                await change(data => {

                    const target = data.networks
                        .find(n => n.id === id);

                    target.nodes = articles()
                        .filter(a => values["node-" + a.id])
                        .map((a, index) =>

                            target.nodes.find(n =>
                                n.articleId === a.id
                            ) || {
                                articleId: a.id,
                                x: 110 + index % 3 * 190,
                                y: 70 + Math.floor(index / 3) * 115
                            }

                        );

                }, false);

            }
        );

    });

    on("network-delete", ({id}) => {

        confirmRemove("Delete relationship map?", async () => {

            await change(data => {
                removeFrom(data.networks, id);
            }, false);

            state.network = "";

        });

    });

    on("zoom-in", () => {

        state.zoom = Math.min(3, state.zoom + .2);
        renderNexus();

    });

    on("zoom-out", () => {

        state.zoom = Math.max(.4, state.zoom - .2);
        renderNexus();

    });

    on("zoom-reset", () => {

        state.zoom = 1;
        renderNexus();

    });

    on("relationship-new", () => editRelationship());

    on("relationship-edit", ({id}) =>
        editRelationship(id)
    );

    on("relationship-delete", ({id}) => {

        confirmRemove("Delete relationship?", async () => {

            await change(data => {
                removeFrom(data.relationships, id);
            }, false);

        });

    });

    /* =====================================================
       06 — FAMILY RELATIONSHIP CALCULATIONS
       ===================================================== */

    function parentsOf(id) {

        return world().relationships
            .filter(r =>
                r.type === "Parent of" &&
                r.target === id
            )
            .map(r => r.source);

    }

    function childrenOf(id) {

        return world().relationships
            .filter(r =>
                r.type === "Parent of" &&
                r.source === id
            )
            .map(r => r.target);

    }

    function ancestorsOf(id, limit = 30) {

        const result = new Map();
        const queue = [{id, depth: 0}];

        while (queue.length) {

            const current = queue.shift();

            if (current.depth > limit) continue;

            if (result.has(current.id)) continue;

            result.set(current.id, current.depth);

            parentsOf(current.id).forEach(parent => {

                queue.push({
                    id: parent,
                    depth: current.depth + 1
                });

            });

        }

        return result;

    }

    function familyRelationship(first, second) {

        if (first === second) return "Same person";

        const a = ancestorsOf(first);
        const b = ancestorsOf(second);

        if (a.has(second)) {

            const depth = a.get(second);

            if (depth === 1) return "Parent";
            if (depth === 2) return "Grandparent";

            return "Great-".repeat(depth - 2) +
                "grandparent";

        }

        if (b.has(first)) {

            const depth = b.get(first);

            if (depth === 1) return "Child";
            if (depth === 2) return "Grandchild";

            return "Great-".repeat(depth - 2) +
                "grandchild";

        }

        const common = [...a.keys()]
            .filter(id => b.has(id))
            .map(id => ({
                id,
                a: a.get(id),
                b: b.get(id)
            }))
            .sort((x, y) =>
                x.a + x.b - y.a - y.b
            );

        if (!common.length) {
            return "No shared recorded ancestor";
        }

        const nearest = common[0];

        if (nearest.a === 1 && nearest.b === 1) {
            return "Sibling";
        }

        if (nearest.a === 1) {

            return "Great-".repeat(
                Math.max(0, nearest.b - 2)
            ) + "niece / nephew";

        }

        if (nearest.b === 1) {

            return "Great-".repeat(
                Math.max(0, nearest.a - 2)
            ) + "aunt / uncle";

        }

        const degree =
            Math.min(nearest.a, nearest.b) - 1;

        const removed =
            Math.abs(nearest.a - nearest.b);

        return `Cousin, degree ${degree}` +
            (removed ? `, ${removed} time(s) removed` : "");

    }

    /* =====================================================
       07 — CHRONICLE CALENDARS
       ===================================================== */

    function editCalendar(id = "") {

        const old = world().calendars
            .find(c => c.id === id);

        form(
            old ? "Edit calendar" : "New calendar",

            field("Calendar name", "name", old?.name) +

            field(
                "Year designation",
                "designation",
                old?.designation || "AE"
            ) +

            textarea(
                "Months — name:days, one per line",
                "months",
                old?.months.map(m =>
                    `${m.name}:${m.days}`
                ).join("\n") ||
                "First Month:30\nSecond Month:30"
            ),

            async values => {

                const months = values.months
                    .split("\n")
                    .filter(line => line.trim())
                    .map(line => {

                        const index = line.lastIndexOf(":");

                        const name = line.slice(0, index).trim();
                        const days = Number(line.slice(index + 1));

                        if (index < 1 ||
                            !name ||
                            !Number.isInteger(days) ||
                            days < 1 ||
                            days > 100000) {

                            throw new Error(
                                "Use month name:number of days."
                            );

                        }

                        return {name, days};

                    });

                if (!months.length) {
                    throw new Error("Add at least one month.");
                }

                const entry = {
                    id: old?.id || uid(),
                    name: requireName(values.name),
                    designation: values.designation,
                    months
                };

                await change(data => {

                    const index = data.calendars
                        .findIndex(c => c.id === entry.id);

                    if (index >= 0) {
                        data.calendars[index] = entry;
                    } else {
                        data.calendars.push(entry);
                    }

                    state.calendar = entry.id;

                }, false);

            }
        );

    }

    function yearLength(calendar) {

        return calendar.months.reduce(
            (sum, month) => sum + month.days,
            0
        );

    }

    function dateNumber(calendar, date) {

        const year = Number(date.year);
        const month = Number(date.month || 1);
        const day = Number(date.day || 1);

        if (!Number.isSafeInteger(year) ||
            !Number.isInteger(month) ||
            !Number.isInteger(day) ||
            !calendar.months[month - 1] ||
            day < 1 ||
            day > calendar.months[month - 1].days) {

            throw new Error("Invalid calendar date.");

        }

        return year * yearLength(calendar) +

            calendar.months
                .slice(0, month - 1)
                .reduce((sum, m) => sum + m.days, 0) +

            day - 1;

    }

    function formatDate(calendar, date) {

        if (!date) return "Unknown";

        return `${date.day} ` +
            `${calendar.months[date.month - 1]?.name || "?"} ` +
            `${date.year} ${calendar.designation}`;

    }

    function dateFields(prefix, calendar, date = {}) {

        return `
            <div class="wb-date-grid">

                ${field(
                    "Year",
                    prefix + "Year",
                    date.year ?? 0,
                    "number"
                )}

                ${select(
                    "Month",
                    prefix + "Month",
                    calendar.months.map((m, i) => ({
                        value: i + 1,
                        label: m.name
                    })),
                    date.month || 1
                )}

                ${field(
                    "Day",
                    prefix + "Day",
                    date.day || 1,
                    "number"
                )}

            </div>`;

    }

    function readDate(values, prefix) {

        return {
            year: Number(values[prefix + "Year"]),
            month: Number(values[prefix + "Month"]),
            day: Number(values[prefix + "Day"])
        };

    }

    function editEvent(id = "") {

        const data = world();

        const old = data.events.find(e => e.id === id);

        const calendar = data.calendars.find(c =>
            c.id === (old?.calendarId || state.calendar)
        );

        if (!calendar) {
            throw new Error("Create or select a calendar first.");
        }

        form(
            old ? "Edit event" : "New historical event",

            field("Event name", "name", old?.name) +

            field(
                "Timeline / historical group",
                "group",
                old?.group || "General"
            ) +

            select(
                "Date certainty",
                "certainty",
                [
                    {value: "exact", label: "Exact"},
                    {value: "approximate", label: "Approximate"},
                    {value: "disputed", label: "Disputed"}
                ],
                old?.certainty || "exact"
            ) +

            `<h3 class="ae-form-heading">Beginning</h3>` +

            dateFields("start", calendar, old?.start) +

            `<label class="ae-checkbox">
                <input type="checkbox"
                    name="hasEnd"
                    ${old?.end ? "checked" : ""}>
                Event has an ending date
            </label>` +

            dateFields("end", calendar, old?.end) +

            select(
                "Associated article",
                "articleId",
                articleOptions(),
                old?.articleId
            ) +

            textarea(
                "Description",
                "description",
                old?.description
            ),

            async values => {

                const start = readDate(values, "start");

                const end = values.hasEnd
                    ? readDate(values, "end")
                    : null;

                const startNumber =
                    dateNumber(calendar, start);

                if (end &&
                    dateNumber(calendar, end) < startNumber) {

                    throw new Error(
                        "The ending date precedes the beginning."
                    );

                }

                const entry = {
                    id: old?.id || uid(),
                    calendarId: calendar.id,
                    name: requireName(values.name),
                    group: values.group.trim() || "General",
                    certainty: values.certainty,
                    start,
                    end,
                    articleId: values.articleId,
                    description: values.description
                };

                await change(data => {

                    const index = data.events
                        .findIndex(e => e.id === entry.id);

                    if (index >= 0) {
                        data.events[index] = entry;
                    } else {
                        data.events.push(entry);
                    }

                }, false);

            }
        );

    }

    function editEra() {

        const calendar = world().calendars
            .find(c => c.id === state.calendar);

        if (!calendar) {
            throw new Error("Select a calendar first.");
        }

        form(
            "New era",

            field("Era name", "name") +
            field("Beginning year", "start", 0, "number") +
            field("Ending year", "end", 100, "number") +
            textarea("Description", "description"),

            async values => {

                const start = Number(values.start);
                const end = Number(values.end);

                if (!Number.isSafeInteger(start) ||
                    !Number.isSafeInteger(end) ||
                    end < start) {

                    throw new Error("Invalid era years.");

                }

                await change(data => {

                    data.eras.push({
                        id: uid(),
                        calendarId: calendar.id,
                        name: requireName(values.name),
                        start,
                        end,
                        description: values.description
                    });

                }, false);

            }
        );

    }

    function renderTimeline(calendar, events) {

        if (!events.length) {
            return empty("No historical events yet");
        }

        const positions = events.map(e => ({
            event: e,
            start: dateNumber(calendar, e.start),
            end: dateNumber(calendar, e.end || e.start)
        }));

        const min = Math.min(...positions.map(p => p.start));
        const max = Math.max(...positions.map(p => p.end));
        const span = Math.max(1, max - min);

        return `
            <div class="wb-timeline-viewport">

                <div class="wb-timeline">

                    <div class="wb-timeline-axis">

                        ${Array.from({length: 6}, (_, i) => {

                            const year = Math.floor(
                                (min + span * i / 5) /
                                yearLength(calendar)
                            );

                            return `
                                <span>
                                    ${year}
                                    ${esc(calendar.designation)}
                                </span>`;

                        }).join("")}

                    </div>

                    ${positions.map(p => {

                        const left =
                            (p.start - min) / span * 100;

                        const width =
                            (p.end - p.start) / span * 100;

                        return `
                            <div class="wb-timeline-lane">

                                <div class="wb-timeline-label">
                                    ${esc(p.event.name)}
                                </div>

                                <div class="wb-timeline-track">

                                    <button
                                        class="wb-timeline-event"
                                        data-action="wb-event-edit"
                                        data-id="${esc(p.event.id)}"
                                        style="
                                            left:${Math.min(left, 98)}%;
                                            width:${Math.max(2, width)}%;
                                        "
                                        title="${esc(p.event.name)}">

                                    </button>

                                </div>

                            </div>`;

                    }).join("")}

                </div>

            </div>`;

    }

    function renderChronicle() {

        const data = world();

        const calendar = data.calendars
            .find(c => c.id === state.calendar);

        const allEvents = calendar
            ? data.events.filter(e =>
                e.calendarId === calendar.id
            )
            : [];

        const events = allEvents.filter(e =>
            !state.timelineFilter ||
            e.group === state.timelineFilter
        ).sort((a, b) =>
            dateNumber(calendar, a.start) -
            dateNumber(calendar, b.start)
        );

        const groups = [
            ...new Set(allEvents.map(e => e.group))
        ];

        page(
            "Chronicle",
            "Time remembers everything.",

            `
                <div class="wb-list">

                    ${data.calendars.map(c => `
                        <div class="wb-list-row">

                            <button class="wb-article-name"
                                data-action="wb-calendar-open"
                                data-id="${esc(c.id)}">

                                ${esc(c.name)}

                                <small>
                                    ${yearLength(c)} days per year
                                </small>

                            </button>

                            ${btn("Edit", "calendar-edit", c.id)}

                        </div>
                    `).join("") || empty(
                        "Create your first calendar"
                    )}

                </div>

                ${calendar ? `

                    <h3 class="ae-form-heading">
                        ${esc(calendar.name)}
                    </h3>

                    <div class="wb-toolbar">

                        ${btn("New event", "event-new", "", true)}
                        ${btn("New era", "era-new")}
                        ${btn("Calculate duration", "duration")}

                    </div>

                    <div class="wb-months">

                        ${calendar.months.map(m => `
                            <div>
                                <strong>${esc(m.name)}</strong>
                                <small>${m.days} days</small>
                            </div>
                        `).join("")}

                    </div>

                    <h3 class="ae-form-heading">Eras</h3>

                    ${data.eras
                        .filter(e => e.calendarId === calendar.id)
                        .map(e => `
                            <div class="wb-list-row">

                                <div>
                                    <strong>${esc(e.name)}</strong>
                                    <small>
                                        ${e.start} — ${e.end}
                                        ${esc(calendar.designation)}
                                    </small>
                                </div>

                                ${btn("×", "era-delete", e.id)}

                            </div>
                        `).join("") || empty("No eras defined")}

                    <h3 class="ae-form-heading">Timeline</h3>

                    <select class="archive-select"
                        id="wb-timeline-filter">

                        <option value="">All historical groups</option>

                        ${groups.map(group => `
                            <option value="${esc(group)}"
                                ${state.timelineFilter === group
                                    ? "selected" : ""}>

                                ${esc(group)}

                            </option>
                        `).join("")}

                    </select>

                    ${renderTimeline(calendar, events)}

                    <h3 class="ae-form-heading">
                        Historical events
                    </h3>

                    ${events.map(e => `
                        <div class="wb-event-row">

                            <div class="wb-event-date">

                                ${e.certainty !== "exact" ? "≈ " : ""}

                                ${esc(formatDate(calendar, e.start))}

                                ${e.end
                                    ? " — " +
                                      esc(formatDate(calendar, e.end))
                                    : ""}

                            </div>

                            <div class="wb-list-row">

                                <div>

                                    <strong>${esc(e.name)}</strong>
                                    <small>${esc(e.group)}</small>

                                </div>

                                ${btn("Edit", "event-edit", e.id)}
                                ${btn("×", "event-delete", e.id)}

                            </div>

                            ${e.description
                                ? `<p>${esc(e.description)}</p>`
                                : ""}

                            ${e.articleId
                                ? btn(
                                    articleName(e.articleId),
                                    "article",
                                    e.articleId
                                )
                                : ""}

                        </div>
                    `).join("")}

                ` : ""}
            `,

            btn("New calendar", "calendar-new", "", true)
        );

        $("#wb-timeline-filter")?.addEventListener(
            "change",
            event => {

                state.timelineFilter = event.target.value;
                renderChronicle();

            }
        );

    }

    on("calendar-new", () => editCalendar());

    on("calendar-edit", ({id}) => editCalendar(id));

    on("calendar-open", ({id}) => {

        state.calendar = id;
        state.timelineFilter = "";

        renderChronicle();

    });

    on("event-new", () => editEvent());

    on("event-edit", ({id}) => editEvent(id));

    on("event-delete", ({id}) => {

        confirmRemove("Delete event?", async () => {

            await change(data => {
                removeFrom(data.events, id);
            }, false);

        });

    });

    on("era-new", editEra);

    on("era-delete", ({id}) => {

        confirmRemove("Delete era?", async () => {

            await change(data => {
                removeFrom(data.eras, id);
            }, false);

        });

    });

    on("duration", () => {

        const calendar = world().calendars
            .find(c => c.id === state.calendar);

        form(
            "Calculate duration",

            dateFields("start", calendar) +
            dateFields("end", calendar),

            async values => {

                const start = dateNumber(
                    calendar,
                    readDate(values, "start")
                );

                const end = dateNumber(
                    calendar,
                    readDate(values, "end")
                );

                const days = end - start;

                const years = Math.floor(
                    Math.abs(days) / yearLength(calendar)
                );

                const remaining =
                    Math.abs(days) % yearLength(calendar);

                notify(
                    `${days} days. ` +
                    `${years} whole years and ` +
                    `${remaining} remaining days.`
                );

            }
        );

    });

    /* =====================================================
       08 — CODEX STATISTICS
       ===================================================== */

    function numericProperties() {

        return world().properties.filter(p =>
            ["number", "measurement", "percentage"]
                .includes(p.type)
        );

    }

    function numericEntries(propertyId) {

        return articles().map(a => {

            const raw = profile(a.id).values[propertyId];

            return {
                id: a.id,
                name: a.name,
                value: raw === undefined || raw === ""
                    ? NaN
                    : Number(raw)
            };

        }).filter(a => Number.isFinite(a.value));

    }

    function statistics(entries) {

        const values = entries
            .map(e => e.value)
            .sort((a, b) => a - b);

        if (!values.length) return null;

        const total = values.reduce((a, b) => a + b, 0);

        const middle = Math.floor(values.length / 2);

        return {
            count: values.length,
            total,
            mean: total / values.length,
            median: values.length % 2
                ? values[middle]
                : (values[middle - 1] + values[middle]) / 2,
            min: values[0],
            max: values[values.length - 1]
        };

    }

    function formatNumber(number) {

        return new Intl.NumberFormat(undefined, {
            maximumFractionDigits: 3
        }).format(number);

    }

    function renderBars(entries, property) {

        const min = Math.min(0, ...entries.map(e => e.value));
        const max = Math.max(0, ...entries.map(e => e.value));

        const span = Math.max(max - min, 1);

        const zero = -min / span * 100;

        return `
            <div class="wb-chart">

                ${[...entries]
                    .sort((a, b) => b.value - a.value)
                    .map(e => {

                        const width =
                            Math.abs(e.value) / span * 100;

                        const left = e.value >= 0
                            ? zero
                            : zero - width;

                        return `
                            <div class="wb-bar-entry">

                                <div class="wb-bar-label">

                                    <button
                                        class="wb-article-name"
                                        data-action="wb-article"
                                        data-id="${esc(e.id)}">

                                        ${esc(e.name)}

                                    </button>

                                    <span>
                                        ${formatNumber(e.value)}
                                        ${esc(property.unit)}
                                    </span>

                                </div>

                                <div class="wb-bar-track">

                                    <div class="wb-bar-fill"
                                        style="
                                            left:${left}%;
                                            width:${width}%;
                                        ">

                                    </div>

                                </div>

                            </div>`;

                    }).join("")}

            </div>`;

    }

    function renderDonut(entries) {

        if (entries.some(e => e.value < 0)) {

            return empty(
                "Donut chart unavailable",
                "Negative values cannot represent shares of a total."
            );

        }

        const total = entries.reduce(
            (sum, e) => sum + e.value,
            0
        );

        if (!total) return empty("Total is zero");

        const colors = [
            "#7baaab",
            "#c68d5d",
            "#9291ae",
            "#547f91",
            "#b0a17e",
            "#9c687e",
            "#48786d"
        ];

        let offset = 0;

        const segments = entries.map((e, index) => {

            const share = e.value / total * 100;
            const start = offset;

            offset += share;

            return {
                ...e,
                share,
                color: colors[index % colors.length],
                start,
                end: offset
            };

        });

        const gradient = segments.map(s =>
            `${s.color} ${s.start}% ${s.end}%`
        ).join(",");

        return `
            <div class="wb-donut-layout">

                <div class="wb-donut"
                    style="background:conic-gradient(${gradient})">

                    <div class="wb-donut-center">
                        <strong>${formatNumber(total)}</strong>
                        <small>Total</small>
                    </div>

                </div>

                <div class="wb-chart-legend">

                    ${segments.map(s => `
                        <div>

                            <i style="background:${s.color}"></i>

                            <span>${esc(s.name)}</span>

                            <strong>
                                ${formatNumber(s.share)}%
                            </strong>

                        </div>
                    `).join("")}

                </div>

            </div>`;

    }

    function displayProperty(p, value) {

        if (value === undefined || value === "") return "—";

        if (p.type === "reference") {
            return articleName(value);
        }

        if (p.type === "percentage") {
            return value + "%";
        }

        return String(value) +
            (p.unit ? " " + p.unit : "");

    }

    function renderComparison() {

        const selected = articles().filter(a =>
            state.comparison.has(a.id)
        );

        if (!selected.length) {

            return empty(
                "Choose articles to compare",
                "Compare any number of articles side by side."
            );

        }

        return `
            <div class="wb-comparison-scroll">

                <table class="ae-content-table wb-comparison">

                    <thead>

                        <tr>

                            <th>Property</th>

                            ${selected.map(a => `
                                <th>${esc(a.name)}</th>
                            `).join("")}

                        </tr>

                    </thead>

                    <tbody>

                        ${world().properties.map(p => `
                            <tr>

                                <td>${esc(p.name)}</td>

                                ${selected.map(a => `
                                    <td>
                                        ${esc(displayProperty(
                                            p,
                                            profile(a.id).values[p.id]
                                        ))}
                                    </td>
                                `).join("")}

                            </tr>
                        `).join("")}

                    </tbody>

                </table>

            </div>`;

    }

    function renderCodex() {

        const properties = numericProperties();

        const property = properties
            .find(p => p.id === state.property) ||
            properties[0];

        if (property) state.property = property.id;

        const entries = property
            ? numericEntries(property.id)
            : [];

        const stats = statistics(entries);

        page(
            "Codex",
            "Understand the patterns of your world.",

            `
                <h3 class="ae-form-heading">
                    Statistical analysis
                </h3>

                ${property ? `

                    <div class="wb-toolbar">

                        <select class="archive-select"
                            id="wb-stat-property">

                            ${properties.map(p => `
                                <option value="${esc(p.id)}"
                                    ${p.id === property.id
                                        ? "selected" : ""}>

                                    ${esc(p.name)}

                                </option>
                            `).join("")}

                        </select>

                        <select class="archive-select"
                            id="wb-chart-type">

                            <option value="bar"
                                ${state.chart === "bar"
                                    ? "selected" : ""}>
                                Ranked bar chart
                            </option>

                            <option value="donut"
                                ${state.chart === "donut"
                                    ? "selected" : ""}>
                                Donut chart
                            </option>

                        </select>

                    </div>

                    ${stats ? `

                        <div class="wb-stat-grid">

                            ${[
                                ["Entries", stats.count],
                                ["Total", stats.total],
                                ["Average", stats.mean],
                                ["Median", stats.median],
                                ["Minimum", stats.min],
                                ["Maximum", stats.max]
                            ].map(([label, value]) => `
                                <div>
                                    <small>${label}</small>
                                    <strong>${formatNumber(value)}</strong>
                                </div>
                            `).join("")}

                        </div>

                        ${state.chart === "donut"
                            ? renderDonut(entries)
                            : renderBars(entries, property)}

                    ` : empty("No numerical values recorded")}

                ` : empty(
                    "No numerical properties",
                    "Create number or measurement properties in Intelligence."
                )}

                <h3 class="ae-form-heading">
                    Article comparison
                </h3>

                ${btn("Choose articles", "comparison-select")}

                ${renderComparison()}

                <h3 class="ae-form-heading">
                    Family relationship calculator
                </h3>

                ${btn("Compare relatives", "family-compare")}

            `,

            btn("Properties", "navigate", "intelligence")
        );

        $("#wb-stat-property")?.addEventListener(
            "change",
            event => {

                state.property = event.target.value;
                renderCodex();

            }
        );

        $("#wb-chart-type")?.addEventListener(
            "change",
            event => {

                state.chart = event.target.value;
                renderCodex();

            }
        );

    }

    on("comparison-select", () => {

        form(
            "Compare articles",

            articles().map(a => `
                <label class="ae-checkbox">

                    <input type="checkbox"
                        name="compare-${esc(a.id)}"
                        ${state.comparison.has(a.id)
                            ? "checked" : ""}>

                    ${esc(a.name)}

                </label>
            `).join(""),

            async values => {

                state.comparison = new Set(
                    articles()
                        .filter(a => values["compare-" + a.id])
                        .map(a => a.id)
                );

            }
        );

    });

    on("family-compare", () => {

        form(
            "Family relationship",

            select(
                "First person",
                "first",
                articleOptions()
            ) +

            select(
                "Second person",
                "second",
                articleOptions()
            ),

            async values => {

                if (!values.first || !values.second) {
                    throw new Error("Choose two articles.");
                }

                notify(
                    articleName(values.second) +
                    " is related to " +
                    articleName(values.first) +
                    " as: " +
                    familyRelationship(
                        values.first,
                        values.second
                    )
                );

            }
        );

    });

    /* =====================================================
       09 — REUSABLE ARTICLE TEMPLATES
       ===================================================== */

    function freshBlocks(blocks) {

        return clone(blocks || []).map(block => ({
            ...block,
            id: uid()
        }));

    }

    function createTemplate() {

        form(
            "Save article as template",

            field("Template name", "name") +

            select(
                "Source article",
                "articleId",
                articleOptions()
            ) +

            select(
                "Template content",
                "mode",
                [
                    {
                        value: "layout",
                        label: "Layout and headings only"
                    },
                    {
                        value: "complete",
                        label: "Complete article content"
                    }
                ]
            ),

            async values => {

                const source = article(values.articleId);

                if (!source) {
                    throw new Error("Select a source article.");
                }

                const blocks = freshBlocks(source.blocks);

                if (values.mode === "layout") {

                    blocks.forEach(block => {

                        if (!["heading", "subheading"]
                            .includes(block.type)) {

                            block.text = "";

                        }

                        if (Array.isArray(block.rows)) {

                            block.rows = block.rows.map(row =>
                                row.map(() => "")
                            );

                        }

                        if (Array.isArray(block.columns)) {

                            block.columns =
                                block.columns.map(() => "");

                        }

                        if (Array.isArray(block.images)) {
                            block.images = [];
                        }

                    });

                }

                await change(data => {

                    data.templates.push({
                        id: uid(),
                        name: requireName(values.name),
                        blocks,
                        appearance: clone(
                            source.appearance || {}
                        ),
                        createdAt: now()
                    });

                }, false);

            }
        );

    }

    function applyTemplate(id) {

        const template = world().templates
            .find(t => t.id === id);

        if (!template) return;

        form(
            "Apply " + template.name,

            select(
                "Destination article",
                "articleId",
                articleOptions()
            ) +

            select(
                "Application mode",
                "mode",
                [
                    {
                        value: "append",
                        label: "Append to existing content"
                    },
                    {
                        value: "replace",
                        label: "Replace article content"
                    }
                ]
            ) +

            `<label class="ae-checkbox">

                <input type="checkbox"
                    name="confirm">

                Confirm replacement if Replace is selected.

            </label>`,

            async values => {

                if (!article(values.articleId)) {
                    throw new Error("Choose an article.");
                }

                if (values.mode === "replace" &&
                    !values.confirm) {

                    throw new Error(
                        "Confirm the content replacement."
                    );

                }

                await change((data, db) => {

                    const target = db.modules.archive.articles
                        .find(a => a.id === values.articleId);

                    const blocks = freshBlocks(template.blocks);

                    target.blocks = values.mode === "replace"
                        ? blocks
                        : [...target.blocks, ...blocks];

                    if (values.mode === "replace") {

                        target.appearance = clone(
                            template.appearance
                        );

                    }

                    target.updatedAt = now();

                }, false);

                notify("Template applied.");

            }
        );

    }

    function renderTemplates() {

        page(
            "Templates",
            "Design once. Create endlessly.",

            world().templates.map(t => `
                <div class="wb-list-row">

                    <div>

                        <strong>${esc(t.name)}</strong>

                        <small>
                            ${t.blocks.length} content blocks
                        </small>

                    </div>

                    ${btn("Apply", "template-apply", t.id)}
                    ${btn("×", "template-delete", t.id)}

                </div>
            `).join("") || empty(
                "No templates yet",
                "Turn an existing article into a reusable layout."
            ),

            btn("Save template", "template-new", "", true)
        );

    }

    on("template-new", createTemplate);

    on("template-apply", ({id}) => applyTemplate(id));

    on("template-delete", ({id}) => {

        confirmRemove("Delete template?", async () => {

            await change(data => {
                removeFrom(data.templates, id);
            }, false);

        });

    });

    /* =====================================================
       10 — EDITORIAL SPACING & ARTICLE LAYOUT
       ===================================================== */

    const densities = {
        seamless: {
            gap: 0,
            paragraph: 0,
            heading: 3
        },
        compact: {
            gap: 4,
            paragraph: 4,
            heading: 7
        },
        standard: {
            gap: 10,
            paragraph: 8,
            heading: 14
        },
        spacious: {
            gap: 20,
            paragraph: 14,
            heading: 22
        }
    };

    function articleLayout(id) {

        const p = profile(id);

        return {
            density: "compact",
            margin: 20,
            lineHeight: 1.5,
            paragraph: "",
            gap: "",
            ...(p.layout || {})
        };

    }

    function applyEditorialLayout() {

        const id = app.getArticleId();

        const page = $(".ae-article-page");

        if (!id || !page) return;

        const layout = articleLayout(id);

        const density =
            densities[layout.density] ||
            densities.compact;

        page.classList.add("wb-editorial");

        page.dataset.density = layout.density;

        page.style.setProperty(
            "--wb-block-gap",
            (layout.gap === ""
                ? density.gap
                : Number(layout.gap)) + "px"
        );

        page.style.setProperty(
            "--wb-paragraph-gap",
            (layout.paragraph === ""
                ? density.paragraph
                : Number(layout.paragraph)) + "px"
        );

        page.style.setProperty(
            "--wb-heading-gap",
            density.heading + "px"
        );

        page.style.setProperty(
            "--wb-content-margin",
            Number(layout.margin) + "px"
        );

        page.style.setProperty(
            "--wb-line-height",
            String(layout.lineHeight)
        );

        const toolbar = $(".ae-topbar-actions");

        if (toolbar &&
            !toolbar.querySelector(".wb-layout-button")) {

            const button = document.createElement("button");

            button.type = "button";

            button.className =
                "archive-icon-button wb-layout-button";

            button.dataset.action = "wb-article-layout";
            button.dataset.id = id;

            button.title = "Editorial layout";
            button.setAttribute(
                "aria-label",
                "Editorial layout"
            );

            button.textContent = "▤";

            toolbar.append(button);

        }

    }

    function bounded(value, min, max, fallback) {

        if (value === "") return fallback;

        const number = Number(value);

        return Number.isFinite(number)
            ? Math.min(max, Math.max(min, number))
            : fallback;

    }

    on("article-layout", ({id}) => {

        const layout = articleLayout(id);

        form(
            "Editorial layout",

            select(
                "Content density",
                "density",
                Object.keys(densities).map(value => ({
                    value,
                    label:
                        value[0].toUpperCase() +
                        value.slice(1)
                })),
                layout.density
            ) +

            field(
                "Horizontal margin (px)",
                "margin",
                layout.margin,
                "number"
            ) +

            field(
                "Block spacing (px, blank = automatic)",
                "gap",
                layout.gap,
                "number"
            ) +

            field(
                "Paragraph spacing (px, blank = automatic)",
                "paragraph",
                layout.paragraph,
                "number"
            ) +

            `<label class="ae-form-field">

                <span>Line height</span>

                <input class="archive-field"
                    type="number"
                    step=".1"
                    min="1"
                    max="3"
                    name="lineHeight"
                    value="${esc(layout.lineHeight)}">

            </label>`,

            async values => {

                await change(data => {

                    const target = ensureProfile(data, id);

                    target.layout = {
                        density: values.density,
                        margin: bounded(
                            values.margin, 0, 80, 20
                        ),
                        gap: bounded(
                            values.gap, 0, 100, ""
                        ),
                        paragraph: bounded(
                            values.paragraph, 0, 100, ""
                        ),
                        lineHeight: bounded(
                            values.lineHeight, 1, 3, 1.5
                        )
                    };

                }, false);

            }
        );

    });

    /* =====================================================
       11 — ARTICLE-LEVEL WORLD INFORMATION
       ===================================================== */

    function addArticleTools() {

        const id = app.getArticleId();

        const toolbar = $(".ae-topbar-actions");

        if (!id || !toolbar) return;

        if (toolbar.querySelector(".wb-world-button")) return;

        const button = document.createElement("button");

        button.type = "button";

        button.className =
            "archive-icon-button wb-world-button";

        button.dataset.action = "wb-article-world";
        button.dataset.id = id;

        button.textContent = "◇";
        button.title = "World information";

        button.setAttribute(
            "aria-label",
            "World information"
        );

        toolbar.append(button);

    }

    on("article-world", ({id}) => {

        const data = world();
        const p = profile(id);

        const relations = data.relationships.filter(r =>
            r.source === id || r.target === id
        );

        const events = data.events.filter(e =>
            e.articleId === id
        );

        app.openDialog({

            title: articleName(id),

            kicker: "World information",

            body: `

                <div class="wb-toolbar">
                    ${btn("Edit properties", "profile-edit", id)}
                </div>

                <h3 class="ae-form-heading">Properties</h3>

                ${data.properties
                    .filter(def =>
                        p.values[def.id] !== undefined
                    )
                    .map(def => `
                        <div class="ae-information-row">

                            <div>${esc(def.name)}</div>

                            <div>
                                ${esc(displayProperty(
                                    def,
                                    p.values[def.id]
                                ))}
                            </div>

                        </div>
                    `).join("") || "<p>No properties recorded.</p>"}

                <h3 class="ae-form-heading">Aliases</h3>

                <p>${esc(p.aliases.join(" · ") || "None")}</p>

                <h3 class="ae-form-heading">Tags</h3>

                <div class="wb-tags">

                    ${p.tags.map(tag =>
                        `<span>${esc(tag)}</span>`
                    ).join("")}

                </div>

                <h3 class="ae-form-heading">
                    Relationships
                </h3>

                ${relations.map(r => {

                    const other =
                        r.source === id ? r.target : r.source;

                    return `
                        <div class="wb-list-row">

                            <small>
                                ${r.source === id ? "→" : "←"}
                                ${esc(relationLabel(r))}
                            </small>

                            ${btn(
                                articleName(other),
                                "article",
                                other
                            )}

                        </div>`;

                }).join("") || "<p>No relationships recorded.</p>"}

                <h3 class="ae-form-heading">
                    Historical events
                </h3>

                ${events.map(e => `
                    <div class="wb-list-row">

                        <span>${esc(e.name)}</span>

                        ${btn("View", "event-edit", e.id)}

                    </div>
                `).join("") || "<p>No events recorded.</p>"}

            `

        });

    });

    /* =====================================================
       12 — SETTINGS
       ===================================================== */

    function renderSettings() {

        page(
            "Settings",
            "Make Aether your own.",

            `
                <div class="wb-list">

                    <div class="wb-list-row">

                        <div>

                            <strong>Worldbuilding version</strong>
                            <small>V2.7</small>

                        </div>

                    </div>

                    <div class="wb-list-row">

                        <div>

                            <strong>Storage</strong>

                            <small>
                                Uses the existing Aether
                                database and backup system.
                            </small>

                        </div>

                    </div>

                </div>

                <h3 class="ae-form-heading">
                    Article design
                </h3>

                <p>
                    Individual articles have their own
                    editorial density, margins and spacing.
                    Open an article and use the layout
                    control in its top toolbar.
                </p>

                <h3 class="ae-form-heading">
                    Worldbuilding modules
                </h3>

                ${modules.map(module => `
                    <div class="wb-list-row">

                        <div>
                            <strong>${esc(module.name)}</strong>
                            <small>${esc(module.subtitle)}</small>
                        </div>

                        ${btn(
                            "Open",
                            "navigate",
                            module.id
                        )}

                    </div>
                `).join("")}
            `,

            btn("Main menu", "menu")
        );

    }

    app.registerMenuAction(
        "settings",
        () => navigate("settings")
    );

    /* =====================================================
       13 — MODULE REGISTRATION
       ===================================================== */

    app.registerPage("wb-hub", renderHub);

    app.registerPage(
        "wb-intelligence",
        renderIntelligence
    );

    app.registerPage(
        "wb-collections",
        renderCollections
    );

    app.registerPage(
        "wb-nexus",
        renderNexus
    );

    app.registerPage(
        "wb-chronicle",
        renderChronicle
    );

    app.registerPage(
        "wb-codex",
        renderCodex
    );

    app.registerPage(
        "wb-templates",
        renderTemplates
    );

    app.registerPage(
        "wb-settings",
        renderSettings
    );

    /* =====================================================
       14 — STARTUP & ARTICLE INTEGRATION
       ===================================================== */

    app.registerStartup(
        "worldbuilding-suite",
        async () => {

            const root = $("#aether-page-root");

            let scheduled = false;

            const observer = new MutationObserver(() => {

                if (scheduled) return;

                scheduled = true;

                requestAnimationFrame(() => {

                    scheduled = false;

                    applyEditorialLayout();
                    addArticleTools();

                });

            });

            observer.observe(root, {
                childList: true,
                subtree: true
            });

        }
    );

    /* =====================================================
       15 — PUBLIC EXTENSION API
       ===================================================== */

    A.worldbuilding = {

        read: world,

        profile,

        searchArticles,

        collectionArticles,

        parentsOf,

        childrenOf,

        ancestorsOf,

        familyRelationship,

        dateNumber,

        formatDate,

        yearLength,

        numericEntries,

        statistics,

        articleLayout,

        open: navigate,

        update: change

    };

})();

/* =========================================================
   END — AETHER V2.7 WORLDBUILDING SUITE

   Existing V2.2 functionality remains above this extension.

   Future modules:
   Atlas
   Workshop
   Historical article states
   Advanced layout containers
   ========================================================= */

/* =========================================================
   AETHER V3.0 — ATLAS
   Append after the existing V2.7 application.
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether;
    const app = A.app;

    const MODULE = "atlas";

    const $ = selector => document.querySelector(selector);
    const esc = app.escape;
    const clone = value => structuredClone(value);
    const uid = () => crypto.randomUUID();
    const now = () => new Date().toISOString();

    const clamp = (n, min, max) =>
        Math.max(min, Math.min(max, n));

    const SIZE = 36;

    const DIRECTIONS = [
        [1, 0],
        [1, -1],
        [0, -1],
        [-1, 0],
        [-1, 1],
        [0, 1]
    ];

    const TERRITORY_TYPES = [
        "Political",
        "Religious",
        "Cultural",
        "Linguistic",
        "Economic",
        "Military",
        "Custom"
    ];

    const ASSET_TYPES = [
        "Texture",
        "Mountain",
        "Vegetation",
        "Settlement",
        "Landmark",
        "Decoration",
        "Other"
    ];

    const TOOLS = [
        ["pan", "✥", "Navigate"],
        ["select", "◇", "Select"],
        ["expand", "+", "Expand"],
        ["terrain", "▧", "Terrain"],
        ["fill", "▨", "Flood fill"],
        ["raise", "▲", "Raise"],
        ["lower", "▼", "Lower"],
        ["asset", "♧", "Asset"],
        ["road", "━", "Road"],
        ["river", "≈", "River"],
        ["bridge", "═", "Bridge"],
        ["settlement", "⌂", "Settlement"],
        ["territory", "⚑", "Territory"],
        ["claim", "▥", "Contested claim"],
        ["fog", "◐", "Conceal"],
        ["reveal", "◑", "Reveal"],
        ["label", "Aa", "Label"],
        ["erase", "×", "Erase"]
    ];

    /* =====================================================
       01 — MODULE DEFAULTS
       ===================================================== */

    function defaultTerrains() {

        return [
            {
                id: "grassland",
                name: "Grassland",
                color: "#718c59",
                variants: []
            },
            {
                id: "forest",
                name: "Forest",
                color: "#345c46",
                variants: []
            },
            {
                id: "desert",
                name: "Desert",
                color: "#c5a473",
                variants: []
            },
            {
                id: "mountain",
                name: "Mountain",
                color: "#777d80",
                variants: []
            },
            {
                id: "snow",
                name: "Snow",
                color: "#d0dddd",
                variants: []
            },
            {
                id: "tundra",
                name: "Tundra",
                color: "#969e89",
                variants: []
            },
            {
                id: "swamp",
                name: "Swamp",
                color: "#596951",
                variants: []
            },
            {
                id: "ocean",
                name: "Ocean",
                color: "#254f68",
                variants: []
            },
            {
                id: "shallows",
                name: "Shallow water",
                color: "#49888d",
                variants: []
            },
            {
                id: "volcanic",
                name: "Volcanic",
                color: "#55474a",
                variants: []
            }
        ];

    }

    function defaults() {

        return {
            version: 1,
            maps: [],
            terrains: defaultTerrains(),
            assets: [],
            folders: [],
            preferences: {
                lastMapId: null
            }
        };

    }

    A.data.registerExtension(MODULE, {
        create: defaults
    });

    /* =====================================================
       02 — EDITOR STATE
       ===================================================== */

    const state = {

        map: null,
        snapshotId: null,

        tool: "pan",

        terrainId: "grassland",
        variantId: "",

        assetId: "",
        territoryId: "",
        civilizationId: "",

        brush: 1,

        elevationMode: "terraced",
        elevationStep: 1,

        selection: new Set(),
        multiSelect: false,

        clipboard: null,

        undo: [],
        redo: [],

        pathStart: null,

        camera: {
            x: 0,
            y: 0,
            zoom: 1
        },

        pointers: new Map(),
        gesture: null,
        stroke: null,

        hover: null,

        canvas: null,
        context: null,

        width: 0,
        height: 0,
        dpr: 1,

        resizeObserver: null,

        dirty: false,
        revision: 0,
        saveTimer: null,
        saveQueue: Promise.resolve(),

        frame: null,

        imageCache: new Map(),

        uploadMode: null,

        assetTransform: {
            scale: 1,
            rotation: 0,
            opacity: 1,
            offsetX: 0,
            offsetY: 0,
            anchor: "bottom"
        }

    };

    function atlas() {

        return app.getModule(MODULE) || defaults();

    }

    function snapshot() {

        return state.map?.snapshots.find(
            item => item.id === state.snapshotId
        ) || state.map?.snapshots[0];

    }

    function mapContent() {

        return snapshot()?.content;

    }

    function terrain(id) {

        return atlas().terrains.find(
            item => item.id === id
        ) || atlas().terrains[0];

    }

    function asset(id) {

        return atlas().assets.find(
            item => item.id === id
        );

    }

    function territory(id) {

        return state.map?.territories.find(
            item => item.id === id
        );

    }

    /* =====================================================
       03 — DATA FACTORIES
       ===================================================== */

    function createTile(q, r, terrainId = "grassland") {

        return {
            q,
            r,
            terrainId,
            variantId: "",
            elevation: 0,
            elevationMode: "terraced",
            assets: [],
            claims: [],
            hiddenFrom: [],
            articleId: null,
            name: "",
            notes: ""
        };

    }

    function createContent() {

        return {
            tiles: {
                "0,0": createTile(0, 0)
            },
            paths: [],
            labels: [],
            settlements: []
        };

    }

    function createMap(name, options = {}) {

        const first = {
            id: uid(),
            name: "Foundation",
            date: 0,
            calendarId: null,
            chronicleEventId: null,
            content: createContent()
        };

        return {

            id: uid(),
            name,
            description: "",

            createdAt: now(),
            updatedAt: now(),

            folderId: options.folderId || null,

            parentMapId: options.parentMapId || null,
            parentSnapshotId:
                options.parentSnapshotId || null,

            parentTiles: options.parentTiles || [],

            articleId: null,

            scale: options.scale || 100,
            scaleUnit: "km",

            perspective: "2d",

            background: "#101c25",

            grid: true,

            elevationLevels: [
                0, 1, 2, 3, 4, 5,
                6, 7, 8, 9, 10
            ],

            layers: {
                terrain: true,
                elevation: true,
                assets: true,
                infrastructure: true,
                territories: true,
                settlements: true,
                labels: true,
                fog: true
            },

            territories: [],
            civilizations: [],
            bookmarks: [],

            activeSnapshotId: first.id,

            snapshots: [first]

        };

    }

    /* =====================================================
       04 — STORAGE
       ===================================================== */

    function changeAtlas(updater) {

        return app.updateModule(MODULE, updater);

    }

    function markDirty() {

        state.dirty = true;
        state.revision++;

        clearTimeout(state.saveTimer);

        const status = $("#atlas-save-status");

        if (status) status.textContent = "Unsaved";

        state.saveTimer = setTimeout(() => {

            saveMap().catch(app.report);

        }, 500);

    }

    function saveMap() {

        clearTimeout(state.saveTimer);

        if (!state.map || !state.dirty) {

            return state.saveQueue;

        }

        const revision = state.revision;
        const saved = clone(state.map);

        saved.updatedAt = now();

        state.saveQueue = state.saveQueue
            .catch(() => {})
            .then(async () => {

                await changeAtlas(module => {

                    const index = module.maps.findIndex(
                        map => map.id === saved.id
                    );

                    if (index < 0) {

                        module.maps.push(saved);

                    } else {

                        module.maps[index] = saved;

                    }

                    module.preferences.lastMapId =
                        saved.id;

                });

                if (
                    state.map?.id === saved.id &&
                    state.revision === revision
                ) {

                    state.dirty = false;

                    const status =
                        $("#atlas-save-status");

                    if (status) {

                        status.textContent = "Saved";

                    }

                }

            });

        return state.saveQueue;

    }

    window.addEventListener("pagehide", () => {

        if (state.dirty) {

            saveMap().catch(console.error);

        }

    });

    window.addEventListener("beforeunload", event => {

        if (state.dirty) {

            event.preventDefault();
            event.returnValue = "";

        }

    });

    /* =====================================================
       05 — SHARED INTERFACE
       ===================================================== */

    function button(text, action, value = "", extra = "") {

        return `
            <button type="button"
                    class="atlas-button ${extra}"
                    data-atlas-action="${esc(action)}"
                    data-atlas-value="${esc(value)}">
                ${esc(text)}
            </button>
        `;

    }

    function field(label, name, value = "", type = "text") {

        return `
            <label class="ae-form-field">
                <span>${esc(label)}</span>
                <input class="archive-field"
                       type="${esc(type)}"
                       name="${esc(name)}"
                       value="${esc(String(value))}">
            </label>
        `;

    }

    function selectField(label, name, options, current = "") {

        return `
            <label class="ae-form-field">
                <span>${esc(label)}</span>

                <select class="archive-select"
                        name="${esc(name)}">

                    ${options.map(option => `
                        <option
                            value="${esc(String(option[0]))}"
                            ${String(option[0]) ===
                              String(current) ? "selected" : ""}>
                            ${esc(String(option[1]))}
                        </option>
                    `).join("")}

                </select>
            </label>
        `;

    }

    function articleOptions() {

        return [
            ["", "No linked article"],
            ...(app.getModule("archive")?.articles || [])
                .map(article => [
                    article.id,
                    article.name
                ])
        ];

    }

    function modal(title, content, submit = null) {

        const dialog = $("#atlas-dialog");

        dialog.innerHTML = `
            <form class="archive-dialog-inner">

                <header class="archive-dialog-header">

                    <div class="archive-dialog-title-row">
                        <span class="archive-eyebrow">
                            Aether / Atlas
                        </span>

                        ${button("×", "close-dialog")}
                    </div>

                    <h2>${esc(title)}</h2>

                </header>

                <div class="archive-dialog-body">
                    ${content}
                </div>

                <footer class="archive-dialog-footer">

                    ${button(
                        submit ? "Cancel" : "Close",
                        "close-dialog"
                    )}

                    ${submit ? `
                        <button type="submit"
                                class="archive-button is-primary">
                            Save
                        </button>
                    ` : ""}

                </footer>

            </form>
        `;

        dialog.querySelector("form")
            .addEventListener("submit", async event => {

                event.preventDefault();

                if (!submit) return;

                const values = Object.fromEntries(
                    new FormData(event.currentTarget)
                );

                try {

                    await submit(values);
                    closeModal();

                } catch (error) {

                    app.report(error);

                }

            });

        if (!dialog.open) dialog.showModal();

    }

    function closeModal() {

        const dialog = $("#atlas-dialog");

        if (dialog?.open) dialog.close();

    }

    function ask(title, description, callback) {

        modal(
            title,
            `<p>${esc(description)}</p>`,
            callback
        );

    }

    function requiredName(value) {

        const name = String(value || "").trim();

        if (!name) {

            throw new Error("Please enter a name.");

        }

        return name.slice(0, 250);

    }

    function number(value, fallback = 0) {

        const n = Number(value);

        return Number.isFinite(n) ? n : fallback;

    }

    /* =====================================================
       06 — MAP LIBRARY
       ===================================================== */

    function renderLibrary() {

        stopRenderer();

        const module = atlas();

        $("#aether-page-root").innerHTML = `

            <section class="archive-page atlas-library">

                <div class="archive-container atlas-container">

                    <div class="archive-topbar">

                        ${button(
                            "‹ Worldbuilding",
                            "hub"
                        )}

                        <span class="archive-eyebrow">
                            Aether / V3.0
                        </span>

                    </div>

                    <header class="archive-heading">

                        <h1>Atlas.</h1>

                        <p>
                            The geography of an unwritten world.
                        </p>

                    </header>

                    <div class="atlas-library-toolbar">

                        ${button("+ New map", "new-map")}
                        ${button("Import", "import-map")}
                        ${button("Terrains", "terrains")}
                        ${button("Assets", "assets")}
                        ${button("+ Folder", "new-folder")}

                    </div>

                    <div class="atlas-library-stats">

                        <div>
                            <strong>${module.maps.length}</strong>
                            <span>Maps</span>
                        </div>

                        <div>
                            <strong>${module.terrains.length}</strong>
                            <span>Terrains</span>
                        </div>

                        <div>
                            <strong>${module.assets.length}</strong>
                            <span>Assets</span>
                        </div>

                    </div>

                    ${renderMapGroup(
                        "World maps",
                        module.maps.filter(
                            map => !map.folderId &&
                                   !map.parentMapId
                        )
                    )}

                    ${module.folders.map(folder => `

                        <div class="atlas-library-folder">

                            <div class="atlas-section-heading">

                                <h2>${esc(folder.name)}</h2>

                                ${button(
                                    "Rename",
                                    "rename-folder",
                                    folder.id
                                )}

                                ${button(
                                    "×",
                                    "delete-folder",
                                    folder.id
                                )}

                            </div>

                            ${renderMapGroup(
                                "",
                                module.maps.filter(
                                    map => map.folderId ===
                                           folder.id &&
                                           !map.parentMapId
                                )
                            )}

                        </div>

                    `).join("")}

                    ${renderMapGroup(
                        "Regional maps",
                        module.maps.filter(
                            map => map.parentMapId
                        )
                    )}

                    ${!module.maps.length ? `

                        <div class="archive-empty">

                            <div class="archive-empty-symbol">
                                ◇
                            </div>

                            <h3>Beyond the horizon.</h3>

                            <p>
                                Begin with a single hexagon
                                and shape your world.
                            </p>

                        </div>

                    ` : ""}

                </div>

            </section>

        `;

    }

    function renderMapGroup(title, maps) {

        if (!maps.length) return "";

        return `

            ${title ? `
                <h2 class="atlas-library-heading">
                    ${esc(title)}
                </h2>
            ` : ""}

            <div class="atlas-map-grid">

                ${maps.map(map => {

                    const snap =
                        map.snapshots.find(
                            item => item.id ===
                                    map.activeSnapshotId
                        ) || map.snapshots[0];

                    const count = Object.keys(
                        snap.content.tiles
                    ).length;

                    return `

                        <article class="atlas-map-card">

                            <button class="atlas-map-cover"
                                    data-atlas-action="open-map"
                                    data-atlas-value="${esc(map.id)}">

                                ${miniature(map)}

                                <div class="atlas-map-cover-text">

                                    <span>
                                        ${map.parentMapId
                                            ? "Regional atlas"
                                            : "World atlas"}
                                    </span>

                                    <h3>${esc(map.name)}</h3>

                                </div>

                            </button>

                            <div class="atlas-map-card-footer">

                                <span>
                                    ${count} hexes ·
                                    ${map.snapshots.length} states
                                </span>

                                ${button(
                                    "···",
                                    "map-options",
                                    map.id
                                )}

                            </div>

                        </article>

                    `;

                }).join("")}

            </div>

        `;

    }

    function miniature(map) {

        const content = (
            map.snapshots.find(
                item => item.id === map.activeSnapshotId
            ) || map.snapshots[0]
        ).content;

        const tiles = Object.values(content.tiles);

        if (!tiles.length) return "";

        const points = tiles.map(tile => {

            const p = hexCenter(tile.q, tile.r);

            return { ...p, tile };

        });

        const minX = Math.min(
            ...points.map(p => p.x)
        ) - SIZE;

        const minY = Math.min(
            ...points.map(p => p.y)
        ) - SIZE;

        const maxX = Math.max(
            ...points.map(p => p.x)
        ) + SIZE;

        const maxY = Math.max(
            ...points.map(p => p.y)
        ) + SIZE;

        return `

            <svg viewBox="${minX} ${minY}
                          ${maxX - minX}
                          ${maxY - minY}"
                 class="atlas-miniature"
                 aria-hidden="true">

                ${points.map(p => {

                    const color =
                        terrain(p.tile.terrainId)?.color ||
                        "#718c59";

                    const vertices = hexVertices(
                        p.x,
                        p.y,
                        SIZE
                    ).map(v =>
                        `${v.x},${v.y}`
                    ).join(" ");

                    return `
                        <polygon
                            points="${vertices}"
                            fill="${esc(color)}"
                            stroke="#15232d"
                            stroke-width="1">
                        </polygon>
                    `;

                }).join("")}

            </svg>

        `;

    }

    function newMapDialog(options = {}) {

        modal(

            options.parentMapId
                ? "New regional map"
                : "New world map",

            field("Map name", "name") +

            field(
                "Distance between hex centers",
                "scale",
                options.scale || 100,
                "number"
            ) +

            selectField(
                "Folder",
                "folderId",
                [
                    ["", "Unsorted"],
                    ...atlas().folders.map(folder => [
                        folder.id,
                        folder.name
                    ])
                ]
            ),

            async values => {

                const map = createMap(
                    requiredName(values.name),
                    {
                        ...options,
                        scale: Math.max(
                            0.001,
                            number(values.scale, 100)
                        ),
                        folderId: values.folderId
                    }
                );

                await changeAtlas(module => {

                    module.maps.push(map);

                });

                await openMap(map.id);

            }

        );

    }

    function mapOptions(id) {

        const map = atlas().maps.find(
            item => item.id === id
        );

        if (!map) return;

        modal(
            map.name,
            `<div class="archive-action-list">

                ${button("Open", "open-map", id)}
                ${button("Rename & organize", "rename-map", id)}
                ${button("Duplicate", "duplicate-map", id)}
                ${button("Export JSON", "export-map-id", id)}
                ${button("Delete", "delete-map", id, "is-danger")}

            </div>`
        );

    }

    function renameMap(id) {

        const map = atlas().maps.find(
            item => item.id === id
        );

        if (!map) return;

        modal(
            "Map information",

            field("Name", "name", map.name) +

            field(
                "Description",
                "description",
                map.description
            ) +

            selectField(
                "Folder",
                "folderId",
                [
                    ["", "Unsorted"],
                    ...atlas().folders.map(folder => [
                        folder.id,
                        folder.name
                    ])
                ],
                map.folderId || ""
            ),

            async values => {

                await changeAtlas(module => {

                    const item = module.maps.find(
                        map => map.id === id
                    );

                    item.name = requiredName(values.name);
                    item.description = values.description;
                    item.folderId = values.folderId || null;
                    item.updatedAt = now();

                });

                renderLibrary();

            }
        );

    }

    async function duplicateMap(id) {

        const original = atlas().maps.find(
            map => map.id === id
        );

        if (!original) return;

        const map = clone(original);

        map.id = uid();
        map.name += " — Copy";
        map.createdAt = now();
        map.updatedAt = now();

        map.parentMapId = null;
        map.parentSnapshotId = null;
        map.parentTiles = [];

        await changeAtlas(module => {

            module.maps.push(map);

        });

        closeModal();
        renderLibrary();

    }

    function deleteMap(id) {

        ask(
            "Delete map?",
            "The map and its historical states will be removed. Regional maps will be detached, not deleted.",
            async () => {

                await changeAtlas(module => {

                    module.maps = module.maps.filter(
                        map => map.id !== id
                    );

                    module.maps.forEach(map => {

                        if (map.parentMapId === id) {

                            map.parentMapId = null;
                            map.parentSnapshotId = null;
                            map.parentTiles = [];

                        }

                    });

                });

                renderLibrary();

            }
        );

    }

    /* =====================================================
       07 — FOLDERS
       ===================================================== */

    function folderDialog(id = "") {

        const existing = atlas().folders.find(
            folder => folder.id === id
        );

        modal(

            existing ? "Rename folder" : "New folder",

            field(
                "Folder name",
                "name",
                existing?.name || ""
            ),

            async values => {

                await changeAtlas(module => {

                    const name = requiredName(values.name);

                    if (existing) {

                        module.folders.find(
                            folder => folder.id === id
                        ).name = name;

                    } else {

                        module.folders.push({
                            id: uid(),
                            name
                        });

                    }

                });

                renderLibrary();

            }

        );

    }

    function deleteFolder(id) {

        ask(
            "Remove folder?",
            "Maps inside this folder will be kept.",
            async () => {

                await changeAtlas(module => {

                    module.folders =
                        module.folders.filter(
                            folder => folder.id !== id
                        );

                    module.maps.forEach(map => {

                        if (map.folderId === id) {

                            map.folderId = null;

                        }

                    });

                });

                renderLibrary();

            }
        );

    }

    /* =====================================================
       08 — OPEN MAP
       ===================================================== */

    async function openMap(id) {

        await saveMap();

        const map = atlas().maps.find(
            item => item.id === id
        );

        if (!map) {

            throw new Error("Map not found.");

        }

        closeModal();

        state.map = clone(map);

        state.snapshotId =
            map.activeSnapshotId ||
            map.snapshots[0].id;

        state.selection.clear();

        state.undo = [];
        state.redo = [];

        state.pathStart = null;

        state.dirty = false;
        state.tool = "pan";

        state.territoryId =
            map.territories[0]?.id || "";

        state.civilizationId = "";

        state.camera = {
            x: 0,
            y: 0,
            zoom: 1
        };

        await app.navigate("atlas-editor");

    }

    async function leaveEditor(page = "atlas") {

        await saveMap();

        stopRenderer();

        state.map = null;

        await app.navigate(page);

    }

    /* =====================================================
       09 — EDITOR INTERFACE
       ===================================================== */

    function renderEditor() {

        if (!state.map) {

            app.navigate("atlas");
            return;

        }

        stopRenderer();

        const map = state.map;

        $("#aether-page-root").innerHTML = `

            <section class="atlas-editor">

                <header class="atlas-editor-header">

                    <div class="atlas-editor-topline">

                        ${button("‹ Atlas", "leave-editor")}

                        <span id="atlas-save-status">
                            ${state.dirty ? "Unsaved" : "Saved"}
                        </span>

                        ${button("···", "editor-options")}

                    </div>

                    <div class="atlas-editor-title">

                        <div>

                            <span class="archive-eyebrow">
                                ${map.parentMapId
                                    ? "Regional map"
                                    : "World map"}
                            </span>

                            <h1>${esc(map.name)}</h1>

                        </div>

                        ${button(
                            map.perspective === "2d"
                                ? "2D"
                                : "2.5D",
                            "perspective"
                        )}

                    </div>

                    <div class="atlas-quick-tools">

                        ${button("↶", "undo")}
                        ${button("↷", "redo")}
                        ${button("−", "zoom-out")}
                        ${button("+", "zoom-in")}
                        ${button("Fit", "fit")}
                        ${button("Grid", "grid")}
                        ${button("Layers", "layers")}

                    </div>

                </header>

                <div class="atlas-workspace">

                    <aside class="atlas-tool-rail"
                           id="atlas-tool-rail">

                        ${TOOLS.map(tool => `

                            <button
                                class="atlas-tool
                                    ${state.tool === tool[0]
                                        ? "is-active" : ""}"
                                data-atlas-action="tool"
                                data-atlas-value="${tool[0]}"
                                title="${tool[2]}"
                                aria-label="${tool[2]}">

                                <span>${tool[1]}</span>

                                <small>${tool[2]}</small>

                            </button>

                        `).join("")}

                    </aside>

                    <div class="atlas-canvas-wrapper"
                         id="atlas-canvas-wrapper">

                        <canvas id="atlas-canvas"
                                aria-label="Hexagonal world map"
                                style="touch-action:none">
                        </canvas>

                        <div class="atlas-map-indicator">

                            <span id="atlas-coordinate">
                                0, 0
                            </span>

                            <span id="atlas-zoom">
                                100%
                            </span>

                        </div>

                        <div id="atlas-canvas-hint"
                             class="atlas-canvas-hint">
                        </div>

                    </div>

                </div>

                <section class="atlas-inspector"
                         id="atlas-inspector">
                </section>

                <section class="atlas-timeline"
                         id="atlas-timeline">
                </section>

                <footer class="atlas-editor-footer">

                    ${button("Terrain", "terrains")}
                    ${button("Assets", "assets")}
                    ${button("Territories", "territories")}
                    ${button("Regions", "regions")}
                    ${button("Bookmarks", "bookmarks")}

                </footer>

            </section>

        `;

        state.canvas = $("#atlas-canvas");

        state.context = state.canvas.getContext("2d");

        bindCanvas();

        state.resizeObserver = new ResizeObserver(
            resizeCanvas
        );

        state.resizeObserver.observe(
            $("#atlas-canvas-wrapper")
        );

        renderInspector();
        renderTimeline();

        resizeCanvas();
        requestDraw();

    }

    function renderInspector() {

        const root = $("#atlas-inspector");

        if (!root || !state.map) return;

        const current = TOOLS.find(
            tool => tool[0] === state.tool
        );

        let content = "";

        if (
            ["terrain", "fill", "expand"]
                .includes(state.tool)
        ) {

            content += `

                <div class="atlas-terrain-palette">

                    ${atlas().terrains.map(item => `

                        <button
                            class="atlas-terrain-swatch
                                ${state.terrainId === item.id
                                    ? "is-active" : ""}"
                            data-atlas-action="choose-terrain"
                            data-atlas-value="${esc(item.id)}">

                            <span style="
                                background:${esc(item.color)}
                            "></span>

                            <small>${esc(item.name)}</small>

                        </button>

                    `).join("")}

                </div>

            `;

            const item = terrain(state.terrainId);

            if (item?.variants.length) {

                content += `

                    <div class="atlas-control-row">

                        <label>Texture variant</label>

                        <select data-atlas-control="variant">

                            <option value="">
                                Automatic
                            </option>

                            ${item.variants.map(variant => `

                                <option
                                    value="${esc(variant.id)}"
                                    ${state.variantId === variant.id
                                        ? "selected" : ""}>

                                    ${esc(variant.name)}

                                </option>

                            `).join("")}

                        </select>

                    </div>

                `;

            }

        }

        if (
            ["terrain", "expand", "raise", "lower",
             "territory", "claim", "fog", "reveal",
             "erase"].includes(state.tool)
        ) {

            content += `

                <div class="atlas-control-row">

                    <label>
                        Brush
                        <span id="atlas-brush-value">
                            ${state.brush}
                        </span>
                    </label>

                    <input type="range"
                           min="1"
                           max="6"
                           value="${state.brush}"
                           data-atlas-control="brush">

                </div>

            `;

        }

        if (["raise", "lower"].includes(state.tool)) {

            content += `

                <div class="atlas-control-row">

                    <select data-atlas-control="elevation-mode">

                        <option value="terraced"
                            ${state.elevationMode === "terraced"
                                ? "selected" : ""}>
                            Terraced
                        </option>

                        <option value="blended"
                            ${state.elevationMode === "blended"
                                ? "selected" : ""}>
                            Blended
                        </option>

                    </select>

                    <label>Step</label>

                    <input type="number"
                           min="1"
                           max="10"
                           value="${state.elevationStep}"
                           data-atlas-control="elevation-step">

                </div>

            `;

        }

        if (state.tool === "asset") {

            content += `

                <div class="atlas-asset-palette">

                    ${atlas().assets
                        .filter(item => item.type !== "Texture")
                        .map(item => `

                            <button
                                class="atlas-asset-choice
                                    ${state.assetId === item.id
                                        ? "is-active" : ""}"
                                data-atlas-action="choose-asset"
                                data-atlas-value="${esc(item.id)}">

                                <img src="${esc(item.src)}"
                                     alt="">

                                <small>${esc(item.name)}</small>

                            </button>

                        `).join("")}

                    ${button("+ Upload", "upload-assets")}

                </div>

                ${button(
                    "Asset transform",
                    "asset-transform"
                )}

            `;

        }

        if (
            ["territory", "claim"].includes(state.tool)
        ) {

            content += `

                <div class="atlas-territory-palette">

                    ${state.map.territories.map(item => `

                        <button
                            class="atlas-territory-choice
                                ${state.territoryId === item.id
                                    ? "is-active" : ""}"
                            data-atlas-action="choose-territory"
                            data-atlas-value="${esc(item.id)}">

                            <i style="
                                background:${esc(item.color)}
                            "></i>

                            ${esc(item.name)}

                        </button>

                    `).join("")}

                    ${button(
                        "+ Territory",
                        "new-territory"
                    )}

                </div>

            `;

        }

        if (
            ["fog", "reveal"].includes(state.tool)
        ) {

            content += `

                <div class="atlas-control-row">

                    <select
                        data-atlas-control="civilization">

                        <option value="">
                            Choose civilization
                        </option>

                        ${state.map.civilizations.map(item => `

                            <option value="${esc(item.id)}"
                                ${state.civilizationId === item.id
                                    ? "selected" : ""}>

                                ${esc(item.name)}

                            </option>

                        `).join("")}

                    </select>

                    ${button(
                        "+ Civilization",
                        "new-civilization"
                    )}

                </div>

            `;

        }

        if (state.tool === "select") {

            content += `

                <div class="atlas-selection-tools">

                    ${button(
                        state.multiSelect
                            ? "Group selection ✓"
                            : "Group selection",
                        "multi-select"
                    )}

                    ${button("All", "select-all")}
                    ${button("Clear", "clear-selection")}
                    ${button("Copy", "copy")}
                    ${button("Paste", "paste")}
                    ${button("Delete", "delete-selection")}

                    ${button(
                        "Edit hex",
                        "tile-properties"
                    )}

                    ${button(
                        "Paint selection",
                        "paint-selection"
                    )}

                    ${button(
                        "Create region",
                        "create-region"
                    )}

                </div>

            `;

        }

        if (
            ["road", "river", "bridge"].includes(state.tool)
        ) {

            content += `

                <p class="atlas-inspector-note">

                    ${state.pathStart
                        ? "Choose the destination hex."
                        : "Choose the starting hex."}

                </p>

                ${button(
                    "Cancel path",
                    "cancel-path"
                )}

            `;

        }

        if (state.tool === "pan") {

            content += `
                <p class="atlas-inspector-note">
                    Drag to move. Pinch to zoom.
                    Select a tool to begin editing.
                </p>
            `;

        }

        if (state.tool === "label") {

            content += `
                <p class="atlas-inspector-note">
                    Tap a hex to create a geographical label.
                </p>
            `;

        }

        if (state.tool === "settlement") {

            content += `
                <p class="atlas-inspector-note">
                    Tap a hex to place a settlement or landmark.
                </p>
            `;

        }

        root.innerHTML = `

            <div class="atlas-inspector-heading">

                <strong>${esc(current?.[2] || "")}</strong>

                <span>
                    ${Object.keys(mapContent().tiles).length}
                    hexes · ${state.selection.size} selected
                </span>

            </div>

            ${content}

        `;

    }

    /* =====================================================
       10 — HEXAGONAL GEOMETRY
       ===================================================== */

    function key(q, r) {

        return `${q},${r}`;

    }

    function coordinates(value) {

        const [q, r] = value.split(",").map(Number);

        return { q, r };

    }

    function hexCenter(q, r) {

        return {
            x: SIZE * Math.sqrt(3) * (q + r / 2),
            y: SIZE * 1.5 * r
        };

    }

    function hexVertices(x, y, size = SIZE) {

        return Array.from({ length: 6 }, (_, index) => {

            const angle =
                (60 * index - 30) * Math.PI / 180;

            return {
                x: x + size * Math.cos(angle),
                y: y + size * Math.sin(angle)
            };

        });

    }

    function cubeRound(q, r) {

        const s = -q - r;

        let rq = Math.round(q);
        let rr = Math.round(r);
        let rs = Math.round(s);

        const dq = Math.abs(rq - q);
        const dr = Math.abs(rr - r);
        const ds = Math.abs(rs - s);

        if (dq > dr && dq > ds) {

            rq = -rr - rs;

        } else if (dr > ds) {

            rr = -rq - rs;

        }

        return { q: rq, r: rr };

    }

    function pixelToHex(x, y) {

        return cubeRound(
            (Math.sqrt(3) / 3 * x - y / 3) / SIZE,
            (2 / 3 * y) / SIZE
        );

    }

    function hexDistance(a, b) {

        return (
            Math.abs(a.q - b.q) +
            Math.abs(a.r - b.r) +
            Math.abs(
                a.q + a.r - b.q - b.r
            )
        ) / 2;

    }

    function hexLine(a, b) {

        const distance = hexDistance(a, b);

        if (!distance) return [a];

        return Array.from(
            { length: distance + 1 },
            (_, index) => {

                const t = index / distance;

                return cubeRound(
                    a.q + (b.q - a.q) * t,
                    a.r + (b.r - a.r) * t
                );

            }
        );

    }

    function hexRange(q, r, radius) {

        const result = [];

        for (let dq = -radius; dq <= radius; dq++) {

            for (
                let dr = Math.max(-radius, -dq - radius);
                dr <= Math.min(radius, -dq + radius);
                dr++
            ) {

                result.push({
                    q: q + dq,
                    r: r + dr
                });

            }

        }

        return result;

    }

    function neighbors(q, r) {

        return DIRECTIONS.map(([dq, dr]) => ({
            q: q + dq,
            r: r + dr
        }));

    }

    /* =====================================================
       11 — CAMERA & PROJECTION
       ===================================================== */

    function tilt() {

        return state.map?.perspective === "2.5d"
            ? 0.64
            : 1;

    }

    function elevationOffset(tile) {

        if (
            state.map.perspective !== "2.5d" ||
            !state.map.layers.elevation
        ) return 0;

        let height = tile.elevation || 0;

        if (tile.elevationMode === "blended") {

            const adjacent = neighbors(tile.q, tile.r)
                .map(p => mapContent().tiles[key(p.q, p.r)])
                .filter(Boolean);

            if (adjacent.length) {

                const average = adjacent.reduce(
                    (sum, item) =>
                        sum + item.elevation,
                    0
                ) / adjacent.length;

                height = height * 0.75 + average * 0.25;

            }

        }

        return height * 7;

    }

    function project(x, y, height = 0) {

        return {

            x:
                state.width / 2 +
                state.camera.x +
                x * state.camera.zoom,

            y:
                state.height / 2 +
                state.camera.y +
                (y * tilt() - height) *
                    state.camera.zoom

        };

    }

    function unproject(x, y) {

        return {

            x:
                (x - state.width / 2 -
                 state.camera.x) /
                state.camera.zoom,

            y:
                (y - state.height / 2 -
                 state.camera.y) /
                state.camera.zoom / tilt()

        };

    }

    function tilePoint(tile) {

        const p = hexCenter(tile.q, tile.r);

        return project(
            p.x,
            p.y,
            elevationOffset(tile)
        );

    }

    function tilePolygon(tile, height = elevationOffset(tile)) {

        const center = hexCenter(tile.q, tile.r);

        return hexVertices(center.x, center.y)
            .map(p => project(p.x, p.y, height));

    }

    function pointInPolygon(x, y, vertices) {

        let inside = false;

        for (
            let i = 0, j = vertices.length - 1;
            i < vertices.length;
            j = i++
        ) {

            const a = vertices[i];
            const b = vertices[j];

            if (
                ((a.y > y) !== (b.y > y)) &&
                x < (b.x - a.x) *
                    (y - a.y) /
                    (b.y - a.y) + a.x
            ) {

                inside = !inside;

            }

        }

        return inside;

    }

    function hitTest(x, y) {

        const world = unproject(x, y);

        const base = pixelToHex(world.x, world.y);

        if (state.map.perspective === "2d") {

            return base;

        }

        const candidates = hexRange(
            base.q,
            base.r,
            6
        )
            .map(p => mapContent().tiles[key(p.q, p.r)])
            .filter(Boolean)
            .sort((a, b) => {

                return hexCenter(b.q, b.r).y -
                       hexCenter(a.q, a.r).y;

            });

        for (const tile of candidates) {

            if (
                pointInPolygon(
                    x,
                    y,
                    tilePolygon(tile)
                )
            ) {

                return {
                    q: tile.q,
                    r: tile.r
                };

            }

        }

        return base;

    }

    function zoomAt(factor, x, y) {

        const old = state.camera.zoom;

        const next = clamp(
            old * factor,
            0.08,
            8
        );

        const ratio = next / old;

        state.camera.x =
            x - state.width / 2 -
            (x - state.width / 2 -
             state.camera.x) * ratio;

        state.camera.y =
            y - state.height / 2 -
            (y - state.height / 2 -
             state.camera.y) * ratio;

        state.camera.zoom = next;

        requestDraw();

    }

    function fitMap() {

        const tiles = Object.values(
            mapContent().tiles
        );

        if (!tiles.length) return;

        const points = tiles.map(tile => {

            const p = hexCenter(tile.q, tile.r);

            return {
                x: p.x,
                y: p.y * tilt() -
                   elevationOffset(tile)
            };

        });

        const minX = Math.min(
            ...points.map(p => p.x)
        ) - SIZE;

        const maxX = Math.max(
            ...points.map(p => p.x)
        ) + SIZE;

        const minY = Math.min(
            ...points.map(p => p.y)
        ) - SIZE;

        const maxY = Math.max(
            ...points.map(p => p.y)
        ) + SIZE;

        const zoom = clamp(

            Math.min(
                state.width * 0.85 / (maxX - minX),
                state.height * 0.85 / (maxY - minY)
            ),

            0.08,
            3

        );

        state.camera.zoom = zoom;

        state.camera.x =
            -(minX + maxX) / 2 * zoom;

        state.camera.y =
            -(minY + maxY) / 2 * zoom;

        requestDraw();

    }

    /* =====================================================
       12 — CANVAS FOUNDATION
       ===================================================== */

    function resizeCanvas() {

        if (!state.canvas) return;

        const rect = state.canvas.parentElement
            .getBoundingClientRect();

        state.width = Math.max(1, rect.width);
        state.height = Math.max(1, rect.height);

        state.dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        state.canvas.width =
            Math.round(state.width * state.dpr);

        state.canvas.height =
            Math.round(state.height * state.dpr);

        state.canvas.style.width =
            `${state.width}px`;

        state.canvas.style.height =
            `${state.height}px`;

        requestDraw();

    }

    function stopRenderer() {

        state.resizeObserver?.disconnect();

        state.resizeObserver = null;

        if (state.frame !== null) {

            cancelAnimationFrame(state.frame);

        }

        state.frame = null;

        state.canvas = null;
        state.context = null;

        state.pointers.clear();

    }

    function requestDraw() {

        if (!state.canvas || state.frame !== null) {

            return;

        }

        state.frame = requestAnimationFrame(() => {

            state.frame = null;

            draw();

        });

    }

    function polygon(ctx, vertices) {

        if (!vertices.length) return;

        ctx.beginPath();

        ctx.moveTo(vertices[0].x, vertices[0].y);

        vertices.slice(1).forEach(p => {

            ctx.lineTo(p.x, p.y);

        });

        ctx.closePath();

    }

    function shade(color, factor) {

        if (!/^#[0-9a-f]{6}$/i.test(color)) {

            return color;

        }

        const n = parseInt(color.slice(1), 16);

        const channels = [
            n >> 16,
            (n >> 8) & 255,
            n & 255
        ].map(value =>
            clamp(Math.round(value * factor), 0, 255)
        );

        return "#" + channels.map(value =>
            value.toString(16).padStart(2, "0")
        ).join("");

    }

    function imageFor(src) {

        if (!src) return null;

        if (!state.imageCache.has(src)) {

            const image = new Image();

            image.onload = requestDraw;

            image.src = src;

            state.imageCache.set(src, image);

        }

        const image = state.imageCache.get(src);

        return image.complete && image.naturalWidth
            ? image
            : null;

    }

    function visibleTile(tile) {

        const p = tilePoint(tile);

        const margin =
            SIZE * state.camera.zoom * 5;

        return (

            p.x >= -margin &&
            p.y >= -margin &&

            p.x <= state.width + margin &&
            p.y <= state.height + margin

        );

    }

    /* =====================================================
       13 — TERRAIN & ELEVATION RENDERING
       ===================================================== */

    function drawTerrain(ctx, tile) {

        const type = terrain(tile.terrainId);

        const color = type?.color || "#718c59";

        const vertices = tilePolygon(tile);

        const height = elevationOffset(tile);

        if (height > 0) {

            const ground = tilePolygon(tile, 0);

            for (const i of [0, 1, 2]) {

                const next = (i + 1) % 6;

                polygon(ctx, [
                    vertices[i],
                    vertices[next],
                    ground[next],
                    ground[i]
                ]);

                ctx.fillStyle = shade(
                    color,
                    i === 1 ? 0.52 : 0.68
                );

                ctx.fill();

                ctx.strokeStyle = "rgba(0,0,0,.12)";
                ctx.lineWidth = 0.5;
                ctx.stroke();

            }

        }

        polygon(ctx, vertices);

        ctx.fillStyle =
            state.map.layers.terrain
                ? color
                : "#293b43";

        ctx.fill();

        if (
            state.map.layers.terrain &&
            type?.variants?.length
        ) {

            const variant = type.variants.find(
                item => item.id === tile.variantId
            );

            const texture = variant
                ? asset(variant.assetId)
                : null;

            const image = imageFor(texture?.src);

            if (image) {

                const center = tilePoint(tile);

                const width =
                    SIZE * 2 * state.camera.zoom;

                const height = width * tilt();

                ctx.save();

                polygon(ctx, vertices);
                ctx.clip();

                ctx.drawImage(
                    image,
                    center.x - width / 2,
                    center.y - height / 2,
                    width,
                    height
                );

                ctx.restore();

            }

        }

        if (
            state.map.layers.elevation &&
            tile.elevation > 0
        ) {

            polygon(ctx, vertices);

            ctx.fillStyle = `rgba(
                255,255,255,
                ${Math.min(tile.elevation * 0.025, 0.3)}
            )`;

            ctx.fill();

        }

        if (state.map.grid) {

            polygon(ctx, vertices);

            ctx.strokeStyle = "rgba(15,18,23,.35)";

            ctx.lineWidth = Math.max(
                0.4,
                state.camera.zoom * 0.7
            );

            ctx.stroke();

        }

    }

    /* =====================================================
       14 — TERRITORIES & CONTESTED CLAIMS
       ===================================================== */

    function drawTerritory(ctx, tile) {

        const claims = tile.claims
            .map(territory)
            .filter(Boolean)
            .filter(item => item.visible !== false);

        if (!claims.length) return;

        const vertices = tilePolygon(tile);

        const groups = new Map();

        claims.forEach(item => {

            if (!groups.has(item.type)) {

                groups.set(item.type, []);

            }

            groups.get(item.type).push(item);

        });

        for (const group of groups.values()) {

            ctx.save();

            polygon(ctx, vertices);
            ctx.clip();

            ctx.globalAlpha =
                group[0].opacity ?? 0.35;

            ctx.fillStyle = group[0].color;

            ctx.fill();

            if (group.length > 1) {

                const p = tilePoint(tile);

                const size =
                    SIZE * state.camera.zoom * 2;

                const stripe = Math.max(
                    3,
                    7 * state.camera.zoom
                );

                let index = 0;

                for (
                    let x = -size * 2;
                    x < size * 2;
                    x += stripe
                ) {

                    ctx.strokeStyle =
                        group[index % group.length].color;

                    ctx.lineWidth = stripe;

                    ctx.globalAlpha = 0.65;

                    ctx.beginPath();

                    ctx.moveTo(
                        p.x + x,
                        p.y - size
                    );

                    ctx.lineTo(
                        p.x + x + size * 2,
                        p.y + size
                    );

                    ctx.stroke();

                    index++;

                }

            }

            ctx.restore();

        }

        claims.forEach(item => {

            for (let i = 0; i < 6; i++) {

                const a = vertices[i];
                const b = vertices[(i + 1) % 6];

                const worldVertices = hexVertices(
                    hexCenter(tile.q, tile.r).x,
                    hexCenter(tile.q, tile.r).y
                );

                const va = worldVertices[i];
                const vb = worldVertices[(i + 1) % 6];

                const center = hexCenter(tile.q, tile.r);

                const adjacent = pixelToHex(

                    center.x +
                    ((va.x + vb.x) / 2 - center.x) * 2,

                    center.y +
                    ((va.y + vb.y) / 2 - center.y) * 2

                );

                const neighbor =
                    mapContent().tiles[
                        key(adjacent.q, adjacent.r)
                    ];

                if (neighbor?.claims.includes(item.id)) {

                    continue;

                }

                ctx.strokeStyle = item.color;

                ctx.lineWidth = Math.max(
                    1,
                    2 * state.camera.zoom
                );

                ctx.beginPath();

                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);

                ctx.stroke();

            }

        });

    }

    /* =====================================================
       15 — INFRASTRUCTURE
       ===================================================== */

    function drawPath(ctx, path) {

        const points = path.points
            .map(p => mapContent().tiles[key(p.q, p.r)])
            .filter(Boolean)
            .map(tilePoint);

        if (points.length < 2) return;

        const colors = {
            road: "#d0b38a",
            river: "#66b5ce",
            bridge: "#e4d3b6"
        };

        ctx.save();

        ctx.strokeStyle =
            path.color || colors[path.type] || "#ffffff";

        ctx.lineWidth = Math.max(
            1,
            (path.width || 3) * state.camera.zoom
        );

        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        if (path.type === "bridge") {

            ctx.setLineDash([
                5 * state.camera.zoom,
                2 * state.camera.zoom
            ]);

        }

        ctx.beginPath();

        points.forEach((p, index) => {

            if (index === 0) {

                ctx.moveTo(p.x, p.y);

            } else {

                ctx.lineTo(p.x, p.y);

            }

        });

        ctx.stroke();

        ctx.restore();

    }

    /* =====================================================
       16 — SPRITE ASSETS
       ===================================================== */

    function drawAsset(ctx, tile, placement) {

        const item = asset(placement.assetId);

        const image = imageFor(item?.src);

        if (!image) return;

        const p = tilePoint(tile);

        const zoom = state.camera.zoom;

        const width =
            SIZE * 1.8 *
            (placement.scale || 1) *
            zoom;

        const height =
            width * image.naturalHeight /
            image.naturalWidth;

        ctx.save();

        ctx.translate(

            p.x + (placement.offsetX || 0) * zoom,

            p.y + (placement.offsetY || 0) * zoom

        );

        ctx.rotate(
            (placement.rotation || 0) *
            Math.PI / 180
        );

        ctx.globalAlpha =
            placement.opacity ?? 1;

        const y = placement.anchor === "center"
            ? -height / 2
            : -height;

        ctx.drawImage(
            image,
            -width / 2,
            y,
            width,
            height
        );

        ctx.restore();

    }

    /* =====================================================
       17 — SETTLEMENTS & LABELS
       ===================================================== */

    function drawSettlement(ctx, item) {

        const tile =
            mapContent().tiles[key(item.q, item.r)];

        if (!tile) return;

        const p = tilePoint(tile);

        const size = Math.max(
            4,
            7 * state.camera.zoom
        );

        ctx.save();

        ctx.translate(p.x, p.y);

        ctx.fillStyle = item.color || "#e6bd8b";
        ctx.strokeStyle = "#17232b";
        ctx.lineWidth = 1.5;

        if (item.type === "Capital") {

            ctx.beginPath();

            ctx.moveTo(0, -size);
            ctx.lineTo(size, 0);
            ctx.lineTo(0, size);
            ctx.lineTo(-size, 0);

            ctx.closePath();

        } else if (item.type === "Landmark") {

            ctx.beginPath();

            ctx.moveTo(0, -size);
            ctx.lineTo(size, size);
            ctx.lineTo(-size, size);

            ctx.closePath();

        } else {

            ctx.beginPath();

            ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);

        }

        ctx.fill();
        ctx.stroke();

        ctx.restore();

        if (
            state.map.layers.labels &&
            state.camera.zoom > 0.3
        ) {

            ctx.font = `${Math.max(
                10,
                12 * state.camera.zoom
            )}px Jost, sans-serif`;

            ctx.textAlign = "center";
            ctx.textBaseline = "top";

            ctx.strokeStyle = "#14212b";
            ctx.lineWidth = 3;

            ctx.strokeText(
                item.name,
                p.x,
                p.y + size + 3
            );

            ctx.fillStyle = "#eee5d6";

            ctx.fillText(
                item.name,
                p.x,
                p.y + size + 3
            );

        }

    }

    function drawLabel(ctx, label) {

        const tile =
            mapContent().tiles[key(label.q, label.r)];

        if (!tile) return;

        const p = tilePoint(tile);

        const zoom = state.camera.zoom;

        ctx.save();

        ctx.translate(

            p.x + (label.offsetX || 0) * zoom,

            p.y + (label.offsetY || 0) * zoom

        );

        ctx.rotate(
            (label.rotation || 0) * Math.PI / 180
        );

        ctx.globalAlpha = label.opacity ?? 1;

        ctx.font = `
            ${label.weight || 400}
            ${Math.max(5, label.size * zoom)}px
            ${label.font || "Cormorant Garamond"}
        `.trim().replace(/\s+/g, " ");

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.lineWidth = Math.max(1, zoom * 2);
        ctx.strokeStyle = "rgba(10,18,24,.75)";

        ctx.strokeText(label.text, 0, 0);

        ctx.fillStyle = label.color || "#eee5d6";

        ctx.fillText(label.text, 0, 0);

        ctx.restore();

    }

    /* =====================================================
       18 — FOG OF WAR
       ===================================================== */

    function drawFog(ctx, tile) {

        if (!state.civilizationId) return;

        if (
            !tile.hiddenFrom.includes(
                state.civilizationId
            )
        ) return;

        polygon(ctx, tilePolygon(tile));

        ctx.fillStyle = "rgba(8,15,23,.88)";

        ctx.fill();

    }

    /* =====================================================
       19 — SELECTION & EXPANSION
       ===================================================== */

    function expansionCandidates() {

        const content = mapContent();

        const result = new Map();

        Object.values(content.tiles).forEach(tile => {

            neighbors(tile.q, tile.r).forEach(p => {

                const id = key(p.q, p.r);

                if (!content.tiles[id]) {

                    result.set(id, p);

                }

            });

        });

        if (!Object.keys(content.tiles).length) {

            result.set("0,0", { q: 0, r: 0 });

        }

        return [...result.values()];

    }

    function drawExpansion(ctx) {

        expansionCandidates().forEach(p => {

            const tile = createTile(p.q, p.r);

            if (!visibleTile(tile)) return;

            polygon(ctx, tilePolygon(tile, 0));

            ctx.fillStyle = "rgba(123,170,171,.07)";
            ctx.fill();

            ctx.strokeStyle = "rgba(230,189,139,.45)";

            ctx.lineWidth = 1;

            ctx.setLineDash([4, 5]);
            ctx.stroke();
            ctx.setLineDash([]);

            const center = tilePoint(tile);

            ctx.fillStyle = "#e6bd8b";

            ctx.font = `${Math.max(
                9,
                18 * state.camera.zoom
            )}px Jost`;

            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            ctx.fillText("+", center.x, center.y);

        });

    }

    function drawSelection(ctx) {

        state.selection.forEach(id => {

            const tile = mapContent().tiles[id];

            if (!tile) return;

            polygon(ctx, tilePolygon(tile));

            ctx.fillStyle = "rgba(230,189,139,.13)";
            ctx.fill();

            ctx.strokeStyle = "#e6bd8b";

            ctx.lineWidth = 2;

            ctx.stroke();

        });

        if (state.pathStart) {

            const tile = mapContent().tiles[
                key(
                    state.pathStart.q,
                    state.pathStart.r
                )
            ];

            if (tile) {

                polygon(ctx, tilePolygon(tile));

                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 2;
                ctx.stroke();

            }

        }

        if (state.hover && state.tool !== "pan") {

            const tile = mapContent().tiles[
                key(state.hover.q, state.hover.r)
            ] || createTile(
                state.hover.q,
                state.hover.r
            );

            polygon(ctx, tilePolygon(tile));

            ctx.strokeStyle = "rgba(255,255,255,.6)";
            ctx.lineWidth = 1;
            ctx.stroke();

        }

    }

    /* =====================================================
       20 — MAIN RENDER PIPELINE
       ===================================================== */

    function draw(options = {}) {

        const ctx = state.context;

        if (!ctx || !state.map || !mapContent()) {

            return;

        }

        ctx.setTransform(
            state.dpr,
            0,
            0,
            state.dpr,
            0,
            0
        );

        ctx.clearRect(
            0,
            0,
            state.width,
            state.height
        );

        ctx.fillStyle = state.map.background;

        ctx.fillRect(
            0,
            0,
            state.width,
            state.height
        );

        const content = mapContent();

        const layers = state.map.layers;

        const tiles = Object.values(content.tiles)
            .filter(visibleTile)
            .sort((a, b) => {

                return hexCenter(a.q, a.r).y -
                       hexCenter(b.q, b.r).y;

            });

        tiles.forEach(tile => {

            drawTerrain(ctx, tile);

            if (layers.territories) {

                drawTerritory(ctx, tile);

            }

        });

        if (layers.infrastructure) {

            content.paths.forEach(path => {

                drawPath(ctx, path);

            });

        }

        if (layers.assets) {

            tiles.forEach(tile => {

                tile.assets.forEach(placement => {

                    drawAsset(ctx, tile, placement);

                });

            });

        }

        if (layers.settlements) {

            content.settlements.forEach(item => {

                drawSettlement(ctx, item);

            });

        }

        if (layers.labels) {

            content.labels.forEach(label => {

                drawLabel(ctx, label);

            });

        }

        if (layers.fog) {

            tiles.forEach(tile => {

                drawFog(ctx, tile);

            });

        }

        if (!options.exporting) {

            if (state.tool === "expand") {

                drawExpansion(ctx);

            }

            drawSelection(ctx);

            const zoom = $("#atlas-zoom");

            if (zoom) {

                zoom.textContent =
                    `${Math.round(
                        state.camera.zoom * 100
                    )}%`;

            }

        }

    }

    /* =====================================================
       21 — UNDO & REDO
       ===================================================== */

    function checkpoint() {

        state.undo.push({

            map: clone(state.map),

            snapshotId: state.snapshotId

        });

        if (state.undo.length > 25) {

            state.undo.shift();

        }

        state.redo = [];

    }

    function restoreHistory(entry) {

        state.map = entry.map;

        state.snapshotId = entry.snapshotId;

        state.selection.clear();
        state.pathStart = null;

        markDirty();

        renderInspector();
        renderTimeline();

        requestDraw();

    }

    function undo() {

        if (!state.undo.length) return;

        state.redo.push({

            map: clone(state.map),

            snapshotId: state.snapshotId

        });

        restoreHistory(state.undo.pop());

    }

    function redo() {

        if (!state.redo.length) return;

        state.undo.push({

            map: clone(state.map),

            snapshotId: state.snapshotId

        });

        restoreHistory(state.redo.pop());

    }

    function edit(callback) {

        checkpoint();

        callback();

        markDirty();

        renderInspector();
        renderTimeline();

        requestDraw();

    }

    /* =====================================================
       22 — TERRAIN PAINTING
       ===================================================== */

    function assignTerrain(tile) {

        const type = terrain(state.terrainId);

        if (!type) return;

        tile.terrainId = type.id;

        if (state.variantId) {

            tile.variantId = state.variantId;

        } else if (type.variants.length) {

            const index = Math.floor(
                Math.random() * type.variants.length
            );

            tile.variantId = type.variants[index].id;

        } else {

            tile.variantId = "";

        }

    }

    function floodFill(q, r) {

        const content = mapContent();

        const start = content.tiles[key(q, r)];

        if (!start) return;

        const original = start.terrainId;

        const visited = new Set();

        const queue = [{ q, r }];

        let index = 0;

        while (index < queue.length) {

            const p = queue[index++];

            const id = key(p.q, p.r);

            if (visited.has(id)) continue;

            visited.add(id);

            const tile = content.tiles[id];

            if (
                !tile ||
                tile.terrainId !== original
            ) continue;

            assignTerrain(tile);

            queue.push(...neighbors(p.q, p.r));

        }

    }

    function applyBrush(q, r) {

        const content = mapContent();

        const points = hexRange(
            q,
            r,
            state.brush - 1
        );

        if (state.tool === "fill") {

            floodFill(q, r);

            return;

        }

        points.forEach(p => {

            const id = key(p.q, p.r);

            if (state.stroke?.visited.has(id)) {

                return;

            }

            state.stroke?.visited.add(id);

            let tile = content.tiles[id];

            if (state.tool === "expand") {

                if (tile) return;

                const connected =
                    neighbors(p.q, p.r).some(n =>
                        content.tiles[key(n.q, n.r)]
                    );

                if (
                    !connected &&
                    Object.keys(content.tiles).length
                ) return;

                tile = createTile(
                    p.q,
                    p.r,
                    state.terrainId
                );

                assignTerrain(tile);

                content.tiles[id] = tile;

                return;

            }

            if (!tile) return;

            switch (state.tool) {

                case "terrain":

                    assignTerrain(tile);

                    break;

                case "raise":

                    tile.elevation = clamp(

                        tile.elevation +
                        state.elevationStep,

                        0,

                        Math.max(
                            ...state.map.elevationLevels
                        )

                    );

                    tile.elevationMode =
                        state.elevationMode;

                    break;

                case "lower":

                    tile.elevation = Math.max(
                        0,
                        tile.elevation -
                        state.elevationStep
                    );

                    tile.elevationMode =
                        state.elevationMode;

                    break;

                case "territory": {

                    const selected =
                        territory(state.territoryId);

                    if (!selected) break;

                    tile.claims = tile.claims.filter(
                        id => territory(id)?.type !==
                              selected.type
                    );

                    tile.claims.push(selected.id);

                    break;

                }

                case "claim":

                    if (
                        state.territoryId &&
                        !tile.claims.includes(
                            state.territoryId
                        )
                    ) {

                        tile.claims.push(
                            state.territoryId
                        );

                    }

                    break;

                case "fog":

                    if (
                        state.civilizationId &&
                        !tile.hiddenFrom.includes(
                            state.civilizationId
                        )
                    ) {

                        tile.hiddenFrom.push(
                            state.civilizationId
                        );

                    }

                    break;

                case "reveal":

                    tile.hiddenFrom =
                        tile.hiddenFrom.filter(
                            id => id !==
                                  state.civilizationId
                        );

                    break;

                case "erase":

                    removeTile(p.q, p.r);

                    break;

            }

        });

    }

    function removeTile(q, r) {

        const content = mapContent();

        delete content.tiles[key(q, r)];

        content.labels = content.labels.filter(
            item => item.q !== q || item.r !== r
        );

        content.settlements =
            content.settlements.filter(
                item => item.q !== q || item.r !== r
            );

        content.paths = content.paths.filter(
            path => !path.points.some(
                p => p.q === q && p.r === r
            )
        );

        state.selection.delete(key(q, r));

    }

    /* =====================================================
       23 — INDIVIDUAL TOOL ACTIONS
       ===================================================== */

    function tapHex(p) {

        const id = key(p.q, p.r);

        const tile = mapContent().tiles[id];

        if (state.tool === "select") {

            if (!tile) {

                if (!state.multiSelect) {

                    state.selection.clear();

                }

            } else if (state.multiSelect) {

                if (state.selection.has(id)) {

                    state.selection.delete(id);

                } else {

                    state.selection.add(id);

                }

            } else {

                state.selection.clear();
                state.selection.add(id);

            }

            renderInspector();
            requestDraw();

            return;

        }

        if (!tile) return;

        if (state.tool === "asset") {

            if (!asset(state.assetId)) {

                app.notify(
                    "Atlas",
                    "Choose an asset first."
                );

                return;

            }

            edit(() => {

                tile.assets.push({

                    id: uid(),

                    assetId: state.assetId,

                    ...clone(state.assetTransform)

                });

            });

            return;

        }

        if (
            ["road", "river", "bridge"]
                .includes(state.tool)
        ) {

            if (!state.pathStart) {

                state.pathStart = p;

                renderInspector();
                requestDraw();

                return;

            }

            const points = hexLine(
                state.pathStart,
                p
            );

            if (
                points.some(point =>
                    !mapContent().tiles[
                        key(point.q, point.r)
                    ]
                )
            ) {

                app.notify(
                    "Atlas",
                    "A path must remain on existing hexes."
                );

                return;

            }

            if (points.length < 2) return;

            edit(() => {

                mapContent().paths.push({

                    id: uid(),

                    type: state.tool,

                    points,

                    name: "",

                    width:
                        state.tool === "river" ? 4 : 3

                });

                state.pathStart = null;

            });

            return;

        }

        if (state.tool === "label") {

            labelDialog(p.q, p.r);

        }

        if (state.tool === "settlement") {

            settlementDialog(p.q, p.r);

        }

    }

    /* =====================================================
       24 — POINTER & TOUCH INPUT
       ===================================================== */

    function canvasPoint(event) {

        const rect =
            state.canvas.getBoundingClientRect();

        return {

            x: event.clientX - rect.left,

            y: event.clientY - rect.top

        };

    }

    function isBrushTool() {

        return [

            "expand",
            "terrain",
            "fill",
            "raise",
            "lower",
            "territory",
            "claim",
            "fog",
            "reveal",
            "erase"

        ].includes(state.tool);

    }

    function pinchInfo() {

        const [a, b] = [...state.pointers.values()];

        return {

            x: (a.x + b.x) / 2,

            y: (a.y + b.y) / 2,

            distance: Math.hypot(
                a.x - b.x,
                a.y - b.y
            )

        };

    }

    function finishStroke() {

        if (!state.stroke) return;

        state.stroke = null;

        markDirty();
        renderInspector();

    }

    function bindCanvas() {

        const canvas = state.canvas;

        canvas.addEventListener(
            "pointerdown",
            event => {

                event.preventDefault();

                canvas.setPointerCapture(
                    event.pointerId
                );

                const p = canvasPoint(event);

                state.pointers.set(
                    event.pointerId,
                    p
                );

                if (state.pointers.size === 2) {

                    finishStroke();

                    state.gesture = {

                        type: "pinch",

                        previous: pinchInfo()

                    };

                    return;

                }

                if (state.pointers.size > 2) return;

                state.gesture = {

                    type:
                        state.tool === "pan"
                            ? "pan"
                            : "pending",

                    start: p,
                    previous: p,

                    moved: false

                };

            }
        );

        canvas.addEventListener(
            "pointermove",
            event => {

                const p = canvasPoint(event);

                const hex = hitTest(p.x, p.y);

                state.hover = hex;

                const indicator = $("#atlas-coordinate");

                if (indicator) {

                    indicator.textContent =
                        `${hex.q}, ${hex.r}`;

                }

                if (
                    !state.pointers.has(event.pointerId)
                ) {

                    requestDraw();
                    return;

                }

                state.pointers.set(
                    event.pointerId,
                    p
                );

                if (state.pointers.size >= 2) {

                    const current = pinchInfo();

                    const previous =
                        state.gesture?.previous;

                    if (previous?.distance > 0) {

                        state.camera.x +=
                            current.x - previous.x;

                        state.camera.y +=
                            current.y - previous.y;

                        zoomAt(

                            current.distance /
                            previous.distance,

                            current.x,
                            current.y

                        );

                    }

                    state.gesture = {

                        type: "pinch",

                        previous: current

                    };

                    return;

                }

                const gesture = state.gesture;

                if (!gesture) return;

                if (
                    gesture.type === "pinch" ||
                    gesture.type === "suppressed"
                ) return;

                const distance = Math.hypot(
                    p.x - gesture.start.x,
                    p.y - gesture.start.y
                );

                if (distance > 5) {

                    gesture.moved = true;

                }

                if (gesture.type === "pan") {

                    state.camera.x +=
                        p.x - gesture.previous.x;

                    state.camera.y +=
                        p.y - gesture.previous.y;

                } else if (
                    gesture.moved &&
                    isBrushTool() &&
                    state.tool !== "fill"
                ) {

                    if (!state.stroke) {

                        checkpoint();

                        state.stroke = {

                            visited: new Set(),

                            previous: hitTest(
                                gesture.start.x,
                                gesture.start.y
                            )

                        };

                    }

                    const points = hexLine(
                        state.stroke.previous,
                        hex
                    );

                    points.forEach(point => {

                        applyBrush(point.q, point.r);

                    });

                    state.stroke.previous = hex;

                }

                gesture.previous = p;

                requestDraw();

            }
        );

        function release(event, cancelled = false) {

            const p = canvasPoint(event);

            const gesture = state.gesture;

            state.pointers.delete(event.pointerId);

            if (state.pointers.size) {

                state.gesture = {
                    type: "suppressed"
                };

                return;

            }

            if (state.stroke) {

                finishStroke();

            } else if (
                !cancelled &&
                gesture?.type === "pending" &&
                !gesture.moved
            ) {

                const hex = hitTest(p.x, p.y);

                if (isBrushTool()) {

                    edit(() => {

                        applyBrush(hex.q, hex.r);

                    });

                } else {

                    tapHex(hex);

                }

            }

            state.gesture = null;

            requestDraw();

        }

        canvas.addEventListener(
            "pointerup",
            event => release(event)
        );

        canvas.addEventListener(
            "pointercancel",
            event => release(event, true)
        );

        canvas.addEventListener(
            "wheel",
            event => {

                event.preventDefault();

                const p = canvasPoint(event);

                zoomAt(

                    Math.exp(-event.deltaY * 0.001),

                    p.x,
                    p.y

                );

            },
            { passive: false }
        );

        canvas.addEventListener(
            "contextmenu",
            event => event.preventDefault()
        );

    }

    /* =====================================================
       25 — GROUP SELECTION & CLIPBOARD
       ===================================================== */

    function copySelection() {

        const tiles = [...state.selection]
            .map(id => mapContent().tiles[id])
            .filter(Boolean);

        if (!tiles.length) return;

        const origin = tiles[0];

        state.clipboard = tiles.map(tile => ({

            ...clone(tile),

            q: tile.q - origin.q,

            r: tile.r - origin.r

        }));

        app.notify(
            "Atlas",
            `${tiles.length} hexes copied.`
        );

    }

    function pasteSelection() {

        if (!state.clipboard?.length) return;

        const origin = state.selection.size
            ? coordinates([...state.selection][0])
            : state.hover || { q: 0, r: 0 };

        edit(() => {

            state.selection.clear();

            state.clipboard.forEach(source => {

                const tile = clone(source);

                tile.q += origin.q;
                tile.r += origin.r;

                tile.assets.forEach(item => {

                    item.id = uid();

                });

                tile.claims = tile.claims.filter(
                    id => territory(id)
                );

                tile.hiddenFrom =
                    tile.hiddenFrom.filter(
                        id => state.map.civilizations.some(
                            item => item.id === id
                        )
                    );

                const id = key(tile.q, tile.r);

                mapContent().tiles[id] = tile;

                state.selection.add(id);

            });

        });

    }

    function deleteSelection() {

        if (!state.selection.size) return;

        ask(
            "Delete selected hexes?",
            "Associated labels, settlements and paths crossing these hexes will also be removed.",
            () => {

                edit(() => {

                    [...state.selection].forEach(id => {

                        const p = coordinates(id);

                        removeTile(p.q, p.r);

                    });

                });

            }
        );

    }

    function tileProperties() {

        if (state.selection.size !== 1) {

            app.notify(
                "Atlas",
                "Select one hex to edit its properties."
            );

            return;

        }

        const id = [...state.selection][0];

        const tile = mapContent().tiles[id];

        if (!tile) return;

        modal(

            `Hex ${tile.q}, ${tile.r}`,

            field("Name", "name", tile.name) +

            selectField(
                "Terrain",
                "terrainId",
                atlas().terrains.map(item => [
                    item.id,
                    item.name
                ]),
                tile.terrainId
            ) +

            field(
                "Elevation",
                "elevation",
                tile.elevation,
                "number"
            ) +

            selectField(
                "Elevation mode",
                "elevationMode",
                [
                    ["terraced", "Terraced"],
                    ["blended", "Blended"]
                ],
                tile.elevationMode
            ) +

            selectField(
                "Archive article",
                "articleId",
                articleOptions(),
                tile.articleId || ""
            ) +

            `<label class="ae-form-field">

                <span>Notes</span>

                <textarea class="archive-field"
                          name="notes">${esc(tile.notes)}</textarea>

            </label>

            ${tile.articleId ? button(
                "Open linked article",
                "open-article",
                tile.articleId
            ) : ""}

            <h3 class="ae-form-heading">
                Placed assets
            </h3>

            ${tile.assets.map(item => `

                <div class="atlas-list-row">

                    <span>
                        ${esc(asset(item.assetId)?.name ||
                              "Missing asset")}
                    </span>

                    ${button(
                        "Edit",
                        "edit-placement",
                        item.id
                    )}

                    ${button(
                        "×",
                        "remove-placement",
                        item.id
                    )}

                </div>

            `).join("")}

            ${button(
                "Clear territorial claims",
                "clear-claims"
            )}

            ${button(
                "Objects on this hex",
                "tile-objects"
            )}`,

            values => {

                edit(() => {

                    if (tile.terrainId !== values.terrainId) {

                        tile.variantId = "";

                    }

                    tile.name = values.name;

                    tile.terrainId = values.terrainId;

                    tile.elevation = clamp(

                        number(values.elevation),

                        0,

                        Math.max(
                            ...state.map.elevationLevels
                        )

                    );

                    tile.elevationMode =
                        values.elevationMode;

                    tile.articleId =
                        values.articleId || null;

                    tile.notes = values.notes;

                });

            }

        );

    }

    /* =====================================================
       26 — TERRAIN LIBRARY
       ===================================================== */

    function terrainLibrary() {

        modal(

            "Terrain library",

            button("+ New terrain", "new-terrain") +

            `<div class="atlas-library-list">

                ${atlas().terrains.map(item => `

                    <div class="atlas-list-row">

                        <i class="atlas-color-sample"
                           style="background:${esc(item.color)}">
                        </i>

                        <div>

                            <strong>${esc(item.name)}</strong>

                            <small>
                                ${item.variants.length}
                                texture variants
                            </small>

                        </div>

                        ${button(
                            "Edit",
                            "edit-terrain",
                            item.id
                        )}

                        ${button(
                            "Variants",
                            "terrain-variants",
                            item.id
                        )}

                    </div>

                `).join("")}

            </div>`

        );

    }

    function terrainDialog(id = "") {

        const existing = atlas().terrains.find(
            item => item.id === id
        );

        modal(

            existing ? "Edit terrain" : "New terrain",

            field(
                "Terrain name",
                "name",
                existing?.name || ""
            ) +

            field(
                "Base colour",
                "color",
                existing?.color || "#718c59",
                "color"
            ),

            async values => {

                await saveMap();

                await changeAtlas(module => {

                    const item = module.terrains.find(
                        terrain => terrain.id === id
                    );

                    if (item) {

                        item.name =
                            requiredName(values.name);

                        item.color = values.color;

                    } else {

                        module.terrains.push({

                            id: uid(),

                            name: requiredName(values.name),

                            color: values.color,

                            variants: []

                        });

                    }

                });

                refreshAtlas();

            }

        );

    }

    function terrainVariants(id) {

        const item = terrain(id);

        modal(

            `${item.name} — Variants`,

            button(
                "+ Upload texture",
                "upload-texture",
                item.id
            ) +

            button(
                "Use existing texture",
                "existing-texture",
                item.id
            ) +

            item.variants.map(variant => {

                const texture = asset(variant.assetId);

                return `

                    <div class="atlas-list-row">

                        ${texture ? `
                            <img class="atlas-asset-thumbnail"
                                 src="${esc(texture.src)}"
                                 alt="">
                        ` : ""}

                        <span>${esc(variant.name)}</span>

                        ${button(
                            "×",
                            "remove-variant",
                            `${item.id}|${variant.id}`
                        )}

                    </div>

                `;

            }).join("")

        );

    }

    function existingTexture(id) {

        modal(

            "Assign texture",

            selectField(

                "Texture",

                "assetId",

                atlas().assets
                    .filter(item => item.type === "Texture")
                    .map(item => [
                        item.id,
                        item.name
                    ])

            ),

            async values => {

                const texture = asset(values.assetId);

                if (!texture) {

                    throw new Error("Choose a texture.");

                }

                await changeAtlas(module => {

                    const item = module.terrains.find(
                        terrain => terrain.id === id
                    );

                    item.variants.push({

                        id: uid(),

                        name: texture.name,

                        assetId: texture.id

                    });

                });

                refreshAtlas();

            }

        );

    }

    /* =====================================================
       27 — ASSET LIBRARY
       ===================================================== */

    function assetLibrary() {

        modal(

            "Asset library",

            button("+ Upload images", "upload-assets") +

            `<div class="atlas-asset-library">

                ${atlas().assets.map(item => `

                    <article class="atlas-asset-card">

                        <img src="${esc(item.src)}"
                             alt="${esc(item.name)}">

                        <strong>${esc(item.name)}</strong>

                        <small>${esc(item.type)}</small>

                        <div>

                            ${button(
                                "Edit",
                                "edit-asset",
                                item.id
                            )}

                            ${button(
                                "×",
                                "delete-asset",
                                item.id
                            )}

                        </div>

                    </article>

                `).join("")}

            </div>`

        );

    }

    function uploadAssets(terrainId = null) {

        state.uploadMode = { terrainId };

        const input = $("#atlas-asset-input");

        input.value = "";

        input.click();

    }

    async function processAssets(files) {

        const mode = state.uploadMode || {};

        const imported = [];

        for (const file of files) {

            if (!file.type.startsWith("image/")) {

                continue;

            }

            const prepared = await app.prepareImage(file);

            const src = typeof prepared === "string"
                ? prepared
                : prepared.src;

            if (!app.safeImage(src)) {

                throw new Error("Invalid image.");

            }

            imported.push({

                id: uid(),

                name: file.name.replace(/\.[^.]+$/, ""),

                type:
                    mode.terrainId
                        ? "Texture"
                        : "Other",

                src,

                createdAt: now()

            });

        }

        await saveMap();

        await changeAtlas(module => {

            module.assets.push(...imported);

            if (mode.terrainId) {

                const type = module.terrains.find(
                    item => item.id === mode.terrainId
                );

                if (type) {

                    imported.forEach(item => {

                        type.variants.push({

                            id: uid(),

                            name: item.name,

                            assetId: item.id

                        });

                    });

                }

            }

        });

        state.uploadMode = null;

        if (imported.length) {

            state.assetId = imported[0].id;

        }

        refreshAtlas();

        if (mode.terrainId) {

            terrainVariants(mode.terrainId);

        } else {

            assetLibrary();

        }

    }

    function assetDialog(id) {

        const item = asset(id);

        if (!item) return;

        modal(

            "Asset information",

            `<img class="atlas-asset-preview"
                  src="${esc(item.src)}"
                  alt="">` +

            field("Name", "name", item.name) +

            selectField(

                "Classification",

                "type",

                ASSET_TYPES.map(type => [
                    type,
                    type
                ]),

                item.type

            ),

            async values => {

                await changeAtlas(module => {

                    const item = module.assets.find(
                        asset => asset.id === id
                    );

                    item.name = requiredName(values.name);

                    item.type = values.type;

                });

                refreshAtlas();

            }

        );

    }

    function deleteAsset(id) {

        ask(

            "Delete asset?",

            "This image will be removed from the shared library and all of its map placements.",

            async () => {

                await saveMap();

                await changeAtlas(module => {

                    module.assets =
                        module.assets.filter(
                            item => item.id !== id
                        );

                    module.terrains.forEach(type => {

                        type.variants =
                            type.variants.filter(
                                item => item.assetId !== id
                            );

                    });

                    module.maps.forEach(map => {

                        map.snapshots.forEach(snap => {

                            Object.values(
                                snap.content.tiles
                            ).forEach(tile => {

                                tile.assets =
                                    tile.assets.filter(
                                        item => item.assetId !== id
                                    );

                            });

                        });

                    });

                });

                if (state.map) {

                    state.map = clone(
                        atlas().maps.find(
                            item => item.id === state.map.id
                        )
                    );

                    state.undo = [];
                    state.redo = [];

                }

                state.imageCache.clear();

                refreshAtlas();

            }

        );

    }

    function transformFields(item) {

        return `

            <div class="ae-form-grid">

                ${field(
                    "Scale",
                    "scale",
                    item.scale,
                    "number"
                ).replace(
                    'type="number"',
                    'type="number" step="0.1" min="0.1"'
                )}

                ${field(
                    "Rotation",
                    "rotation",
                    item.rotation,
                    "number"
                )}

                ${field(
                    "Opacity %",
                    "opacity",
                    Math.round(item.opacity * 100),
                    "number"
                )}

                ${selectField(
                    "Anchor",
                    "anchor",
                    [
                        ["bottom", "Bottom"],
                        ["center", "Center"]
                    ],
                    item.anchor
                )}

                ${field(
                    "Horizontal offset",
                    "offsetX",
                    item.offsetX,
                    "number"
                )}

                ${field(
                    "Vertical offset",
                    "offsetY",
                    item.offsetY,
                    "number"
                )}

            </div>

        `;

    }

    function readTransform(values) {

        return {

            scale: clamp(
                number(values.scale, 1),
                0.1,
                10
            ),

            rotation: number(values.rotation),

            opacity: clamp(
                number(values.opacity, 100) / 100,
                0,
                1
            ),

            anchor: values.anchor,

            offsetX: number(values.offsetX),

            offsetY: number(values.offsetY)

        };

    }

    function assetTransformDialog() {

        modal(

            "Asset placement",

            transformFields(state.assetTransform),

            values => {

                state.assetTransform =
                    readTransform(values);

            }

        );

    }

    function selectedTile() {

        if (state.selection.size !== 1) return null;

        return mapContent().tiles[
            [...state.selection][0]
        ];

    }

    function editPlacement(id) {

        const placement = selectedTile()?.assets.find(
            item => item.id === id
        );

        if (!placement) return;

        modal(

            "Edit placed asset",

            transformFields(placement),

            values => {

                edit(() => {

                    Object.assign(
                        placement,
                        readTransform(values)
                    );

                });

            }

        );

    }

    /* =====================================================
       28 — TERRITORY LIBRARY
       ===================================================== */

    function territoryLibrary() {

        modal(

            "Territorial layers",

            button("+ Territory", "new-territory") +

            state.map.territories.map(item => `

                <div class="atlas-list-row">

                    <i class="atlas-color-sample"
                       style="background:${esc(item.color)}">
                    </i>

                    <div>

                        <strong>${esc(item.name)}</strong>

                        <small>${esc(item.type)}</small>

                    </div>

                    ${button(
                        item.visible === false
                            ? "Show"
                            : "Hide",
                        "toggle-territory",
                        item.id
                    )}

                    ${button(
                        "Edit",
                        "edit-territory",
                        item.id
                    )}

                    ${button(
                        "×",
                        "delete-territory",
                        item.id
                    )}

                </div>

            `).join("")

        );

    }

    function territoryDialog(id = "") {

        const existing = territory(id);

        modal(

            existing ? "Edit territory" : "New territory",

            field(
                "Name",
                "name",
                existing?.name || ""
            ) +

            selectField(

                "Layer classification",

                "type",

                TERRITORY_TYPES.map(type => [
                    type,
                    type
                ]),

                existing?.type || "Political"

            ) +

            field(
                "Colour",
                "color",
                existing?.color || "#b88b58",
                "color"
            ) +

            field(
                "Opacity %",
                "opacity",
                Math.round(
                    (existing?.opacity ?? 0.35) * 100
                ),
                "number"
            ) +

            selectField(

                "Linked archive article",

                "articleId",

                articleOptions(),

                existing?.articleId || ""

            ),

            values => {

                edit(() => {

                    const data = {

                        name: requiredName(values.name),

                        type: values.type,

                        color: values.color,

                        opacity: clamp(
                            number(values.opacity) / 100,
                            0,
                            1
                        ),

                        articleId:
                            values.articleId || null

                    };

                    if (existing) {

                        Object.assign(existing, data);

                    } else {

                        const item = {

                            id: uid(),

                            visible: true,

                            ...data

                        };

                        state.map.territories.push(item);

                        state.territoryId = item.id;

                    }

                });

            }

        );

    }

    function deleteTerritory(id) {

        ask(

            "Delete territory?",

            "Its claims will be removed from every historical state of this map.",

            () => {

                edit(() => {

                    state.map.territories =
                        state.map.territories.filter(
                            item => item.id !== id
                        );

                    state.map.snapshots.forEach(snap => {

                        Object.values(
                            snap.content.tiles
                        ).forEach(tile => {

                            tile.claims =
                                tile.claims.filter(
                                    claim => claim !== id
                                );

                        });

                    });

                });

            }

        );

    }

    /* =====================================================
       29 — CIVILIZATIONS & FOG
       ===================================================== */

    function civilizationDialog() {

        modal(

            "New knowledge layer",

            field("Civilization name", "name") +

            selectField(
                "Linked archive article",
                "articleId",
                articleOptions()
            ) +

            selectField(
                "Initial knowledge",
                "initial",
                [
                    ["known", "Entire map known"],
                    ["unknown", "Entire map concealed"]
                ]
            ),

            values => {

                edit(() => {

                    const item = {

                        id: uid(),

                        name: requiredName(values.name),

                        articleId:
                            values.articleId || null

                    };

                    state.map.civilizations.push(item);

                    state.civilizationId = item.id;

                    if (values.initial === "unknown") {

                        Object.values(
                            mapContent().tiles
                        ).forEach(tile => {

                            tile.hiddenFrom.push(item.id);

                        });

                    }

                });

            }

        );

    }

    function fogSettings() {

        modal(

            "Knowledge & exploration",

            selectField(

                "View map through",

                "civilizationId",

                [

                    ["", "Omniscient view"],

                    ...state.map.civilizations.map(item => [
                        item.id,
                        item.name
                    ])

                ],

                state.civilizationId

            ) +

            button(
                "+ Civilization",
                "new-civilization"
            ) +

            button(
                "Conceal entire map",
                "conceal-all"
            ) +

            button(
                "Reveal entire map",
                "reveal-all"
            ),

            values => {

                state.civilizationId =
                    values.civilizationId;

                renderInspector();
                requestDraw();

            }

        );

    }

    /* =====================================================
       30 — GEOGRAPHICAL LABELS
       ===================================================== */

    function labelDialog(q, r, id = "") {

        const existing = mapContent().labels.find(
            item => item.id === id
        );

        const item = existing || {

            text: "",
            font: "Cormorant Garamond",
            size: 22,
            color: "#eee5d6",
            weight: 400,
            rotation: 0,
            offsetX: 0,
            offsetY: 0,
            opacity: 1

        };

        modal(

            existing ? "Edit label" : "Geographical label",

            field("Text", "text", item.text) +

            selectField(

                "Font",

                "font",

                [
                    "Cormorant Garamond",
                    "Jost",
                    "Cinzel",
                    "Libre Baskerville",
                    "IM Fell English",
                    "Great Vibes",
                    "JetBrains Mono"
                ].map(font => [font, font]),

                item.font

            ) +

            `<div class="ae-form-grid">

                ${field(
                    "Size",
                    "size",
                    item.size,
                    "number"
                )}

                ${field(
                    "Colour",
                    "color",
                    item.color,
                    "color"
                )}

                ${selectField(
                    "Weight",
                    "weight",
                    [
                        [300, "Light"],
                        [400, "Regular"],
                        [500, "Medium"],
                        [700, "Bold"]
                    ],
                    item.weight
                )}

                ${field(
                    "Rotation",
                    "rotation",
                    item.rotation,
                    "number"
                )}

                ${field(
                    "Horizontal offset",
                    "offsetX",
                    item.offsetX,
                    "number"
                )}

                ${field(
                    "Vertical offset",
                    "offsetY",
                    item.offsetY,
                    "number"
                )}

                ${field(
                    "Opacity %",
                    "opacity",
                    Math.round(item.opacity * 100),
                    "number"
                )}

            </div>`,

            values => {

                edit(() => {

                    const data = {

                        q,
                        r,

                        text: requiredName(values.text),

                        font: values.font,

                        size: clamp(
                            number(values.size, 22),
                            5,
                            200
                        ),

                        color: values.color,

                        weight: number(values.weight, 400),

                        rotation: number(values.rotation),

                        offsetX: number(values.offsetX),

                        offsetY: number(values.offsetY),

                        opacity: clamp(
                            number(values.opacity, 100) / 100,
                            0,
                            1
                        )

                    };

                    if (existing) {

                        Object.assign(existing, data);

                    } else {

                        mapContent().labels.push({

                            id: uid(),

                            ...data

                        });

                    }

                });

            }

        );

    }

    /* =====================================================
       31 — SETTLEMENTS & LANDMARKS
       ===================================================== */

    function settlementDialog(q, r, id = "") {

        const existing = mapContent().settlements.find(
            item => item.id === id
        );

        modal(

            existing ? "Edit settlement" : "New settlement",

            field(
                "Name",
                "name",
                existing?.name || ""
            ) +

            selectField(

                "Classification",

                "type",

                [
                    "Capital",
                    "City",
                    "Town",
                    "Village",
                    "Fortress",
                    "Port",
                    "Ruins",
                    "Landmark"
                ].map(type => [type, type]),

                existing?.type || "City"

            ) +

            field(
                "Marker colour",
                "color",
                existing?.color || "#e6bd8b",
                "color"
            ) +

            field(
                "Population",
                "population",
                existing?.population || "",
                "number"
            ) +

            selectField(

                "Archive article",

                "articleId",

                articleOptions(),

                existing?.articleId || ""

            ) +

            `<label class="ae-form-field">

                <span>Notes</span>

                <textarea class="archive-field"
                          name="notes">${esc(
                    existing?.notes || ""
                )}</textarea>

            </label>`,

            values => {

                edit(() => {

                    const data = {

                        q,
                        r,

                        name: requiredName(values.name),

                        type: values.type,

                        color: values.color,

                        population:
                            values.population === ""
                                ? null
                                : Math.max(
                                    0,
                                    number(values.population)
                                ),

                        articleId:
                            values.articleId || null,

                        notes: values.notes

                    };

                    if (existing) {

                        Object.assign(existing, data);

                    } else {

                        mapContent().settlements.push({

                            id: uid(),

                            ...data

                        });

                    }

                });

            }

        );

    }

    /* =====================================================
       32 — MAP OBJECT MANAGEMENT
       ===================================================== */

    function objectsDialog(tileOnly = false) {

        const content = mapContent();

        const tile = tileOnly ? selectedTile() : null;

        const matches = item =>
            !tile ||
            (item.q === tile.q && item.r === tile.r);

        modal(

            tileOnly ? "Hex objects" : "Map objects",

            `<h3 class="ae-form-heading">
                Settlements
            </h3>

            ${content.settlements
                .filter(matches)
                .map(item => `

                    <div class="atlas-list-row">

                        <div>

                            <strong>${esc(item.name)}</strong>

                            <small>${esc(item.type)}</small>

                        </div>

                        ${item.articleId ? button(
                            "Article",
                            "open-article",
                            item.articleId
                        ) : ""}

                        ${button(
                            "Edit",
                            "edit-settlement",
                            item.id
                        )}

                        ${button(
                            "×",
                            "delete-object",
                            `settlements|${item.id}`
                        )}

                    </div>

                `).join("")}

            <h3 class="ae-form-heading">
                Geographical labels
            </h3>

            ${content.labels
                .filter(matches)
                .map(item => `

                    <div class="atlas-list-row">

                        <span>${esc(item.text)}</span>

                        ${button(
                            "Edit",
                            "edit-label",
                            item.id
                        )}

                        ${button(
                            "×",
                            "delete-object",
                            `labels|${item.id}`
                        )}

                    </div>

                `).join("")}

            <h3 class="ae-form-heading">
                Infrastructure
            </h3>

            ${content.paths
                .filter(path =>
                    !tile ||
                    path.points.some(matches)
                )
                .map(path => `

                    <div class="atlas-list-row">

                        <span>
                            ${esc(path.name || path.type)}
                        </span>

                        ${button(
                            "Edit",
                            "edit-path",
                            path.id
                        )}

                        ${button(
                            "×",
                            "delete-object",
                            `paths|${path.id}`
                        )}

                    </div>

                `).join("")}`

        );

    }

    function pathDialog(id) {

        const path = mapContent().paths.find(
            item => item.id === id
        );

        if (!path) return;

        modal(

            "Infrastructure",

            field("Name", "name", path.name) +

            field(
                "Width",
                "width",
                path.width || 3,
                "number"
            ) +

            field(
                "Colour",
                "color",
                path.color ||
                (
                    path.type === "river"
                        ? "#66b5ce"
                        : "#d0b38a"
                ),
                "color"
            ),

            values => {

                edit(() => {

                    path.name = values.name;

                    path.width = clamp(
                        number(values.width, 3),
                        0.5,
                        20
                    );

                    path.color = values.color;

                });

            }

        );

    }

    /* =====================================================
       33 — HISTORICAL ATLAS
       ===================================================== */

    function sortedSnapshots() {

        return [...state.map.snapshots].sort(
            (a, b) => a.date - b.date
        );

    }

    function renderTimeline() {

        const root = $("#atlas-timeline");

        if (!root || !state.map) return;

        const snapshots = sortedSnapshots();

        const index = snapshots.findIndex(
            item => item.id === state.snapshotId
        );

        const current = snapshot();

        root.innerHTML = `

            <div class="atlas-timeline-heading">

                <div>

                    <span class="archive-eyebrow">
                        Historical atlas
                    </span>

                    <strong>${esc(current.name)}</strong>

                </div>

                <span>${esc(String(current.date))}</span>

                ${button("+ State", "new-snapshot")}

                ${button("···", "history")}

            </div>

            <input class="atlas-timeline-slider"
                   type="range"
                   min="0"
                   max="${Math.max(0, snapshots.length - 1)}"
                   value="${Math.max(0, index)}"
                   ${snapshots.length < 2 ? "disabled" : ""}
                   data-atlas-control="timeline">

            <div class="atlas-timeline-dates">

                <span>${snapshots[0].date}</span>

                <span>
                    ${snapshots[snapshots.length - 1].date}
                </span>

            </div>

        `;

    }

    function switchSnapshot(id) {

        if (
            !state.map.snapshots.some(
                item => item.id === id
            )
        ) return;

        state.snapshotId = id;

        state.map.activeSnapshotId = id;

        state.selection.clear();

        state.pathStart = null;

        markDirty();

        renderTimeline();
        renderInspector();

        requestDraw();

    }

    function snapshotDialog(id = "") {

        const existing = state.map.snapshots.find(
            item => item.id === id
        );

        const wb = app.getModule("worldbuilding") || {};

        const calendars = wb.calendars || [];

        const events = wb.events || [];

        modal(

            existing
                ? "Edit historical state"
                : "New historical state",

            field(
                "State name",
                "name",
                existing?.name || ""
            ) +

            field(
                "Chronological date",
                "date",
                existing?.date ?? snapshot().date + 1,
                "number"
            ) +

            selectField(

                "Chronicle calendar",

                "calendarId",

                [

                    ["", "Independent chronology"],

                    ...calendars.map(item => [
                        item.id,
                        item.name
                    ])

                ],

                existing?.calendarId || ""

            ) +

            selectField(

                "Linked Chronicle event",

                "chronicleEventId",

                [

                    ["", "No linked event"],

                    ...events.map(item => [
                        item.id,
                        item.name || item.title || "Event"
                    ])

                ],

                existing?.chronicleEventId || ""

            ) +

            (!existing ? `
                <p>
                    The current geography, settlements,
                    territories and knowledge layers will
                    be copied into the new historical state.
                </p>
            ` : ""),

            values => {

                edit(() => {

                    const data = {

                        name: requiredName(values.name),

                        date: number(values.date),

                        calendarId:
                            values.calendarId || null,

                        chronicleEventId:
                            values.chronicleEventId || null

                    };

                    if (existing) {

                        Object.assign(existing, data);

                    } else {

                        const item = {

                            id: uid(),

                            content: clone(mapContent()),

                            ...data

                        };

                        state.map.snapshots.push(item);

                        state.snapshotId = item.id;

                        state.map.activeSnapshotId =
                            item.id;

                    }

                });

            }

        );

    }

    function historyDialog() {

        modal(

            "Historical states",

            button("+ New state", "new-snapshot") +

            sortedSnapshots().map(item => `

                <div class="atlas-list-row">

                    <div>

                        <strong>${esc(item.name)}</strong>

                        <small>${item.date}</small>

                    </div>

                    ${button(
                        "Open",
                        "open-snapshot",
                        item.id
                    )}

                    ${button(
                        "Edit",
                        "edit-snapshot",
                        item.id
                    )}

                    ${state.map.snapshots.length > 1
                        ? button(
                            "×",
                            "delete-snapshot",
                            item.id
                        )
                        : ""}

                </div>

            `).join("")

        );

    }

    function deleteSnapshot(id) {

        if (state.map.snapshots.length <= 1) return;

        ask(

            "Delete historical state?",

            "Other historical states will remain unchanged.",

            () => {

                edit(() => {

                    state.map.snapshots =
                        state.map.snapshots.filter(
                            item => item.id !== id
                        );

                    if (state.snapshotId === id) {

                        state.snapshotId =
                            sortedSnapshots()[0].id;

                    }

                    state.map.activeSnapshotId =
                        state.snapshotId;

                });

            }

        );

    }

    /* =====================================================
       34 — NESTED REGIONAL MAPS
       ===================================================== */

    function createRegion() {

        if (!state.selection.size) {

            app.notify(
                "Atlas",
                "Select one or more parent hexes first."
            );

            return;

        }

        const options = {

            parentMapId: state.map.id,

            parentSnapshotId: state.snapshotId,

            parentTiles: [...state.selection],

            scale: state.map.scale / 10

        };

        newMapDialog(options);

    }

    function regionsDialog() {

        const children = atlas().maps.filter(
            map => map.parentMapId === state.map.id
        );

        const parent = atlas().maps.find(
            map => map.id === state.map.parentMapId
        );

        modal(

            "Regional atlas",

            (parent ? `

                <h3 class="ae-form-heading">
                    Parent geography
                </h3>

                <div class="atlas-list-row">

                    <strong>${esc(parent.name)}</strong>

                    ${button(
                        "Open",
                        "open-map",
                        parent.id
                    )}

                </div>

            ` : "") +

            button(
                "+ Region from selection",
                "create-region"
            ) +

            children.map(map => `

                <div class="atlas-list-row">

                    <div>

                        <strong>${esc(map.name)}</strong>

                        <small>
                            ${map.parentTiles.length}
                            parent hexes ·
                            ${map.scale} ${esc(map.scaleUnit)}
                        </small>

                    </div>

                    ${button(
                        "Locate",
                        "locate-region",
                        map.id
                    )}

                    ${button(
                        "Open",
                        "open-map",
                        map.id
                    )}

                </div>

            `).join("")

        );

    }

    function locateRegion(id) {

        const region = atlas().maps.find(
            map => map.id === id
        );

        if (!region) return;

        if (
            region.parentSnapshotId &&
            state.map.snapshots.some(
                item => item.id === region.parentSnapshotId
            )
        ) {

            switchSnapshot(region.parentSnapshotId);

        }

        state.selection = new Set(
            region.parentTiles.filter(
                id => mapContent().tiles[id]
            )
        );

        closeModal();

        setTool("select");

    }

    /* =====================================================
       35 — MAP BOOKMARKS
       ===================================================== */

    function bookmarkDialog() {

        modal(

            "Map bookmarks",

            button("+ Save current view", "new-bookmark") +

            state.map.bookmarks.map(item => `

                <div class="atlas-list-row">

                    <strong>${esc(item.name)}</strong>

                    ${button(
                        "Go",
                        "open-bookmark",
                        item.id
                    )}

                    ${button(
                        "×",
                        "delete-bookmark",
                        item.id
                    )}

                </div>

            `).join("")

        );

    }

    function newBookmark() {

        modal(

            "Save map view",

            field("Bookmark name", "name"),

            values => {

                edit(() => {

                    state.map.bookmarks.push({

                        id: uid(),

                        name: requiredName(values.name),

                        camera: clone(state.camera),

                        perspective:
                            state.map.perspective,

                        snapshotId:
                            state.snapshotId,

                        civilizationId:
                            state.civilizationId

                    });

                });

            }

        );

    }

    function openBookmark(id) {

        const item = state.map.bookmarks.find(
            bookmark => bookmark.id === id
        );

        if (!item) return;

        switchSnapshot(item.snapshotId);

        state.camera = clone(item.camera);

        state.map.perspective = item.perspective;

        state.civilizationId =
            item.civilizationId || "";

        closeModal();

        renderEditor();

    }

    /* =====================================================
       36 — MAP LAYERS & SETTINGS
       ===================================================== */

    function layersDialog() {

        modal(

            "Visible layers",

            Object.entries(state.map.layers)
                .map(([name, visible]) => `

                    <label class="ae-checkbox">

                        <input type="checkbox"
                               name="${esc(name)}"
                               ${visible ? "checked" : ""}>

                        ${esc(
                            name.charAt(0).toUpperCase() +
                            name.slice(1)
                        )}

                    </label>

                `).join("") +

            button(
                "Civilization view",
                "fog-settings"
            ),

            values => {

                edit(() => {

                    Object.keys(state.map.layers)
                        .forEach(name => {

                            state.map.layers[name] =
                                values[name] === "on";

                        });

                });

            }

        );

    }

    function mapSettings() {

        modal(

            "Map configuration",

            field(
                "Map name",
                "name",
                state.map.name
            ) +

            field(
                "Description",
                "description",
                state.map.description
            ) +

            field(
                "Distance between hex centers",
                "scale",
                state.map.scale,
                "number"
            ) +

            field(
                "Scale unit",
                "scaleUnit",
                state.map.scaleUnit
            ) +

            field(
                "Background",
                "background",
                state.map.background,
                "color"
            ) +

            field(
                "Maximum elevation level",
                "maxElevation",
                Math.max(
                    ...state.map.elevationLevels
                ),
                "number"
            ) +

            selectField(

                "Linked archive article",

                "articleId",

                articleOptions(),

                state.map.articleId || ""

            ),

            values => {

                edit(() => {

                    state.map.name =
                        requiredName(values.name);

                    state.map.description =
                        values.description;

                    state.map.scale = Math.max(
                        0.001,
                        number(values.scale, 100)
                    );

                    state.map.scaleUnit =
                        values.scaleUnit || "km";

                    state.map.background =
                        values.background;

                    const max = clamp(
                        Math.round(
                            number(values.maxElevation, 10)
                        ),
                        1,
                        30
                    );

                    state.map.elevationLevels =
                        Array.from(
                            { length: max + 1 },
                            (_, index) => index
                        );

                    state.map.articleId =
                        values.articleId || null;

                });

                renderEditor();

            }

        );

    }

    function editorOptions() {

        modal(

            state.map.name,

            `<div class="archive-action-list">

                ${button(
                    "Map configuration",
                    "map-settings"
                )}

                ${button(
                    "Map objects",
                    "objects"
                )}

                ${button(
                    "Historical states",
                    "history"
                )}

                ${button(
                    "Fog of war",
                    "fog-settings"
                )}

                ${button(
                    "Export PNG",
                    "export-png"
                )}

                ${button(
                    "Export editable map",
                    "export-json"
                )}

                ${button(
                    "Save now",
                    "save-now"
                )}

                ${state.map.articleId ? button(
                    "Linked article",
                    "open-article",
                    state.map.articleId
                ) : ""}

            </div>`

        );

    }

    /* =====================================================
       37 — MAP EXPORT
       ===================================================== */

    function download(blob, filename) {

        const url = URL.createObjectURL(blob);

        const anchor = document.createElement("a");

        anchor.href = url;
        anchor.download = filename;

        document.body.appendChild(anchor);

        anchor.click();
        anchor.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 3000);

    }

    function filename(name) {

        return String(name)
            .replace(/[\\/:*?"<>|]/g, "-")
            .trim() || "Aether-Atlas";

    }

    function exportMap(map) {

        if (!map) return;

        const payload = {

            format: "aether-atlas-map",

            version: 1,

            exportedAt: now(),

            map: clone(map),

            terrains: clone(atlas().terrains),

            assets: clone(atlas().assets)

        };

        download(

            new Blob(
                [JSON.stringify(payload, null, 2)],
                { type: "application/json" }
            ),

            `${filename(map.name)}.atlas.json`

        );

    }

    async function exportPNG() {

        if (!state.canvas) return;

        const camera = clone(state.camera);

        closeModal();

        fitMap();

        draw({ exporting: true });

        const blob = await new Promise(resolve => {

            state.canvas.toBlob(
                resolve,
                "image/png"
            );

        });

        state.camera = camera;

        requestDraw();

        if (!blob) {

            throw new Error("PNG export failed.");

        }

        download(

            blob,

            `${filename(state.map.name)}-${snapshot().date}.png`

        );

    }

    /* =====================================================
       38 — INDIVIDUAL MAP IMPORT
       ===================================================== */

    function validateMapImport(payload) {

        if (
            payload?.format !== "aether-atlas-map" ||
            payload.version !== 1
        ) {

            throw new Error(
                "This is not a supported Atlas map."
            );

        }

        const map = payload.map;

        if (
            !map ||
            typeof map.name !== "string" ||
            !Array.isArray(map.snapshots) ||
            !map.snapshots.length
        ) {

            throw new Error("Invalid map structure.");

        }

        for (const snap of map.snapshots) {

            if (
                !snap.content ||
                !snap.content.tiles ||
                typeof snap.content.tiles !== "object"
            ) {

                throw new Error("Invalid historical state.");

            }

            for (
                const [id, tile] of
                Object.entries(snap.content.tiles)
            ) {

                if (
                    !Number.isInteger(tile.q) ||
                    !Number.isInteger(tile.r) ||
                    id !== key(tile.q, tile.r)
                ) {

                    throw new Error("Invalid hex coordinates.");

                }

            }

        }

        return true;

    }

    async function importMap(file) {

        const payload = JSON.parse(
            await file.text()
        );

        validateMapImport(payload);

        const map = clone(payload.map);

        const base = createMap(
            requiredName(map.name)
        );

        Object.keys(base).forEach(name => {

            if (map[name] === undefined) {

                map[name] = base[name];

            }

        });

        map.id = uid();

        map.parentMapId = null;
        map.parentSnapshotId = null;
        map.parentTiles = [];

        map.folderId = null;

        map.createdAt = now();
        map.updatedAt = now();

        const assetIds = new Map();

        const terrainIds = new Map();

        await saveMap();

        await changeAtlas(module => {

            for (const source of payload.assets || []) {

                if (
                    typeof source.name !== "string" ||
                    !app.safeImage(source.src)
                ) continue;

                const existing = module.assets.find(
                    item => item.src === source.src
                );

                if (existing) {

                    assetIds.set(
                        source.id,
                        existing.id
                    );

                } else {

                    const item = {

                        ...clone(source),

                        id: uid()

                    };

                    module.assets.push(item);

                    assetIds.set(source.id, item.id);

                }

            }

            for (const source of payload.terrains || []) {

                if (
                    typeof source.name !== "string" ||
                    !/^#[0-9a-f]{6}$/i.test(source.color)
                ) continue;

                const item = {

                    ...clone(source),

                    id: uid(),

                    variants: (source.variants || [])
                        .filter(variant =>
                            assetIds.has(variant.assetId)
                        )
                        .map(variant => ({

                            ...variant,

                            assetId:
                                assetIds.get(variant.assetId)

                        }))

                };

                terrainIds.set(source.id, item.id);

                module.terrains.push(item);

            }

            map.snapshots.forEach(snap => {

                snap.content.paths ||= [];
                snap.content.labels ||= [];
                snap.content.settlements ||= [];

                Object.values(
                    snap.content.tiles
                ).forEach(tile => {

                    Object.assign(

                        tile,

                        {

                            ...createTile(tile.q, tile.r),

                            ...tile

                        }

                    );

                    tile.terrainId =
                        terrainIds.get(tile.terrainId) ||
                        "grassland";

                    tile.assets = tile.assets
                        .filter(item =>
                            assetIds.has(item.assetId)
                        )
                        .map(item => ({

                            ...item,

                            assetId:
                                assetIds.get(item.assetId)

                        }));

                });

            });

            module.maps.push(map);

        });

        await openMap(map.id);

    }

    /* =====================================================
       39 — TOOL STATE
       ===================================================== */

    function setTool(tool) {

        if (!TOOLS.some(item => item[0] === tool)) {

            return;

        }

        state.tool = tool;

        state.pathStart = null;

        document.querySelectorAll(
            "[data-atlas-action='tool']"
        ).forEach(button => {

            button.classList.toggle(

                "is-active",

                button.dataset.atlasValue === tool

            );

        });

        if (state.canvas) {

            state.canvas.style.cursor =
                tool === "pan"
                    ? "grab"
                    : "crosshair";

        }

        renderInspector();
        requestDraw();

    }

    function refreshAtlas() {

        if (app.getPage() === "atlas-editor") {

            renderInspector();
            requestDraw();

        } else if (app.getPage() === "atlas") {

            renderLibrary();

        }

    }

    /* =====================================================
       40 — ACTION REGISTRY
       ===================================================== */

    const actions = {

        "close-dialog": closeModal,

        "hub": () => app.navigate("wb-hub"),

        "new-map": () => newMapDialog(),

        "open-map": openMap,

        "map-options": mapOptions,

        "rename-map": renameMap,

        "duplicate-map": duplicateMap,

        "delete-map": deleteMap,

        "new-folder": () => folderDialog(),

        "rename-folder": folderDialog,

        "delete-folder": deleteFolder,

        "leave-editor": () => leaveEditor(),

        "tool": setTool,

        "undo": undo,

        "redo": redo,

        "fit": fitMap,

        "zoom-in": () => zoomAt(
            1.25,
            state.width / 2,
            state.height / 2
        ),

        "zoom-out": () => zoomAt(
            0.8,
            state.width / 2,
            state.height / 2
        ),

        "perspective": () => {

            edit(() => {

                state.map.perspective =
                    state.map.perspective === "2d"
                        ? "2.5d"
                        : "2d";

            });

            renderEditor();

        },

        "grid": () => {

            edit(() => {

                state.map.grid = !state.map.grid;

            });

        },

        "layers": layersDialog,

        "map-settings": mapSettings,

        "editor-options": editorOptions,

        "choose-terrain": id => {

            state.terrainId = id;

            state.variantId = "";

            renderInspector();

        },

        "choose-asset": id => {

            state.assetId = id;

            renderInspector();

        },

        "choose-territory": id => {

            state.territoryId = id;

            renderInspector();

        },

        "multi-select": () => {

            state.multiSelect = !state.multiSelect;

            renderInspector();

        },

        "select-all": () => {

            state.selection = new Set(
                Object.keys(mapContent().tiles)
            );

            renderInspector();
            requestDraw();

        },

        "clear-selection": () => {

            state.selection.clear();

            renderInspector();
            requestDraw();

        },

        "copy": copySelection,

        "paste": pasteSelection,

        "delete-selection": deleteSelection,

        "tile-properties": tileProperties,

        "paint-selection": () => {

            edit(() => {

                state.selection.forEach(id => {

                    const tile = mapContent().tiles[id];

                    if (tile) assignTerrain(tile);

                });

            });

        },

        "cancel-path": () => {

            state.pathStart = null;

            renderInspector();
            requestDraw();

        },

        "terrains": terrainLibrary,

        "new-terrain": () => terrainDialog(),

        "edit-terrain": terrainDialog,

        "terrain-variants": terrainVariants,

        "existing-texture": existingTexture,

        "remove-variant": async value => {

            const [terrainId, variantId] =
                value.split("|");

            await changeAtlas(module => {

                const item = module.terrains.find(
                    type => type.id === terrainId
                );

                item.variants = item.variants.filter(
                    variant => variant.id !== variantId
                );

            });

            refreshAtlas();

            terrainVariants(terrainId);

        },

        "assets": assetLibrary,

        "upload-assets": () => uploadAssets(),

        "upload-texture": uploadAssets,

        "edit-asset": assetDialog,

        "delete-asset": deleteAsset,

        "asset-transform": assetTransformDialog,

        "edit-placement": editPlacement,

        "remove-placement": id => {

            const tile = selectedTile();

            if (!tile) return;

            edit(() => {

                tile.assets = tile.assets.filter(
                    item => item.id !== id
                );

            });

            tileProperties();

        },

        "territories": territoryLibrary,

        "new-territory": () => territoryDialog(),

        "edit-territory": territoryDialog,

        "delete-territory": deleteTerritory,

        "toggle-territory": id => {

            edit(() => {

                const item = territory(id);

                item.visible =
                    item.visible === false;

            });

            territoryLibrary();

        },

        "clear-claims": () => {

            const tile = selectedTile();

            if (!tile) return;

            edit(() => {

                tile.claims = [];

            });

            tileProperties();

        },

        "new-civilization": civilizationDialog,

        "fog-settings": fogSettings,

        "conceal-all": () => {

            if (!state.civilizationId) return;

            edit(() => {

                Object.values(
                    mapContent().tiles
                ).forEach(tile => {

                    if (
                        !tile.hiddenFrom.includes(
                            state.civilizationId
                        )
                    ) {

                        tile.hiddenFrom.push(
                            state.civilizationId
                        );

                    }

                });

            });

        },

        "reveal-all": () => {

            if (!state.civilizationId) return;

            edit(() => {

                Object.values(
                    mapContent().tiles
                ).forEach(tile => {

                    tile.hiddenFrom =
                        tile.hiddenFrom.filter(
                            id => id !==
                                  state.civilizationId
                        );

                });

            });

        },

        "objects": () => objectsDialog(),

        "tile-objects": () => objectsDialog(true),

        "edit-label": id => {

            const item = mapContent().labels.find(
                label => label.id === id
            );

            if (item) {

                labelDialog(item.q, item.r, id);

            }

        },

        "edit-settlement": id => {

            const item =
                mapContent().settlements.find(
                    settlement => settlement.id === id
                );

            if (item) {

                settlementDialog(item.q, item.r, id);

            }

        },

        "edit-path": pathDialog,

        "delete-object": value => {

            const [collection, id] = value.split("|");

            if (
                !["labels", "settlements", "paths"]
                    .includes(collection)
            ) return;

            edit(() => {

                mapContent()[collection] =
                    mapContent()[collection].filter(
                        item => item.id !== id
                    );

            });

            objectsDialog();

        },

        "history": historyDialog,

        "new-snapshot": () => snapshotDialog(),

        "edit-snapshot": snapshotDialog,

        "delete-snapshot": deleteSnapshot,

        "open-snapshot": id => {

            switchSnapshot(id);

            closeModal();

        },

        "regions": regionsDialog,

        "create-region": createRegion,

        "locate-region": locateRegion,

        "bookmarks": bookmarkDialog,

        "new-bookmark": newBookmark,

        "open-bookmark": openBookmark,

        "delete-bookmark": id => {

            edit(() => {

                state.map.bookmarks =
                    state.map.bookmarks.filter(
                        item => item.id !== id
                    );

            });

            bookmarkDialog();

        },

        "export-json": async () => {

            await saveMap();

            exportMap(state.map);

        },

        "export-map-id": id => {

            exportMap(
                atlas().maps.find(
                    map => map.id === id
                )
            );

        },

        "export-png": exportPNG,

        "import-map": () => {

            const input = $("#atlas-import-input");

            input.value = "";

            input.click();

        },

        "save-now": async () => {

            await saveMap();

            closeModal();

            app.notify(
                "Atlas",
                "Map saved."
            );

        },

        "open-article": async id => {

            await saveMap();

            closeModal();

            stopRenderer();

            await app.openArticle(id);

        }

    };

    /* =====================================================
       41 — INTERFACE EVENTS
       ===================================================== */

    function bindEvents() {

        document.addEventListener(
            "click",
            async event => {

                const button = event.target.closest(
                    "[data-atlas-action]"
                );

                if (!button) return;

                const action =
                    actions[button.dataset.atlasAction];

                if (!action) return;

                event.preventDefault();

                try {

                    await action(
                        button.dataset.atlasValue || ""
                    );

                } catch (error) {

                    app.report(error);

                }

            }
        );

        document.addEventListener(
            "input",
            event => {

                const target = event.target;

                const control =
                    target.dataset.atlasControl;

                if (!control) return;

                switch (control) {

                    case "brush":

                        state.brush = clamp(
                            number(target.value, 1),
                            1,
                            6
                        );

                        if ($("#atlas-brush-value")) {

                            $("#atlas-brush-value")
                                .textContent = state.brush;

                        }

                        break;

                    case "variant":

                        state.variantId = target.value;

                        break;

                    case "elevation-mode":

                        state.elevationMode = target.value;

                        break;

                    case "elevation-step":

                        state.elevationStep = clamp(
                            number(target.value, 1),
                            1,
                            10
                        );

                        break;

                    case "civilization":

                        state.civilizationId = target.value;

                        requestDraw();

                        break;

                    case "timeline": {

                        const item = sortedSnapshots()[
                            Number(target.value)
                        ];

                        if (item) switchSnapshot(item.id);

                        break;

                    }

                }

            }
        );

        $("#atlas-asset-input")
            .addEventListener(
                "change",
                async event => {

                    try {

                        await processAssets(
                            [...event.target.files]
                        );

                    } catch (error) {

                        app.report(error);

                    }

                    event.target.value = "";

                }
            );

        $("#atlas-import-input")
            .addEventListener(
                "change",
                async event => {

                    try {

                        const file = event.target.files[0];

                        if (file) await importMap(file);

                    } catch (error) {

                        app.report(error);

                    }

                    event.target.value = "";

                }
            );

        document.addEventListener(
            "keydown",
            event => {

                if (
                    app.getPage() !== "atlas-editor" ||
                    $("#atlas-dialog")?.open ||
                    event.target.matches(
                        "input,textarea,select,[contenteditable]"
                    )
                ) return;

                const modifier =
                    event.ctrlKey || event.metaKey;

                if (modifier && event.key.toLowerCase() === "z") {

                    event.preventDefault();

                    if (event.shiftKey) {

                        redo();

                    } else {

                        undo();

                    }

                }

                if (modifier && event.key.toLowerCase() === "y") {

                    event.preventDefault();

                    redo();

                }

                if (modifier && event.key.toLowerCase() === "c") {

                    event.preventDefault();

                    copySelection();

                }

                if (modifier && event.key.toLowerCase() === "v") {

                    event.preventDefault();

                    pasteSelection();

                }

            }
        );

    }

    /* =====================================================
       42 — WORLDBUILDING HUB INTEGRATION
       ===================================================== */

    function integrateHub() {

        if (app.getPage() !== "wb-hub") return;

        const root = $("#aether-page-root");

        if (!root || $("#atlas-hub-card")) return;

        const existing = root.querySelector(
            ".wb-module-grid, .wb-hub-grid"
        );

        const target =
            existing ||
            root.querySelector(".wb-container");

        if (!target) return;

        const card = document.createElement("button");

        card.id = "atlas-hub-card";

        card.className = "wb-module-card atlas-hub-card";

        card.type = "button";

        card.innerHTML = `

            <div class="wb-module-top">

                <span>ATLAS</span>

                <span>✧</span>

            </div>

            <h2>Atlas.</h2>

            <p>
                Geography, territories & historical maps
            </p>

        `;

        card.addEventListener("click", () => {

            app.navigate("atlas");

        });

        target.appendChild(card);

    }

    /* =====================================================
       43 — ARCHIVE ARTICLE INTEGRATION
       ===================================================== */

    function linkedLocations(articleId) {

        const result = [];

        atlas().maps.forEach(map => {

            if (map.articleId === articleId) {

                result.push({

                    mapId: map.id,

                    mapName: map.name,

                    type: "Map"

                });

            }

            map.snapshots.forEach(snap => {

                Object.values(
                    snap.content.tiles
                ).forEach(tile => {

                    if (tile.articleId === articleId) {

                        result.push({

                            mapId: map.id,

                            mapName: map.name,

                            snapshotId: snap.id,

                            q: tile.q,

                            r: tile.r,

                            type: "Hex",

                            name: tile.name

                        });

                    }

                });

                snap.content.settlements.forEach(item => {

                    if (item.articleId === articleId) {

                        result.push({

                            mapId: map.id,

                            mapName: map.name,

                            snapshotId: snap.id,

                            q: item.q,

                            r: item.r,

                            type: "Settlement",

                            name: item.name

                        });

                    }

                });

            });

        });

        return result;

    }

    async function openLocation(location) {

        await openMap(location.mapId);

        if (location.snapshotId) {

            switchSnapshot(location.snapshotId);

        }

        if (
            Number.isInteger(location.q) &&
            Number.isInteger(location.r)
        ) {

            const tile = mapContent().tiles[
                key(location.q, location.r)
            ];

            if (tile) {

                const p = hexCenter(tile.q, tile.r);

                state.camera.zoom = 1.5;

                state.camera.x =
                    -p.x * state.camera.zoom;

                state.camera.y =
                    -(p.y * tilt() -
                      elevationOffset(tile)) *
                    state.camera.zoom;

                state.selection = new Set([
                    key(tile.q, tile.r)
                ]);

                setTool("select");

            }

        }

        requestDraw();

    }

    function integrateArticle() {

        if (app.getPage() !== "article") return;

        const id = app.getArticleId();

        if (!id) return;

        const content = $(
            ".ae-article-page.is-reading .ae-article-content"
        );

        if (!content || $("#atlas-article-links")) return;

        const locations = linkedLocations(id);

        if (!locations.length) return;

        const section = document.createElement("section");

        section.id = "atlas-article-links";

        section.className = "atlas-article-links";

        section.innerHTML = `

            <h3 class="ae-form-heading">
                Atlas locations
            </h3>

            ${locations.map((location, index) => `

                <button class="atlas-location-link"
                        data-location-index="${index}">

                    <strong>
                        ${esc(
                            location.name ||
                            location.mapName
                        )}
                    </strong>

                    <small>
                        ${esc(location.mapName)} ·
                        ${esc(location.type)}
                    </small>

                </button>

            `).join("")}

        `;

        section.addEventListener(
            "click",
            event => {

                const button = event.target.closest(
                    "[data-location-index]"
                );

                if (!button) return;

                const location = locations[
                    Number(button.dataset.locationIndex)
                ];

                if (location) {

                    openLocation(location)
                        .catch(app.report);

                }

            }
        );

        content.appendChild(section);

    }

    /* =====================================================
       44 — APPLICATION REGISTRATION
       ===================================================== */

    app.registerPage(
        "atlas",
        renderLibrary
    );

    app.registerPage(
        "atlas-editor",
        renderEditor
    );

    app.registerPage(
        "wb-atlas",
        renderLibrary
    );

    app.registerMenuAction(
        "atlas",
        () => app.navigate("atlas")
    );

    app.registerAction(
        "atlas-open",
        () => app.navigate("atlas")
    );

    app.registerStartup(

        "atlas-module",

        async () => {

            bindEvents();

            const root = $("#aether-page-root");

            let scheduled = false;

            const observer = new MutationObserver(() => {

                if (scheduled) return;

                scheduled = true;

                requestAnimationFrame(() => {

                    scheduled = false;

                    integrateHub();

                    integrateArticle();

                    if (
                        state.canvas &&
                        !state.canvas.isConnected
                    ) {

                        saveMap().catch(app.report);

                        stopRenderer();

                    }

                });

            });

            observer.observe(root, {

                childList: true,

                subtree: true

            });

        }

    );

    /* =====================================================
       45 — PUBLIC ATLAS API
       ===================================================== */

    A.atlas = {

        version: "3.0.0",

        read: atlas,

        open: () => app.navigate("atlas"),

        openMap,

        openLocation,

        linkedLocations,

        save: saveMap,

        createMap,

        createTile,

        createContent,

        defaultTerrains,

        hexCenter,

        pixelToHex,

        hexDistance,

        hexRange,

        hexLine,

        neighbors,

        exportMap,

        refresh: refreshAtlas,

        getActiveMap() {

            return state.map
                ? clone(state.map)
                : null;

        },

        getActiveSnapshot() {

            return snapshot()
                ? clone(snapshot())
                : null;

        },

        getSelection() {

            return [...state.selection];

        }

    };

})();

/* =========================================================
   END — AETHER V3.0 ATLAS

   Reserved for V3.1:

   Advanced terrain blending
   Natural elevation geometry
   Directional lighting
   Weighted texture variants
   Advanced sprite depth
   Smooth territorial boundaries
   Curved geographical labels
   Historical animation
   Cartographic decorations
   Geographical statistics
   Advanced map export
   ========================================================= */

/* =========================================================
   AETHER V3.1 — CARTOGRAPHIC STUDIO
   Append after the complete V3.0 app.js.
   ========================================================= */

(() => {

    "use strict";

    const A = window.Aether;
    const app = A.app;
    const atlas = A.atlas;

    if (!atlas) return;

    const MODULE = "atlasStudio";

    const $ = selector =>
        document.querySelector(selector);

    const clone = value =>
        structuredClone(value);

    const uid = () =>
        crypto.randomUUID();

    const clamp = (n, min, max) =>
        Math.max(min, Math.min(max, n));

    const esc = value =>
        String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    const fmt = value =>
        Number(value || 0).toLocaleString(
            undefined,
            { maximumFractionDigits: 2 }
        );

    const key = (q, r) => `${q},${r}`;

    const SIZE = 36;

    const DIRECTIONS = [
        [1, 0],
        [0, 1],
        [-1, 1],
        [-1, 0],
        [0, -1],
        [1, -1]
    ];

    /* =====================================================
       01 — DEFAULT SETTINGS
       ===================================================== */

    function defaults() {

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

    function createModule() {

        return {

            version: 1,

            maps: {}

        };

    }

    A.data.registerExtension(MODULE, {

        create: createModule

    });

    const state = {

        map: null,
        snapshot: null,

        terrains: [],
        assets: [],

        settings: defaults(),

        metadata: {},

        canvas: null,

        camera: {
            x: 0,
            y: 0,
            zoom: 1
        },

        pointers: new Map(),

        gesture: null,

        selection: new Set(),

        measurement: [],

        tool: "pan",

        panel: "appearance",

        frame: 0,

        playback: null,

        imageCache: new Map(),

        geometryCache: null,

        resizeObserver: null,

        dirty: true,

        width: 1,
        height: 1,

        pixelRatio: 1,

        saveTimer: null,

        lastWaterFrame: 0

    };

    /* =====================================================
       02 — PRESENTATION PRESETS
       ===================================================== */

    const PRESETS = {

        realistic: {

            background: "#172b37",

            blend: true,
            elevation: true,
            elevationMode: "blended",

            textures: true,
            vegetation: true,

            lighting: true,
            shadows: true,

            territories: false,
            territoryOpacity: 0.18,

            grid: false,

            decorativeBorder: false,
            legend: false

        },

        political: {

            background: "#233e4d",

            blend: true,
            elevation: false,

            textures: false,
            vegetation: false,

            lighting: false,
            shadows: false,

            territories: true,
            territoryOpacity: 0.62,

            borderWidth: 2.5,

            grid: false,

            decorativeBorder: false,
            legend: true

        },

        parchment: {

            background: "#c6b28d",

            blend: true,
            elevation: true,
            elevationMode: "terraced",

            textures: true,
            textureStrength: 0.25,

            vegetation: true,

            lighting: true,
            shadows: true,

            territories: true,
            territoryOpacity: 0.18,

            borderWidth: 1.5,

            grid: false,

            decorativeBorder: true,
            legend: true

        },

        technical: {

            background: "#101c25",

            blend: false,
            elevation: false,

            textures: false,
            vegetation: false,

            lighting: false,
            shadows: false,

            territories: true,

            grid: true,

            decorativeBorder: false,
            legend: false

        }

    };

    /* =====================================================
       03 — PERSISTENCE
       ===================================================== */

    function loadSettings(mapId) {

        const database = app.getDatabase();

        const record =
            database.modules?.[MODULE]?.maps?.[mapId];

        state.settings = {

            ...defaults(),

            ...(record?.settings || {})

        };

        state.metadata = clone(

            record?.metadata || {

                labels: {},
                territories: {},
                discoveries: {},
                routes: [],
                branches: [],
                variants: {},
                structures: []

            }

        );

    }

    async function saveSettings() {

        if (!state.map) return;

        const id = state.map.id;

        const record = {

            settings: clone(state.settings),

            metadata: clone(state.metadata)

        };

        await app.updateDatabase(database => {

            database.modules[MODULE] ||= createModule();

            database.modules[MODULE].maps[id] = record;

        }, MODULE);

    }

    function scheduleSave() {

        clearTimeout(state.saveTimer);

        state.saveTimer = setTimeout(() => {

            saveSettings().catch(app.report);

        }, 350);

    }

    function setSetting(name, value) {

        state.settings[name] = value;

        state.settings.preset = "custom";

        scheduleSave();

        requestDraw();

    }

    function applyPreset(name) {

        if (!PRESETS[name]) return;

        state.settings = {

            ...defaults(),

            ...PRESETS[name],

            preset: name

        };

        scheduleSave();

        renderPanel();

        requestDraw();

    }

    /* =====================================================
       04 — HEXAGONAL GEOMETRY
       ===================================================== */

    function center(q, r) {

        return {

            x: SIZE * Math.sqrt(3) * (q + r / 2),

            y: SIZE * 1.5 * r

        };

    }

    function vertices(x, y, size = SIZE) {

        return Array.from({ length: 6 }, (_, i) => {

            const angle =
                (i * 60 - 30) * Math.PI / 180;

            return {

                x: x + Math.cos(angle) * size,

                y: y + Math.sin(angle) * size

            };

        });

    }

    function adjacent(q, r) {

        return DIRECTIONS.map(([dq, dr]) => ({

            q: q + dq,

            r: r + dr

        }));

    }

    function distance(a, b) {

        const dq = a.q - b.q;
        const dr = a.r - b.r;

        return (

            Math.abs(dq) +

            Math.abs(dr) +

            Math.abs(dq + dr)

        ) / 2;

    }

    function cubeRound(q, r) {

        const s = -q - r;

        let rq = Math.round(q);
        let rr = Math.round(r);
        let rs = Math.round(s);

        const dq = Math.abs(rq - q);
        const dr = Math.abs(rr - r);
        const ds = Math.abs(rs - s);

        if (dq > dr && dq > ds) {

            rq = -rr - rs;

        } else if (dr > ds) {

            rr = -rq - rs;

        }

        return {

            q: rq,

            r: rr

        };

    }

    function pointToHex(x, y) {

        const tilt = state.settings.elevation
            ? state.settings.tilt
            : 1;

        const wx =
            (x - state.camera.x) /
            state.camera.zoom;

        const wy =
            (y - state.camera.y) /
            state.camera.zoom /
            tilt;

        return cubeRound(

            (Math.sqrt(3) / 3 * wx -
                wy / 3) / SIZE,

            (2 / 3 * wy) / SIZE

        );

    }

    function tiles() {

        return state.snapshot?.content?.tiles || {};

    }

    function tileAt(q, r) {

        return tiles()[key(q, r)];

    }

    function hash(q, r, salt = 0) {

        const value = Math.sin(

            q * 127.1 +

            r * 311.7 +

            salt * 74.7

        ) * 43758.5453;

        return value - Math.floor(value);

    }

    /* =====================================================
       05 — COLOUR UTILITIES
       ===================================================== */

    function rgb(hex) {

        const value = String(hex || "#777777")
            .replace("#", "");

        if (!/^[0-9a-f]{6}$/i.test(value)) {

            return [119, 119, 119];

        }

        return [

            parseInt(value.slice(0, 2), 16),

            parseInt(value.slice(2, 4), 16),

            parseInt(value.slice(4, 6), 16)

        ];

    }

    function mix(a, b, amount) {

        const c1 = rgb(a);
        const c2 = rgb(b);

        return "#" + c1.map((n, i) =>

            Math.round(

                n + (c2[i] - n) *

                clamp(amount, 0, 1)

            ).toString(16).padStart(2, "0")

        ).join("");

    }

    function shade(color, amount) {

        return mix(

            color,

            amount >= 0 ? "#ffffff" : "#000000",

            Math.abs(amount)

        );

    }

    function terrainOf(tile) {

        return state.terrains.find(

            item => item.id === tile.terrainId

        ) || {

            id: "grassland",

            name: "Grassland",

            color: "#718c59",

            variants: []

        };

    }

    function isWater(tile) {

        return [

            "ocean",
            "shallows",
            "water",
            "lake"

        ].includes(tile.terrainId);

    }

    function seasonalColor(tile) {

        let color = terrainOf(tile).color;

        if (isWater(tile)) return color;

        const season = state.settings.season;

        if (season === "winter") {

            color = mix(

                color,

                "#dce3e3",

                0.35 + Math.min(

                    0.4,

                    (tile.elevation || 0) / 50

                )

            );

        }

        if (season === "autumn") {

            color = mix(

                color,

                "#bc824a",

                0.3

            );

        }

        if (season === "spring") {

            color = mix(

                color,

                "#9aaf65",

                0.22

            );

        }

        if (state.settings.preset === "parchment") {

            color = mix(

                color,

                "#c6b28d",

                0.48

            );

        }

        return color;

    }

    /* =====================================================
       06 — ELEVATION & LIGHTING
       ===================================================== */

    function elevation(tile) {

        if (!state.settings.elevation) return 0;

        let height = Number(tile.elevation || 0);

        if (

            state.settings.elevationMode === "blended"

        ) {

            const nearby = adjacent(tile.q, tile.r)

                .map(p => tileAt(p.q, p.r))

                .filter(Boolean);

            if (nearby.length) {

                const average = nearby.reduce(

                    (sum, item) =>

                        sum + Number(item.elevation || 0),

                    0

                ) / nearby.length;

                height = height * 0.65 + average * 0.35;

            }

        }

        return height *

            SIZE *

            state.settings.elevationStrength;

    }

    function light(tile) {

        if (!state.settings.lighting) return 0;

        const h = Number(tile.elevation || 0);

        const east = Number(

            tileAt(tile.q + 1, tile.r)?.elevation ?? h

        );

        const west = Number(

            tileAt(tile.q - 1, tile.r)?.elevation ?? h

        );

        const north = Number(

            tileAt(tile.q, tile.r - 1)?.elevation ?? h

        );

        const south = Number(

            tileAt(tile.q, tile.r + 1)?.elevation ?? h

        );

        const dx = east - west;
        const dy = south - north;

        const angle =
            state.settings.lightAngle * Math.PI / 180;

        const directional =

            -(dx * Math.cos(angle) +

              dy * Math.sin(angle)) / 10;

        return clamp(

            directional *

            state.settings.lightIntensity +

            (state.settings.ambient - 0.5) * 0.3,

            -0.65,

            0.45

        );

    }

    function project(x, y, height = 0) {

        const tilt = state.settings.elevation

            ? state.settings.tilt

            : 1;

        return {

            x,

            y: y * tilt - height

        };

    }

    function geometry(tile) {

        const c = center(tile.q, tile.r);

        const height = elevation(tile);

        const top = vertices(c.x, c.y).map(p =>

            project(p.x, p.y, height)

        );

        const base = vertices(c.x, c.y).map(p =>

            project(p.x, p.y, 0)

        );

        return {

            tile,

            center: project(c.x, c.y, height),

            top,

            base,

            height

        };

    }

    function polygon(ctx, points) {

        if (!points.length) return;

        ctx.beginPath();

        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length; i++) {

            ctx.lineTo(points[i].x, points[i].y);

        }

        ctx.closePath();

    }

    /* =====================================================
       07 — GEOMETRY CACHE & VISIBLE TILES
       ===================================================== */

    function invalidateGeometry() {

        state.geometryCache = null;

    }

    function getGeometry() {

        const signature = [

            state.snapshot?.id,

            state.settings.elevation,

            state.settings.elevationMode,

            state.settings.elevationStrength,

            state.settings.tilt

        ].join("|");

        if (

            state.geometryCache?.signature === signature

        ) {

            return state.geometryCache.items;

        }

        const items = Object.values(tiles())

            .map(geometry)

            .sort((a, b) =>

                a.base[2].y - b.base[2].y ||

                a.center.x - b.center.x

            );

        state.geometryCache = {

            signature,

            items

        };

        return items;

    }

    function visibleGeometry(width, height, camera) {

        const margin = SIZE * 8;

        const left =
            -camera.x / camera.zoom - margin;

        const top =
            -camera.y / camera.zoom - margin;

        const right =

            (width - camera.x) /

            camera.zoom + margin;

        const bottom =

            (height - camera.y) /

            camera.zoom + margin;

        return getGeometry().filter(g =>

            g.center.x >= left &&

            g.center.x <= right &&

            g.center.y >= top &&

            g.center.y <= bottom

        );

    }

    /* =====================================================
       08 — IMAGE CACHE
       ===================================================== */

    function getImage(src) {

        if (!src) return null;

        if (state.imageCache.has(src)) {

            return state.imageCache.get(src);

        }

        const image = new Image();

        image.onload = requestDraw;

        image.onerror = () => {

            state.imageCache.delete(src);

        };

        image.src = src;

        state.imageCache.set(src, image);

        return image;

    }

    function assetById(id) {

        return state.assets.find(

            asset => asset.id === id

        );

    }

    function weightedVariant(tile, terrain) {

        const variants = terrain.variants || [];

        if (!variants.length) return null;

        const weights = variants.map(variant => {

            const settings =

                state.metadata.variants?.[variant.id];

            return Math.max(

                0,

                Number(settings?.weight ?? 1)

            );

        });

        const total = weights.reduce(

            (a, b) => a + b,

            0

        );

        if (!total) return null;

        let value = hash(tile.q, tile.r, 4) * total;

        for (let i = 0; i < variants.length; i++) {

            value -= weights[i];

            if (value <= 0) {

                return variants[i];

            }

        }

        return variants[variants.length - 1];

    }

    /* =====================================================
       09 — TERRAIN RENDERING
       ===================================================== */

    function renderCliffs(ctx, g, color) {

        if (!g.height) return;

        for (let i = 0; i < 6; i++) {

            const j = (i + 1) % 6;

            const a = g.top[i];
            const b = g.top[j];

            const midpoint = {

                x: (a.x + b.x) / 2,

                y: (a.y + b.y) / 2

            };

            if (midpoint.y < g.center.y) continue;

            const neighbor = adjacent(

                g.tile.q,

                g.tile.r

            )[i];

            const other = tileAt(

                neighbor.q,

                neighbor.r

            );

            const otherHeight = other

                ? elevation(other)

                : 0;

            const difference = Math.max(

                0,

                g.height - otherHeight

            );

            if (!difference) continue;

            const points = [

                a,

                b,

                {
                    x: b.x,
                    y: b.y + difference
                },

                {
                    x: a.x,
                    y: a.y + difference
                }

            ];

            polygon(ctx, points);

            const gradient = ctx.createLinearGradient(

                midpoint.x,

                midpoint.y,

                midpoint.x,

                midpoint.y + difference

            );

            gradient.addColorStop(

                0,

                shade(color, -0.25)

            );

            gradient.addColorStop(

                1,

                shade(color, -0.6)

            );

            ctx.fillStyle = gradient;

            ctx.fill();

            if (state.settings.textures) {

                ctx.save();

                ctx.clip();

                ctx.strokeStyle = "rgba(0,0,0,.12)";

                ctx.lineWidth = 0.7;

                for (

                    let offset = 3;

                    offset < difference;

                    offset += 5

                ) {

                    ctx.beginPath();

                    ctx.moveTo(a.x, a.y + offset);

                    ctx.lineTo(b.x, b.y + offset);

                    ctx.stroke();

                }

                ctx.restore();

            }

        }

    }

    function renderTexture(ctx, g) {

        if (!state.settings.textures) return;

        const terrain = terrainOf(g.tile);

        const variant = terrain.variants?.find(

            item => item.id === g.tile.variantId

        ) || weightedVariant(g.tile, terrain);

        const asset = variant

            ? assetById(variant.assetId)

            : null;

        const image = getImage(asset?.src);

        if (

            !image ||

            !image.complete ||

            !image.naturalWidth

        ) return;

        const settings =

            state.metadata.variants?.[variant.id] || {};

        const rotation = settings.randomRotation

            ? hash(g.tile.q, g.tile.r, 8) * Math.PI * 2

            : 0;

        const scale = Number(settings.scale || 1);

        ctx.save();

        polygon(ctx, g.top);

        ctx.clip();

        ctx.translate(g.center.x, g.center.y);

        ctx.rotate(rotation);

        ctx.globalAlpha =

            state.settings.textureStrength;

        const size = SIZE * 3 * scale;

        ctx.drawImage(

            image,

            -size / 2,

            -size / 2,

            size,

            size

        );

        ctx.restore();

    }

    function renderTerrain(ctx, g) {

        const tile = g.tile;

        const color = shade(

            seasonalColor(tile),

            light(tile)

        );

        if (state.settings.elevation) {

            renderCliffs(ctx, g, color);

        }

        polygon(ctx, g.top);

        ctx.fillStyle = color;

        ctx.fill();

        if (state.settings.blend) {

            ctx.save();

            ctx.clip();

            adjacent(tile.q, tile.r).forEach(p => {

                const other = tileAt(p.q, p.r);

                if (

                    !other ||

                    other.terrainId === tile.terrainId

                ) return;

                const c = center(p.q, p.r);

                const otherCenter = project(

                    c.x,

                    c.y,

                    elevation(other)

                );

                const midpoint = {

                    x: (g.center.x + otherCenter.x) / 2,

                    y: (g.center.y + otherCenter.y) / 2

                };

                const gradient =

                    ctx.createRadialGradient(

                        midpoint.x,

                        midpoint.y,

                        0,

                        midpoint.x,

                        midpoint.y,

                        SIZE *

                        state.settings.blendStrength

                    );

                const blendColor = rgb(

                    seasonalColor(other)

                );

                gradient.addColorStop(

                    0,

                    `rgba(${blendColor.join(",")},.85)`

                );

                gradient.addColorStop(

                    1,

                    `rgba(${blendColor.join(",")},0)`

                );

                ctx.fillStyle = gradient;

                ctx.fillRect(

                    g.center.x - SIZE * 2,

                    g.center.y - SIZE * 2,

                    SIZE * 4,

                    SIZE * 4

                );

            });

            ctx.restore();

        }

        renderTexture(ctx, g);

        if (state.settings.grid) {

            polygon(ctx, g.top);

            ctx.strokeStyle = "rgba(15,25,30,.35)";

            ctx.lineWidth = 0.6;

            ctx.stroke();

        }

    }

    /* =====================================================
       10 — ENVIRONMENTAL DETAILS
       ===================================================== */

    function renderWater(ctx, g, time) {

        if (!isWater(g.tile)) return;

        ctx.save();

        polygon(ctx, g.top);

        ctx.clip();

        const phase = state.settings.animatedWater

            ? time / 900

            : 0;

        ctx.strokeStyle = "rgba(205,235,238,.15)";

        ctx.lineWidth = 0.65;

        for (let i = 0; i < 4; i++) {

            const x = g.center.x - SIZE +

                hash(g.tile.q, g.tile.r, i) * SIZE;

            const y = g.center.y - SIZE / 2 +

                i * SIZE / 3;

            ctx.beginPath();

            for (let j = 0; j <= 12; j++) {

                const px = x + j * 3;

                const py = y + Math.sin(

                    j / 3 + phase + i

                ) * 1.4;

                if (j === 0) {

                    ctx.moveTo(px, py);

                } else {

                    ctx.lineTo(px, py);

                }

            }

            ctx.stroke();

        }

        ctx.restore();

    }

    function renderVegetation(ctx, g) {

        if (!state.settings.vegetation) return;

        if (

            !["forest", "grassland", "swamp"]

                .includes(g.tile.terrainId)

        ) return;

        const forest = g.tile.terrainId === "forest";

        const count = Math.round(

            state.settings.forestDensity *

            (forest ? 18 : 4)

        );

        ctx.save();

        polygon(ctx, g.top);

        ctx.clip();

        for (let i = 0; i < count; i++) {

            const x = g.center.x +

                (hash(g.tile.q, g.tile.r, i + 20) - 0.5)

                * SIZE * 1.6;

            const y = g.center.y +

                (hash(g.tile.q, g.tile.r, i + 80) - 0.5)

                * SIZE;

            const size = 3 +

                hash(g.tile.q, g.tile.r, i + 150) * 5;

            if (state.settings.shadows) {

                ctx.fillStyle =

                    `rgba(0,0,0,${state.settings.shadowStrength})`;

                ctx.beginPath();

                ctx.ellipse(

                    x + size / 2,

                    y + 1,

                    size,

                    size / 3,

                    0,

                    0,

                    Math.PI * 2

                );

                ctx.fill();

            }

            ctx.fillStyle =

                state.settings.season === "autumn"

                    ? "#8c7546"

                    : state.settings.season === "winter"

                        ? "#a6b8b3"

                        : "#294b39";

            ctx.beginPath();

            ctx.moveTo(x, y - size * 1.8);

            ctx.lineTo(x - size * 0.7, y);

            ctx.lineTo(x + size * 0.7, y);

            ctx.closePath();

            ctx.fill();

        }

        ctx.restore();

    }

    /* =====================================================
       11 — TERRITORIAL OVERLAYS
       ===================================================== */

    function claimsOf(tile) {

        return (tile.claims || [])

            .map(id => state.map.territories.find(

                item => item.id === id

            ))

            .filter(item => item && item.visible !== false);

    }

    function renderContested(ctx, g, claims) {

        ctx.save();

        polygon(ctx, g.top);

        ctx.clip();

        ctx.globalAlpha =

            state.settings.territoryOpacity;

        const pattern =

            state.settings.contestedPattern;

        if (pattern === "dots") {

            for (let x = -40; x < 40; x += 7) {

                for (let y = -40; y < 40; y += 7) {

                    const index = Math.abs(

                        Math.round(x / 7 + y / 7)

                    ) % claims.length;

                    ctx.fillStyle = claims[index].color;

                    ctx.beginPath();

                    ctx.arc(

                        g.center.x + x,

                        g.center.y + y,

                        2.5,

                        0,

                        Math.PI * 2

                    );

                    ctx.fill();

                }

            }

        } else if (pattern === "mixed") {

            let color = claims[0].color;

            claims.slice(1).forEach((claim, i) => {

                color = mix(

                    color,

                    claim.color,

                    1 / (i + 2)

                );

            });

            ctx.fillStyle = color;

            ctx.fillRect(

                g.center.x - 60,

                g.center.y - 60,

                120,

                120

            );

        } else {

            ctx.translate(g.center.x, g.center.y);

            ctx.rotate(-Math.PI / 4);

            for (let i = -12; i <= 12; i++) {

                ctx.fillStyle = claims[

                    Math.abs(i) % claims.length

                ].color;

                ctx.fillRect(i * 6, -80, 6, 160);

            }

        }

        ctx.restore();

    }

    function renderTerritory(ctx, g) {

        const claims = claimsOf(g.tile);

        if (!claims.length) return;

        if (claims.length > 1) {

            renderContested(ctx, g, claims);

        } else {

            polygon(ctx, g.top);

            ctx.save();

            ctx.globalAlpha =

                state.settings.territoryOpacity *

                Number(claims[0].opacity ?? 1);

            ctx.fillStyle = claims[0].color;

            ctx.fill();

            ctx.restore();

        }

        const nearby = adjacent(g.tile.q, g.tile.r);

        claims.forEach(claim => {

            ctx.strokeStyle = shade(claim.color, -0.3);

            ctx.lineWidth = state.settings.borderWidth;

            ctx.lineCap = "round";

            ctx.lineJoin = "round";

            nearby.forEach((p, i) => {

                const other = tileAt(p.q, p.r);

                if (other?.claims?.includes(claim.id)) {

                    return;

                }

                const a = g.top[i];

                const b = g.top[(i + 1) % 6];

                ctx.beginPath();

                ctx.moveTo(a.x, a.y);

                ctx.lineTo(b.x, b.y);

                ctx.stroke();

            });

        });

    }

    /* =====================================================
       12 — SMOOTH INFRASTRUCTURE
       ===================================================== */

    function locationPoint(q, r) {

        const tile = tileAt(q, r);

        const c = center(q, r);

        return project(

            c.x,

            c.y,

            tile ? elevation(tile) : 0

        );

    }

    function smoothPath(ctx, points) {

        if (!points.length) return;

        ctx.beginPath();

        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length - 1; i++) {

            const next = points[i + 1];

            const current = points[i];

            ctx.quadraticCurveTo(

                current.x,

                current.y,

                (current.x + next.x) / 2,

                (current.y + next.y) / 2

            );

        }

        const last = points[points.length - 1];

        ctx.lineTo(last.x, last.y);

    }

    function renderInfrastructure(ctx) {

        const paths =

            state.snapshot.content.paths || [];

        const ordered = [...paths].sort((a, b) => {

            const order = {

                river: 0,

                road: 1,

                bridge: 2

            };

            return order[a.type] - order[b.type];

        });

        ordered.forEach(path => {

            const points = path.points.map(p =>

                locationPoint(p.q, p.r)

            );

            if (points.length < 2) return;

            ctx.save();

            ctx.lineCap = "round";

            ctx.lineJoin = "round";

            smoothPath(ctx, points);

            ctx.strokeStyle =

                shade(path.color, -0.45);

            ctx.lineWidth = Number(path.width || 3) + 2;

            ctx.stroke();

            ctx.strokeStyle = path.color;

            ctx.lineWidth = Number(path.width || 3);

            ctx.stroke();

            if (path.type === "bridge") {

                ctx.setLineDash([1, 4]);

                ctx.strokeStyle = "#493e31";

                ctx.lineWidth += 1;

                ctx.stroke();

            }

            ctx.restore();

        });

    }

    /* =====================================================
       13 — ADVANCED SPRITE RENDERING
       ===================================================== */

    function collectSprites(items) {

        const sprites = [];

        items.forEach(g => {

            (g.tile.assets || []).forEach(placement => {

                sprites.push({

                    ...placement,

                    x: g.center.x +

                        Number(placement.offsetX || 0),

                    y: g.center.y +

                        Number(placement.offsetY || 0),

                    depth: g.center.y +

                        Number(placement.offsetY || 0)

                });

            });

        });

        (state.metadata.structures || [])

            .filter(item =>

                item.snapshotId === state.snapshot.id

            )

            .forEach(item => {

                const p = locationPoint(item.q, item.r);

                sprites.push({

                    ...item,

                    x: p.x,

                    y: p.y,

                    depth: p.y

                });

            });

        return sprites.sort((a, b) =>

            a.depth - b.depth

        );

    }

    function renderSprite(ctx, sprite) {

        const asset = assetById(sprite.assetId);

        const image = getImage(asset?.src);

        if (

            !image ||

            !image.complete ||

            !image.naturalWidth

        ) return;

        const width = SIZE * 2 *

            Number(sprite.scale || 1);

        const height = width *

            image.naturalHeight /

            image.naturalWidth;

        ctx.save();

        ctx.translate(sprite.x, sprite.y);

        if (state.settings.shadows) {

            const angle =

                state.settings.lightAngle *

                Math.PI / 180;

            ctx.fillStyle =

                `rgba(0,0,0,${state.settings.shadowStrength})`;

            ctx.beginPath();

            ctx.ellipse(

                -Math.cos(angle) * width * 0.2,

                -Math.sin(angle) * width * 0.1,

                width * 0.4,

                width * 0.12,

                0,

                0,

                Math.PI * 2

            );

            ctx.fill();

        }

        ctx.rotate(

            Number(sprite.rotation || 0) *

            Math.PI / 180

        );

        ctx.globalAlpha = Number(sprite.opacity ?? 1);

        ctx.drawImage(

            image,

            -width / 2,

            sprite.anchor === "center"

                ? -height / 2

                : -height,

            width,

            height

        );

        ctx.restore();

    }

    /* =====================================================
       14 — SETTLEMENTS
       ===================================================== */

    function renderSettlements(ctx, zoom) {

        const settlements =

            state.snapshot.content.settlements || [];

        settlements.forEach(item => {

            const p = locationPoint(item.q, item.r);

            const radius = item.type === "Capital"

                ? 5

                : item.type === "City"

                    ? 3.8

                    : 2.8;

            ctx.save();

            ctx.fillStyle = item.color || "#e6bd8b";

            ctx.strokeStyle = "#19252a";

            ctx.lineWidth = 1.3;

            ctx.beginPath();

            ctx.arc(

                p.x,

                p.y,

                radius,

                0,

                Math.PI * 2

            );

            ctx.fill();

            ctx.stroke();

            if (item.type === "Capital") {

                ctx.beginPath();

                ctx.arc(

                    p.x,

                    p.y,

                    radius + 2.5,

                    0,

                    Math.PI * 2

                );

                ctx.strokeStyle = item.color;

                ctx.stroke();

            }

            if (zoom >= 0.35) {

                ctx.font =

                    '500 12px "Cormorant Garamond", serif';

                ctx.textAlign = "center";

                ctx.textBaseline = "bottom";

                ctx.lineWidth = 2.5;

                ctx.strokeStyle = "#17252c";

                ctx.strokeText(

                    item.name,

                    p.x,

                    p.y - 7

                );

                ctx.fillStyle = "#f2e8d5";

                ctx.fillText(

                    item.name,

                    p.x,

                    p.y - 7

                );

            }

            ctx.restore();

        });

    }

    /* =====================================================
       15 — ADVANCED LABELS
       ===================================================== */

    function curvedText(ctx, text, radius, spread) {

        const chars = [...text];

        const angle = spread /

            Math.max(1, chars.length - 1);

        chars.forEach((char, i) => {

            const a =

                -spread / 2 + i * angle;

            ctx.save();

            ctx.rotate(a);

            ctx.translate(0, -radius);

            ctx.strokeText(char, 0, 0);

            ctx.fillText(char, 0, 0);

            ctx.restore();

        });

    }

    function renderLabels(ctx, zoom) {

        const labels =

            state.snapshot.content.labels || [];

        labels.forEach(label => {

            const meta =

                state.metadata.labels?.[label.id] || {};

            const minZoom = Number(

                meta.minZoom ??

                state.settings.labelMinZoom

            );

            const maxZoom = Number(

                meta.maxZoom ?? 100

            );

            if (zoom < minZoom || zoom > maxZoom) {

                return;

            }

            const p = locationPoint(label.q, label.r);

            const size = Number(label.size || 22) *

                state.settings.labelScale;

            ctx.save();

            ctx.translate(

                p.x + Number(label.offsetX || 0),

                p.y + Number(label.offsetY || 0)

            );

            ctx.rotate(

                Number(label.rotation || 0) *

                Math.PI / 180

            );

            ctx.globalAlpha =

                Number(label.opacity ?? 1);

            ctx.font =

                `${label.weight || 400} ${size}px ` +

                `"${label.font || "Cormorant Garamond"}", serif`;

            ctx.textAlign = "center";

            ctx.textBaseline = "middle";

            ctx.fillStyle = label.color || "#eee5d6";

            ctx.strokeStyle =

                state.settings.preset === "parchment"

                    ? "#d9c9a7"

                    : "rgba(10,20,25,.8)";

            ctx.lineWidth = size * 0.09;

            if (

                meta.curved ??

                state.settings.curvedLabels

            ) {

                curvedText(

                    ctx,

                    label.text,

                    Number(meta.radius || 65),

                    Number(meta.spread || 1.2)

                );

            } else {

                ctx.strokeText(label.text, 0, 0);

                ctx.fillText(label.text, 0, 0);

            }

            ctx.restore();

        });

    }

    /* =====================================================
       16 — FOG OF WAR
       ===================================================== */

    function isHidden(tile) {

        const civilization =

            state.settings.civilizationId;

        if (!civilization) return false;

        const discoveries =

            state.metadata.discoveries?.[civilization];

        const discovery = discoveries?.[

            key(tile.q, tile.r)

        ];

        if (discovery !== undefined) {

            return Number(discovery) >

                Number(state.snapshot.date || 0);

        }

        return tile.hiddenFrom?.includes(civilization);

    }

    function renderFog(ctx, items) {

        items.forEach(g => {

            if (!isHidden(g.tile)) return;

            polygon(ctx, g.top);

            ctx.fillStyle = "rgba(13,23,31,.97)";

            ctx.fill();

        });

    }

    /* =====================================================
       17 — HISTORICAL COMPARISON
       ===================================================== */

    function compareSnapshots(before, after, territoryId) {

        const a = before?.content?.tiles || {};

        const b = after?.content?.tiles || {};

        const keys = new Set([

            ...Object.keys(a),

            ...Object.keys(b)

        ]);

        const result = {

            gained: [],

            lost: [],

            changed: [],

            unchanged: []

        };

        keys.forEach(k => {

            if (territoryId) {

                const had =

                    a[k]?.claims?.includes(territoryId);

                const has =

                    b[k]?.claims?.includes(territoryId);

                if (!had && has) result.gained.push(k);

                else if (had && !has) result.lost.push(k);

                else if (had && has) result.unchanged.push(k);

                return;

            }

            if (!a[k] && b[k]) {

                result.gained.push(k);

            } else if (a[k] && !b[k]) {

                result.lost.push(k);

            } else {

                const first = a[k];

                const second = b[k];

                const claimsA =

                    [...(first.claims || [])].sort().join();

                const claimsB =

                    [...(second.claims || [])].sort().join();

                if (

                    first.terrainId !== second.terrainId ||

                    first.elevation !== second.elevation ||

                    claimsA !== claimsB

                ) {

                    result.changed.push(k);

                } else {

                    result.unchanged.push(k);

                }

            }

        });

        return result;

    }

    function renderComparison(ctx) {

        const before = state.map.snapshots.find(

            item => item.id === state.settings.comparisonId

        );

        if (!before) return;

        const result = compareSnapshots(

            before,

            state.snapshot,

            state.settings.comparisonTerritory

        );

        [

            [result.gained, "rgba(105,190,135,.65)"],

            [result.lost, "rgba(210,100,100,.65)"],

            [result.changed, "rgba(230,190,110,.55)"]

        ].forEach(([keys, color]) => {

            keys.forEach(k => {

                const tile =

                    tiles()[k] ||

                    before.content.tiles[k];

                if (!tile) return;

                polygon(ctx, geometry(tile).top);

                ctx.fillStyle = color;

                ctx.fill();

            });

        });

    }

    /* =====================================================
       18 — SELECTION & MEASUREMENTS
       ===================================================== */

    function selectedTiles() {

        return [...state.selection]

            .map(k => tiles()[k])

            .filter(Boolean);

    }

    function hexArea() {

        return Math.sqrt(3) / 2 *

            Number(state.map.scale || 1) ** 2;

    }

    function measureRegion(selection) {

        const selected = new Set(selection);

        let edges = 0;

        selected.forEach(k => {

            const [q, r] = k.split(",").map(Number);

            adjacent(q, r).forEach(p => {

                if (!selected.has(key(p.q, p.r))) {

                    edges++;

                }

            });

        });

        const scale = Number(state.map.scale || 1);

        return {

            tiles: selected.size,

            area: selected.size * hexArea(),

            perimeter: edges * scale / Math.sqrt(3),

            unit: state.map.scaleUnit

        };

    }

    function measureDistance(a, b) {

        const first = tileAt(a.q, a.r);

        const second = tileAt(b.q, b.r);

        const ca = center(a.q, a.r);

        const cb = center(b.q, b.r);

        const scale = Number(state.map.scale || 1);

        return {

            straight:

                Math.hypot(

                    cb.x - ca.x,

                    cb.y - ca.y

                ) / (SIZE * Math.sqrt(3)) * scale,

            hexDistance: distance(a, b),

            route: distance(a, b) * scale,

            elevationDifference:

                Number(second?.elevation || 0) -

                Number(first?.elevation || 0),

            unit: state.map.scaleUnit

        };

    }

    function renderSelection(ctx) {

        state.selection.forEach(k => {

            const tile = tiles()[k];

            if (!tile) return;

            polygon(ctx, geometry(tile).top);

            ctx.fillStyle = "rgba(230,189,139,.2)";

            ctx.fill();

            ctx.strokeStyle = "#e6bd8b";

            ctx.lineWidth = 1.8;

            ctx.stroke();

        });

        if (state.measurement.length) {

            const points = state.measurement.map(p =>

                locationPoint(p.q, p.r)

            );

            ctx.save();

            ctx.strokeStyle = "#f5dfab";

            ctx.fillStyle = "#f5dfab";

            ctx.lineWidth = 1.8;

            ctx.setLineDash([5, 4]);

            if (points.length > 1) {

                ctx.beginPath();

                ctx.moveTo(points[0].x, points[0].y);

                ctx.lineTo(points[1].x, points[1].y);

                ctx.stroke();

            }

            ctx.setLineDash([]);

            points.forEach(p => {

                ctx.beginPath();

                ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);

                ctx.fill();

            });

            ctx.restore();

        }

    }

    /* =====================================================
       19 — CARTOGRAPHIC DECORATIONS
       ===================================================== */

    function renderCompass(ctx, width) {

        const x = width - 55;
        const y = 55;

        ctx.save();

        ctx.translate(x, y);

        const color =

            state.settings.preset === "parchment"

                ? "#5b4834"

                : "#e6bd8b";

        ctx.strokeStyle = color;

        ctx.fillStyle = color;

        ctx.lineWidth = 1;

        ctx.beginPath();

        ctx.arc(0, 0, 23, 0, Math.PI * 2);

        ctx.stroke();

        for (let i = 0; i < 4; i++) {

            ctx.save();

            ctx.rotate(i * Math.PI / 2);

            ctx.beginPath();

            ctx.moveTo(0, -25);

            ctx.lineTo(-5, 0);

            ctx.lineTo(0, 5);

            ctx.lineTo(5, 0);

            ctx.closePath();

            if (i % 2 === 0) {

                ctx.fill();

            } else {

                ctx.stroke();

            }

            ctx.restore();

        }

        ctx.font = '13px "Cinzel", serif';

        ctx.textAlign = "center";

        ctx.fillText("N", 0, -32);

        ctx.restore();

    }

    function renderScale(ctx, height, camera) {

        const scale = Number(state.map.scale || 1);

        const pixelsPerUnit =

            SIZE * Math.sqrt(3) *

            camera.zoom / scale;

        const target = 100 / pixelsPerUnit;

        const power = Math.pow(

            10,

            Math.floor(Math.log10(target))

        );

        const units =

            Math.max(1, Math.floor(target / power)) *

            power;

        const length = units * pixelsPerUnit;

        const x = 22;

        const y = height - 25;

        ctx.save();

        ctx.strokeStyle = "#e6bd8b";

        ctx.fillStyle = "#e6bd8b";

        ctx.lineWidth = 1.5;

        ctx.beginPath();

        ctx.moveTo(x, y - 5);

        ctx.lineTo(x, y);

        ctx.lineTo(x + length, y);

        ctx.lineTo(x + length, y - 5);

        ctx.stroke();

        ctx.font = '11px "Jost", sans-serif';

        ctx.fillText(

            `${fmt(units)} ${state.map.scaleUnit}`,

            x,

            y - 9

        );

        ctx.restore();

    }

    function renderLegend(ctx, width, height) {

        const territories =

            state.map.territories.filter(

                item => item.visible !== false

            ).slice(0, 12);

        if (!territories.length) return;

        const boxWidth = Math.min(165, width * 0.4);

        const boxHeight = 30 + territories.length * 18;

        const x = width - boxWidth - 14;

        const y = height - boxHeight - 14;

        ctx.save();

        ctx.fillStyle = "rgba(15,25,32,.88)";

        ctx.fillRect(x, y, boxWidth, boxHeight);

        ctx.strokeStyle = "rgba(230,189,139,.45)";

        ctx.strokeRect(x, y, boxWidth, boxHeight);

        ctx.font = '12px "Jost", sans-serif';

        ctx.fillStyle = "#e6bd8b";

        ctx.fillText("Territories", x + 10, y + 17);

        territories.forEach((item, i) => {

            const py = y + 27 + i * 18;

            ctx.fillStyle = item.color;

            ctx.fillRect(x + 10, py, 10, 10);

            ctx.fillStyle = "#e6e2d8";

            ctx.fillText(

                item.name,

                x + 27,

                py + 9,

                boxWidth - 35

            );

        });

        ctx.restore();

    }

    function renderBorder(ctx, width, height) {

        ctx.save();

        ctx.strokeStyle = "#9b8056";

        ctx.lineWidth = 1.5;

        ctx.strokeRect(7, 7, width - 14, height - 14);

        ctx.lineWidth = 0.6;

        ctx.strokeRect(12, 12, width - 24, height - 24);

        ctx.restore();

    }

    /* =====================================================
       20 — MAIN CARTOGRAPHIC RENDERER
       ===================================================== */

    function drawScene(

        ctx,

        width,

        height,

        camera,

        options = {}

    ) {

        if (!state.snapshot) return;

        const s = state.settings;

        ctx.clearRect(0, 0, width, height);

        if (!options.transparent) {

            ctx.fillStyle = s.background;

            ctx.fillRect(0, 0, width, height);

        }

        const items = visibleGeometry(

            width,

            height,

            camera

        );

        ctx.save();

        ctx.translate(camera.x, camera.y);

        ctx.scale(camera.zoom, camera.zoom);

        if (options.selectionOnly) {

            const selected = items.filter(g =>

                state.selection.has(

                    key(g.tile.q, g.tile.r)

                )

            );

            ctx.beginPath();

            selected.forEach(g => {

                ctx.moveTo(g.top[0].x, g.top[0].y);

                g.top.slice(1).forEach(p => {

                    ctx.lineTo(p.x, p.y);

                });

                ctx.closePath();

            });

            ctx.clip();

        }

        if (s.terrain) {

            items.forEach(g => {

                renderTerrain(ctx, g);

                renderWater(

                    ctx,

                    g,

                    options.time || 0

                );

            });

        }

        if (s.territories) {

            items.forEach(g => renderTerritory(ctx, g));

        }

        if (s.infrastructure) {

            renderInfrastructure(ctx);

        }

        if (s.vegetation && s.terrain) {

            items.forEach(g => renderVegetation(ctx, g));

        }

        if (s.assets) {

            collectSprites(items).forEach(sprite =>

                renderSprite(ctx, sprite)

            );

        }

        if (s.settlements) {

            renderSettlements(ctx, camera.zoom);

        }

        if (s.labels) {

            renderLabels(ctx, camera.zoom);

        }

        if (s.comparisonId) {

            renderComparison(ctx);

        }

        if (s.fog) {

            renderFog(ctx, items);

        }

        if (!options.exporting) {

            renderSelection(ctx);

        }

        ctx.restore();

        if (s.compass) renderCompass(ctx, width);

        if (s.scaleBar) renderScale(ctx, height, camera);

        if (s.legend) renderLegend(ctx, width, height);

        if (s.decorativeBorder) {

            renderBorder(ctx, width, height);

        }

    }

    function requestDraw() {

        state.dirty = true;

        if (state.frame) return;

        state.frame = requestAnimationFrame(draw);

    }

    function draw(time) {

        state.frame = 0;

        if (!state.canvas?.isConnected) return;

        if (!$("#atlas-studio-dialog")?.open) return;

        if (state.dirty || state.settings.animatedWater) {

            state.dirty = false;

            const ctx = state.canvas.getContext("2d");

            ctx.setTransform(

                state.pixelRatio,

                0,

                0,

                state.pixelRatio,

                0,

                0

            );

            drawScene(

                ctx,

                state.width,

                state.height,

                state.camera,

                { time }

            );

            renderMinimap();

            updateStatus();

        }

        if (state.settings.animatedWater) {

            state.frame = requestAnimationFrame(draw);

        }

    }

    /* =====================================================
       21 — CAMERA & FITTING
       ===================================================== */

    function bounds(items = getGeometry()) {

        if (!items.length) {

            return {

                minX: -SIZE,

                minY: -SIZE,

                maxX: SIZE,

                maxY: SIZE

            };

        }

        let minX = Infinity;
        let minY = Infinity;

        let maxX = -Infinity;
        let maxY = -Infinity;

        items.forEach(g => {

            [...g.top, ...g.base].forEach(p => {

                minX = Math.min(minX, p.x);

                minY = Math.min(minY, p.y);

                maxX = Math.max(maxX, p.x);

                maxY = Math.max(maxY, p.y);

            });

        });

        return { minX, minY, maxX, maxY };

    }

    function fitCamera(width, height, items, padding = 50) {

        const b = bounds(items);

        const w = Math.max(1, b.maxX - b.minX);

        const h = Math.max(1, b.maxY - b.minY);

        const zoom = Math.max(

            0.001,

            Math.min(

                (width - padding * 2) / w,

                (height - padding * 2) / h

            )

        );

        return {

            zoom,

            x: width / 2 -

                (b.minX + b.maxX) / 2 * zoom,

            y: height / 2 -

                (b.minY + b.maxY) / 2 * zoom

        };

    }

    function fit() {

        state.camera = fitCamera(

            state.width,

            state.height,

            getGeometry(),

            35

        );

        requestDraw();

    }

    function zoomAt(x, y, factor) {

        const camera = state.camera;

        const next = clamp(

            camera.zoom * factor,

            0.01,

            15

        );

        const ratio = next / camera.zoom;

        camera.x = x - (x - camera.x) * ratio;

        camera.y = y - (y - camera.y) * ratio;

        camera.zoom = next;

        requestDraw();

    }

    function resize() {

        if (!state.canvas) return;

        const rect = state.canvas.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        state.width = rect.width;

        state.height = rect.height;

        state.pixelRatio = Math.min(

            window.devicePixelRatio || 1,

            2

        );

        state.canvas.width = Math.round(

            rect.width * state.pixelRatio

        );

        state.canvas.height = Math.round(

            rect.height * state.pixelRatio

        );

        requestDraw();

    }

    /* =====================================================
       22 — MINIMAP
       ===================================================== */

    function renderMinimap() {

        const canvas = $("#as31-minimap");

        if (!canvas) return;

        canvas.hidden = !state.settings.minimap;

        if (canvas.hidden) return;

        const ctx = canvas.getContext("2d");

        const w = canvas.width;
        const h = canvas.height;

        const items = getGeometry();

        const camera = fitCamera(w, h, items, 8);

        ctx.clearRect(0, 0, w, h);

        ctx.fillStyle = "#101c25";

        ctx.fillRect(0, 0, w, h);

        ctx.save();

        ctx.translate(camera.x, camera.y);

        ctx.scale(camera.zoom, camera.zoom);

        items.forEach(g => {

            polygon(ctx, g.top);

            ctx.fillStyle = terrainOf(g.tile).color;

            ctx.fill();

        });

        const x = -state.camera.x / state.camera.zoom;

        const y = -state.camera.y / state.camera.zoom;

        const width = state.width / state.camera.zoom;

        const height = state.height / state.camera.zoom;

        ctx.strokeStyle = "#e6bd8b";

        ctx.lineWidth = 1 / camera.zoom;

        ctx.strokeRect(x, y, width, height);

        ctx.restore();

    }

    /* =====================================================
       23 — TOUCH & POINTER INTERACTION
       ===================================================== */

    function canvasPoint(event) {

        const rect =

            state.canvas.getBoundingClientRect();

        return {

            x: event.clientX - rect.left,

            y: event.clientY - rect.top

        };

    }

    function gestureInfo() {

        const points = [...state.pointers.values()];

        if (points.length < 2) return null;

        return {

            x: (points[0].x + points[1].x) / 2,

            y: (points[0].y + points[1].y) / 2,

            distance: Math.hypot(

                points[0].x - points[1].x,

                points[0].y - points[1].y

            )

        };

    }

    function hitTile(x, y) {

        const wx =

            (x - state.camera.x) /

            state.camera.zoom;

        const wy =

            (y - state.camera.y) /

            state.camera.zoom;

        const ctx = state.canvas.getContext("2d");

        const items = getGeometry();

        ctx.save();

        ctx.setTransform(1, 0, 0, 1, 0, 0);

        for (let i = items.length - 1; i >= 0; i--) {

            const g = items[i];

            if (

                Math.abs(g.center.x - wx) > SIZE ||

                Math.abs(g.center.y - wy) > SIZE

            ) continue;

            polygon(ctx, g.top);

            if (ctx.isPointInPath(wx, wy)) {

                ctx.restore();

                return g.tile;

            }

        }

        ctx.restore();

        const p = pointToHex(x, y);

        return tileAt(p.q, p.r);

    }

    function handleTap(x, y) {

        const tile = hitTile(x, y);

        if (!tile) return;

        const k = key(tile.q, tile.r);

        if (state.tool === "select") {

            if (state.selection.has(k)) {

                state.selection.delete(k);

            } else {

                state.selection.add(k);

            }

        }

        if (state.tool === "measure") {

            if (state.measurement.length >= 2) {

                state.measurement = [];

            }

            state.measurement.push({

                q: tile.q,

                r: tile.r

            });

        }

        if (state.tool === "inspect") {

            inspectTile(tile);

        }

        requestDraw();

        if (state.panel === "measure") renderPanel();

    }

    function bindCanvas() {

        const canvas = state.canvas;

        canvas.style.touchAction = "none";

        canvas.addEventListener("pointerdown", event => {

            const p = canvasPoint(event);

            state.pointers.set(event.pointerId, {

                ...p,

                startX: p.x,

                startY: p.y,

                moved: false

            });

            canvas.setPointerCapture(event.pointerId);

            if (state.pointers.size === 2) {

                state.gesture = gestureInfo();

                state.pointers.forEach(point => {

                    point.moved = true;

                });

            }

        });

        canvas.addEventListener("pointermove", event => {

            const previous =

                state.pointers.get(event.pointerId);

            if (!previous) return;

            const p = canvasPoint(event);

            const dx = p.x - previous.x;

            const dy = p.y - previous.y;

            const moved = previous.moved ||

                Math.hypot(

                    p.x - previous.startX,

                    p.y - previous.startY

                ) > 5;

            state.pointers.set(event.pointerId, {

                ...previous,

                ...p,

                moved

            });

            if (state.pointers.size >= 2) {

                const next = gestureInfo();

                const old = state.gesture;

                if (old && next && old.distance > 0) {

                    zoomAt(

                        old.x,

                        old.y,

                        next.distance / old.distance

                    );

                    state.camera.x += next.x - old.x;

                    state.camera.y += next.y - old.y;

                }

                state.gesture = next;

            } else if (moved) {

                state.camera.x += dx;

                state.camera.y += dy;

            }

            requestDraw();

        });

        function finish(event) {

            const p = state.pointers.get(event.pointerId);

            if (

                p &&

                !p.moved &&

                event.type !== "pointercancel"

            ) {

                handleTap(p.x, p.y);

            }

            state.pointers.delete(event.pointerId);

            state.gesture = null;

        }

        canvas.addEventListener("pointerup", finish);

        canvas.addEventListener("pointercancel", finish);

        canvas.addEventListener("wheel", event => {

            event.preventDefault();

            const p = canvasPoint(event);

            zoomAt(

                p.x,

                p.y,

                Math.exp(-event.deltaY * 0.0015)

            );

        }, { passive: false });

    }

    /* =====================================================
       24 — GEOGRAPHICAL STATISTICS
       ===================================================== */

    function statistics(snapshot = state.snapshot) {

        const content = snapshot.content;

        const all = Object.values(content.tiles);

        const area = hexArea();

        const terrain = {};

        const territory = {};

        let population = 0;

        let knownPopulation = 0;

        let landTiles = 0;

        let contested = 0;

        let elevationSum = 0;

        let maxElevation = 0;

        all.forEach(tile => {

            terrain[tile.terrainId] =

                (terrain[tile.terrainId] || 0) + 1;

            if (!isWater(tile)) landTiles++;

            elevationSum += Number(tile.elevation || 0);

            maxElevation = Math.max(

                maxElevation,

                Number(tile.elevation || 0)

            );

            const claims = tile.claims || [];

            const types = new Map();

            claims.forEach(id => {

                territory[id] ||= {

                    tiles: 0,

                    population: 0

                };

                territory[id].tiles++;

                const type = state.map.territories.find(

                    item => item.id === id

                )?.type;

                if (type) {

                    types.set(

                        type,

                        (types.get(type) || 0) + 1

                    );

                }

            });

            if ([...types.values()].some(n => n > 1)) {

                contested++;

            }

        });

        content.settlements.forEach(settlement => {

            if (

                settlement.population === null ||

                settlement.population === undefined

            ) return;

            const value = Number(settlement.population);

            if (!Number.isFinite(value)) return;

            population += value;

            knownPopulation++;

            const tile = content.tiles[

                key(settlement.q, settlement.r)

            ];

            (tile?.claims || []).forEach(id => {

                if (territory[id]) {

                    territory[id].population += value;

                }

            });

        });

        return {

            tiles: all.length,

            area: all.length * area,

            landArea: landTiles * area,

            waterArea: (all.length - landTiles) * area,

            population,

            knownPopulation,

            density: landTiles

                ? population / (landTiles * area)

                : 0,

            settlements: content.settlements.length,

            contested,

            averageElevation: all.length

                ? elevationSum / all.length

                : 0,

            maxElevation,

            terrain,

            territory

        };

    }

    /* =====================================================
       25 — HISTORICAL PLAYBACK
       ===================================================== */

    function historicalStates() {

        return [...state.map.snapshots].sort(

            (a, b) => Number(a.date) - Number(b.date)

        );

    }

    function changeSnapshot(id) {

        const next = state.map.snapshots.find(

            item => item.id === id

        );

        if (!next) return;

        state.snapshot = next;

        state.selection.clear();

        state.measurement = [];

        invalidateGeometry();

        const select = $("#as31-snapshot");

        if (select) select.value = id;

        requestDraw();

        if (

            ["history", "statistics", "measure"]

                .includes(state.panel)

        ) {

            renderPanel();

        }

    }

    function stopPlayback() {

        clearInterval(state.playback);

        state.playback = null;

        const button = $("#as31-play");

        if (button) button.textContent = "Play";

    }

    function playHistory() {

        if (state.playback) {

            stopPlayback();

            return;

        }

        const snapshots = historicalStates();

        if (snapshots.length < 2) return;

        let index = snapshots.findIndex(

            item => item.id === state.snapshot.id

        );

        const button = $("#as31-play");

        if (button) button.textContent = "Pause";

        state.playback = setInterval(() => {

            index = (index + 1) % snapshots.length;

            changeSnapshot(snapshots[index].id);

        }, state.settings.playbackSpeed);

    }

    /* =====================================================
       26 — ADVANCED EXPORT
       ===================================================== */

    async function prepareImages() {

        const images = state.assets

            .map(asset => getImage(asset.src))

            .filter(Boolean);

        await Promise.allSettled(

            images.map(image =>

                image.decode

                    ? image.decode()

                    : Promise.resolve()

            )

        );

        if (document.fonts?.ready) {

            await document.fonts.ready;

        }

    }

    async function exportImage() {

        const width = clamp(

            Math.round(state.settings.exportWidth),

            256,

            4096

        );

        const height = clamp(

            Math.round(state.settings.exportHeight),

            256,

            4096

        );

        const selectionOnly =

            $("#as31-export-selection")?.checked;

        const items = selectionOnly

            ? getGeometry().filter(g =>

                state.selection.has(

                    key(g.tile.q, g.tile.r)

                )

            )

            : getGeometry();

        if (!items.length) {

            throw new Error("No map region selected.");

        }

        await prepareImages();

        const canvas = $("#atlas-export-canvas");

        canvas.width = width;

        canvas.height = height;

        const ctx = canvas.getContext("2d");

        const camera = fitCamera(

            width,

            height,

            items,

            Math.min(width, height) * 0.06

        );

        const layer =

            $("#as31-export-layer")?.value || "all";

        const savedSettings = clone(state.settings);

        try {

            if (layer !== "all") {

                [

                    "terrain",

                    "assets",

                    "infrastructure",

                    "territories",

                    "settlements",

                    "labels",

                    "fog"

                ].forEach(name => {

                    state.settings[name] = name === layer;

                });

                state.settings.compass = false;

                state.settings.legend = false;

                state.settings.scaleBar = false;

                state.settings.decorativeBorder = false;

                state.settings.comparisonId = "";

            }

            drawScene(

                ctx,

                width,

                height,

                camera,

                {

                    exporting: true,

                    transparent:

                        state.settings.transparent,

                    selectionOnly

                }

            );

        } finally {

            state.settings = savedSettings;

        }

        const blob = await new Promise(resolve =>

            canvas.toBlob(resolve, "image/png")

        );

        if (!blob) {

            throw new Error("Image export failed.");

        }

        const filename = [

            state.map.name,

            state.snapshot.name,

            layer

        ].join("-").replace(/[^\w-]+/g, "_");

        const url = URL.createObjectURL(blob);

        const anchor = document.createElement("a");

        anchor.href = url;

        anchor.download = `${filename}.png`;

        document.body.appendChild(anchor);

        anchor.click();

        anchor.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 10000);

        canvas.width = 1;

        canvas.height = 1;

    }

    /* =====================================================
       27 — INTERFACE COMPONENTS
       ===================================================== */

    function button(label, action, value = "") {

        return `

            <button

                type="button"

                class="as31-button"

                data-as31-action="${esc(action)}"

                data-as31-value="${esc(value)}">

                ${esc(label)}

            </button>

        `;

    }

    function toggle(name, label) {

        return `

            <label class="as31-toggle">

                <span>${esc(label)}</span>

                <input

                    type="checkbox"

                    data-as31-setting="${esc(name)}"

                    ${state.settings[name] ? "checked" : ""}>

            </label>

        `;

    }

    function range(name, label, min, max, step) {

        return `

            <label class="as31-range">

                <span>

                    ${esc(label)}

                    <output>

                        ${esc(state.settings[name])}

                    </output>

                </span>

                <input

                    type="range"

                    min="${min}"

                    max="${max}"

                    step="${step}"

                    value="${state.settings[name]}"

                    data-as31-setting="${esc(name)}">

            </label>

        `;

    }

    function select(name, label, options) {

        return `

            <label class="as31-field">

                <span>${esc(label)}</span>

                <select data-as31-setting="${esc(name)}">

                    ${options.map(([value, title]) => `

                        <option

                            value="${esc(value)}"

                            ${state.settings[name] === value

                                ? "selected"

                                : ""}>

                            ${esc(title)}

                        </option>

                    `).join("")}

                </select>

            </label>

        `;

    }

    function numeric(name, label, min, max) {

        return `

            <label class="as31-field">

                <span>${esc(label)}</span>

                <input

                    type="number"

                    min="${min}"

                    max="${max}"

                    value="${state.settings[name]}"

                    data-as31-setting="${esc(name)}">

            </label>

        `;

    }

    function heading(title) {

        return `<h3 class="as31-section-title">

            ${esc(title)}

        </h3>`;

    }

    function stat(label, value) {

        return `

            <div class="as31-stat">

                <small>${esc(label)}</small>

                <strong>${esc(value)}</strong>

            </div>

        `;

    }

    /* =====================================================
       28 — APPEARANCE PANEL
       ===================================================== */

    function appearancePanel() {

        return `

            ${heading("Presentation")}

            <div class="as31-preset-grid">

                ${Object.keys(PRESETS).map(name => `

                    <button

                        class="as31-preset

                            ${state.settings.preset === name

                                ? "is-active"

                                : ""}"

                        data-as31-action="preset"

                        data-as31-value="${name}">

                        <span class="as31-preset-preview

                            is-${name}"></span>

                        <strong>

                            ${name[0].toUpperCase() +

                              name.slice(1)}

                        </strong>

                    </button>

                `).join("")}

            </div>

            ${heading("Terrain")}

            ${toggle("blend", "Biome blending")}

            ${range(

                "blendStrength",

                "Transition width",

                0.1, 1.5, 0.05

            )}

            ${toggle("textures", "Terrain textures")}

            ${range(

                "textureStrength",

                "Texture opacity",

                0, 1, 0.05

            )}

            ${toggle("grid", "Hexagonal grid")}

            ${heading("Elevation")}

            ${toggle("elevation", "Elevation geometry")}

            ${select(

                "elevationMode",

                "Elevation style",

                [

                    ["terraced", "Terraced"],

                    ["blended", "Blended"]

                ]

            )}

            ${range(

                "elevationStrength",

                "Vertical exaggeration",

                0.05, 1.5, 0.05

            )}

            ${range("tilt", "Perspective", 0.4, 1, 0.05)}

            ${heading("Environment")}

            ${select(

                "season",

                "Season",

                [

                    ["spring", "Spring"],

                    ["summer", "Summer"],

                    ["autumn", "Autumn"],

                    ["winter", "Winter"]

                ]

            )}

            ${toggle("vegetation", "Vegetation details")}

            ${range(

                "forestDensity",

                "Forest density",

                0, 1, 0.05

            )}

            ${toggle("animatedWater", "Animated water")}

            <label class="as31-field">

                <span>Background colour</span>

                <input

                    type="color"

                    data-as31-setting="background"

                    value="${esc(state.settings.background)}">

            </label>

        `;

    }

    /* =====================================================
       29 — LIGHTING PANEL
       ===================================================== */

    function lightingPanel() {

        return `

            ${heading("Illumination")}

            ${toggle("lighting", "Directional lighting")}

            ${range("lightAngle", "Direction", 0, 360, 1)}

            ${range(

                "lightIntensity",

                "Light intensity",

                0, 1.5, 0.05

            )}

            ${range(

                "ambient",

                "Ambient brightness",

                0, 1, 0.05

            )}

            ${heading("Shadows")}

            ${toggle("shadows", "Object shadows")}

            ${range(

                "shadowStrength",

                "Shadow intensity",

                0, 1, 0.05

            )}

        `;

    }

    /* =====================================================
       30 — LAYERS & DECORATIONS PANEL
       ===================================================== */

    function layersPanel() {

        return `

            ${heading("Visible layers")}

            ${[

                ["terrain", "Terrain"],

                ["assets", "Assets and structures"],

                ["infrastructure", "Infrastructure"],

                ["territories", "Territories"],

                ["settlements", "Settlements"],

                ["labels", "Geographical labels"],

                ["fog", "Fog of war"]

            ].map(([name, label]) =>

                toggle(name, label)

            ).join("")}

            ${heading("Territorial presentation")}

            ${range(

                "territoryOpacity",

                "Territorial opacity",

                0, 1, 0.05

            )}

            ${range(

                "borderWidth",

                "Border thickness",

                0.2, 5, 0.2

            )}

            ${select(

                "contestedPattern",

                "Contested pattern",

                [

                    ["stripes", "Striped"],

                    ["dots", "Dotted"],

                    ["mixed", "Mixed colour"]

                ]

            )}

            ${heading("Labels")}

            ${toggle("curvedLabels", "Curved labels")}

            ${range(

                "labelScale",

                "Label size",

                0.25, 3, 0.05

            )}

            ${range(

                "labelMinZoom",

                "Minimum visible zoom",

                0.05, 2, 0.05

            )}

            ${heading("Decorations")}

            ${toggle("compass", "Compass rose")}

            ${toggle("legend", "Territorial legend")}

            ${toggle("scaleBar", "Scale bar")}

            ${toggle("decorativeBorder", "Decorative border")}

            ${toggle("minimap", "Minimap")}

        `;

    }

    /* =====================================================
       31 — HISTORY PANEL
       ===================================================== */

    function historyPanel() {

        const before = state.map.snapshots.find(

            item => item.id === state.settings.comparisonId

        );

        const result = before

            ? compareSnapshots(

                before,

                state.snapshot,

                state.settings.comparisonTerritory

            )

            : null;

        return `

            ${heading("Historical comparison")}

            ${select(

                "comparisonId",

                "Compare against",

                [

                    ["", "No comparison"],

                    ...historicalStates().map(item => [

                        item.id,

                        `${item.name} — ${item.date}`

                    ])

                ]

            )}

            ${select(

                "comparisonTerritory",

                "Territory",

                [

                    ["", "All geographical changes"],

                    ...state.map.territories.map(item => [

                        item.id,

                        item.name

                    ])

                ]

            )}

            ${result ? `

                <div class="as31-stat-grid">

                    ${stat("Gained", result.gained.length)}

                    ${stat("Lost", result.lost.length)}

                    ${stat("Changed", result.changed.length)}

                    ${stat(

                        "Unchanged",

                        result.unchanged.length

                    )}

                </div>

                <div class="as31-comparison-key">

                    <span>Green — Gains</span>

                    <span>Red — Losses</span>

                    <span>Gold — Changes</span>

                </div>

            ` : ""}

            ${heading("Playback")}

            ${range(

                "playbackSpeed",

                "Milliseconds per state",

                300, 4000, 100

            )}

            ${button("Play / pause history", "play")}

            ${heading("Historical states")}

            <div class="as31-list">

                ${historicalStates().map(item => `

                    <button

                        class="as31-list-row"

                        data-as31-action="snapshot"

                        data-as31-value="${esc(item.id)}">

                        <strong>${esc(item.name)}</strong>

                        <small>${esc(item.date)}</small>

                    </button>

                `).join("")}

            </div>

        `;

    }

    /* =====================================================
       32 — MEASUREMENT PANEL
       ===================================================== */

    function measurePanel() {

        const region = measureRegion(state.selection);

        const measurement = state.measurement.length === 2

            ? measureDistance(

                state.measurement[0],

                state.measurement[1]

            )

            : null;

        return `

            ${heading("Measurement tools")}

            <div class="as31-button-row">

                ${button("Distance", "tool", "measure")}

                ${button("Select area", "tool", "select")}

                ${button("Clear", "clear-selection")}

            </div>

            <p class="as31-note">

                Tap two hexagons to measure distance,

                or select individual hexagons to calculate

                their combined area and perimeter.

            </p>

            ${measurement ? `

                <div class="as31-stat-grid">

                    ${stat(

                        "Straight distance",

                        fmt(measurement.straight) +

                        " " + measurement.unit

                    )}

                    ${stat(

                        "Hex route",

                        fmt(measurement.route) +

                        " " + measurement.unit

                    )}

                    ${stat(

                        "Hex steps",

                        measurement.hexDistance

                    )}

                    ${stat(

                        "Elevation difference",

                        fmt(measurement.elevationDifference)

                    )}

                </div>

            ` : ""}

            ${heading("Selected region")}

            <div class="as31-stat-grid">

                ${stat("Hexagons", region.tiles)}

                ${stat(

                    "Area",

                    fmt(region.area) +

                    " " + region.unit + "²"

                )}

                ${stat(

                    "Perimeter",

                    fmt(region.perimeter) +

                    " " + region.unit

                )}

            </div>

        `;

    }

    /* =====================================================
       33 — STATISTICS PANEL
       ===================================================== */

    function statisticsPanel() {

        const s = statistics();

        const unit = state.map.scaleUnit;

        const terrains = Object.entries(s.terrain)

            .sort((a, b) => b[1] - a[1]);

        return `

            ${heading("Geographical overview")}

            <div class="as31-stat-grid">

                ${stat("Hexagons", fmt(s.tiles))}

                ${stat("Total area", fmt(s.area) + " " + unit + "²")}

                ${stat("Land area", fmt(s.landArea) + " " + unit + "²")}

                ${stat("Water area", fmt(s.waterArea) + " " + unit + "²")}

                ${stat("Recorded population", fmt(s.population))}

                ${stat("Settlements", s.settlements)}

                ${stat("Recorded density", fmt(s.density) + "/" + unit + "²")}

                ${stat("Contested hexagons", s.contested)}

                ${stat("Mean elevation", fmt(s.averageElevation))}

                ${stat("Maximum elevation", s.maxElevation)}

            </div>

            ${heading("Terrain composition")}

            <div class="as31-chart">

                ${terrains.map(([id, count]) => {

                    const terrain = state.terrains.find(

                        item => item.id === id

                    );

                    const share = s.tiles

                        ? count / s.tiles * 100

                        : 0;

                    return `

                        <div class="as31-chart-row">

                            <div>

                                <span>

                                    ${esc(terrain?.name || id)}

                                </span>

                                <strong>${fmt(share)}%</strong>

                            </div>

                            <div class="as31-chart-track">

                                <i style="

                                    width:${share}%;

                                    background:${terrain?.color || "#777777"};

                                "></i>

                            </div>

                        </div>

                    `;

                }).join("")}

            </div>

            ${heading("Territorial comparison")}

            <div class="as31-table-scroll">

                <table class="as31-table">

                    <thead>

                        <tr>

                            <th>Territory</th>

                            <th>Area</th>

                            <th>Population</th>

                            <th>Density</th>

                        </tr>

                    </thead>

                    <tbody>

                        ${Object.entries(s.territory).map(

                            ([id, item]) => {

                                const territory =

                                    state.map.territories.find(

                                        t => t.id === id

                                    );

                                const area =

                                    item.tiles * hexArea();

                                return `

                                    <tr>

                                        <td>

                                            ${esc(territory?.name || id)}

                                        </td>

                                        <td>${fmt(area)}</td>

                                        <td>${fmt(item.population)}</td>

                                        <td>

                                            ${fmt(

                                                area

                                                    ? item.population / area

                                                    : 0

                                            )}

                                        </td>

                                    </tr>

                                `;

                            }

                        ).join("")}

                    </tbody>

                </table>

            </div>

            <p class="as31-note">

                Population statistics include recorded

                settlement populations only. Overlapping

                territorial claims may count the same

                population and area more than once.

            </p>

        `;

    }

    /* =====================================================
       34 — KNOWLEDGE & DISCOVERY PANEL
       ===================================================== */

    function knowledgePanel() {

        return `

            ${heading("Civilization perspective")}

            ${select(

                "civilizationId",

                "View geography as",

                [

                    ["", "Actual geography"],

                    ...state.map.civilizations.map(item => [

                        item.id,

                        item.name

                    ])

                ]

            )}

            ${toggle("fog", "Show unknown geography")}

            ${heading("Discovery dates")}

            <p class="as31-note">

                Select hexagons on the map and assign

                the date on which the chosen civilization

                discovered them.

            </p>

            ${button("Select hexagons", "tool", "select")}

            <label class="as31-field">

                <span>Discovery date</span>

                <input

                    id="as31-discovery-date"

                    type="number"

                    value="${Number(state.snapshot.date || 0)}">

            </label>

            ${button("Assign discovery date", "discover")}

            ${button("Remove discovery records", "forget")}

        `;

    }

    function assignDiscovery(remove = false) {

        const civilization =

            state.settings.civilizationId;

        if (!civilization) {

            throw new Error("Choose a civilization first.");

        }

        if (!state.selection.size) {

            throw new Error("Select at least one hexagon.");

        }

        state.metadata.discoveries ||= {};

        state.metadata.discoveries[civilization] ||= {};

        const records =

            state.metadata.discoveries[civilization];

        const date = Number(

            $("#as31-discovery-date")?.value

        );

        if (!remove && !Number.isFinite(date)) {

            throw new Error("Enter a valid discovery date.");

        }

        state.selection.forEach(k => {

            if (remove) {

                delete records[k];

            } else {

                records[k] = date;

            }

        });

        scheduleSave();

        requestDraw();

    }

    /* =====================================================
       35 — EXPORT PANEL
       ===================================================== */

    function exportPanel() {

        return `

            ${heading("Image export")}

            <div class="as31-form-grid">

                ${numeric(

                    "exportWidth",

                    "Width in pixels",

                    256, 4096

                )}

                ${numeric(

                    "exportHeight",

                    "Height in pixels",

                    256, 4096

                )}

            </div>

            ${toggle("transparent", "Transparent background")}

            <label class="as31-toggle">

                <span>Selected region only</span>

                <input

                    id="as31-export-selection"

                    type="checkbox">

            </label>

            <label class="as31-field">

                <span>Export layer</span>

                <select id="as31-export-layer">

                    <option value="all">

                        All visible layers

                    </option>

                    ${[

                        "terrain",

                        "assets",

                        "infrastructure",

                        "territories",

                        "settlements",

                        "labels",

                        "fog"

                    ].map(name => `

                        <option value="${name}">

                            ${name[0].toUpperCase() +

                              name.slice(1)}

                        </option>

                    `).join("")}

                </select>

            </label>

            <p class="as31-note">

                The currently selected historical state

                will be exported.

            </p>

            ${button("Export PNG", "export")}

        `;

    }

    /* =====================================================
       36 — TERRAIN VARIANT PANEL
       ===================================================== */

    function variantsPanel() {

        return `

            ${heading("Weighted terrain variants")}

            ${state.terrains.filter(terrain =>

                terrain.variants?.length

            ).map(terrain => `

                <section class="as31-variant-group">

                    <h4>${esc(terrain.name)}</h4>

                    ${terrain.variants.map(variant => {

                        const meta =

                            state.metadata.variants?.[

                                variant.id

                            ] || {};

                        return `

                            <div class="as31-variant-row">

                                <strong>

                                    ${esc(variant.name)}

                                </strong>

                                <label class="as31-field">

                                    <span>Weight</span>

                                    <input

                                        type="number"

                                        min="0"

                                        max="100"

                                        step="0.1"

                                        value="${Number(meta.weight ?? 1)}"

                                        data-as31-variant="${esc(variant.id)}"

                                        data-as31-property="weight">

                                </label>

                                <label class="as31-field">

                                    <span>Scale</span>

                                    <input

                                        type="number"

                                        min="0.25"

                                        max="4"

                                        step="0.05"

                                        value="${Number(meta.scale ?? 1)}"

                                        data-as31-variant="${esc(variant.id)}"

                                        data-as31-property="scale">

                                </label>

                                <label class="as31-toggle">

                                    <span>Random rotation</span>

                                    <input

                                        type="checkbox"

                                        data-as31-variant="${esc(variant.id)}"

                                        data-as31-property="randomRotation"

                                        ${meta.randomRotation

                                            ? "checked"

                                            : ""}>

                                </label>

                            </div>

                        `;

                    }).join("")}

                </section>

            `).join("")}

            <p class="as31-note">

                Add terrain textures in the original

                Atlas terrain manager. Higher weights

                make a variant more likely to appear.

                Explicitly assigned variants take priority.

            </p>

        `;

    }

    /* =====================================================
       37 — PANEL REGISTRY
       ===================================================== */

    const PANELS = {

        appearance: appearancePanel,

        lighting: lightingPanel,

        layers: layersPanel,

        variants: variantsPanel,

        history: historyPanel,

        knowledge: knowledgePanel,

        measure: measurePanel,

        statistics: statisticsPanel,

        export: exportPanel

    };

    function renderPanel() {

        const panel = $("#as31-panel-content");

        if (!panel) return;

        panel.innerHTML =

            (PANELS[state.panel] || appearancePanel)();

        document.querySelectorAll(

            "[data-as31-action='panel']"

        ).forEach(button => {

            button.classList.toggle(

                "is-active",

                button.dataset.as31Value === state.panel

            );

        });

    }

    /* =====================================================
       38 — TILE INSPECTION
       ===================================================== */

    function inspectTile(tile) {

        const dialog = $("#atlas-detail-dialog");

        const terrain = terrainOf(tile);

        const claims = claimsOf(tile);

        const settlements =

            state.snapshot.content.settlements.filter(

                item =>

                    item.q === tile.q &&

                    item.r === tile.r

            );

        dialog.innerHTML = `

            <div class="as31-detail">

                <header>

                    <small>GEOGRAPHICAL INFORMATION</small>

                    <h2>

                        ${esc(tile.name || terrain.name)}

                    </h2>

                </header>

                <div class="as31-stat-grid">

                    ${stat("Coordinates", key(tile.q, tile.r))}

                    ${stat("Terrain", terrain.name)}

                    ${stat("Elevation", tile.elevation)}

                    ${stat(

                        "Area",

                        fmt(hexArea()) +

                        " " + state.map.scaleUnit + "²"

                    )}

                </div>

                ${heading("Territorial claims")}

                ${claims.map(item => `

                    <p>${esc(item.name)} · ${esc(item.type)}</p>

                `).join("") || "<p>Unclaimed territory.</p>"}

                ${heading("Settlements")}

                ${settlements.map(item => `

                    <div class="as31-list-row">

                        <strong>${esc(item.name)}</strong>

                        <small>${esc(item.type)}</small>

                    </div>

                `).join("") || "<p>No settlements.</p>"}

                ${tile.notes ? `

                    ${heading("Notes")}

                    <p>${esc(tile.notes)}</p>

                ` : ""}

                ${button("Close", "close-detail")}

            </div>

        `;

        dialog.showModal();

    }

    /* =====================================================
       39 — STUDIO INTERFACE
       ===================================================== */

    function renderStudio() {

        const dialog = $("#atlas-studio-dialog");

        dialog.innerHTML = `

            <section class="as31-studio">

                <header class="as31-header">

                    <div class="as31-header-title">

                        <small>

                            AETHER / CARTOGRAPHIC STUDIO

                        </small>

                        <h1>${esc(state.map.name)}</h1>

                    </div>

                    <div class="as31-header-actions">

                        ${button("Fullscreen", "fullscreen")}

                        ${button("Close", "close")}

                    </div>

                </header>

                <div class="as31-toolbar">

                    ${button("Pan", "tool", "pan")}

                    ${button("Select", "tool", "select")}

                    ${button("Measure", "tool", "measure")}

                    ${button("Inspect", "tool", "inspect")}

                    ${button("−", "zoom-out")}

                    ${button("+", "zoom-in")}

                    ${button("Fit", "fit")}

                    ${button("Panels", "toggle-panel")}

                </div>

                <div class="as31-workspace">

                    <div class="as31-canvas-wrapper">

                        <canvas

                            id="as31-canvas"

                            aria-label="Cartographic map">

                        </canvas>

                        <canvas

                            id="as31-minimap"

                            width="160"

                            height="110">

                        </canvas>

                        <div id="as31-status"

                             class="as31-status">

                        </div>

                    </div>

                    <aside class="as31-panel">

                        <nav class="as31-panel-tabs">

                            ${[

                                ["appearance", "Appearance"],

                                ["lighting", "Lighting"],

                                ["layers", "Layers"],

                                ["variants", "Variants"],

                                ["history", "History"],

                                ["knowledge", "Discovery"],

                                ["measure", "Measure"],

                                ["statistics", "Statistics"],

                                ["export", "Export"]

                            ].map(([id, title]) =>

                                button(title, "panel", id)

                            ).join("")}

                        </nav>

                        <div id="as31-panel-content"

                             class="as31-panel-content">

                        </div>

                    </aside>

                </div>

                <footer class="as31-history-bar">

                    <div>

                        <small>HISTORICAL STATE</small>

                        <select id="as31-snapshot">

                            ${historicalStates().map(item => `

                                <option

                                    value="${esc(item.id)}"

                                    ${item.id === state.snapshot.id

                                        ? "selected"

                                        : ""}>

                                    ${esc(item.name)} —

                                    ${esc(item.date)}

                                </option>

                            `).join("")}

                        </select>

                    </div>

                    <button

                        id="as31-play"

                        class="as31-button"

                        data-as31-action="play">

                        Play

                    </button>

                </footer>

            </section>

        `;

        dialog.showModal();

        state.canvas = $("#as31-canvas");

        bindCanvas();

        renderPanel();

        state.resizeObserver?.disconnect();

        state.resizeObserver = new ResizeObserver(resize);

        state.resizeObserver.observe(state.canvas);

        requestAnimationFrame(() => {

            resize();

            fit();

        });

    }

    function updateStatus() {

        const status = $("#as31-status");

        if (!status) return;

        status.textContent = [

            state.tool.toUpperCase(),

            `${Math.round(state.camera.zoom * 100)}%`,

            `${state.selection.size} selected`

        ].join(" · ");

        document.querySelectorAll(

            "[data-as31-action='tool']"

        ).forEach(button => {

            button.classList.toggle(

                "is-active",

                button.dataset.as31Value === state.tool

            );

        });

    }

    /* =====================================================
       40 — OPEN & CLOSE STUDIO
       ===================================================== */

    async function openStudio(mapId = null) {

        await atlas.save();

        const data = atlas.read();

        const active = atlas.getActiveMap();

        const map = mapId

            ? data.maps.find(item => item.id === mapId)

            : active;

        if (!map) {

            throw new Error("Open a map first.");

        }

        state.map = clone(map);

        state.snapshot = state.map.snapshots.find(

            item => item.id === (

                active?.id === map.id

                    ? atlas.getActiveSnapshot()?.id

                    : map.activeSnapshotId

            )

        ) || state.map.snapshots[0];

        state.terrains = clone(data.terrains);

        state.assets = clone(data.assets);

        state.selection.clear();

        state.measurement = [];

        state.pointers.clear();

        state.tool = "pan";

        state.panel = "appearance";

        loadSettings(map.id);

        invalidateGeometry();

        renderStudio();

    }

    async function closeStudio() {

        clearTimeout(state.saveTimer);

        stopPlayback();

        state.resizeObserver?.disconnect();

        if (state.frame) {

            cancelAnimationFrame(state.frame);

            state.frame = 0;

        }

        await saveSettings();

        const dialog = $("#atlas-studio-dialog");

        if (document.fullscreenElement === dialog) {

            await document.exitFullscreen().catch(() => {});

        }

        if (dialog.open) dialog.close();

        state.canvas = null;

        state.pointers.clear();

        state.geometryCache = null;

    }

    /* =====================================================
       41 — FULLSCREEN & PANEL MANAGEMENT
       ===================================================== */

    async function fullscreen() {

        const dialog = $("#atlas-studio-dialog");

        if (document.fullscreenElement) {

            await document.exitFullscreen();

        } else if (dialog.requestFullscreen) {

            try {

                await dialog.requestFullscreen();

            } catch {

                dialog.classList.toggle("is-immersive");

            }

        } else {

            dialog.classList.toggle("is-immersive");

        }

        requestAnimationFrame(resize);

    }

    function togglePanel() {

        const studio = $(".as31-studio");

        studio?.classList.toggle("is-panel-hidden");

        requestAnimationFrame(resize);

    }

    /* =====================================================
       42 — ACTION HANDLING
       ===================================================== */

    const ACTIONS = {

        open: () => openStudio(),

        close: closeStudio,

        "close-detail": () =>

            $("#atlas-detail-dialog")?.close(),

        preset: applyPreset,

        panel: value => {

            state.panel = value;

            renderPanel();

        },

        tool: value => {

            state.tool = value;

            requestDraw();

        },

        "zoom-in": () => zoomAt(

            state.width / 2,

            state.height / 2,

            1.25

        ),

        "zoom-out": () => zoomAt(

            state.width / 2,

            state.height / 2,

            0.8

        ),

        fit,

        fullscreen,

        "toggle-panel": togglePanel,

        snapshot: changeSnapshot,

        play: playHistory,

        export: exportImage,

        discover: () => assignDiscovery(false),

        forget: () => assignDiscovery(true),

        "clear-selection": () => {

            state.selection.clear();

            state.measurement = [];

            requestDraw();

            renderPanel();

        }

    };

    function bindEvents() {

        document.addEventListener("click", event => {

            const button = event.target.closest(

                "[data-as31-action]"

            );

            if (!button) return;

            const action = ACTIONS[

                button.dataset.as31Action

            ];

            if (!action) return;

            event.preventDefault();

            Promise.resolve()

                .then(() => action(

                    button.dataset.as31Value

                ))

                .catch(app.report);

        });

        document.addEventListener("input", event => {

            const input = event.target;

            const name = input.dataset.as31Setting;

            if (!name) return;

            if (input.type !== "range") return;

            const value = Number(input.value);

            setSetting(name, value);

            const output = input.parentElement

                .querySelector("output");

            if (output) output.textContent = value;

        });

        document.addEventListener("change", event => {

            const input = event.target;

            if (input.id === "as31-snapshot") {

                changeSnapshot(input.value);

                return;

            }

            const name = input.dataset.as31Setting;

            if (name) {

                const value = input.type === "checkbox"

                    ? input.checked

                    : ["range", "number"].includes(input.type)

                        ? Number(input.value)

                        : input.value;

                setSetting(name, value);

                if (name === "playbackSpeed") {

                    stopPlayback();

                }

                if (

                    name === "comparisonId" ||

                    name === "comparisonTerritory"

                ) {

                    renderPanel();

                }

                return;

            }

            const variant = input.dataset.as31Variant;

            if (variant) {

                const property =

                    input.dataset.as31Property;

                state.metadata.variants ||= {};

                state.metadata.variants[variant] ||= {};

                state.metadata.variants[variant][property] =

                    input.type === "checkbox"

                        ? input.checked

                        : Number(input.value);

                scheduleSave();

                requestDraw();

            }

        });

        $("#atlas-studio-dialog")?.addEventListener(

            "cancel",

            event => {

                event.preventDefault();

                closeStudio().catch(app.report);

            }

        );

    }

    /* =====================================================
       43 — EXISTING ATLAS INTEGRATION
       ===================================================== */

    function integrateEditor() {

        const tools = $(".atlas-editor .atlas-quick-tools");

        if (!tools) return;

        if (tools.querySelector(".as31-open-studio")) {

            return;

        }

        const button = document.createElement("button");

        button.type = "button";

        button.className =

            "atlas-button as31-open-studio is-primary";

        button.dataset.as31Action = "open";

        button.textContent = "◇ Studio";

        tools.appendChild(button);

    }

    /* =====================================================
       44 — CODEX INTEGRATION
       ===================================================== */

    function integrateCodex() {

        if (app.getPage() !== "wb-codex") return;

        const container = $(".wb-container");

        if (!container || $("#as31-codex")) return;

        const maps = atlas.read().maps;

        if (!maps.length) return;

        const section = document.createElement("section");

        section.id = "as31-codex";

        section.className = "as31-codex-section";

        section.innerHTML = `

            <h2>Geographical intelligence</h2>

            <div class="as31-list">

                ${maps.map(map => {

                    const stats = A.atlasData.statistics(

                        map,

                        map.activeSnapshotId

                    );

                    return `

                        <button

                            class="as31-list-row"

                            data-as31-codex-map="${esc(map.id)}">

                            <strong>${esc(map.name)}</strong>

                            <small>

                                ${fmt(stats?.totalArea)}

                                ${esc(map.scaleUnit)}²

                                ·

                                ${stats?.settlementCount || 0}

                                settlements

                            </small>

                        </button>

                    `;

                }).join("")}

            </div>

        `;

        section.addEventListener("click", event => {

            const button = event.target.closest(

                "[data-as31-codex-map]"

            );

            if (!button) return;

            openStudio(button.dataset.as31CodexMap)

                .then(() => {

                    state.panel = "statistics";

                    renderPanel();

                })

                .catch(app.report);

        });

        container.appendChild(section);

    }

    /* =====================================================
       45 — GEOGRAPHICAL NEXUS API
       ===================================================== */

    function geographicalConnections(mapId, snapshotId) {

        const map = atlas.read().maps.find(

            item => item.id === mapId

        );

        if (!map) return [];

        const snapshot = map.snapshots.find(

            item => item.id === snapshotId

        ) || map.snapshots.find(

            item => item.id === map.activeSnapshotId

        );

        if (!snapshot) return [];

        const content = snapshot.content;

        const connections = [];

        const seen = new Set();

        Object.values(content.tiles).forEach(tile => {

            adjacent(tile.q, tile.r).forEach(p => {

                const other = content.tiles[

                    key(p.q, p.r)

                ];

                if (!other) return;

                (tile.claims || []).forEach(a => {

                    (other.claims || []).forEach(b => {

                        if (a === b) return;

                        const first = map.territories.find(

                            item => item.id === a

                        );

                        const second = map.territories.find(

                            item => item.id === b

                        );

                        if (

                            !first?.articleId ||

                            !second?.articleId ||

                            first.articleId === second.articleId

                        ) return;

                        const id = [

                            first.articleId,

                            second.articleId

                        ].sort().join("|");

                        if (seen.has(id)) return;

                        seen.add(id);

                        connections.push({

                            source: first.articleId,

                            target: second.articleId,

                            type: "Shares border with",

                            mapId,

                            snapshotId: snapshot.id

                        });

                    });

                });

            });

        });

        content.settlements.forEach(settlement => {

            if (!settlement.articleId) return;

            const tile = content.tiles[

                key(settlement.q, settlement.r)

            ];

            (tile?.claims || []).forEach(id => {

                const territory = map.territories.find(

                    item => item.id === id

                );

                if (

                    !territory?.articleId ||

                    territory.articleId === settlement.articleId

                ) return;

                connections.push({

                    source: settlement.articleId,

                    target: territory.articleId,

                    type: "Located in",

                    mapId,

                    snapshotId: snapshot.id

                });

            });

        });

        return connections;

    }

    /* =====================================================
       46 — APPLICATION STARTUP
       ===================================================== */

    app.registerStartup(

        "atlas-studio-v31",

        async () => {

            bindEvents();

            let scheduled = false;

            const root = $("#aether-page-root");

            const observer = new MutationObserver(() => {

                if (scheduled) return;

                scheduled = true;

                requestAnimationFrame(() => {

                    scheduled = false;

                    integrateEditor();

                    integrateCodex();

                });

            });

            observer.observe(root, {

                childList: true,

                subtree: true

            });

            integrateEditor();

            integrateCodex();

        }

    );

    /* =====================================================
       47 — PUBLIC STUDIO API
       ===================================================== */

    A.atlasStudio = {

        version: "3.1.0",

        open: openStudio,

        close: closeStudio,

        defaults,

        presets: PRESETS,

        statistics,

        compareSnapshots,

        measureRegion,

        measureDistance,

        geographicalConnections,

        exportImage,

        save: saveSettings,

        getSettings() {

            return clone(state.settings);

        },

        getMetadata() {

            return clone(state.metadata);

        },

        getActiveSnapshot() {

            return state.snapshot

                ? clone(state.snapshot)

                : null;

        }

    };

})();

/* =========================================================
   END — AETHER V3.1 CARTOGRAPHIC STUDIO
   ========================================================= */
