(function () {
    "use strict";
    if (window.__adventEnhancements) return;
    window.__adventEnhancements = true;
    var i18n = window.__adventZh || null;
    var capture = { active: false, value: null };
    var originalExecCommand = document.execCommand ? document.execCommand.bind(document) : null;
    if (originalExecCommand) {
        try {
            document.execCommand = function (command) {
                if (command === "copy" && capture.active) {
                    var active = document.activeElement;
                    if (!active || active.tagName !== "TEXTAREA" || (active.closest && active.closest("[data-advent-native]"))) {
                        active = null;
                        var areas = document.querySelectorAll("body > textarea");
                        for (var i = 0; i < areas.length; i++) { active = areas[i]; break; }
                    }
                    if (active) capture.value = active.value;
                }
                return originalExecCommand.apply(null, arguments);
            };
        } catch (e) {}
    }

    function isZh() { return !i18n || typeof i18n.getLanguage !== "function" || i18n.getLanguage() !== "en"; }
    function bi(zh, en) { return isZh() ? zh : en; }
    function textOf(el) { return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
    function make(tag, attrs, value) {
        var node = document.createElement(tag);
        if (attrs) Object.keys(attrs).forEach(function (key) {
            if (key === "className") node.className = attrs[key];
            else if (key === "style") node.style.cssText = attrs[key];
            else node.setAttribute(key, attrs[key]);
        });
        if (value !== undefined) node.textContent = value;
        return node;
    }
    function setStatus(box, message, kind) {
        var target = box.querySelector('[data-role="status"]');
        if (!target) return;
        target.textContent = message || "";
        target.className = "advent-save-tools-status" + (kind ? " " + kind : "");
    }

    var style = make("style", { id: "advent-enhancements-style" });
    style.textContent = [
        ".advent-native-language{padding-top:12px;margin-top:16px;border-top:1px solid var(--outline);cursor:default;}",
        ".advent-native-language .advent-field-copy{flex:1;min-width:0;padding-right:16px;}",
        ".advent-native-language .advent-field-title{display:block;font-weight:700;}",
        ".advent-native-language .advent-field-desc{display:block;opacity:.65;font-size:small;margin-top:2px;line-height:1.35;}",
        ".advent-native-select{background:var(--raised-background);color:var(--foreground);border:1px solid var(--outline);border-radius:var(--border-radius);padding:6px 10px;font:inherit;min-width:150px;cursor:pointer;max-width:100%;}",
        ".advent-native-select option{background:var(--raised-background);color:var(--foreground);}",
        ".advent-save-tools{background:var(--raised-background);border:1px solid var(--outline);border-radius:var(--border-radius);padding:10px 12px;margin:8px 0 12px;}",
        ".advent-save-tools-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px;}",
        ".advent-save-tools-title{font-weight:700;margin-right:2px;}",
        ".advent-save-tools .button{cursor:pointer;}",
        ".advent-save-tools-status{font-size:small;opacity:.8;margin-top:6px;min-height:1.25em;line-height:1.4;}",
        ".advent-save-tools-status.ok{color:var(--link);opacity:1;}",
        ".advent-save-tools-status.err{color:var(--danger);opacity:1;}",
        ".advent-save-tools-hint{font-size:small;opacity:.6;margin-top:2px;line-height:1.35;}",
        ".advent-save-tools select[data-role=save-pick]{max-width:220px;}",
        ".advent-save-tools select[data-role=format]{max-width:220px;}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);

    function ensureLanguageSetting() {
        var modals = document.querySelectorAll(".modal-mask");
        for (var i = 0; i < modals.length; i++) {
            var modal = modals[i];
            try { if (window.getComputedStyle(modal).display === "none") continue; } catch (e) {}
            if (!modal.querySelector(".option-tabs")) continue;
            var body = modal.querySelector(".modal-body");
            if (!body || body.querySelector('[data-advent-native="language-setting"]')) continue;
            var field = make("div", { className: "field advent-native-language", "data-advent-native": "language-setting" });
            var copy = make("div", { className: "advent-field-copy" });
            copy.appendChild(make("span", { className: "advent-field-title" }, "界面语言 / Language"));
            copy.appendChild(make("span", { className: "advent-field-desc" }, "在简体中文与英文原文之间切换，选择会自动保存。 / Switch between Simplified Chinese and original English. Saved automatically."));
            var select = make("select", { id: "advent-language-select", className: "advent-native-select", "data-role": "language-select", "aria-label": "Language / 语言" });
            select.appendChild(make("option", { value: "zh-CN" }, "简体中文"));
            select.appendChild(make("option", { value: "en" }, "English (Original)"));
            select.value = i18n && i18n.getLanguage ? i18n.getLanguage() : "zh-CN";
            select.addEventListener("change", function () {
                if (i18n && typeof i18n.setLanguage === "function") i18n.setLanguage(this.value);
                refreshNativeTexts();
            });
            field.appendChild(copy);
            field.appendChild(select);
            body.appendChild(field);
        }
    }

    function cardName(card) {
        var h = card.querySelector(".details h3");
        return textOf(h) || bi("未命名存档", "Unnamed save");
    }

    function updateSavePicker(box) {
        var modal = box.closest(".modal-mask");
        if (!modal) return;
        var cards = Array.prototype.slice.call(modal.querySelectorAll(".save"));
        var picker = box.querySelector('[data-role="save-pick"]');
        if (!picker) return;
        var activeIndex = -1;
        var signature = cards.map(function (card, index) {
            if (card.classList.contains("active")) activeIndex = index;
            return index + ":" + cardName(card) + ":" + (card.classList.contains("active") ? "1" : "0");
        }).join("|");
        if (picker.getAttribute("data-signature") === signature) return;
        var previous = picker.value === "" ? -1 : parseInt(picker.value, 10);
        picker.innerHTML = "";
        cards.forEach(function (card, index) {
            var label = cardName(card) + (card.classList.contains("active") ? bi("（当前）", " (current)") : "");
            picker.appendChild(make("option", { value: String(index) }, label));
        });
        var next = previous >= 0 && previous < cards.length ? previous : (activeIndex >= 0 ? activeIndex : 0);
        if (cards.length > 0) picker.value = String(next);
        picker.setAttribute("data-signature", signature);
    }

    function refreshToolbarText(box) {
        box.querySelector('[data-role="title"]').textContent = bi("存档文件", "Save files");
        var format = box.querySelector('[data-role="format"]');
        format.options[0].textContent = bi("JSON 文本（.json）", "JSON text (.json)");
        format.options[1].textContent = bi("游戏原生文本（.txt）", "Native save text (.txt)");
        box.querySelector('[data-role="export"]').textContent = bi("导出所选存档", "Export selected save");
        box.querySelector('[data-role="import"]').textContent = bi("导入存档文件…", "Import save file…");
        box.querySelector('[data-role="pick-label"]').textContent = "存档 / Save";
        box.querySelector('[data-role="format-label"]').textContent = "格式 / Format";
        box.querySelector('[data-role="hint"]').textContent = bi(
            "可导入本游戏导出的 .json / .txt 文本存档（JSON、Base64 或游戏原生压缩格式）。导入会新建存档，不会覆盖现有进度。",
            "Import .json / .txt save files exported from this game (JSON, Base64, or native compressed text). Importing creates a new save and never overwrites existing progress."
        );
        var picker = box.querySelector('[data-role="save-pick"]');
        picker.setAttribute("aria-label", bi("选择要导出的存档", "Choose a save to export"));
        format.setAttribute("aria-label", bi("导出格式", "Export format"));
        updateSavePicker(box);
    }

    function buildSaveTools() {
        var box = make("div", { className: "advent-save-tools", "data-advent-native": "save-tools" });
        var head = make("div", { className: "advent-save-tools-head" });
        head.appendChild(make("span", { className: "advent-save-tools-title", "data-role": "title" }, "存档文件"));
        head.appendChild(make("label", { "data-role": "pick-label", style: "font-size:small;opacity:.8" }, "存档 / Save"));
        var picker = make("select", { className: "advent-native-select", "data-role": "save-pick" });
        head.appendChild(picker);
        head.appendChild(make("label", { "data-role": "format-label", style: "font-size:small;opacity:.8" }, "格式 / Format"));
        var format = make("select", { className: "advent-native-select", "data-role": "format" });
        format.appendChild(make("option", { value: "json" }, "JSON 文本（.json）"));
        format.appendChild(make("option", { value: "txt" }, "游戏原生文本（.txt）"));
        head.appendChild(format);
        var exportButton = make("button", { type: "button", className: "button", "data-role": "export" }, "导出所选存档");
        head.appendChild(exportButton);
        var importButton = make("button", { type: "button", className: "button", "data-role": "import" }, "导入存档文件…");
        head.appendChild(importButton);
        var fileInput = make("input", { type: "file", accept: ".json,.txt,application/json,text/plain", "data-role": "file", style: "display:none" });
        box.appendChild(head);
        box.appendChild(fileInput);
        box.appendChild(make("div", { className: "advent-save-tools-status", "data-role": "status", role: "status", "aria-live": "polite" }));
        box.appendChild(make("div", { className: "advent-save-tools-hint", "data-role": "hint" }));
        exportButton.addEventListener("click", function () { exportSelected(box); });
        importButton.addEventListener("click", function () {
            fileInput.value = "";
            fileInput.click();
        });
        fileInput.addEventListener("change", function () {
            var file = this.files && this.files[0];
            if (file) importFile(box, file);
        });
        refreshToolbarText(box);
        return box;
    }

    function ensureSaveTools() {
        var modals = document.querySelectorAll(".modal-mask");
        for (var i = 0; i < modals.length; i++) {
            var modal = modals[i];
            try { if (window.getComputedStyle(modal).display === "none") continue; } catch (e) {}
            var heading = textOf(modal.querySelector(".modal-header h2"));
            if (heading !== "存档管理器" && heading !== "Saves Manager") continue;
            var outer = modal.querySelector(".modal-footer");
            if (!outer) continue;
            var existing = outer.querySelector('[data-advent-native="save-tools"]');
            if (existing) { updateSavePicker(existing); continue; }
            var inner = outer.querySelector(".modal-footer") || outer;
            var box = buildSaveTools();
            var footer = inner.querySelector(".footer");
            if (footer) inner.insertBefore(box, footer);
            else inner.appendChild(box);
            updateSavePicker(box);
        }
    }

    function refreshNativeTexts() {
        document.querySelectorAll('[data-advent-native="language-setting"]').forEach(function (field) {
            var select = field.querySelector('[data-role="language-select"]');
            if (select) select.value = i18n && i18n.getLanguage ? i18n.getLanguage() : "zh-CN";
        });
        document.querySelectorAll('[data-advent-native="save-tools"]').forEach(function (box) {
            refreshToolbarText(box);
        });
    }

    var svgPromises = Object.create(null);
    var svgPending = new WeakSet();
    function loadSvgAsDataUri(url) {
        if (!svgPromises[url]) {
            svgPromises[url] = fetch(url).then(function (response) {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.text();
            }).then(function (svgText) {
                if (!/<svg[\s>]/i.test(svgText)) throw new Error("Not an SVG document");
                return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
            });
        }
        return svgPromises[url];
    }
    function repairSvgImages() {
        var images = document.querySelectorAll('img[src]');
        for (var i = 0; i < images.length; i++) {
            var img = images[i];
            var raw = img.getAttribute("src") || "";
            if (!/\.svg(?:[?#]|$)/i.test(raw) || /^(?:data:|blob:)/i.test(raw)) continue;
            var url;
            try { url = new URL(raw, document.baseURI); } catch (e) { continue; }
            if (url.origin !== window.location.origin) continue;
            if (svgPending.has(img)) continue;
            svgPending.add(img);
            loadSvgAsDataUri(url.href).then(function (current) {
                return function (dataUri) { if (current.isConnected) current.setAttribute("src", dataUri); };
            }(img)).catch(function () { svgPending.delete(img); });
        }
    }

    function ensureEnhancements() {
        ensureLanguageSetting();
        ensureSaveTools();
        repairSvgImages();
    }

    function findNativeExportButton(card) {
        var icons = card.querySelectorAll(".actions .material-icons");
        for (var i = 0; i < icons.length; i++) {
            if (textOf(icons[i]) === "content_paste") {
                var button = icons[i].closest("button");
                if (button) return button;
            }
        }
        return null;
    }

    function captureNativeExport(card) {
        var button = findNativeExportButton(card);
        if (!button) return { error: bi("请先结束存档的编辑或删除确认，再导出文件。", "Finish editing or confirming deletion before exporting this save.") };
        capture.value = null;
        capture.active = true;
        try { button.click(); } catch (e) { capture.active = false; return { error: String(e) }; }
        capture.active = false;
        if (!capture.value) return { error: bi("未能取得该存档的原生导出数据。", "Could not obtain the native export data for this save.") };
        return { value: capture.value };
    }

    function decodeNativeToJson(text) {
        var raw = String(text || "").trim();
        if (!raw) return null;
        if (raw.charAt(0) !== "{") {
            if (raw.charAt(0) === "\u1BE1") return null;
            try {
                var binary = atob(raw.replace(/\s+/g, ""));
                var bytes = new Uint8Array(binary.length);
                for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                raw = new TextDecoder("utf-8").decode(bytes);
            } catch (e) { return null; }
        }
        try {
            var data = JSON.parse(raw);
            if (!data || typeof data !== "object" || Array.isArray(data)) return null;
            return JSON.stringify(data, null, 2);
        } catch (e) { return null; }
    }

    function stamp() {
        var d = new Date();
        function p(n) { return (n < 10 ? "0" : "") + n; }
        return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
    }

    function exportFilename(card, extension) {
        var name = cardName(card).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").replace(/\s+/g, " ").trim().slice(0, 48) || "save";
        return "Advent-Incremental-" + name + "-" + stamp() + "." + extension;
    }

    function downloadText(filename, content, mime) {
        var blob = new Blob([content], { type: mime + ";charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        anchor.style.display = "none";
        document.body.appendChild(anchor);
        anchor.click();
        setTimeout(function () {
            URL.revokeObjectURL(url);
            if (anchor.parentNode) anchor.parentNode.removeChild(anchor);
        }, 1500);
    }

    function exportSelected(box) {
        var modal = box.closest(".modal-mask");
        if (!modal) return;
        var cards = Array.prototype.slice.call(modal.querySelectorAll(".save"));
        var picker = box.querySelector('[data-role="save-pick"]');
        var card = cards[parseInt(picker.value, 10)];
        if (!card) { setStatus(box, bi("当前没有可导出的存档。", "There is no save available to export."), "err"); return; }
        var captured = captureNativeExport(card);
        if (captured.error) { setStatus(box, captured.error, "err"); return; }
        var format = box.querySelector('[data-role="format"]').value;
        if (format === "json") {
            var json = decodeNativeToJson(captured.value);
            if (json) {
                var jsonName = exportFilename(card, "json");
                downloadText(jsonName, json + "\n", "application/json");
                setStatus(box, bi("已导出 JSON 存档文件：" + jsonName, "Exported JSON save file: " + jsonName), "ok");
                return;
            }
            format = "txt";
        }
        var nativeName = exportFilename(card, "txt");
        downloadText(nativeName, captured.value.trim() + "\n", "text/plain");
        setStatus(box, bi("已导出游戏原生存档文件：" + nativeName, "Exported native save file: " + nativeName), "ok");
    }

    function importFile(box, file) {
        setStatus(box, bi("正在读取文件 " + file.name + " …", "Reading file " + file.name + " …"), "");
        file.text().then(function (raw) {
            var cleaned = String(raw || "").replace(/^\uFEFF/, "").trim();
            if (!cleaned) { setStatus(box, bi("导入失败：文件是空的。", "Import failed: the file is empty."), "err"); return; }
            var modal = box.closest(".modal-mask");
            var outer = modal.querySelector(".modal-footer") || modal;
            var inputs = outer.querySelectorAll('input[type="text"], textarea');
            var target = null;
            for (var i = 0; i < inputs.length; i++) {
                if (inputs[i].closest && inputs[i].closest("[data-advent-native]")) continue;
                target = inputs[i];
                break;
            }
            if (!target) { setStatus(box, bi("未找到游戏的存档导入输入框。", "Could not locate the game's save import field."), "err"); return; }
            var before = modal.querySelectorAll(".save").length;
            target.focus();
            target.value = cleaned;
            target.dispatchEvent(new Event("input", { bubbles: true }));
            target.dispatchEvent(new Event("change", { bubbles: true }));
            setStatus(box, bi("已读取文件，正在交给游戏校验并导入…", "File read. Validating and importing through the game…"), "");
            setTimeout(function () {
                var after = modal.querySelectorAll(".save").length;
                if (after > before) {
                    setStatus(box, bi("导入成功：已从 " + file.name + " 新建存档，可在上方列表查看。", "Import successful: created a new save from " + file.name + "."), "ok");
                } else {
                    setStatus(box, bi("导入失败：游戏未能识别该存档文件。请确认它是本游戏导出的有效存档。", "Import failed: the game could not recognize this save file. Make sure it is a valid export from this game."), "err");
                }
                ensureSaveTools();
            }, 700);
        }).catch(function (error) {
            setStatus(box, bi("读取文件失败：" + String(error), "Failed to read file: " + String(error)), "err");
        });
    }

    var observer = new MutationObserver(function () { ensureEnhancements(); });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
    document.addEventListener("advent-language-change", function () {
        refreshNativeTexts();
        setTimeout(refreshNativeTexts, 0);
        setTimeout(refreshNativeTexts, 150);
    });
    document.addEventListener("DOMContentLoaded", ensureEnhancements);
    ensureEnhancements();
})();
