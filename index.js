var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/constants.js
var DEFAULT_CONFIG, PAGE_SIZE, AUTO_EXPAND_LIMIT, PANEL_ATTR, LEGACY_MARKER, WS_COMMANDS;
var init_constants = __esm({
  "src/constants.js"() {
    DEFAULT_CONFIG = Object.freeze({
      maxDepth: 0,
      defaultExpandedDepth: 4,
      autoExpand: true,
      showChildCount: true,
      showReferencedDocs: true,
      showDocumentTags: true,
      showCreatedTime: false,
      showUpdatedTime: true,
      confirmMove: true,
      showOutlinePanel: false,
      showOutlineText: true,
      outlineFollow: true,
      outlineWidth: 240,
      readMarkers: []
    });
    PAGE_SIZE = 120;
    AUTO_EXPAND_LIMIT = 48;
    PANEL_ATTR = "data-sad-panel";
    LEGACY_MARKER = "siyuan-auto-directory:start";
    WS_COMMANDS = /* @__PURE__ */ new Set([
      "transactions",
      "create",
      "removeDoc",
      "removeDocByID",
      "rename",
      "moveDocs",
      "mount",
      "unmount",
      "reloadDoc"
    ]);
  }
});

// src/config.js
function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(number)));
}
function normalizeMarkerColor(value, fallback) {
  const raw = String(value == null ? "" : value).trim().toLowerCase();
  if (MARKER_COLORS.includes(raw) || HEX_COLOR.test(raw)) {
    return raw;
  }
  return fallback;
}
function normalizeReadMarkers(input) {
  const list = Array.isArray(input) ? input : [];
  const seen = /* @__PURE__ */ new Set();
  const markers = [];
  list.forEach((item) => {
    const raw = item && typeof item === "object" ? item : {};
    const name = String(raw.name || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
    if (!name || seen.has(name)) {
      return;
    }
    seen.add(name);
    const color = normalizeMarkerColor(raw.color, MARKER_COLORS[markers.length % MARKER_COLORS.length]);
    const unread = String(raw.unread == null ? "" : raw.unread).trim().slice(0, 12);
    const read = String(raw.read == null ? "" : raw.read).trim().slice(0, 12);
    if (unread && read) {
      markers.push({ name, unread, read, color });
    } else {
      markers.push({
        name,
        unread: "",
        read: read || unread || "\u5DF2\u6807\u8BB0",
        color
      });
    }
  });
  return markers.slice(0, 5);
}
function normalizeConfig(input) {
  const source = input && typeof input === "object" ? input : {};
  return {
    maxDepth: clampInt(source.maxDepth, 0, 50, DEFAULT_CONFIG.maxDepth),
    defaultExpandedDepth: clampInt(source.defaultExpandedDepth, 0, 50, DEFAULT_CONFIG.defaultExpandedDepth),
    autoExpand: source.autoExpand !== false,
    showChildCount: source.showChildCount !== false,
    showReferencedDocs: source.showReferencedDocs !== false,
    showDocumentTags: source.showDocumentTags !== false,
    showCreatedTime: source.showCreatedTime === true,
    showUpdatedTime: source.showUpdatedTime !== false,
    confirmMove: source.confirmMove !== false,
    showOutlinePanel: source.showOutlinePanel === true,
    showOutlineText: source.showOutlineText !== false,
    outlineFollow: source.outlineFollow !== false,
    outlineWidth: clampInt(source.outlineWidth, 200, 340, DEFAULT_CONFIG.outlineWidth),
    readMarkers: normalizeReadMarkers(source.readMarkers)
  };
}
var MARKER_COLORS, HEX_COLOR;
var init_config = __esm({
  "src/config.js"() {
    init_constants();
    MARKER_COLORS = ["blue", "purple", "red", "green", "orange"];
    HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
  }
});

// src/settings.js
var settings_exports = {};
__export(settings_exports, {
  openSettingsDialog: () => openSettingsDialog
});
function openSettingsDialog(config, saveConfig, reloadPanels) {
  const content = `<div class="b3-dialog__content sad-settings">
  <label class="sad-settings__field">
    <span class="sad-settings__label">\u6700\u5927\u76EE\u5F55\u5C42\u7EA7</span>
    <span class="sad-settings__hint">0 = \u4E0D\u9650\u5236</span>
    <input class="b3-text-field fn__block" id="sad-max-depth" type="number" min="0" max="50" value="${config.maxDepth}">
  </label>
  <label class="sad-settings__field">
    <span class="sad-settings__label">\u9ED8\u8BA4\u5C55\u5F00\u5C42\u7EA7</span>
    <span class="sad-settings__hint">\u4EC5\u5728\u5F00\u542F\u201C\u9ED8\u8BA4\u5C55\u5F00\u76EE\u5F55\u201D\u65F6\u751F\u6548</span>
    <input class="b3-text-field fn__block" id="sad-expanded-depth" type="number" min="0" max="50" value="${config.defaultExpandedDepth}">
  </label>
  <div class="sad-settings__divider"></div>
  <div class="sad-settings__field">
    <span class="sad-settings__label">\u5FEB\u901F\u76EE\u5F55\u5FEB\u6377\u952E</span>
    <span class="sad-settings__hint">\u9ED8\u8BA4 Ctrl+Alt+D\u3002\u53EF\u5728\u300C\u601D\u6E90\u8BBE\u7F6E \u2192 \u5FEB\u6377\u952E\u300D\u641C\u7D22\u201C\u5FEB\u901F\u76EE\u5F55\u201D\u81EA\u5B9A\u4E49\uFF1B\u5FEB\u6377\u952E\u7531\u601D\u6E90\u7EDF\u4E00\u7BA1\u7406\uFF0C\u907F\u514D\u4E0E\u5176\u5B83\u547D\u4EE4\u51B2\u7A81\u3002</span>
  </div>
  <div class="sad-settings__divider"></div>
  <div class="sad-settings__field">
    <span class="sad-settings__label">\u9605\u8BFB\u6807\u8BB0</span>
    <span class="sad-settings__hint">\u5728\u76EE\u5F55\u884C\u663E\u793A\u6807\u8BB0\u72B6\u6001\u5E76\u53EF\u4E00\u952E\u5207\u6362\u3002\u5199\u5165\u6587\u6863\u7684\u81EA\u5B9A\u4E49\u5C5E\u6027\uFF08custom-\u5C5E\u6027\u540D\uFF09\uFF0C\u4E0D\u6539\u6B63\u6587\uFF0C\u591A\u8BBE\u5907\u540C\u6B65\u4E0D\u4E22\u5931\u3002\u6700\u591A 5 \u4E2A\uFF0C\u5404\u6807\u8BB0\u72EC\u7ACB\u3002<br>\u586B\u300C\u672A\u8BFB + \u5DF2\u8BFB\u300D\u4E24\u4E2A\u6587\u6848 = \u53CC\u72B6\u6001\uFF08\u5982 \u672A\u8BFB/\u5DF2\u8BFB\uFF09\uFF1B\u300C\u5DF2\u8BFB\u300D\u7559\u7A7A = \u5355\u6807\u8BB0\uFF08\u5982 \u91CD\u70B9\uFF0C\u53EA\u663E\u793A\u662F\u5426\u5DF2\u6807\u8BB0\uFF09\u3002</span>
  </div>
  <div class="sad-settings__group" data-sad-markers-group>
    <div data-sad-marker-rows></div>
    <button type="button" class="b3-button b3-button--outline sad-settings__marker-add" data-sad-marker-add>+ \u6DFB\u52A0\u6807\u8BB0</button>
  </div>
  <div class="sad-settings__divider"></div>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u9ED8\u8BA4\u5C55\u5F00\u76EE\u5F55</span>
      <span class="sad-settings__hint">\u5173\u95ED\u540E\u9996\u6B21\u663E\u793A\u5168\u90E8\u6536\u8D77\uFF0C\u9002\u5408\u6587\u6863\u5F88\u591A\u6216\u5C42\u7EA7\u5F88\u6DF1\u7684\u60C5\u51B5\u3002</span>
    </span>
    <input id="sad-auto-expand" type="checkbox" class="b3-switch" ${config.autoExpand !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u663E\u793A\u5B50\u6587\u6863\u6570\u91CF</span>
      <span class="sad-settings__hint">\u5728\u6BCF\u4E2A\u53EF\u5C55\u5F00\u76EE\u5F55\u9879\u53F3\u4FA7\u663E\u793A\u76F4\u63A5\u5B50\u6587\u6863\u6570\u3002</span>
    </span>
    <input id="sad-show-count" type="checkbox" class="b3-switch" ${config.showChildCount ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u663E\u793A\u6700\u540E\u4FEE\u6539\u65F6\u95F4</span>
      <span class="sad-settings__hint">\u5728\u76EE\u5F55\u884C\u53F3\u4FA7\u663E\u793A\u6587\u6863\u6700\u540E\u4FEE\u6539\u65F6\u95F4\u3002</span>
    </span>
    <input id="sad-show-updated-time" type="checkbox" class="b3-switch" ${config.showUpdatedTime !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u663E\u793A\u521B\u5EFA\u65F6\u95F4</span>
      <span class="sad-settings__hint">\u5173\u95ED\u65F6\u4ECD\u53EF\u5728\u6807\u9898\u60AC\u505C\u63D0\u793A\u4E2D\u67E5\u770B\uFF1B\u5F00\u542F\u540E\u663E\u793A\u5728\u6807\u9898\u4E0B\u65B9\u3002</span>
    </span>
    <input id="sad-show-created-time" type="checkbox" class="b3-switch" ${config.showCreatedTime === true ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u663E\u793A\u6B63\u6587\u5F15\u7528\u7684\u6587\u6863</span>
      <span class="sad-settings__hint">\u5173\u95ED\u540E\u53EA\u663E\u793A\u771F\u5B9E\u5B50\u6587\u6863\uFF1B\u5F00\u542F\u65F6\u5F15\u7528\u6309\u6765\u6E90\u7B14\u8BB0\u884C\u5185\u5C55\u793A\uFF0C\u9ED8\u8BA4\u4EC5\u663E\u793A\u4E24\u6761\uFF0C\u5E76\u663E\u793A\u5176\u4ED6\u7B14\u8BB0\uFF08\u53EF\u8DE8\u7B14\u8BB0\u672C\uFF09\u5BF9\u672C\u76EE\u5F55\u6587\u6863\u7684\u5F15\u7528\u3002</span>
    </span>
    <input id="sad-show-references" type="checkbox" class="b3-switch" ${config.showReferencedDocs !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u663E\u793A\u6587\u6863\u6807\u7B7E</span>
      <span class="sad-settings__hint">\u5728\u76EE\u5F55\u884C\u5C55\u793A\u6587\u6863\u5185\u4F7F\u7528\u7684 #\u6807\u7B7E#\uFF1B\u5355\u6807\u7B7E\u9760\u53F3\u663E\u793A\uFF0C\u591A\u4E2A\u6807\u7B7E\u5728\u6807\u9898\u4E0B\u65B9\u5DE6\u4FA7\u6362\u884C\u5C55\u793A\u3002</span>
    </span>
    <input id="sad-show-tags" type="checkbox" class="b3-switch" ${config.showDocumentTags !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u663E\u793A\u6807\u9898\u5927\u7EB2</span>
      <span class="sad-settings__hint">\u5728\u6B63\u6587\u53F3\u4FA7\u9884\u7559\u680F\u4F4D\u663E\u793A H1\u2013H6 \u6807\u9898\u5927\u7EB2\uFF0C\u4E0D\u906E\u6321\u6B63\u6587\uFF1B\u9605\u8BFB\u65F6\u81EA\u52A8\u9AD8\u4EAE\u5F53\u524D\u6807\u9898\u3002\u5F00\u542F\u540E\u4F1A\u9690\u85CF\u601D\u6E90\u539F\u751F\u7684\u9605\u8BFB\u6EDA\u52A8\u6761\uFF0C\u5173\u95ED\u540E\u81EA\u52A8\u8FD8\u539F\u3002</span>
    </span>
    <input id="sad-show-outline" type="checkbox" class="b3-switch" ${config.showOutlinePanel === true ? "checked" : ""}>
  </label>
  <div class="sad-settings__group" data-sad-outline-group>
    <label class="sad-settings__toggle sad-settings__toggle--sub">
      <span class="sad-settings__toggle-text">
        <span class="sad-settings__label">\u663E\u793A\u6807\u9898\u6587\u5B57</span>
        <span class="sad-settings__hint">\u5173\u95ED\u540E\u53EA\u4FDD\u7559\u5C42\u7EA7\u6A2A\u7EBF\uFF0C\u9762\u677F\u6536\u6210\u53F3\u4FA7\u7A84\u6761\uFF0C\u6807\u9898\u6587\u5B57\u4ECD\u53EF\u5728\u60AC\u505C\u63D0\u793A\u4E2D\u67E5\u770B\u3002</span>
      </span>
      <input id="sad-outline-text" type="checkbox" class="b3-switch" ${config.showOutlineText !== false ? "checked" : ""}>
    </label>
    <label class="sad-settings__toggle sad-settings__toggle--sub">
      <span class="sad-settings__toggle-text">
        <span class="sad-settings__label">\u81EA\u52A8\u8DDF\u968F\u5F53\u524D\u6807\u9898</span>
        <span class="sad-settings__hint">\u5173\u95ED\u540E\u6EDA\u52A8\u4E0D\u518D\u6539\u53D8\u9AD8\u4EAE\uFF0C\u53EA\u6709\u70B9\u51FB\u6807\u9898\u65F6\u624D\u66F4\u65B0\u3002</span>
      </span>
      <input id="sad-outline-follow" type="checkbox" class="b3-switch" ${config.outlineFollow !== false ? "checked" : ""}>
    </label>
    <label class="sad-settings__field sad-settings__field--sub">
      <span class="sad-settings__label">\u9762\u677F\u5BBD\u5EA6</span>
      <span class="sad-settings__hint">200\u2013340px\uFF0C\u9ED8\u8BA4 240px\u3002</span>
      <input class="b3-text-field fn__block" id="sad-outline-width" type="number" min="200" max="340" step="10" value="${config.outlineWidth}">
    </label>
  </div>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">\u79FB\u52A8\u524D\u786E\u8BA4</span>
      <span class="sad-settings__hint">\u62D6\u62FD\u79FB\u52A8\u65F6\u5148\u786E\u8BA4\uFF1B\u53EF\u5728\u786E\u8BA4\u6846\u4E2D\u52FE\u9009\u201C\u4E0D\u518D\u63D0\u793A\u201D\uFF0C\u518D\u4ECE\u8FD9\u91CC\u91CD\u65B0\u5F00\u542F\u3002</span>
    </span>
    <input id="sad-confirm-move" type="checkbox" class="b3-switch" ${config.confirmMove !== false ? "checked" : ""}>
  </label>
  <div class="sad-settings__note">
    \u6709\u5B50\u6587\u6863\u6216\u6B63\u6587\u5F15\u7528\u6587\u6863\u65F6\u81EA\u52A8\u663E\u793A\uFF0C\u4E0D\u518D\u533A\u5206\u7A7A\u767D\u6587\u6863\u3002<br>
    \u70B9\u51FB\u6807\u9898\u53F3\u4FA7\u7684\u56FE\u9489\u53EF\u7F6E\u9876\u5F53\u524D\u5C42\u7EA7\uFF0C\u7F6E\u9876\u72B6\u6001\u4F1A\u81EA\u52A8\u4FDD\u5B58\u3002<br>
    \u6807\u9898\u680F\u7684\u6392\u5E8F\u4E0B\u62C9\u53EA\u5F71\u54CD\u5F53\u524D\u76EE\u5F55\u663E\u793A\uFF0C\u5207\u56DE\u201C\u6587\u6863\u6811\u987A\u5E8F\u201D\u6216\u5207\u6362\u6587\u6863\u5373\u6062\u590D\u3002<br>
    \u5FEB\u901F\u76EE\u5F55\u663E\u793A\u6574\u4E2A\u5DE5\u4F5C\u7A7A\u95F4\uFF0C\u5E76\u81EA\u52A8\u5C55\u5F00\u3001\u5B9A\u4F4D\u5F53\u524D\u6587\u6863\uFF1B\u641C\u7D22\u65F6\u7528\u9762\u5305\u5C51\u533A\u5206\u540C\u540D\u6587\u6863\u3002<br>
    \u6807\u9898\u5927\u7EB2\u663E\u793A\u5728\u6587\u6863\u53F3\u4FA7\uFF0C\u6309 H1\u2013H6 \u5206\u7EA7\uFF1B\u5F00\u542F\u65F6\u9690\u85CF\u539F\u751F\u9605\u8BFB\u6EDA\u52A8\u6761\uFF0C\u6536\u8D77\u540E\u53EA\u4FDD\u7559\u53F3\u4FA7\u628A\u624B\u3002<br>
    \u76EE\u5F55\u662F\u9605\u8BFB\u8F85\u52A9\u6D6E\u5C42\uFF0C\u4E0D\u4F1A\u5199\u5165\u6B63\u6587\uFF1B\u65E7\u7248\u76EE\u5F55\u5757\u53EF\u5728\u9762\u677F\u9876\u90E8\u6E05\u7406\u3002
  </div>
</div>
<div class="b3-dialog__action">
  <button class="b3-button b3-button--outline" data-sad-reload>\u91CD\u8F7D\u76EE\u5F55</button>
  <div class="fn__space"></div>
  <button class="b3-button b3-button--cancel" data-sad-cancel>\u53D6\u6D88</button>
  <div class="fn__space"></div>
  <button class="b3-button b3-button--text" data-sad-save>\u4FDD\u5B58</button>
</div>`;
  const dialog = new import_siyuan5.Dialog({
    title: "\u81EA\u52A8\u76EE\u5F55\u8BBE\u7F6E",
    content,
    width: "500px",
    height: "auto"
  });
  const close = dialog.element.querySelector("[data-sad-cancel]");
  const save = dialog.element.querySelector("[data-sad-save]");
  const reload = dialog.element.querySelector("[data-sad-reload]");
  if (close) {
    close.addEventListener("click", () => dialog.destroy());
  }
  if (reload && reloadPanels) {
    reload.addEventListener("click", async () => {
      reload.disabled = true;
      try {
        await reloadPanels();
        (0, import_siyuan5.showMessage)("\u76EE\u5F55\u5DF2\u91CD\u65B0\u52A0\u8F7D");
      } catch (error) {
        console.error("[siyuan-auto-directory] \u91CD\u8F7D\u76EE\u5F55\u5931\u8D25", error);
        (0, import_siyuan5.showMessage)("\u91CD\u8F7D\u76EE\u5F55\u5931\u8D25\uFF1A" + error.message);
      } finally {
        reload.disabled = false;
      }
    });
  }
  if (!save) {
    return dialog;
  }
  const autoExpand = dialog.element.querySelector("#sad-auto-expand");
  const expandedDepth = dialog.element.querySelector("#sad-expanded-depth");
  const syncDepthState = () => {
    if (autoExpand && expandedDepth) {
      expandedDepth.disabled = !autoExpand.checked;
    }
  };
  if (autoExpand) {
    autoExpand.addEventListener("change", syncDepthState);
    syncDepthState();
  }
  const outline = dialog.element.querySelector("#sad-show-outline");
  const outlineText = dialog.element.querySelector("#sad-outline-text");
  const outlineFollow = dialog.element.querySelector("#sad-outline-follow");
  const outlineWidth = dialog.element.querySelector("#sad-outline-width");
  const outlineGroup = dialog.element.querySelector("[data-sad-outline-group]");
  const markerRows = dialog.element.querySelector("[data-sad-marker-rows]");
  const markerColors = ["blue", "purple", "red", "green", "orange"];
  const PRESET_HEX = { blue: "#5b9cf6", purple: "#b07de8", red: "#e8635a", green: "#4caf7d", orange: "#e8a13c" };
  const colorToHex = (value) => PRESET_HEX[value] || (/^#[0-9a-fA-F]{6}$/.test(value || "") ? value : PRESET_HEX.blue);
  const hexToValue = (value) => /^#[0-9a-fA-F]{6}$/.test(value || "") ? value.toLowerCase() : "blue";
  const sanitizeMarkerName = (value) => String(value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  let markers = Array.isArray(config.readMarkers) ? config.readMarkers.map((marker) => ({ ...marker })) : [];
  const markerRowHtml = (marker, index) => `<div class="sad-settings__marker-row" data-sad-marker-row>
    <input class="b3-text-field" data-sad-marker-name placeholder="\u5C5E\u6027\u540D\u5982 read" value="${marker.name || ""}" spellcheck="false" style="width:110px">
    <input class="b3-text-field" data-sad-marker-unread placeholder="\u672A\u8BFB(\u53EF\u7A7A)" value="${marker.unread || ""}" style="width:70px">
    <input class="b3-text-field" data-sad-marker-read placeholder="\u5DF2\u8BFB" value="${marker.read || ""}" style="width:70px">
    <input type="color" class="sad-settings__marker-color" data-sad-marker-color value="${colorToHex(marker.color)}" title="\u80F6\u56CA\u989C\u8272">
    <button type="button" class="b3-button b3-button--cancel sad-settings__marker-reset" data-sad-marker-reset title="\u6062\u590D\u9ED8\u8BA4\u989C\u8272\uFF08\u6309\u884C\u5E8F\u8F6E\u6362\uFF09" style="height:24px;padding:0 8px">\u21BA</button>
    <button type="button" class="b3-button b3-button--cancel" data-sad-marker-remove title="\u5220\u9664\u6B64\u6807\u8BB0" style="height:24px;padding:0 8px">\u2715</button>
  </div>`;
  const renderMarkerRows = () => {
    if (!markerRows) {
      return;
    }
    markerRows.innerHTML = markers.map((marker, index) => markerRowHtml(marker, index)).join("");
  };
  const collectMarkers = () => {
    if (!markerRows) {
      return markers;
    }
    const rows = Array.from(markerRows.querySelectorAll("[data-sad-marker-row]"));
    return rows.map((row, index) => ({
      name: sanitizeMarkerName(row.querySelector("[data-sad-marker-name]") && row.querySelector("[data-sad-marker-name]").value),
      unread: String((row.querySelector("[data-sad-marker-unread]") || {}).value || "").trim().slice(0, 12),
      read: String((row.querySelector("[data-sad-marker-read]") || {}).value || "").trim().slice(0, 12),
      color: hexToValue((row.querySelector("[data-sad-marker-color]") || {}).value)
    }));
  };
  if (markerRows) {
    renderMarkerRows();
    markerRows.addEventListener("click", (event) => {
      const reset = event.target && event.target.closest && event.target.closest("[data-sad-marker-reset]");
      if (reset) {
        const row2 = reset.closest("[data-sad-marker-row]");
        const rows = Array.from(markerRows.querySelectorAll("[data-sad-marker-row]"));
        const index = rows.indexOf(row2);
        if (row2 && index >= 0) {
          const colorInput = row2.querySelector("[data-sad-marker-color]");
          if (colorInput) {
            colorInput.value = PRESET_HEX[markerColors[index % markerColors.length]];
          }
        }
        return;
      }
      const remove = event.target && event.target.closest && event.target.closest("[data-sad-marker-remove]");
      if (!remove) {
        return;
      }
      const row = remove.closest("[data-sad-marker-row]");
      if (row) {
        row.remove();
      }
    });
    const addButton = dialog.element.querySelector("[data-sad-marker-add]");
    if (addButton) {
      addButton.addEventListener("click", () => {
        if (markerRows.querySelectorAll("[data-sad-marker-row]").length >= 5) {
          (0, import_siyuan5.showMessage)("\u6700\u591A 5 \u4E2A\u9605\u8BFB\u6807\u8BB0");
          return;
        }
        markers = collectMarkers();
        markers.push({ name: "", unread: "", read: "", color: markerColors[markers.length % markerColors.length] });
        renderMarkerRows();
      });
    }
  }
  const syncOutlineState = () => {
    const enabled = Boolean(outline && outline.checked);
    [outlineText, outlineFollow, outlineWidth].forEach((input) => {
      if (input) {
        input.disabled = !enabled;
      }
    });
    if (outlineGroup) {
      outlineGroup.classList.toggle("is-disabled", !enabled);
    }
  };
  if (outline) {
    outline.addEventListener("change", syncOutlineState);
    syncOutlineState();
  }
  save.addEventListener("click", async () => {
    const number = (selector, fallback) => {
      const input = dialog.element.querySelector(selector);
      return input ? clampInt(input.value, 0, 50, fallback) : fallback;
    };
    const count = dialog.element.querySelector("#sad-show-count");
    const updatedTime = dialog.element.querySelector("#sad-show-updated-time");
    const createdTime = dialog.element.querySelector("#sad-show-created-time");
    const references = dialog.element.querySelector("#sad-show-references");
    const tags = dialog.element.querySelector("#sad-show-tags");
    const outline2 = dialog.element.querySelector("#sad-show-outline");
    const moveConfirm = dialog.element.querySelector("#sad-confirm-move");
    const next = normalizeConfig({
      maxDepth: number("#sad-max-depth", config.maxDepth),
      defaultExpandedDepth: number("#sad-expanded-depth", config.defaultExpandedDepth),
      autoExpand: autoExpand ? autoExpand.checked : config.autoExpand,
      showChildCount: count ? count.checked : config.showChildCount,
      showUpdatedTime: updatedTime ? updatedTime.checked : config.showUpdatedTime,
      showCreatedTime: createdTime ? createdTime.checked : config.showCreatedTime,
      showReferencedDocs: references ? references.checked : config.showReferencedDocs,
      showDocumentTags: tags ? tags.checked : config.showDocumentTags,
      showOutlinePanel: outline2 ? outline2.checked : config.showOutlinePanel,
      showOutlineText: outlineText ? outlineText.checked : config.showOutlineText,
      outlineFollow: outlineFollow ? outlineFollow.checked : config.outlineFollow,
      outlineWidth: clampInt(
        outlineWidth ? outlineWidth.value : config.outlineWidth,
        200,
        340,
        config.outlineWidth
      ),
      readMarkers: collectMarkers(),
      confirmMove: moveConfirm ? moveConfirm.checked : config.confirmMove
    });
    try {
      await saveConfig(next);
      dialog.destroy();
    } catch (error) {
      console.error("[siyuan-auto-directory] \u4FDD\u5B58\u8BBE\u7F6E\u5931\u8D25", error);
      (0, import_siyuan5.showMessage)("\u4FDD\u5B58\u8BBE\u7F6E\u5931\u8D25\uFF1A" + error.message);
    }
  });
  return dialog;
}
var import_siyuan5;
var init_settings = __esm({
  "src/settings.js"() {
    import_siyuan5 = require("siyuan");
    init_config();
  }
});

// src/entry.js
var entry_exports = {};
__export(entry_exports, {
  default: () => entry_default
});
module.exports = __toCommonJS(entry_exports);

// src/plugin.js
var import_siyuan6 = require("siyuan");

// src/api.js
var import_siyuan = require("siyuan");
init_constants();

// src/sql.js
function normalizeHPath(value) {
  const path = String(value == null ? "" : value).replace(/\\/g, "/").replace(/\/+/g, "/");
  if (!path || path === "/") {
    return "/";
  }
  return "/" + path.replace(/^\/+|\/+$/g, "");
}
function normalizeDocPath(value) {
  const path = String(value == null ? "" : value).trim().replace(/\\/g, "/");
  if (!path) {
    return "";
  }
  return "/" + path.replace(/^\/+|\/+$/g, "");
}
function escapeSql(value) {
  return String(value == null ? "" : value).replace(/'/g, "''");
}
function escapeLike(value) {
  return String(value == null ? "" : value).replace(/[\\%_]/g, (match) => "\\" + match);
}
function buildTreeScope({ rootId, hpath, path }) {
  const clauses = [];
  if (rootId) {
    clauses.push(`id = '${escapeSql(rootId)}'`);
  }
  const scope = normalizeHPath(hpath);
  if (scope !== "/") {
    clauses.push(`hpath = '${escapeSql(scope)}'`);
    clauses.push(`hpath LIKE '${escapeSql(escapeLike(scope))}/%' ESCAPE '\\'`);
  }
  const docPath = normalizeDocPath(path);
  if (docPath) {
    clauses.push(`path = '${escapeSql(docPath)}'`);
    const directory = docPath.replace(/\.sy$/i, "");
    if (directory && directory !== "/") {
      clauses.push(`path LIKE '${escapeSql(escapeLike(directory))}/%' ESCAPE '\\'`);
    }
  }
  return clauses.length ? `AND (${Array.from(new Set(clauses)).join(" OR ")})` : "";
}
function isRowInScope(row, { rootId, hpath, path }) {
  if (!row || !row.id) {
    return false;
  }
  if (rootId && row.id === rootId) {
    return true;
  }
  const scope = normalizeHPath(hpath);
  if (scope !== "/") {
    const rowHPath = normalizeHPath(row.hpath);
    if (rowHPath === scope || rowHPath.startsWith(scope + "/")) {
      return true;
    }
  }
  const docPath = normalizeDocPath(path);
  if (docPath) {
    const rowPath = normalizeDocPath(row.path);
    const directory = docPath.replace(/\.sy$/i, "");
    if (rowPath === docPath || directory !== "/" && rowPath.startsWith(directory + "/")) {
      return true;
    }
  }
  return false;
}

// src/api.js
function responseData(response) {
  if (!response || response.code !== 0) {
    throw new Error(response && response.msg || "\u601D\u6E90 API \u8BF7\u6C42\u5931\u8D25");
  }
  return response.data;
}
async function readPost(path, payload) {
  return post(path, payload, true);
}
async function post(path, payload, silent = false) {
  const response = silent ? await (0, import_siyuan.fetchSyncPost)(path, payload || {}, void 0, false) : await (0, import_siyuan.fetchSyncPost)(path, payload || {});
  return responseData(response);
}
function escapeSql2(value) {
  return String(value == null ? "" : value).replace(/'/g, "''");
}
function getHPath(id) {
  return readPost("/api/filetree/getHPathByID", { id });
}
function getRefText(id) {
  return readPost("/api/block/getRefText", { id });
}
function renameDoc(notebook, path, title) {
  return readPost("/api/filetree/renameDoc", { notebook, path, title });
}
function getDocInfo(id) {
  return readPost("/api/block/getDocInfo", { id });
}
function getDocPath(id) {
  return readPost("/api/filetree/getPathByID", { id });
}
async function queryDocRows(ids) {
  const unique = Array.from(new Set((ids || []).filter(Boolean)));
  if (!unique.length) {
    return [];
  }
  const quoted = unique.map((id) => `'${escapeSql2(id)}'`).join(",");
  const rows = await readPost("/api/query/sql", {
    stmt: `SELECT id, hpath, path, content, created, updated FROM blocks WHERE type = 'd' AND id IN (${quoted})`
  });
  return Array.isArray(rows) ? rows : [];
}
async function queryTreeRows(notebook, hpath, path, rootId, includeAll = false) {
  const box = escapeSql2(notebook);
  const scope = includeAll ? "" : buildTreeScope({ rootId, hpath, path });
  const rows = await readPost("/api/query/sql", {
    stmt: `SELECT id, hpath, path, content, created, updated, sort FROM blocks WHERE type = 'd' AND box = '${box}' ${scope} ORDER BY hpath ASC`
  });
  if (!Array.isArray(rows)) {
    throw new Error("SQL \u8FD4\u56DE\u683C\u5F0F\u5F02\u5E38");
  }
  return rows;
}
async function queryWorkspaceDocRows() {
  const rows = await readPost("/api/query/sql", {
    stmt: `SELECT id, box, hpath, path, content, created, updated, sort FROM blocks WHERE type = 'd' ORDER BY box, hpath ASC LIMIT 20000`
  });
  if (!Array.isArray(rows)) {
    throw new Error("SQL \u8FD4\u56DE\u683C\u5F0F\u5F02\u5E38");
  }
  return rows;
}
async function readNotebookSortMap(notebook) {
  const box = String(notebook == null ? "" : notebook);
  if (!box) {
    return {};
  }
  try {
    const result = await (0, import_siyuan.fetchSyncPost)("/api/file/getFile", { path: `/data/${box}/.siyuan/sort.json` }, void 0, false);
    if (result && typeof result === "object" && !Array.isArray(result) && !("code" in result)) {
      return result;
    }
    if (result && typeof result.text === "function") {
      const raw = await result.text();
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u6587\u6863\u6811\u6392\u5E8F\u5931\u8D25", error);
  }
  return {};
}
async function listNotebooks() {
  const data = await readPost("/api/notebook/lsNotebooks", {});
  return data && Array.isArray(data.notebooks) ? data.notebooks : [];
}
async function queryReferenceRows(sourceIds) {
  const unique = Array.from(new Set((sourceIds || []).filter(Boolean)));
  if (!unique.length) {
    return [];
  }
  const rows = [];
  for (let index = 0; index < unique.length; index += 200) {
    const chunk = unique.slice(index, index + 200);
    const quoted = chunk.map((id) => `'${escapeSql2(id)}'`).join(",");
    const result = await readPost("/api/query/sql", {
      stmt: `SELECT
  r.root_id AS source_id,
  CASE
    WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
    ELSE r.def_block_id
  END AS target_id,
  COUNT(*) AS reference_count,
  MAX(COALESCE(b.content, r.content, '')) AS target_title,
  MAX(COALESCE(b.hpath, '')) AS target_hpath,
  MAX(COALESCE(b.path, r.def_block_path, '')) AS target_path
FROM refs r
LEFT JOIN blocks b ON b.id = CASE
  WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
  ELSE r.def_block_id
END
WHERE r.root_id IN (${quoted})
GROUP BY r.root_id, target_id
ORDER BY r.root_id, target_hpath, target_title
LIMIT 5000`
    });
    if (Array.isArray(result)) {
      rows.push(...result);
    }
  }
  return rows;
}
async function queryIncomingReferenceRows(targetIds) {
  const unique = Array.from(new Set((targetIds || []).filter(Boolean)));
  if (!unique.length) {
    return [];
  }
  const rows = [];
  for (let index = 0; index < unique.length; index += 200) {
    const chunk = unique.slice(index, index + 200);
    const quoted = chunk.map((id) => `'${escapeSql2(id)}'`).join(",");
    const result = await readPost("/api/query/sql", {
      stmt: `SELECT
  r.root_id AS source_id,
  CASE
    WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
    ELSE r.def_block_id
  END AS target_id,
  COUNT(*) AS reference_count,
  MAX(COALESCE(b.content, r.content, '')) AS source_title,
  MAX(COALESCE(b.hpath, '')) AS source_hpath,
  MAX(COALESCE(b.path, r.def_block_path, '')) AS source_path
FROM refs r
LEFT JOIN blocks b ON b.id = r.root_id
WHERE CASE
    WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
    ELSE r.def_block_id
  END IN (${quoted})
GROUP BY r.root_id, target_id
ORDER BY target_id, source_hpath, source_title
LIMIT 5000`
    });
    if (Array.isArray(result)) {
      rows.push(...result);
    }
  }
  return rows;
}
async function queryTagRows(ids) {
  const unique = Array.from(new Set((ids || []).filter(Boolean)));
  if (!unique.length) {
    return [];
  }
  const rows = [];
  for (let index = 0; index < unique.length; index += 200) {
    const chunk = unique.slice(index, index + 200);
    const quoted = chunk.map((id) => `'${escapeSql2(id)}'`).join(",");
    const result = await readPost("/api/query/sql", {
      stmt: `SELECT root_id, tag FROM blocks
WHERE root_id IN (${quoted}) AND tag IS NOT NULL AND tag <> ''
GROUP BY root_id, tag
ORDER BY root_id, MIN(id)
LIMIT 5000`
    });
    if (Array.isArray(result)) {
      rows.push(...result);
    }
  }
  return rows;
}
async function queryDocOutline(docId) {
  const id = String(docId == null ? "" : docId);
  if (!id) {
    return [];
  }
  const data = await readPost("/api/outline/getDocOutline", { id });
  if (Array.isArray(data)) {
    return data;
  }
  if (data && Array.isArray(data.blocks)) {
    return data.blocks;
  }
  return [];
}
async function queryHeadingRows(docId) {
  const id = escapeSql2(docId);
  if (!id) {
    return [];
  }
  const rows = await readPost("/api/query/sql", {
    stmt: `SELECT id, content, subtype, sort FROM blocks WHERE type = 'h' AND root_id = '${id}' ORDER BY sort ASC`
  });
  return Array.isArray(rows) ? rows : [];
}
async function listDocTree(notebook, path, silent = false) {
  const data = await post("/api/filetree/listDocTree", { notebook, path }, silent);
  return Array.isArray(data) ? data : data && Array.isArray(data.tree) ? data.tree : [];
}
function listDocTreeRange(notebook, parentID, offset = 0, limit = 500) {
  return readPost("/api/filetree/listDocTreeRange", { notebook, parentID, offset, limit });
}
async function findLegacyBlocks(docId) {
  const rows = await readPost("/api/query/sql", {
    stmt: `SELECT id FROM blocks WHERE root_id = '${escapeSql2(docId)}' AND markdown LIKE '%${LEGACY_MARKER}%'`
  });
  return Array.isArray(rows) ? rows.map((row) => row.id).filter(Boolean) : [];
}
function removeDocuments(paths) {
  return post("/api/filetree/removeDocs", { paths });
}
function setBlockAttrs(id, attrs) {
  return post("/api/attr/setBlockAttrs", { id, attrs });
}
async function queryReadMarkerRows(ids, attrNames) {
  const unique = Array.from(new Set((ids || []).filter(Boolean)));
  if (!unique.length || !attrNames.length) {
    return [];
  }
  const rows = [];
  for (let index = 0; index < unique.length; index += 200) {
    const chunk = unique.slice(index, index + 200);
    const quoted = chunk.map((id) => `'${escapeSql2(id)}'`).join(",");
    try {
      const result = await readPost("/api/query/sql", {
        stmt: `SELECT id, ial FROM blocks WHERE id IN (${quoted})`
      });
      if (Array.isArray(result)) {
        rows.push(...result);
      }
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u9605\u8BFB\u6807\u8BB0\u5931\u8D25", error);
    }
  }
  return rows;
}
function moveDocsByID(fromIDs, toID) {
  return post("/api/filetree/moveDocsByID", { fromIDs, toID });
}
function reorderDocs(sourceIDs, targetID, position) {
  return post("/api/filetree/reorderDocs", {
    sourceIDs,
    targetID,
    position,
    respectSort: true
  });
}
function deleteBlock(id) {
  return post("/api/block/deleteBlock", { id });
}

// src/plugin.js
init_constants();
init_config();

// src/dom.js
function text(value, fallback = "") {
  return value == null ? fallback : String(value);
}
function documentIdOf(protyle) {
  const block = protyle && protyle.block || {};
  return text(block.rootID || block.id || protyle && protyle.blockId);
}
function isCurrentDocument(protyle, documentId) {
  const currentId = documentIdOf(protyle);
  return !currentId || !documentId || currentId === text(documentId);
}
function contextsDiffer(previous, next) {
  const previousId = text(previous && previous.id);
  const nextId = text(next && next.id);
  return Boolean(previousId && nextId && previousId !== nextId);
}
function escapeHtml(value) {
  return text(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function hashString(value) {
  const source = text(value);
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
function editorElement(protyle) {
  return protyle && protyle.wysiwyg && protyle.wysiwyg.element || protyle && protyle.element && protyle.element.querySelector(".protyle-wysiwyg") || null;
}
function contentElement(protyle) {
  return protyle && protyle.contentElement || protyle && protyle.element && protyle.element.querySelector(".protyle-content") || null;
}
function isUsableProtyle(protyle) {
  if (!protyle || !protyle.element || !protyle.element.isConnected) {
    return false;
  }
  const options = protyle.options || {};
  if (options.backlinkData) {
    return false;
  }
  if (Array.isArray(options.action) && options.action.includes("cb-get-history")) {
    return false;
  }
  return Boolean(editorElement(protyle) && contentElement(protyle));
}
function cssEscape(value) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(text(value));
  }
  return text(value).replace(/["\\]/g, "\\$&");
}

// src/legacy.js
async function loadLegacyBlocks(docId) {
  try {
    return await findLegacyBlocks(docId);
  } catch (error) {
    console.warn("[siyuan-auto-directory] \u68C0\u67E5\u65E7\u7248\u76EE\u5F55\u5757\u5931\u8D25", error);
    return [];
  }
}
async function removeLegacyBlocks(ids) {
  const unique = Array.from(new Set((ids || []).filter(Boolean)));
  for (const id of unique) {
    await deleteBlock(id);
  }
  return unique.length;
}

// src/navigation.js
var NAVIGATION_LIMIT = 10;
function appendNavigationOrigin(stack, origin, targetId, limit = NAVIGATION_LIMIT) {
  const target = text(targetId);
  const originId = text(origin && origin.id);
  const entries = (Array.isArray(stack) ? stack : []).map((entry) => ({
    id: text(entry && entry.id),
    title: text(entry && entry.title)
  })).filter((entry) => entry.id && entry.id !== target);
  if (!target || !originId || originId === target) {
    return entries;
  }
  entries.push({
    id: originId,
    title: text(origin && origin.title) || originId
  });
  return entries.slice(-Math.max(1, limit));
}

// src/panel.js
var import_siyuan3 = require("siyuan");
init_constants();

// src/move-dialog.js
var import_siyuan2 = require("siyuan");
function showMoveConfirm(options, onConfirm) {
  const sourceTitle = options && options.sourceTitle ? options.sourceTitle : "\u6587\u6863";
  const targetTitle = options && options.targetTitle ? options.targetTitle : "\u76EE\u6807\u6587\u6863";
  const relation = options && options.relation ? options.relation : "";
  const dialog = new import_siyuan2.Dialog({
    title: "\u79FB\u52A8\u6587\u6863",
    content: `<div class="b3-dialog__content sad-move-confirm">
  <div class="sad-move-confirm__message">
    \u5C06\u300C${escapeHtml(sourceTitle)}\u300D\u79FB\u52A8\u5230\u300C${escapeHtml(targetTitle)}\u300D${escapeHtml(relation)}\u3002
  </div>
  <label class="sad-move-confirm__option">
    <span class="sad-move-confirm__option-text">
      <span class="sad-move-confirm__option-title">\u4E4B\u540E\u4E0D\u518D\u63D0\u793A</span>
      <span class="sad-move-confirm__option-hint">\u9700\u8981\u6062\u590D\u65F6\uFF0C\u53EF\u5728\u201C\u81EA\u52A8\u76EE\u5F55\u8BBE\u7F6E\u201D\u4E2D\u91CD\u65B0\u5F00\u542F\u201C\u79FB\u52A8\u524D\u786E\u8BA4\u201D\u3002</span>
    </span>
    <input id="sad-move-dont-ask" type="checkbox" class="b3-switch">
  </label>
</div>
<div class="b3-dialog__action">
  <button class="b3-button b3-button--cancel" data-sad-move-cancel>\u53D6\u6D88</button>
  <div class="fn__space"></div>
  <button class="b3-button b3-button--text" data-sad-move-confirm>\u79FB\u52A8</button>
</div>`,
    width: "460px",
    height: "auto"
  });
  const cancel = dialog.element.querySelector("[data-sad-move-cancel]");
  const confirm3 = dialog.element.querySelector("[data-sad-move-confirm]");
  const dontAsk = dialog.element.querySelector("#sad-move-dont-ask");
  if (cancel) {
    cancel.addEventListener("click", () => dialog.destroy());
  }
  if (confirm3) {
    confirm3.addEventListener("click", () => {
      confirm3.disabled = true;
      const skipNextTime = Boolean(dontAsk && dontAsk.checked);
      dialog.destroy();
      onConfirm({ dontAsk: skipNextTime });
    });
  }
  return dialog;
}

// src/renderer.js
init_constants();

// src/selection.js
function setSelected(selection, id, selected) {
  const key = text(id);
  if (!key) {
    return selection;
  }
  if (selected) {
    selection.add(key);
  } else {
    selection.delete(key);
  }
  return selection;
}
function pruneSelection(selection, tree) {
  const valid = /* @__PURE__ */ new Set();
  if (tree && tree.index) {
    tree.index.forEach((_node, id) => valid.add(id));
  }
  Array.from(selection).forEach((id) => {
    if (!valid.has(id) || id === (tree && tree.id)) {
      selection.delete(id);
    }
  });
  return selection;
}
function selectedNodes(tree, selection) {
  const nodes = [];
  if (!tree || !tree.index) {
    return nodes;
  }
  selection.forEach((id) => {
    const node = tree.index.get(id);
    if (node && node.id !== tree.id) {
      nodes.push(node);
    }
  });
  return nodes;
}
function allSelectableIds(tree) {
  const ids = [];
  if (!tree || !tree.index) {
    return ids;
  }
  tree.index.forEach((node) => {
    if (node.id !== tree.id) {
      ids.push(node.id);
    }
  });
  return ids;
}

// src/time.js
function pad2(value) {
  return String(value).padStart(2, "0");
}
function localDate(year, month, day, hour = 0, minute = 0, second = 0) {
  const date = new Date(year, month - 1, day, hour, minute, second);
  if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day || date.getHours() !== hour || date.getMinutes() !== minute) {
    return null;
  }
  return date;
}
function parseDateTime(value) {
  const raw = text(value).trim();
  if (!raw) {
    return null;
  }
  const compact = raw.match(/^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?$/);
  if (compact) {
    const date = localDate(
      Number(compact[1]),
      Number(compact[2]),
      Number(compact[3]),
      Number(compact[4] || 0),
      Number(compact[5] || 0),
      Number(compact[6] || 0)
    );
    if (date) {
      return date;
    }
  }
  const separated = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (separated) {
    const date = localDate(
      Number(separated[1]),
      Number(separated[2]),
      Number(separated[3]),
      Number(separated[4] || 0),
      Number(separated[5] || 0),
      Number(separated[6] || 0)
    );
    if (date) {
      return date;
    }
  }
  if (/^\d{10}$/.test(raw)) {
    return new Date(Number(raw) * 1e3);
  }
  if (/^\d{13}$/.test(raw)) {
    return new Date(Number(raw));
  }
  const timestamp = Date.parse(raw);
  return Number.isNaN(timestamp) ? null : new Date(timestamp);
}
function timestampValue(value) {
  const date = parseDateTime(value);
  return date ? date.getTime() : NaN;
}
function formatDateTime(value) {
  const date = parseDateTime(value);
  if (!date || Number.isNaN(date.getTime())) {
    return "";
  }
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

// src/tree.js
function normalizePath(value) {
  const path = text(value).replace(/\\/g, "/").replace(/\/+/g, "/");
  if (!path || path === "/") {
    return "/";
  }
  return "/" + path.replace(/^\/+|\/+$/g, "");
}
function parentPath(value) {
  const path = normalizePath(value);
  const index = path.lastIndexOf("/");
  return index <= 0 ? "/" : path.slice(0, index);
}
function countNodes(node) {
  let count = 0;
  (node.children || []).forEach((child) => {
    count += 1 + countNodes(child);
  });
  return count;
}
function createNode(row, overrides = {}) {
  return {
    id: text(row.id),
    title: text(row.content || row.name || row.title || "\u672A\u547D\u540D\u6587\u6863"),
    hpath: normalizePath(row.hpath || ""),
    path: text(row.path || ""),
    created: text(row.created || ""),
    updated: text(row.updated || ""),
    children: [],
    referenced: false,
    referenceSources: [],
    references: [],
    order: null,
    external: false,
    pinned: false,
    tags: [],
    readMarkers: {},
    ...overrides
  };
}
function buildTree(rows, rootId, rootHPath, rootPath = "", includeAll = false) {
  const nodes = /* @__PURE__ */ new Map();
  const scope = normalizePath(rootHPath);
  rows.forEach((row) => {
    if (!row || !row.id) {
      return;
    }
    if (!includeAll && !isRowInScope(row, { rootId, hpath: scope, path: rootPath })) {
      return;
    }
    nodes.set(row.id, createNode(row));
  });
  if (!nodes.has(rootId)) {
    nodes.set(rootId, createNode({
      id: rootId,
      content: "\u5F53\u524D\u6587\u6863",
      hpath: scope,
      path: rootPath
    }));
  }
  const root = nodes.get(rootId);
  const byPath = /* @__PURE__ */ new Map();
  nodes.forEach((node) => {
    if (node.hpath) {
      byPath.set(node.hpath, node);
    }
  });
  nodes.forEach((node) => {
    if (node.id === rootId) {
      return;
    }
    let parent = node.hpath ? byPath.get(parentPath(node.hpath)) : null;
    if (!parent || parent === node) {
      parent = root;
    }
    if (!parent.children.some((child) => child.id === node.id)) {
      parent.children.push(node);
    }
  });
  Object.defineProperty(root, "index", { value: nodes, enumerable: false });
  sortTree(root);
  return root;
}
var SORT_MODES = /* @__PURE__ */ new Set(["tree", "title", "created", "updated"]);
function normalizeSort(mode, direction) {
  return {
    mode: SORT_MODES.has(mode) ? mode : "tree",
    direction: direction === "desc" ? "desc" : "asc"
  };
}
function comparePinned(left, right) {
  const leftPinned = left.pinned === true;
  const rightPinned = right.pinned === true;
  if (leftPinned === rightPinned) {
    return 0;
  }
  return leftPinned ? -1 : 1;
}
function compareDefault(left, right) {
  if (Number.isFinite(left.order) && Number.isFinite(right.order)) {
    return left.order - right.order;
  }
  if (Number.isFinite(left.order) !== Number.isFinite(right.order)) {
    return Number.isFinite(left.order) ? -1 : 1;
  }
  const leftKey = left.external ? "~" + left.title : left.hpath || left.title;
  const rightKey = right.external ? "~" + right.title : right.hpath || right.title;
  return leftKey.localeCompare(rightKey, "zh", {
    numeric: true,
    sensitivity: "base"
  });
}
function compareTime(left, right, key, direction) {
  const leftTime = timestampValue(left[key]);
  const rightTime = timestampValue(right[key]);
  const leftValid = Number.isFinite(leftTime);
  const rightValid = Number.isFinite(rightTime);
  if (!leftValid && !rightValid) {
    return 0;
  }
  if (!leftValid) {
    return 1;
  }
  if (!rightValid) {
    return -1;
  }
  return direction === "desc" ? rightTime - leftTime : leftTime - rightTime;
}
function compareByMode(left, right, mode, direction) {
  if (mode === "title") {
    const result = left.title.localeCompare(right.title, "zh", {
      numeric: true,
      sensitivity: "base"
    });
    return direction === "desc" ? -result : result;
  }
  if (mode === "created") {
    return compareTime(left, right, "created", direction);
  }
  if (mode === "updated") {
    return compareTime(left, right, "updated", direction);
  }
  return 0;
}
function sortTree(node, options = {}) {
  const { mode, direction } = normalizeSort(options.mode, options.direction);
  node.children.sort((left, right) => {
    const pinned = comparePinned(left, right);
    if (pinned !== 0) {
      return pinned;
    }
    if (mode !== "tree") {
      const sorted = compareByMode(left, right, mode, direction);
      if (sorted !== 0) {
        return sorted;
      }
    }
    return compareDefault(left, right);
  });
  node.children.forEach((child) => sortTree(child, { mode, direction }));
}
function applySortMode(tree, mode = "tree", direction = "asc") {
  if (!tree) {
    return tree;
  }
  const normalized = normalizeSort(mode, direction);
  sortTree(tree, normalized);
  return tree;
}
function referenceSource(source) {
  if (!source || typeof source !== "object") {
    return null;
  }
  const id = text(source.id);
  const title = text(source.title || source.name);
  const path = text(source.path);
  const hpath = normalizePath(source.hpath || "");
  if (!id && !title && !path && hpath === "/") {
    return null;
  }
  return { id, title, path, hpath };
}
function markReferenced(tree, ids, source = null) {
  const normalized = referenceSource(source);
  ids.forEach((id) => {
    const node = tree.index.get(id);
    if (node) {
      node.referenced = true;
      if (normalized) {
        const sources = Array.isArray(node.referenceSources) ? node.referenceSources : [];
        if (!sources.some((item) => item.id && item.id === normalized.id)) {
          sources.push(normalized);
        }
        node.referenceSources = sources;
      }
    }
  });
}
function applyIncomingReferences(tree, rows, skipSourceId = "") {
  const skip = text(skipSourceId);
  (rows || []).forEach((row) => {
    const targetId = text(row && row.target_id);
    const sourceId = text(row && row.source_id);
    if (!targetId || !sourceId || sourceId === targetId || sourceId === skip) {
      return;
    }
    const node = tree.index.get(targetId);
    if (!node) {
      return;
    }
    const sources = Array.isArray(node.referenceSources) ? node.referenceSources : [];
    if (sources.some((item) => item.id === sourceId)) {
      node.referenceSources = sources;
      return;
    }
    sources.push({
      id: sourceId,
      title: text(row.source_title || row.content || "\u5F15\u7528\u6587\u6863"),
      hpath: normalizePath(row.source_hpath || ""),
      path: text(row.source_path || ""),
      external: !tree.index.has(sourceId)
    });
    node.referenceSources = sources;
    node.referenced = true;
  });
}
function addReference(tree, sourceId, info) {
  const sourceNode = findNode(tree, sourceId);
  const targetId = text(info && (info.id || info.targetId));
  if (!sourceNode || !targetId || targetId === sourceNode.id) {
    return null;
  }
  const targetNode = findNode(tree, targetId);
  const entry = {
    id: targetId,
    title: text(info && (info.title || info.content) || targetNode && targetNode.title || "\u5F15\u7528\u6587\u6863"),
    hpath: normalizePath(info && info.hpath || targetNode && targetNode.hpath || ""),
    path: text(info && info.path || targetNode && targetNode.path || ""),
    count: Math.max(1, Number(info && info.count) || 1),
    external: !targetNode,
    descendant: Boolean(targetNode) && isNodeUnder(tree, sourceId, targetId)
  };
  const existing = sourceNode.references.find((item) => item.id === targetId);
  if (existing) {
    existing.count += entry.count;
    existing.title = entry.title || existing.title;
    existing.hpath = entry.hpath || existing.hpath;
    existing.path = entry.path || existing.path;
    existing.external = entry.external;
    existing.descendant = entry.descendant;
  } else {
    sourceNode.references.push(entry);
  }
  sourceNode.references.sort((left, right) => {
    const leftKey = left.external ? "~" + left.title : left.hpath || left.title;
    const rightKey = right.external ? "~" + right.title : right.hpath || right.title;
    return leftKey.localeCompare(rightKey, "zh", { numeric: true, sensitivity: "base" });
  });
  if (targetNode && sourceNode.id !== tree.id) {
    markReferenced(tree, [targetId], {
      id: sourceNode.id,
      title: sourceNode.title,
      hpath: sourceNode.hpath,
      path: sourceNode.path
    });
  }
  return entry;
}
function collectParentKeys(tree, notebookId) {
  const keys = /* @__PURE__ */ new Set();
  tree.index.forEach((node) => {
    if (node.children && node.children.length) {
      keys.add(node.id === notebookId ? "" : node.id);
    }
  });
  return Array.from(keys);
}
function applyTreeOrder(tree, orderMap) {
  tree.index.forEach((node) => {
    const order = orderMap.get(node.id);
    if (Number.isFinite(order)) {
      node.order = order;
    }
  });
  sortTree(tree);
}
function applyPinnedNodes(tree, pinnedIds) {
  const pinned = pinnedIds instanceof Set ? pinnedIds : new Set(pinnedIds || []);
  tree.index.forEach((node) => {
    node.pinned = pinned.has(node.id);
  });
  sortTree(tree);
}
function parseDocumentTags(value) {
  const tags = [];
  text(value).split(/\s+/).forEach((token) => {
    const match = token.match(/^#+(.+?)#*$/);
    const tag = text(match && match[1]).trim();
    if (tag && !tags.includes(tag)) {
      tags.push(tag);
    }
  });
  return tags;
}
function parseReadMarkers(ial, names) {
  let parsed = null;
  if (ial && typeof ial === "object") {
    parsed = ial;
  } else {
    parsed = parseIal(ial);
  }
  if (!parsed || typeof parsed !== "object") {
    return {};
  }
  const result = {};
  (names || []).forEach((name) => {
    const value = parsed[`custom-${name}`];
    if (value === "1" || value === 1 || value === true || value === "true") {
      result[name] = true;
    } else if (value === "0" || value === 0 || value === false || value === "false") {
      result[name] = false;
    }
  });
  return result;
}
function parseIal(value) {
  const raw = text(value).trim();
  if (!raw) {
    return null;
  }
  if (raw.startsWith("{")) {
    try {
      const json = JSON.parse(raw);
      if (json && typeof json === "object") {
        return json;
      }
    } catch (error) {
    }
  }
  const body = raw.replace(/^:\{/, "").replace(/\}$/, "").trim();
  if (!body) {
    return null;
  }
  const parsed = {};
  const pair = /([a-zA-Z0-9_-]+)="((?:[^"\\]|\\.)*)"/g;
  let match;
  while ((match = pair.exec(body)) !== null) {
    parsed[match[1]] = match[2].replace(/\\(["\\])/g, "$1");
  }
  return parsed;
}
function applyReadMarkers(tree, rows, names) {
  if (!names.length) {
    return;
  }
  const byId = /* @__PURE__ */ new Map();
  (rows || []).forEach((row) => {
    if (row && row.id) {
      byId.set(row.id, row.ial);
    }
  });
  tree.index.forEach((node, id) => {
    node.readMarkers = parseReadMarkers(byId.get(id), names);
  });
}
function applyDocumentTags(tree, rows) {
  const tagsById = /* @__PURE__ */ new Map();
  (rows || []).forEach((row) => {
    const id = text(row && row.root_id);
    if (!id) {
      return;
    }
    const list = tagsById.get(id) || [];
    parseDocumentTags(row.tag).forEach((tag) => {
      if (!list.includes(tag)) {
        list.push(tag);
      }
    });
    tagsById.set(id, list);
  });
  tree.index.forEach((node, id) => {
    node.tags = tagsById.get(id) || [];
  });
}
function findNode(tree, id) {
  return tree && tree.index ? tree.index.get(text(id)) : null;
}
function isNodeUnder(tree, ancestorId, nodeId) {
  const ancestor = findNode(tree, ancestorId);
  if (!ancestor) {
    return false;
  }
  let found = false;
  const visit = (node) => {
    if (found || node.id === nodeId) {
      found = found || node.id === nodeId;
      return;
    }
    (node.children || []).forEach(visit);
  };
  visit(ancestor);
  return found;
}
function canMoveNode(tree, sourceId, targetId) {
  const source = findNode(tree, sourceId);
  const target = findNode(tree, targetId);
  if (!source || !target || source === target) {
    return false;
  }
  if (source.external || target.external) {
    return false;
  }
  return !isNodeUnder(tree, source.id, target.id);
}
function collectReferencedIds(editor) {
  const ids = /* @__PURE__ */ new Set();
  if (!editor || typeof editor.querySelectorAll !== "function") {
    return [];
  }
  editor.querySelectorAll('span[data-type~="block-ref"]').forEach((span) => {
    const subtype = span.getAttribute("data-subtype");
    const id = span.getAttribute("data-id");
    if (id && (subtype === "d" || subtype === "doc")) {
      ids.add(id);
    }
  });
  return Array.from(ids);
}
function collectReferencedIdsFromProtyle(protyle) {
  const ids = /* @__PURE__ */ new Set();
  const roots = [
    protyle && protyle.wysiwyg && protyle.wysiwyg.element,
    protyle && protyle.element
  ].filter(Boolean);
  roots.forEach((root) => {
    collectReferencedIds(root).forEach((id) => ids.add(id));
  });
  return Array.from(ids);
}
function signature(tree, context, config) {
  const parts = [];
  const visit = (node) => {
    parts.push([
      node.id,
      node.title,
      node.created,
      node.updated,
      node.children.length,
      node.referenced ? 1 : 0,
      node.external ? 1 : 0,
      node.pinned ? 1 : 0,
      (node.tags || []).join("~"),
      Object.entries(node.readMarkers || {}).map(([key, value]) => value === true ? key : value === false ? `!${key}` : "").filter(Boolean).join("~"),
      (node.referenceSources || []).map((source) => [
        source.id,
        source.title,
        source.path,
        source.hpath
      ].join("~")).join(","),
      (node.references || []).map((reference) => [
        reference.id,
        reference.title,
        reference.path,
        reference.hpath,
        reference.count
      ].join("~")).join(",")
    ].join(":"));
    node.children.forEach(visit);
  };
  visit(tree);
  return hashString([
    context.id,
    config.maxDepth,
    config.defaultExpandedDepth,
    config.autoExpand,
    config.showChildCount,
    config.showReferencedDocs,
    config.showDocumentTags,
    config.showCreatedTime,
    config.showUpdatedTime,
    (config.readMarkers || []).map((marker) => [marker.name, marker.unread, marker.read, marker.color].join("~")).join(","),
    parts.join("|")
  ].join("::"));
}
function hasDirectoryContent(tree) {
  return Boolean(tree && tree.children.length);
}

// src/renderer.js
var INLINE_REFERENCE_LIMIT = 2;
var SORT_OPTIONS = [
  { value: "tree", label: "\u6587\u6863\u6811\u987A\u5E8F" },
  { value: "updated:desc", label: "\u6700\u65B0\u4FEE\u6539" },
  { value: "updated:asc", label: "\u6700\u65E9\u4FEE\u6539" },
  { value: "created:desc", label: "\u6700\u65B0\u521B\u5EFA" },
  { value: "created:asc", label: "\u6700\u65E9\u521B\u5EFA" },
  { value: "title:asc", label: "\u540D\u79F0 A\u2192Z" },
  { value: "title:desc", label: "\u540D\u79F0 Z\u2192A" }
];
function sortSelectValue(state) {
  const mode = state && typeof state.sortMode === "string" ? state.sortMode : "tree";
  if (mode === "tree") {
    return "tree";
  }
  const direction = state && state.sortDirection === "desc" ? "desc" : "asc";
  return `${mode}:${direction}`;
}
function renderSortSelect(state) {
  const value = sortSelectValue(state);
  return `<select class="siyuan-auto-directory__sort" data-sad-sort title="\u6392\u5E8F\u65B9\u5F0F\uFF08\u4EC5\u5F71\u54CD\u5F53\u524D\u76EE\u5F55\u663E\u793A\uFF09" aria-label="\u76EE\u5F55\u6392\u5E8F\u65B9\u5F0F">${SORT_OPTIONS.map((option) => `<option value="${option.value}"${option.value === value ? " selected" : ""}>${option.label}</option>`).join("")}</select>`;
}
function childLimit(node, depth, config) {
  if (config.maxDepth > 0 && depth + 1 >= config.maxDepth) {
    return [];
  }
  return node.children || [];
}
function referencedCount(tree) {
  let count = 0;
  const visit = (node) => {
    (node.references || []).forEach((reference) => {
      if (reference.descendant !== true) {
        count += 1;
      }
    });
    (node.children || []).forEach(visit);
  };
  visit(tree);
  return count;
}
function renderMore(parentId, remaining) {
  return `<button class="siyuan-auto-directory__more" type="button" data-sad-more="${escapeHtml(parentId)}">\u52A0\u8F7D\u66F4\u591A\uFF08\u5269\u4F59 ${remaining} \u7BC7\uFF09</button>`;
}
function referenceOrigin(node) {
  if (node.hpath && node.hpath !== "/") {
    return node.hpath;
  }
  return node.path || "\u672A\u77E5\u8DEF\u5F84";
}
function referenceKey(kind, nodeId) {
  return `${kind}:${nodeId}`;
}
function renderTags(tags, config, variant = "inline") {
  if (config.showDocumentTags === false || !tags.length) {
    return "";
  }
  const visible = variant === "detail" ? tags : tags.slice(0, 3);
  const hidden = tags.length - visible.length;
  const title = tags.map((tag) => `#${tag}`).join(" ");
  const classes = `siyuan-auto-directory__tags${variant === "detail" ? " siyuan-auto-directory__tags--detail" : ""}`;
  return `<span class="${classes}" title="\u6807\u7B7E\uFF1A${escapeHtml(title)}">${visible.map((tag) => `<span class="siyuan-auto-directory__tag">#${escapeHtml(tag)}</span>`).join("")}${hidden > 0 ? `<span class="siyuan-auto-directory__tag siyuan-auto-directory__tag--more" title="\u8FD8\u6709 ${hidden} \u4E2A\u6807\u7B7E">+${hidden}</span>` : ""}</span>`;
}
var PIN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z"/></svg>';
function markerColorStyle(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color || "") ? ` style="--sad-marker-color:${escapeHtml(color)}"` : "";
}
function markerColorClass(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color || "") ? "is-custom" : `is-${escapeHtml(color)}`;
}
function renderReadBadges(node, markers) {
  if (!markers.length) {
    return "";
  }
  return markers.map((marker) => {
    const state = node.readMarkers ? node.readMarkers[marker.name] : void 0;
    const on = state === true;
    const isUnread = state === false && Boolean(marker.unread);
    const ghost = !on && !isUnread;
    const role = on ? "read" : isUnread ? "unread" : "none";
    const label = on ? marker.read : isUnread ? marker.unread : marker.unread || marker.read;
    const title = on ? `\u53D6\u6D88\u300C${marker.read}\u300D` : isUnread ? `\u6807\u4E3A\u300C${marker.read}\u300D` : marker.unread ? `\u6807\u8BB0\u4E3A\u300C${marker.unread}\u300D` : `\u6807\u8BB0\u4E3A\u300C${marker.read}\u300D`;
    const style = markerColorStyle(marker.color);
    return `<button class="sad-read-badge ${markerColorClass(marker.color)}${on ? " is-on" : ""}${isUnread ? " is-unread" : ""}${ghost ? " is-ghost" : ""}"${style} type="button" data-sad-read="${escapeHtml(marker.name)}" data-sad-read-id="${escapeHtml(node.id)}" data-marker-role="${role}" aria-pressed="${on ? "true" : "false"}" title="${title}" aria-label="${label}\uFF1A${escapeHtml(node.title)}">${escapeHtml(label)}</button>`;
  }).join("");
}
function markerCounts(tree, markers) {
  const counts = {};
  markers.forEach((marker) => {
    counts[marker.name] = { unread: 0, read: 0 };
  });
  tree.index.forEach((node) => {
    markers.forEach((marker) => {
      const state = node.readMarkers ? node.readMarkers[marker.name] : void 0;
      if (state === true) {
        counts[marker.name].read += 1;
      } else if (state === false && marker.unread) {
        counts[marker.name].unread += 1;
      } else if (state === void 0 && !node.external && node.id !== tree.id) {
      }
    });
  });
  return counts;
}
function nodeMatchesReadFilter(node, filter) {
  if (!filter || filter === "all") {
    return true;
  }
  const separator = filter.indexOf(":");
  if (separator < 0) {
    return true;
  }
  const kind = filter.slice(0, separator);
  const name = filter.slice(separator + 1);
  const state = node.readMarkers ? node.readMarkers[name] : void 0;
  return kind === "read" ? state === true : state === false;
}
function subtreeMatches(node, filter) {
  if (nodeMatchesReadFilter(node, filter)) {
    return true;
  }
  return (node.children || []).some((child) => subtreeMatches(child, filter));
}
function filterNodes(nodes, filter) {
  if (!filter || filter === "all") {
    return nodes;
  }
  return nodes.filter((node) => subtreeMatches(node, filter));
}
function renderReadFilter(tree, state, markers) {
  if (!markers.length) {
    return "";
  }
  const counts = markerCounts(tree, markers);
  const current = state.readFilter || "all";
  const button = (value, label, count, extraClass = "", style = "") => `<button class="sad-read-filter__option${current === value ? " is-active" : ""}${extraClass}"${style} type="button" data-sad-read-filter="${escapeHtml(value)}">${escapeHtml(label)}${count > 0 ? ` <span class="sad-read-filter__count">${count}</span>` : ""}</button>`;
  const options = [button("all", "\u5168\u90E8", 0)];
  markers.forEach((marker) => {
    const item = counts[marker.name];
    const colorClass = ` ${markerColorClass(marker.color)}`;
    const colorStyle = markerColorStyle(marker.color);
    if (!marker.unread) {
      options.push(button(`read:${marker.name}`, marker.read, item.read, colorClass, colorStyle));
      return;
    }
    options.push(button(`unread:${marker.name}`, marker.unread, item.unread, colorClass, colorStyle));
    options.push(button(`read:${marker.name}`, marker.read, item.read));
  });
  return `<span class="sad-read-filter" role="group" aria-label="\u9605\u8BFB\u6807\u8BB0\u7B5B\u9009">${options.join("")}</span>`;
}
function renderReferenceLine(state, key, label, references) {
  if (!references.length) {
    return "";
  }
  const expanded = Boolean(state.referenceExpanded && state.referenceExpanded.has(key));
  const visible = expanded ? references : references.slice(0, INLINE_REFERENCE_LIMIT);
  const hidden = references.length - visible.length;
  const toggle = hidden > 0 ? `<button class="siyuan-auto-directory__ref-more" type="button" data-sad-more-refs="${escapeHtml(key)}">+${hidden}</button>` : expanded && references.length > INLINE_REFERENCE_LIMIT ? `<button class="siyuan-auto-directory__ref-more" type="button" data-sad-more-refs="${escapeHtml(key)}">\u6536\u8D77</button>` : "";
  return `<span class="siyuan-auto-directory__inline-refs">
      <span class="siyuan-auto-directory__ref-label">${escapeHtml(label)}</span>
      ${visible.map((reference) => `<button class="siyuan-auto-directory__ref-link${reference.external ? " is-external" : ""}" type="button" data-sad-open="${escapeHtml(reference.id)}" title="\u6253\u5F00\u5F15\u7528\u6587\u6863\uFF1A${escapeHtml(reference.title || referenceOrigin(reference))}\uFF08${escapeHtml(referenceOrigin(reference))}\uFF09">${escapeHtml(referenceOrigin(reference))}</button>`).join("")}
      ${toggle}
    </span>`;
}
function renderInlineReferences(references, sourceId, state, label = "\u5F15\u7528\u4E86", kind = "out") {
  if (!references.length) {
    return "";
  }
  return renderReferenceLine(state, referenceKey(kind, sourceId), label, references);
}
function renderNavigation(tree, state) {
  const trail = state.navigation && Array.isArray(state.navigation.trail) ? state.navigation.trail : [];
  if (!trail.length) {
    return "";
  }
  const back = trail[trail.length - 1];
  const currentTitle = text(tree && tree.title) || "\u5F53\u524D\u6587\u6863";
  const items = trail.map((entry) => {
    const title = text(entry && entry.title) || "\u4E0A\u7EA7\u76EE\u5F55";
    const id = text(entry && entry.id);
    return `<button class="siyuan-auto-directory__nav-link" type="button" data-sad-navigate-to="${escapeHtml(id)}" title="\u8FD4\u56DE\u76EE\u5F55\uFF1A${escapeHtml(title)}">${escapeHtml(title)}</button><span class="siyuan-auto-directory__nav-separator" aria-hidden="true">\u203A</span>`;
  }).join("");
  return `<nav class="siyuan-auto-directory__navigation" aria-label="\u76EE\u5F55\u5BFC\u822A">
  <button class="siyuan-auto-directory__nav-back" type="button" data-sad-navigate-to="${escapeHtml(back.id)}" title="\u8FD4\u56DE\u4E0A\u7EA7\u76EE\u5F55\uFF1A${escapeHtml(back.title || "\u4E0A\u7EA7\u76EE\u5F55")}">
    <span aria-hidden="true">\u2190</span><span>\u8FD4\u56DE\u4E0A\u7EA7</span>
  </button>
  <span class="siyuan-auto-directory__nav-divider" aria-hidden="true"></span>
  <span class="siyuan-auto-directory__nav-trail">
    ${items}<span class="siyuan-auto-directory__nav-current" aria-current="page">${escapeHtml(currentTitle)}</span>
  </span>
</nav>`;
}
function renderRows(nodes, depth, state, config, parentId) {
  if (!nodes.length) {
    return "";
  }
  const filtered = filterNodes(nodes, state.readFilter);
  if (!filtered.length) {
    return depth === 0 ? `<div class="siyuan-auto-directory__empty-filter">\u5F53\u524D\u7B5B\u9009\u4E0B\u6CA1\u6709\u6587\u6863</div>` : "";
  }
  const pageSize = state.page.get(parentId) || PAGE_SIZE;
  const visible = filtered.slice(0, pageSize);
  const html = visible.map((node) => renderNode(node, depth, state, config)).join("");
  if (filtered.length <= pageSize) {
    return html;
  }
  return html + renderMore(parentId, filtered.length - pageSize);
}
function renderNode(node, depth, state, config) {
  const children = childLimit(node, depth, config);
  const showReferencedDocs = config.showReferencedDocs !== false;
  const references = showReferencedDocs ? node.references || [] : [];
  const hasChildren = children.length > 0;
  const expanded = hasChildren && state.expanded.has(node.id);
  const selected = state.selection.has(node.id);
  const pinned = node.pinned === true;
  const tagList = Array.isArray(node.tags) ? node.tags : [];
  const inlineTags = tagList.length === 1 ? renderTags(tagList, config) : "";
  const detailTags = tagList.length > 1 ? renderTags(tagList, config, "detail") : "";
  const pinButton = node.external ? "" : `<button class="siyuan-auto-directory__pin${pinned ? " is-active" : ""}" type="button" data-sad-pin="${escapeHtml(node.id)}" aria-pressed="${pinned}" title="${pinned ? "\u53D6\u6D88\u7F6E\u9876" : "\u5728\u5F53\u524D\u5C42\u7EA7\u7F6E\u9876"}" aria-label="${pinned ? "\u53D6\u6D88\u7F6E\u9876" : "\u5728\u5F53\u524D\u5C42\u7EA7\u7F6E\u9876"}\uFF1A${escapeHtml(node.title)}">${PIN_ICON}</button>`;
  const count = config.showChildCount && hasChildren ? `<span class="siyuan-auto-directory__count" title="\u76F4\u63A5\u5B50\u6587\u6863\u6570">${children.length}</span>` : "";
  const visibleReferences = references.filter((reference) => reference.descendant !== true);
  const inlineReferences = visibleReferences.length ? renderInlineReferences(visibleReferences, node.id, state) : "";
  const incomingSources = showReferencedDocs && Array.isArray(node.referenceSources) ? node.referenceSources.filter((item) => item && item.id) : [];
  const incomingReferences = incomingSources.length ? renderInlineReferences(incomingSources, node.id, state, "\u88AB\u5F15\u7528\u4E86", "in") : "";
  const createdTime = formatDateTime(node.created);
  const updatedTime = formatDateTime(node.updated);
  const createdText = createdTime ? `\u521B\u5EFA ${createdTime}` : "";
  const updatedText = updatedTime ? `\u4FEE\u6539 ${updatedTime}` : "";
  const timeDetail = [createdText, updatedText].filter(Boolean).join(" \xB7 ");
  const showCreatedTime = config.showCreatedTime === true && createdText;
  const showUpdatedTime = config.showUpdatedTime !== false && updatedText;
  const openTitle = `\u6253\u5F00\uFF1A${node.title}${timeDetail ? `
${timeDetail}` : ""}`;
  const draggable = !node.external;
  const autoSorted = state.sortMode && state.sortMode !== "tree";
  const dragHint = autoSorted ? "\u62D6\u5230\u884C\u4E2D\u95F4\u6210\u4E3A\u5B50\u6587\u6863\uFF1B\u81EA\u52A8\u6392\u5E8F\u4E0B\u6682\u505C\u540C\u7EA7\u62D6\u62FD" : "\u62D6\u5230\u884C\u4E0A/\u4E0B\u7F18\u540C\u7EA7\u6392\u5E8F\uFF0C\u62D6\u5230\u884C\u4E2D\u95F4\u6210\u4E3A\u5B50\u6587\u6863";
  const branch = expanded ? `<div class="siyuan-auto-directory__branch" data-sad-branch="${escapeHtml(node.id)}">${renderRows(children, depth + 1, state, config, node.id)}</div>` : "";
  const toggle = hasChildren ? `<button class="siyuan-auto-directory__toggle" type="button" data-sad-toggle="${escapeHtml(node.id)}" aria-expanded="${expanded}" aria-label="${expanded ? "\u6536\u8D77" : "\u5C55\u5F00"}\uFF1A${escapeHtml(node.title)}">
      <svg aria-hidden="true"><use xlink:href="#iconRight"></use></svg>
    </button>` : `<span class="siyuan-auto-directory__toggle" aria-hidden="true"></span>`;
  const markers = Array.isArray(state.readMarkers) ? state.readMarkers : [];
  const readBadges = markers.length && !node.external ? renderReadBadges(node, markers) : "";
  const firstMarker = markers[0];
  const readDone = Boolean(firstMarker && firstMarker.unread && node.readMarkers && node.readMarkers[firstMarker.name] === true);
  return `<div class="siyuan-auto-directory__node" data-sad-node="${escapeHtml(node.id)}" data-sad-depth="${depth}">
  <div class="siyuan-auto-directory__row${selected ? " is-selected" : ""}${node.external ? " is-external" : ""}${pinned ? " is-pinned" : ""}${readDone ? " is-read" : ""}" data-sad-row="${escapeHtml(node.id)}" draggable="${draggable}" data-sad-draggable="${draggable}"${draggable ? ` title="${escapeHtml(dragHint)}"` : ""}>
    <label class="siyuan-auto-directory__check" title="\u9009\u62E9\uFF1A${escapeHtml(node.title)}">
      <input type="checkbox" data-sad-select="${escapeHtml(node.id)}" ${selected ? "checked" : ""} aria-label="\u9009\u62E9\uFF1A${escapeHtml(node.title)}">
    </label>
    ${toggle}
    <div class="siyuan-auto-directory__row-main">
      <div class="siyuan-auto-directory__row-main-title">
        <button class="siyuan-auto-directory__name" type="button" data-sad-open="${escapeHtml(node.id)}" title="${escapeHtml(openTitle)}">${escapeHtml(node.title)}</button>
        ${pinButton}
      </div>
      ${detailTags}
      ${showCreatedTime ? `<span class="siyuan-auto-directory__meta" title="${escapeHtml(timeDetail)}">${escapeHtml(createdText)}</span>` : ""}
      ${inlineReferences}
      ${incomingReferences}
    </div>
    ${inlineTags}
    <span class="siyuan-auto-directory__markers">${readBadges}</span>
    ${showUpdatedTime ? `<span class="siyuan-auto-directory__time" title="\u6700\u540E\u4FEE\u6539\u65F6\u95F4\uFF1A${escapeHtml(updatedTime)}">${escapeHtml(updatedText)}</span>` : ""}
    ${count}
    <button class="siyuan-auto-directory__delete" type="button" data-sad-delete="${escapeHtml(node.id)}" title="\u5220\u9664\uFF1A${escapeHtml(node.title)}">\u5220\u9664</button>
    <button class="siyuan-auto-directory__open" type="button" data-sad-open="${escapeHtml(node.id)}" title="\u6253\u5F00\uFF1A${escapeHtml(node.title)}" aria-label="\u6253\u5F00\uFF1A${escapeHtml(node.title)}">\u2192</button>
  </div>
  ${branch}
</div>`;
}
function renderPanelHtml(tree, state, config, legacyIds = []) {
  const total = countNodes(tree);
  const selected = state.selection ? state.selection.size : 0;
  const showRefs = config.showReferencedDocs !== false;
  const selectable = allSelectableIds(tree);
  const allChecked = selectable.length > 0 && selectable.every((id) => state.selection.has(id));
  const refs = showRefs ? referencedCount(tree) : 0;
  const scope = config.maxDepth > 0 ? ` \xB7 \u6700\u591A ${config.maxDepth} \u5C42` : "";
  const refText = refs ? ` \xB7 \u5F15\u7528 ${refs} \u7BC7` : "";
  const sourceText = showRefs ? "\u771F\u5B9E\u5B50\u6587\u6863\u5C42\u7EA7 + \u9010\u7BC7\u5F15\u7528" : "\u771F\u5B9E\u5B50\u6587\u6863\u5C42\u7EA7";
  const childNodes = tree.children.filter((node) => !node.external);
  const readMarkers = Array.isArray(config.readMarkers) ? config.readMarkers : [];
  const readFilter = renderReadFilter(tree, state, readMarkers);
  const legacy = legacyIds.length ? `<div class="siyuan-auto-directory__legacy">
  <span>\u68C0\u6D4B\u5230\u65E7\u7248\u76EE\u5F55\u5757 ${legacyIds.length} \u4E2A\u3002\u5F53\u524D\u6811\u5DF2\u6309\u771F\u5B9E\u6587\u6863\u91CD\u65B0\u5408\u5E76\uFF0C\u65E7\u5757\u53EF\u6E05\u7406\u4EE5\u907F\u514D\u91CD\u590D\u3002</span>
  <button type="button" data-sad-action="remove-legacy">\u5220\u9664\u65E7\u5757</button>
</div>` : "";
  const deleteLabel = selected ? `\u5220\u9664\u9009\u4E2D (${selected})` : "\u5220\u9664\u9009\u4E2D";
  const sortHint = state.sortMode && state.sortMode !== "tree" ? "\u5F53\u524D\u4E3A\u4E34\u65F6\u6392\u5E8F\uFF0C\u5207\u56DE\u201C\u6587\u6863\u6811\u987A\u5E8F\u201D\u5373\u53EF\u6062\u590D" : "\u70B9\u51FB\u56FE\u9489\u7F6E\u9876 \xB7 \u62D6\u5230\u884C\u4E0A/\u4E0B\u7F18\u540C\u7EA7\u6392\u5E8F\uFF0C\u62D6\u5230\u884C\u4E2D\u95F4\u6210\u4E3A\u5B50\u6587\u6863";
  return `<div class="siyuan-auto-directory__header">
  <label class="siyuan-auto-directory__select-all" title="\u5168\u9009\u5F53\u524D\u76EE\u5F55">
    <input type="checkbox" data-sad-select-all ${allChecked ? "checked" : ""} ${selectable.length ? "" : "disabled"} aria-label="\u5168\u9009\u5F53\u524D\u76EE\u5F55">
    <span>\u5168\u9009</span>
  </label>
  <span class="siyuan-auto-directory__title">
    <svg class="siyuan-auto-directory__icon" aria-hidden="true"><use xlink:href="#iconList"></use></svg>
    \u76EE\u5F55
  </span>
  <span class="siyuan-auto-directory__status">\u5171 ${total} \u7BC7${refText}${scope}</span>
  ${readFilter}
  ${renderSortSelect(state)}
  <span class="siyuan-auto-directory__actions">
    <button class="siyuan-auto-directory__delete-selected" type="button" data-sad-action="delete-selected" ${selected ? "" : "disabled"}>${deleteLabel}</button>
    <button class="siyuan-auto-directory__action" type="button" data-sad-action="refresh" title="\u5237\u65B0\u76EE\u5F55" aria-label="\u5237\u65B0\u76EE\u5F55">
      <svg aria-hidden="true"><use xlink:href="#iconRefresh"></use></svg>
    </button>
    <button class="siyuan-auto-directory__action" type="button" data-sad-action="settings" title="\u76EE\u5F55\u8BBE\u7F6E" aria-label="\u76EE\u5F55\u8BBE\u7F6E">
      <svg aria-hidden="true"><use xlink:href="#iconSettings"></use></svg>
    </button>
  </span>
</div>
${renderNavigation(tree, state)}
${legacy}
<div class="siyuan-auto-directory__tree">${renderRows(childNodes, 0, state, config, "__root__")}</div>
<div class="siyuan-auto-directory__footer">\u6765\u6E90\uFF1A${sourceText} \xB7 \u4E0D\u5199\u5165\u6B63\u6587 \xB7 ${sortHint}</div>`;
}
function markSelectionOnElement(element, selection, allIds = []) {
  if (!element) {
    return;
  }
  element.querySelectorAll("[data-sad-select]").forEach((input) => {
    const checked = selection.has(input.getAttribute("data-sad-select"));
    input.checked = checked;
    const row = input.closest(".siyuan-auto-directory__row");
    if (row) {
      row.classList.toggle("is-selected", checked);
    }
  });
  const button = element.querySelector('[data-sad-action="delete-selected"]');
  if (button) {
    button.disabled = selection.size === 0;
    button.textContent = selection.size ? `\u5220\u9664\u9009\u4E2D (${selection.size})` : "\u5220\u9664\u9009\u4E2D";
  }
  const selectAll = element.querySelector("[data-sad-select-all]");
  if (selectAll) {
    const allChecked = allIds.length > 0 && allIds.every((id) => selection.has(id));
    const someChecked = !allChecked && allIds.some((id) => selection.has(id));
    selectAll.checked = allChecked;
    selectAll.indeterminate = someChecked;
    selectAll.setAttribute("data-sad-indeterminate", someChecked ? "true" : "false");
    selectAll.disabled = allIds.length === 0;
  }
}

// src/panel.js
function panelElement(protyle) {
  const content = contentElement(protyle);
  const editor = editorElement(protyle);
  if (!content) {
    return { content, editor, element: null };
  }
  let element = content.querySelector(`:scope > [${PANEL_ATTR}="true"]`);
  if (!element) {
    element = document.createElement("div");
    element.className = "siyuan-auto-directory";
    element.setAttribute(PANEL_ATTR, "true");
    content.insertBefore(element, editor || content.firstChild);
  }
  return { content, editor, element };
}
var DirectoryPanel = class {
  constructor(plugin, protyle, context, tree, config, legacyIds = []) {
    this.plugin = plugin;
    this.protyle = protyle;
    this.context = context;
    this.tree = tree;
    this.navigation = this.plugin.navigationFor(context.id);
    this.config = config;
    this.legacyIds = new Set(legacyIds);
    this.expanded = /* @__PURE__ */ new Set();
    this.referenceExpanded = /* @__PURE__ */ new Set();
    this.page = /* @__PURE__ */ new Map();
    this.selection = /* @__PURE__ */ new Set();
    this.hiddenLegacyElements = /* @__PURE__ */ new Set();
    this.seeded = false;
    this.signature = "";
    this.sortMode = "tree";
    this.sortDirection = "asc";
    this.readFilter = "all";
    this.destroyed = false;
    this.observer = null;
    this.observerContent = null;
    this.restoreTimer = null;
    this.dragSourceId = "";
    this.dropTargetId = "";
    this.dropPosition = "";
    this.onClick = this.onClick.bind(this);
    this.onChange = this.onChange.bind(this);
    this.onDragStart = this.onDragStart.bind(this);
    this.onDragOver = this.onDragOver.bind(this);
    this.onDragLeave = this.onDragLeave.bind(this);
    this.onDrop = this.onDrop.bind(this);
    this.onDragEnd = this.onDragEnd.bind(this);
    this.onMutations = this.onMutations.bind(this);
    const placement = panelElement(protyle);
    this.element = placement.element;
    if (!this.element) {
      throw new Error("\u627E\u4E0D\u5230\u601D\u6E90\u7F16\u8F91\u5668\u5BB9\u5668");
    }
    this.element.setAttribute("data-sad-root", context.id);
    this.element.addEventListener("click", this.onClick);
    this.element.addEventListener("change", this.onChange);
    this.element.addEventListener("dragstart", this.onDragStart);
    this.element.addEventListener("dragover", this.onDragOver);
    this.element.addEventListener("dragleave", this.onDragLeave);
    this.element.addEventListener("drop", this.onDrop);
    this.element.addEventListener("dragend", this.onDragEnd);
    this.seedExpanded();
    this.render();
    this.observePlacement();
  }
  seedExpanded() {
    if (this.seeded || this.config.autoExpand === false) {
      return;
    }
    const limit = this.config.defaultExpandedDepth;
    const walk = (node, depth) => {
      (node.children || []).forEach((child) => {
        if (depth < limit && child.children && child.children.length && this.expanded.size < AUTO_EXPAND_LIMIT) {
          this.expanded.add(child.id);
        }
        walk(child, depth + 1);
      });
    };
    walk(this.tree, 0);
    this.seeded = true;
  }
  currentSignature() {
    const trail = this.navigation && Array.isArray(this.navigation.trail) ? this.navigation.trail.map((entry) => text(entry && entry.id)).join(",") : "";
    return signature(this.tree, this.context, this.config) + "|sort:" + this.sortMode + ":" + this.sortDirection + "|nav:" + trail + "|legacy:" + Array.from(this.legacyIds).sort().join(",");
  }
  update(context, tree, config, legacyIds = []) {
    if (contextsDiffer(this.context, context)) {
      this.expanded.clear();
      this.referenceExpanded.clear();
      this.page.clear();
      this.selection.clear();
      this.seeded = false;
      this.signature = "";
      this.sortMode = "tree";
      this.sortDirection = "asc";
      this.readFilter = "all";
    }
    if (this.config.defaultExpandedDepth !== config.defaultExpandedDepth) {
      this.seeded = false;
    }
    if (this.config.autoExpand !== config.autoExpand) {
      this.seeded = false;
      if (config.autoExpand === false) {
        this.expanded.clear();
      }
    }
    this.context = context;
    this.element.setAttribute("data-sad-root", context.id);
    this.tree = tree;
    applySortMode(this.tree, this.sortMode, this.sortDirection);
    this.navigation = this.plugin.navigationFor(context.id);
    this.config = config;
    this.legacyIds = new Set(legacyIds);
    this.pruneReadFilter();
    pruneSelection(this.selection, tree);
    this.pruneReferenceExpanded();
    this.seedExpanded();
    const next = this.currentSignature();
    if (next === this.signature) {
      this.ensurePlacement();
      return false;
    }
    this.signature = next;
    this.render();
    return true;
  }
  pruneReadFilter() {
    const markers = Array.isArray(this.config.readMarkers) ? this.config.readMarkers : [];
    const filter = text(this.readFilter);
    if (!filter || filter === "all") {
      this.readFilter = "all";
      return;
    }
    const separator = filter.indexOf(":");
    const name = separator > 0 ? filter.slice(separator + 1) : "";
    if (!markers.some((marker) => marker.name === name)) {
      this.readFilter = "all";
    }
  }
  ensurePlacement() {
    const content = contentElement(this.protyle);
    const editor = editorElement(this.protyle);
    if (!content || !this.element) {
      return;
    }
    if (this.element.parentElement !== content) {
      content.insertBefore(this.element, editor || content.firstChild);
    }
    if (editor && this.element.nextElementSibling !== editor) {
      content.insertBefore(this.element, editor);
    }
    this.observePlacement();
  }
  observePlacement() {
    if (this.destroyed) {
      return;
    }
    const content = contentElement(this.protyle);
    if (!content) {
      return;
    }
    if (!this.observer) {
      this.observer = new MutationObserver(this.onMutations);
    }
    if (this.observerContent !== content) {
      this.observer.disconnect();
      this.observer.observe(content, { childList: true });
      this.observerContent = content;
    }
  }
  onMutations() {
    if (this.destroyed || !this.element) {
      return;
    }
    const content = contentElement(this.protyle);
    const editor = editorElement(this.protyle);
    if (!content) {
      return;
    }
    if (this.element.parentElement === content && (!editor || this.element.nextElementSibling === editor)) {
      return;
    }
    if (!this.restoreTimer) {
      this.restoreTimer = setTimeout(() => {
        this.restoreTimer = null;
        if (!this.destroyed) {
          this.ensurePlacement();
        }
      }, 0);
    }
  }
  render() {
    if (!this.element) {
      return;
    }
    this.readMarkers = Array.isArray(this.config.readMarkers) ? this.config.readMarkers : [];
    this.element.classList.remove("is-loading");
    this.element.removeAttribute("aria-busy");
    this.ensurePlacement();
    applySortMode(this.tree, this.sortMode, this.sortDirection);
    this.element.innerHTML = renderPanelHtml(this.tree, this, this.config, Array.from(this.legacyIds));
    markSelectionOnElement(this.element, this.selection, allSelectableIds(this.tree));
    this.syncLegacyVisibility();
  }
  showLoading(context) {
    if (this.destroyed || !this.element) {
      return;
    }
    const id = text(typeof context === "string" ? context : context && context.id);
    if (id) {
      this.element.setAttribute("data-sad-root", id);
    }
    this.element.setAttribute("aria-busy", "true");
    if (this.element.classList.contains("is-loading") && this.element.querySelector(":scope > .siyuan-auto-directory__loading")) {
      return;
    }
    this.element.classList.add("is-loading");
    const loading = document.createElement("div");
    loading.className = "siyuan-auto-directory__loading";
    loading.setAttribute("role", "status");
    loading.setAttribute("aria-live", "polite");
    loading.innerHTML = '<span class="siyuan-auto-directory__spinner" aria-hidden="true"></span><span>\u6B63\u5728\u52A0\u8F7D\u76EE\u5F55\u2026</span>';
    this.element.appendChild(loading);
  }
  visibleNode(id) {
    return this.tree.index.get(text(id));
  }
  pruneReferenceExpanded() {
    const valid = /* @__PURE__ */ new Set([`out:${this.tree.id}`]);
    this.tree.index.forEach((node) => {
      valid.add(`out:${node.id}`);
      valid.add(`in:${node.id}`);
    });
    this.referenceExpanded.forEach((key) => {
      if (!valid.has(key)) {
        this.referenceExpanded.delete(key);
      }
    });
  }
  syncLegacyVisibility() {
    this.hiddenLegacyElements.forEach((element) => {
      element.classList.remove("sad-legacy-block");
    });
    this.hiddenLegacyElements.clear();
    const editor = editorElement(this.protyle);
    if (!editor || !this.legacyIds.size) {
      return;
    }
    this.legacyIds.forEach((id) => {
      const block = editor.querySelector(`[data-node-id="${cssEscape(id)}"]`);
      if (block) {
        block.classList.add("sad-legacy-block");
        this.hiddenLegacyElements.add(block);
      }
    });
  }
  async onClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== "function") {
      return;
    }
    const action = target.closest("[data-sad-action]");
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      const name = action.getAttribute("data-sad-action");
      if (name === "refresh") {
        this.signature = "";
        this.plugin.forceRefreshAll(this.protyle);
      } else if (name === "settings") {
        this.plugin.openSetting();
      } else if (name === "delete-selected") {
        await this.deleteSelected();
      } else if (name === "remove-legacy") {
        await this.removeLegacy();
      }
      return;
    }
    const pin = target.closest("[data-sad-pin]");
    if (pin) {
      event.preventDefault();
      event.stopPropagation();
      const id = pin.getAttribute("data-sad-pin");
      if (id) {
        pin.disabled = true;
        try {
          await this.plugin.togglePin(id);
        } finally {
          if (pin.isConnected) {
            pin.disabled = false;
          }
        }
      }
      return;
    }
    const toggle = target.closest("[data-sad-toggle]");
    if (toggle) {
      event.preventDefault();
      event.stopPropagation();
      const id = toggle.getAttribute("data-sad-toggle");
      if (this.expanded.has(id)) {
        this.expanded.delete(id);
      } else {
        this.expanded.add(id);
      }
      this.render();
      return;
    }
    const more = target.closest("[data-sad-more]");
    if (more) {
      event.preventDefault();
      event.stopPropagation();
      const id = more.getAttribute("data-sad-more") || "__root__";
      const current = this.page.get(id) || 0;
      this.page.set(id, current + PAGE_SIZE);
      this.render();
      return;
    }
    const moreReferences = target.closest("[data-sad-more-refs]");
    if (moreReferences) {
      event.preventDefault();
      event.stopPropagation();
      const key = moreReferences.getAttribute("data-sad-more-refs");
      if (key) {
        if (this.referenceExpanded.has(key)) {
          this.referenceExpanded.delete(key);
        } else {
          this.referenceExpanded.add(key);
        }
        this.render();
      }
      return;
    }
    const remove = target.closest("[data-sad-delete]");
    if (remove) {
      event.preventDefault();
      event.stopPropagation();
      await this.confirmDelete([remove.getAttribute("data-sad-delete")]);
      return;
    }
    const readFilter = target.closest("[data-sad-read-filter]");
    if (readFilter) {
      event.preventDefault();
      event.stopPropagation();
      this.readFilter = text(readFilter.getAttribute("data-sad-read-filter")) || "all";
      this.render();
      return;
    }
    const readToggle = target.closest("[data-sad-read]");
    if (readToggle) {
      event.preventDefault();
      event.stopPropagation();
      const markerName = readToggle.getAttribute("data-sad-read");
      const nodeId = readToggle.getAttribute("data-sad-read-id");
      if (markerName && nodeId) {
        await this.toggleReadMarker(nodeId, markerName, readToggle);
      }
      return;
    }
    const open = target.closest("[data-sad-open]");
    if (open) {
      event.preventDefault();
      event.stopPropagation();
      const id = open.getAttribute("data-sad-open");
      if (id) {
        this.plugin.openDocument(id, {
          fromPanel: true,
          context: this.context,
          title: this.tree.title
        });
      }
      return;
    }
    const navigate = target.closest("[data-sad-navigate-to]");
    if (navigate) {
      event.preventDefault();
      event.stopPropagation();
      const id = navigate.getAttribute("data-sad-navigate-to");
      if (id) {
        this.plugin.openDocument(id, { back: true });
      }
    }
  }
  rowFromTarget(target) {
    return target && typeof target.closest === "function" ? target.closest("[data-sad-row]") : null;
  }
  clearDragState() {
    this.dragSourceId = "";
    this.dropTargetId = "";
    this.dropPosition = "";
    if (!this.element) {
      return;
    }
    this.element.querySelectorAll(".is-dragging, .is-drop-target, .is-drop-before, .is-drop-inside, .is-drop-after").forEach((row) => {
      row.classList.remove("is-dragging", "is-drop-target", "is-drop-before", "is-drop-inside", "is-drop-after");
    });
  }
  updateDropTarget(row, position = "") {
    const id = row ? row.getAttribute("data-sad-row") : "";
    if (this.dropTargetId === id && this.dropPosition === position) {
      return;
    }
    this.dropTargetId = id;
    this.dropPosition = position;
    this.element.querySelectorAll(".is-drop-target, .is-drop-before, .is-drop-inside, .is-drop-after").forEach((item) => {
      item.classList.remove("is-drop-target", "is-drop-before", "is-drop-inside", "is-drop-after");
    });
    if (row) {
      row.classList.add("is-drop-target");
      if (position) {
        row.classList.add(`is-drop-${position}`);
      }
    }
  }
  dropPositionForEvent(row, event) {
    const rect = row.getBoundingClientRect();
    const ratio = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.5;
    if (ratio < 0.28) {
      return "before";
    }
    if (ratio > 0.72) {
      return "after";
    }
    return "inside";
  }
  onDragStart(event) {
    const row = this.rowFromTarget(event.target);
    if (!row || row.getAttribute("data-sad-draggable") !== "true") {
      event.preventDefault();
      return;
    }
    const id = row.getAttribute("data-sad-row");
    const node = findNode(this.tree, id);
    if (!node || node.external) {
      event.preventDefault();
      return;
    }
    this.dragSourceId = id;
    row.classList.add("is-dragging");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", id);
    }
  }
  onDragOver(event) {
    const row = this.rowFromTarget(event.target);
    if (!row || !this.dragSourceId) {
      return;
    }
    const targetId = row.getAttribute("data-sad-row");
    const position = this.dropPositionForEvent(row, event);
    if (this.sortMode !== "tree" && position !== "inside") {
      this.updateDropTarget(null);
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "none";
      }
      return;
    }
    if (!canMoveNode(this.tree, this.dragSourceId, targetId)) {
      this.updateDropTarget(null);
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "none";
      }
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    this.updateDropTarget(row, position);
  }
  onDragLeave(event) {
    const row = this.rowFromTarget(event.target);
    if (!row || event.relatedTarget && row.contains(event.relatedTarget)) {
      return;
    }
    if (row.getAttribute("data-sad-row") === this.dropTargetId) {
      this.updateDropTarget(null);
    }
  }
  onDrop(event) {
    const row = this.rowFromTarget(event.target);
    if (!row || !this.dragSourceId) {
      return;
    }
    const sourceId = this.dragSourceId;
    const position = this.dropPosition;
    const targetId = row.getAttribute("data-sad-row");
    if (this.sortMode !== "tree" && position !== "inside") {
      this.clearDragState();
      return;
    }
    if (!position || !canMoveNode(this.tree, sourceId, targetId)) {
      this.clearDragState();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.clearDragState();
    this.startMove(sourceId, targetId, position);
  }
  onDragEnd() {
    this.clearDragState();
  }
  async startMove(sourceId, targetId, position) {
    const source = findNode(this.tree, sourceId);
    const target = findNode(this.tree, targetId);
    if (!source || !target) {
      return;
    }
    const relation = position === "inside" ? "\u5185\uFF0C\u4F5C\u4E3A\u5B83\u7684\u5B50\u6587\u6863" : position === "before" ? "\u4E0A\u65B9\uFF08\u540C\u4E00\u5C42\u7EA7\uFF09" : "\u4E0B\u65B9\uFF08\u540C\u4E00\u5C42\u7EA7\uFF09";
    if (this.config.confirmMove === false) {
      await this.performMove(source, target, position, relation);
      return;
    }
    showMoveConfirm({
      sourceTitle: source.title,
      targetTitle: target.title,
      relation
    }, async ({ dontAsk }) => {
      if (dontAsk) {
        try {
          await this.plugin.updateConfig({
            ...this.config,
            confirmMove: false
          });
          this.config = this.plugin.config;
        } catch (error) {
          console.error("[siyuan-auto-directory] \u4FDD\u5B58\u79FB\u52A8\u786E\u8BA4\u8BBE\u7F6E\u5931\u8D25", error);
          (0, import_siyuan3.showMessage)("\u79FB\u52A8\u786E\u8BA4\u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25\uFF1A" + error.message);
        }
      }
      await this.performMove(source, target, position, relation);
    });
  }
  async performMove(source, target, position, relation) {
    try {
      if (position === "inside") {
        await moveDocsByID([source.id], target.id);
      } else {
        const result = await reorderDocs([source.id], target.id, position);
        if (result && result.changed === false) {
          (0, import_siyuan3.showMessage)(result.conflict ? "\u540C\u7EA7\u6392\u5E8F\u5B58\u5728\u81EA\u5B9A\u4E49\u6392\u5E8F\u51B2\u7A81\uFF0C\u8BF7\u5148\u5728\u601D\u6E90\u6587\u6863\u6811\u4E2D\u8C03\u6574\u6392\u5E8F" : "\u76EE\u5F55\u987A\u5E8F\u6CA1\u6709\u53D8\u5316");
          return;
        }
      }
      (0, import_siyuan3.showMessage)(`\u5DF2\u5C06\u300C${source.title}\u300D\u79FB\u52A8\u5230\u300C${target.title}\u300D${relation}`);
      this.selection.delete(source.id);
      this.signature = "";
      this.plugin.forceRefreshAll(this.protyle);
    } catch (error) {
      console.error("[siyuan-auto-directory] \u79FB\u52A8\u6587\u6863\u5931\u8D25", error);
      (0, import_siyuan3.showMessage)("\u79FB\u52A8\u6587\u6863\u5931\u8D25\uFF1A" + error.message);
    }
  }
  onChange(event) {
    const input = event.target;
    if (!input || !input.matches) {
      return;
    }
    if (input.matches("[data-sad-sort]")) {
      const [mode, direction] = text(input.value).split(":");
      const next = normalizeSort(mode, direction);
      this.sortMode = next.mode;
      this.sortDirection = next.direction;
      this.signature = "";
      this.render();
      this.signature = this.currentSignature();
      return;
    }
    if (input.matches("[data-sad-select-all]")) {
      const ids = allSelectableIds(this.tree);
      this.selection.clear();
      if (input.checked) {
        ids.forEach((id2) => this.selection.add(id2));
      }
      markSelectionOnElement(this.element, this.selection, ids);
      return;
    }
    if (!input.matches("[data-sad-select]")) {
      return;
    }
    const id = input.getAttribute("data-sad-select");
    setSelected(this.selection, id, input.checked);
    markSelectionOnElement(this.element, this.selection, allSelectableIds(this.tree));
  }
  async deleteSelected() {
    await this.confirmDelete(Array.from(this.selection));
  }
  async confirmDelete(ids) {
    const nodes = selectedNodes(this.tree, new Set((ids || []).filter(Boolean)));
    if (!nodes.length) {
      return;
    }
    const names = nodes.slice(0, 5).map((node) => `\u300C${node.title}\u300D`).join("\u3001");
    const extra = nodes.length > 5 ? ` \u7B49 ${nodes.length} \u7BC7` : "";
    (0, import_siyuan3.confirm)(
      "\u5220\u9664\u9009\u4E2D\u6587\u6863",
      `\u5C06\u5220\u9664 ${nodes.length} \u7BC7\u6587\u6863\uFF1A${names}${extra}\u3002\u5220\u9664\u540E\u65E0\u6CD5\u5728\u76EE\u5F55\u4E2D\u6062\u590D\uFF0C\u8BF7\u786E\u8BA4\u6587\u6863\u6811\u4E2D\u6CA1\u6709\u9700\u8981\u4FDD\u7559\u7684\u5185\u5BB9\u3002`,
      async () => {
        try {
          const paths = await Promise.all(nodes.map(async (node) => {
            if (node.path) {
              return node.path;
            }
            try {
              const data = await getDocPath(node.id);
              return data && data.path ? data.path : "";
            } catch (error) {
              console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u6587\u6863\u8DEF\u5F84\u5931\u8D25", node.id, error);
              return "";
            }
          }));
          const valid = paths.filter(Boolean);
          if (!valid.length) {
            (0, import_siyuan3.showMessage)("\u6CA1\u6709\u627E\u5230\u53EF\u5220\u9664\u7684\u6587\u6863\u8DEF\u5F84");
            return;
          }
          await removeDocuments(valid);
          this.selection.clear();
          (0, import_siyuan3.showMessage)(`\u5DF2\u5220\u9664 ${valid.length} \u7BC7\u6587\u6863`);
          this.signature = "";
          this.plugin.forceRefreshAll(this.protyle);
        } catch (error) {
          console.error("[siyuan-auto-directory] \u5220\u9664\u6587\u6863\u5931\u8D25", error);
          (0, import_siyuan3.showMessage)("\u5220\u9664\u6587\u6863\u5931\u8D25\uFF1A" + error.message);
        }
      }
    );
  }
  // 切换阅读标记：写入/清除文档的 custom-<name> 属性（IAL），不产生正文事务。
  async toggleReadMarker(nodeId, markerName, button) {
    const marker = (this.config.readMarkers || []).find((item) => item.name === markerName);
    const node = this.visibleNode(nodeId);
    if (!marker || !node) {
      return;
    }
    const current = node.readMarkers ? node.readMarkers[markerName] : void 0;
    let next;
    let attrValue;
    if (marker.unread) {
      if (current === void 0) {
        next = false;
        attrValue = "0";
      } else if (current === false) {
        next = true;
        attrValue = "1";
      } else {
        next = void 0;
        attrValue = "";
      }
    } else {
      next = current === true ? void 0 : true;
      attrValue = next === true ? "1" : "";
    }
    if (button) {
      button.disabled = true;
    }
    try {
      await setBlockAttrs(nodeId, { [`custom-${marker.name}`]: attrValue });
      if (!node.readMarkers) {
        node.readMarkers = {};
      }
      if (next === void 0) {
        delete node.readMarkers[markerName];
      } else {
        node.readMarkers[markerName] = next;
      }
      this.plugin.noteMarkerPending(nodeId, markerName, next);
      this.render();
    } catch (error) {
      console.error("[siyuan-auto-directory] \u5207\u6362\u9605\u8BFB\u6807\u8BB0\u5931\u8D25", nodeId, error);
      (0, import_siyuan3.showMessage)("\u5207\u6362\u9605\u8BFB\u6807\u8BB0\u5931\u8D25\uFF1A" + error.message);
    } finally {
      if (button && button.isConnected) {
        button.disabled = false;
      }
    }
  }
  async removeLegacy() {
    const ids = Array.from(this.legacyIds);
    if (!ids.length) {
      return;
    }
    (0, import_siyuan3.confirm)(
      "\u6E05\u7406\u65E7\u7248\u76EE\u5F55\u5757",
      `\u5C06\u5220\u9664\u5F53\u524D\u6587\u6863\u4E2D\u7684 ${ids.length} \u4E2A\u65E7\u7248\u76EE\u5F55\u5757\u3002\u65B0\u76EE\u5F55\u4E0D\u4F1A\u5199\u5165\u6B63\u6587\uFF0C\u5220\u9664\u65E7\u5757\u4E0D\u4F1A\u5F71\u54CD\u6587\u6863\u6811\u3002`,
      async () => {
        try {
          await removeLegacyBlocks(ids);
          this.legacyIds.clear();
          this.syncLegacyVisibility();
          (0, import_siyuan3.showMessage)("\u65E7\u7248\u76EE\u5F55\u5757\u5DF2\u6E05\u7406");
          this.render();
          this.plugin.forceRefreshAll(this.protyle);
        } catch (error) {
          console.error("[siyuan-auto-directory] \u6E05\u7406\u65E7\u7248\u76EE\u5F55\u5757\u5931\u8D25", error);
          (0, import_siyuan3.showMessage)("\u6E05\u7406\u65E7\u7248\u76EE\u5F55\u5757\u5931\u8D25\uFF1A" + error.message);
        }
      }
    );
  }
  destroy() {
    this.destroyed = true;
    if (this.restoreTimer) {
      clearTimeout(this.restoreTimer);
      this.restoreTimer = null;
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.observerContent = null;
    this.hiddenLegacyElements.forEach((element) => {
      element.classList.remove("sad-legacy-block");
    });
    this.hiddenLegacyElements.clear();
    this.element.removeEventListener("click", this.onClick);
    this.element.removeEventListener("change", this.onChange);
    this.element.removeEventListener("dragstart", this.onDragStart);
    this.element.removeEventListener("dragover", this.onDragOver);
    this.element.removeEventListener("dragleave", this.onDragLeave);
    this.element.removeEventListener("drop", this.onDrop);
    this.element.removeEventListener("dragend", this.onDragEnd);
    this.element.remove();
  }
};

// src/overlay.js
var import_siyuan4 = require("siyuan");

// src/forest-move.js
var DROP_POSITIONS = /* @__PURE__ */ new Set(["before", "inside", "after"]);
function hasOwn(target, key) {
  return Object.prototype.hasOwnProperty.call(target, key);
}
function keyOf(node) {
  if (!node) {
    return "";
  }
  const key = text(node.key);
  if (key) {
    return key;
  }
  return node.isNotebook ? "box:" + text(node.id) : text(node.id);
}
function matchesNodeId(node, id) {
  if (!node) {
    return false;
  }
  if (text(node.id) === id) {
    return true;
  }
  return Boolean(node.isNotebook) && text(node.key) === "box:" + id;
}
function normalizeHPath2(value) {
  const path = text(value).replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/+|\/+$/g, "");
  return path ? "/" + path : "/";
}
function joinHPath(base, title) {
  const prefix = normalizeHPath2(base);
  const segment = text(title).replace(/^\/+|\/+$/g, "");
  if (!segment) {
    return prefix;
  }
  return normalizeHPath2(prefix + "/" + segment);
}
function countSegments(hpath) {
  const path = normalizeHPath2(hpath);
  return path === "/" ? 0 : path.split("/").filter(Boolean).length;
}
function nodeHPath(node, parentNode) {
  if (!node) {
    return "/";
  }
  if (node.isNotebook) {
    return "/";
  }
  const raw = normalizeHPath2(node.hpath);
  if (raw !== "/") {
    return raw;
  }
  const parentHPath = text(node.parentPath) || (parentNode && !parentNode.isNotebook ? nodeHPath(parentNode) : "");
  return joinHPath(parentHPath || "/", node.title);
}
function findForestNode(forest, id) {
  const target = text(id);
  if (!target) {
    return null;
  }
  const list = Array.isArray(forest) ? forest : [];
  for (const node of list) {
    if (!node) {
      continue;
    }
    if (matchesNodeId(node, target)) {
      return node;
    }
    const found = findForestNode(node.children, target);
    if (found) {
      return found;
    }
  }
  return null;
}
function findInChildren(parent, target, boxId) {
  const children = Array.isArray(parent.children) ? parent.children : [];
  for (let index = 0; index < children.length; index += 1) {
    const node = children[index];
    if (!node) {
      continue;
    }
    if (matchesNodeId(node, target)) {
      return { parentList: children, index, parentNode: parent, boxId };
    }
    const nextBoxId = node.isNotebook ? text(node.id) : boxId;
    const found = findInChildren(node, target, nextBoxId);
    if (found) {
      return found;
    }
  }
  return null;
}
function findForestParentList(forest, id) {
  const target = text(id);
  const missing = { parentList: null, index: -1, parentNode: null, boxId: "" };
  if (!target) {
    return missing;
  }
  const list = Array.isArray(forest) ? forest : [];
  for (let index = 0; index < list.length; index += 1) {
    const node = list[index];
    if (!node) {
      continue;
    }
    if (matchesNodeId(node, target)) {
      return {
        parentList: list,
        index,
        parentNode: null,
        boxId: node.isNotebook ? "" : text(node.box)
      };
    }
    const found = findInChildren(node, target, node.isNotebook ? text(node.id) : text(node.box));
    if (found) {
      return found;
    }
  }
  return missing;
}
function isInSubtree(root, candidate) {
  const targetId = text(candidate.id);
  const visit = (node) => {
    const children = Array.isArray(node.children) ? node.children : [];
    for (const child of children) {
      if (!child) {
        continue;
      }
      if (child === candidate) {
        return true;
      }
      if (targetId && text(child.id) === targetId && Boolean(child.isNotebook) === Boolean(candidate.isNotebook)) {
        return true;
      }
      if (visit(child)) {
        return true;
      }
    }
    return false;
  };
  return visit(root);
}
function evaluateForestDrop(forest, sourceId, targetId, position) {
  if (!DROP_POSITIONS.has(position)) {
    return { ok: false, reason: "invalid-position" };
  }
  const sourceKey = text(sourceId);
  const targetKey = text(targetId);
  const source = findForestNode(forest, sourceKey);
  if (!sourceKey || !source || sourceKey === targetKey) {
    return { ok: false, reason: "self-or-missing" };
  }
  const target = findForestNode(forest, targetKey);
  if (!target) {
    return { ok: false, reason: "target-missing" };
  }
  if (source.isNotebook) {
    return { ok: false, reason: "source-is-notebook" };
  }
  if (target.isNotebook && position !== "inside") {
    return { ok: false, reason: "notebook-position" };
  }
  if (isInSubtree(source, target)) {
    return { ok: false, reason: "cycle" };
  }
  if (position !== "inside") {
    const sourceLoc = findForestParentList(forest, sourceKey);
    const targetLoc = findForestParentList(forest, targetKey);
    if (!sourceLoc.parentList || !targetLoc.parentList || sourceLoc.boxId !== targetLoc.boxId) {
      return { ok: false, reason: "cross-notebook" };
    }
  }
  return { ok: true, reason: "ok" };
}
function moveTargetApiId(forest, targetId, position) {
  if (!DROP_POSITIONS.has(position)) {
    return "";
  }
  const target = findForestNode(forest, text(targetId));
  if (!target) {
    return "";
  }
  if (target.isNotebook && position !== "inside") {
    return "";
  }
  const id = text(target.id);
  if (id) {
    return id;
  }
  const key = text(target.key);
  return target.isNotebook && key.startsWith("box:") ? key.slice(4) : key;
}
function removeDocFromList(list, id) {
  let changed = false;
  const next = [];
  for (const node of list) {
    if (!node) {
      next.push(node);
      continue;
    }
    if (!node.isNotebook && text(node.id) === id) {
      changed = true;
      continue;
    }
    if (Array.isArray(node.children) && node.children.length) {
      const children = removeDocFromList(node.children, id);
      if (children !== node.children) {
        changed = true;
        next.push({ ...node, children });
        continue;
      }
    }
    next.push(node);
  }
  return changed ? next : list;
}
function insertIntoList(list, destList, index, item) {
  if (list === destList) {
    const next2 = list.slice();
    next2.splice(index, 0, item);
    return next2;
  }
  let changed = false;
  const next = list.map((node) => {
    if (!node || !Array.isArray(node.children)) {
      return node;
    }
    const children = insertIntoList(node.children, destList, index, item);
    if (children !== node.children) {
      changed = true;
      return { ...node, children };
    }
    return node;
  });
  return changed ? next : list;
}
function rewriteSubtree(node, parentHPath, parentPath2, boxId, parentKey) {
  const hpath = joinHPath(parentHPath, node.title);
  const depth = countSegments(hpath);
  const ownKey = keyOf(node);
  const childParentPath = hpath === "/" ? "" : hpath;
  const prevChildren = Array.isArray(node.children) ? node.children : [];
  let childrenChanged = false;
  const nextChildren = prevChildren.map((child) => {
    if (!child || child.isNotebook) {
      return child;
    }
    const next = rewriteSubtree(child, hpath, childParentPath, boxId, ownKey);
    if (next !== child) {
      childrenChanged = true;
    }
    return next;
  });
  const patch = {};
  if (text(node.box) !== boxId) {
    patch.box = boxId;
  }
  if (node.parentPath !== parentPath2) {
    patch.parentPath = parentPath2;
  }
  if (node.hpath !== hpath) {
    patch.hpath = hpath;
  }
  if (hasOwn(node, "depth") && node.depth !== depth) {
    patch.depth = depth;
  }
  if (hasOwn(node, "parentKey") && node.parentKey !== parentKey) {
    patch.parentKey = parentKey;
  }
  if (childrenChanged) {
    patch.children = nextChildren;
  }
  return Object.keys(patch).length ? { ...node, ...patch } : node;
}
function applyForestMove(forest, sourceId, targetId, position) {
  const list = Array.isArray(forest) ? forest : [];
  if (!evaluateForestDrop(list, sourceId, targetId, position).ok) {
    return forest;
  }
  const sourceKey = text(sourceId);
  const targetKey = text(targetId);
  const sourceLoc = findForestParentList(list, sourceKey);
  const targetLoc = findForestParentList(list, targetKey);
  if (!sourceLoc.parentList || !targetLoc.parentList) {
    return forest;
  }
  const sourceNode = sourceLoc.parentList[sourceLoc.index];
  const targetNode = targetLoc.parentList[targetLoc.index];
  if (!sourceNode || !targetNode) {
    return forest;
  }
  if (position === "inside") {
    const targetChildren = Array.isArray(targetNode.children) ? targetNode.children : [];
    if (sourceLoc.parentList === targetChildren && sourceLoc.index === targetChildren.length - 1) {
      return forest;
    }
  } else if (sourceLoc.parentList === targetLoc.parentList) {
    if (position === "before" && sourceLoc.index === targetLoc.index - 1) {
      return forest;
    }
    if (position === "after" && sourceLoc.index === targetLoc.index + 1) {
      return forest;
    }
  }
  const removedForest = removeDocFromList(list, sourceKey);
  if (removedForest === list) {
    return forest;
  }
  let newParent;
  let newParentHPath;
  let newBoxId;
  let destList;
  let destIndex;
  if (position === "inside") {
    const targetAfter = findForestNode(removedForest, targetKey);
    const targetLocAfter = findForestParentList(removedForest, targetKey);
    if (!targetAfter || !targetLocAfter.parentList) {
      return forest;
    }
    newParent = targetAfter;
    destList = Array.isArray(targetAfter.children) ? targetAfter.children : [];
    destIndex = destList.length;
    if (targetAfter.isNotebook) {
      newBoxId = text(targetAfter.id);
      newParentHPath = "/";
    } else {
      newBoxId = targetLocAfter.boxId;
      newParentHPath = nodeHPath(targetAfter, targetLocAfter.parentNode);
    }
  } else {
    const targetLocAfter = findForestParentList(removedForest, targetKey);
    if (!targetLocAfter.parentList || targetLocAfter.index < 0) {
      return forest;
    }
    newParent = targetLocAfter.parentNode;
    destList = targetLocAfter.parentList;
    destIndex = position === "before" ? targetLocAfter.index : targetLocAfter.index + 1;
    newBoxId = targetLocAfter.boxId;
    newParentHPath = newParent ? nodeHPath(newParent) : "/";
  }
  const parentPath2 = newParentHPath === "/" ? "" : newParentHPath;
  const moved = rewriteSubtree(sourceNode, newParentHPath, parentPath2, newBoxId, keyOf(newParent));
  const nextForest = insertIntoList(removedForest, destList, destIndex, moved);
  return nextForest === removedForest ? forest : nextForest;
}

// src/overlay-menu.js
var OVERLAY_COPY_KEYS = [
  "copyBlockRef",
  "copyProtocol",
  "copyProtocolInMd",
  "copyHPath",
  "copyID"
];
var OVERLAY_POPUP_Z_INDEX = 3300;
function languageText(key, fallback = key) {
  const languages = typeof window !== "undefined" && window.siyuan ? window.siyuan.languages : null;
  return languages && languages[key] || fallback;
}
function copyAccelerator(key) {
  const siyuan = typeof window !== "undefined" ? window.siyuan : null;
  const general = siyuan && siyuan.config && siyuan.config.keymap && siyuan.config.keymap.editor ? siyuan.config.keymap.editor.general : null;
  const entry = general ? general[key] : null;
  return entry && entry.custom ? entry.custom : void 0;
}
function buildCopySubmenuItems(copyItem) {
  return OVERLAY_COPY_KEYS.map((key) => ({
    label: languageText(key),
    accelerator: copyAccelerator(key),
    click: () => copyItem(key)
  }));
}
function formatCopyContent(kind, id, extras = {}) {
  const docId = String(id || "").trim();
  if (!docId) {
    return "";
  }
  switch (kind) {
    case "copyID":
      return docId;
    case "copyProtocol":
      return `siyuan://blocks/${docId}`;
    case "copyProtocolInMd": {
      const refText = extras.refText;
      return typeof refText === "string" && refText.trim() ? `[${refText}](siyuan://blocks/${docId})` : "";
    }
    case "copyBlockRef": {
      const refText = extras.refText;
      return typeof refText === "string" && refText.trim() ? `((${docId} '${refText}'))` : "";
    }
    case "copyHPath": {
      const hPath = extras.hPath;
      return typeof hPath === "string" && hPath.trim() ? hPath : "";
    }
    default:
      return "";
  }
}
function legacyCopyText(doc, value) {
  if (!doc || !doc.body || typeof doc.execCommand !== "function") {
    return false;
  }
  const textarea = doc.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  doc.body.appendChild(textarea);
  try {
    textarea.focus();
    textarea.select();
    return Boolean(doc.execCommand("copy"));
  } catch {
    return false;
  } finally {
    textarea.remove();
  }
}
async function writeClipboardText(value, nav = typeof navigator !== "undefined" ? navigator : null, doc = typeof document !== "undefined" ? document : null) {
  if (!value) {
    return false;
  }
  if (nav && nav.clipboard && typeof nav.clipboard.writeText === "function") {
    try {
      await nav.clipboard.writeText(value);
      return true;
    } catch {
    }
  }
  return legacyCopyText(doc, value);
}
function raisePopupAboveOverlay(popupElement) {
  if (!popupElement) {
    return;
  }
  const win = typeof window !== "undefined" ? window : null;
  const current = Number(popupElement.style && popupElement.style.zIndex) || 0;
  const siyuanZ = win && win.siyuan ? Number(win.siyuan.zIndex) || 0 : 0;
  const target = Math.max(current, OVERLAY_POPUP_Z_INDEX, siyuanZ);
  popupElement.style.zIndex = String(target);
  if (win && win.siyuan && target > siyuanZ) {
    win.siyuan.zIndex = target;
  }
}
function raiseDialogAboveOverlay(dialog) {
  if (!dialog || !dialog.element) {
    return;
  }
  raisePopupAboveOverlay(dialog.element);
  const box = typeof dialog.element.querySelector === "function" ? dialog.element.querySelector(".b3-dialog") : null;
  raisePopupAboveOverlay(box || dialog.element);
}
function isOverlayMenuOpen(menu) {
  return Boolean(menu && menu.element && menu.element.classList && !menu.element.classList.contains("fn__none"));
}

// src/workspace.js
var WORKSPACE_LIMIT = 400;
function breadcrumbOf(node) {
  const parts = [node.notebook];
  node.parentPath.split("/").filter(Boolean).forEach((part) => parts.push(part));
  return parts.filter(Boolean).join(" / ");
}
function parentIdFromPath(path) {
  const parts = text(path).split("/").filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 2] : "";
}
function assignDepth(node, depth, parentKey) {
  node.depth = depth;
  node.parentKey = parentKey;
  node.children.forEach((child) => assignDepth(child, depth + 1, node.key));
}
function sortSiblings(nodes) {
  nodes.sort((left, right) => left.sort - right.sort || left.hpath.localeCompare(right.hpath, "zh-CN") || left.created - right.created || left.id.localeCompare(right.id));
  nodes.forEach((node) => sortSiblings(node.children));
}
function sortOf(row, sortMaps) {
  const map = sortMaps && sortMaps[text(row.box)];
  if (map && Object.prototype.hasOwnProperty.call(map, row.id)) {
    const value = Number(map[row.id]);
    if (Number.isFinite(value)) {
      return value;
    }
  }
  const fallback = Number(row.sort);
  return Number.isFinite(fallback) ? fallback : 0;
}
function buildWorkspaceForest(rows, notebooks, sortMaps) {
  const notebookNames = /* @__PURE__ */ new Map();
  const notebookOrder = /* @__PURE__ */ new Map();
  (Array.isArray(notebooks) ? notebooks : []).forEach((notebook, index) => {
    if (notebook && notebook.id) {
      const id = text(notebook.id);
      notebookNames.set(id, text(notebook.name) || id);
      notebookOrder.set(id, index);
    }
  });
  const boxes = /* @__PURE__ */ new Map();
  const ensureBox = (boxId) => {
    if (!boxes.has(boxId)) {
      boxes.set(boxId, {
        key: `box:${boxId}`,
        id: boxId,
        title: notebookNames.get(boxId) || boxId,
        hpath: "/",
        box: boxId,
        notebook: notebookNames.get(boxId) || boxId,
        parentPath: "",
        isNotebook: true,
        depth: 0,
        parentKey: "",
        children: [],
        byId: /* @__PURE__ */ new Map(),
        byHpath: /* @__PURE__ */ new Map(),
        nodes: []
      });
    }
    return boxes.get(boxId);
  };
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    if (!row || !row.id) {
      return;
    }
    const boxId = text(row.box) || "unknown";
    const box = ensureBox(boxId);
    if (text(row.id) === boxId) {
      if (!notebookNames.has(boxId) && text(row.content)) {
        box.title = text(row.content);
        box.notebook = box.title;
      }
      return;
    }
    const hpath = text(row.hpath);
    const segments = hpath.split("/").filter(Boolean);
    const node = {
      key: text(row.id),
      id: text(row.id),
      title: text(row.content) || segments[segments.length - 1] || "\u672A\u547D\u540D\u6587\u6863",
      hpath,
      box: box.box,
      notebook: box.title,
      parentPath: segments.length > 1 ? "/" + segments.slice(0, -1).join("/") : "",
      parentId: parentIdFromPath(row.path),
      isNotebook: false,
      depth: 0,
      parentKey: "",
      sort: sortOf(row, sortMaps),
      created: Number(row.created) || 0,
      children: []
    };
    box.byId.set(node.id, node);
    if (hpath && !box.byHpath.has(hpath)) {
      box.byHpath.set(hpath, node);
    }
    box.nodes.push(node);
  });
  Array.from(boxes.values()).forEach((box) => {
    box.nodes.forEach((node) => {
      const parent = (node.parentId ? box.byId.get(node.parentId) : null) || (node.parentPath ? box.byHpath.get(node.parentPath) : null);
      if (parent && parent !== node) {
        parent.children.push(node);
      } else {
        box.children.push(node);
      }
    });
  });
  const forest = Array.from(boxes.values()).filter((box) => box.children.length).sort((left, right) => {
    const leftOrder = notebookOrder.has(left.box) ? notebookOrder.get(left.box) : Number.MAX_SAFE_INTEGER;
    const rightOrder = notebookOrder.has(right.box) ? notebookOrder.get(right.box) : Number.MAX_SAFE_INTEGER;
    return leftOrder - rightOrder || left.title.localeCompare(right.title, "zh-CN");
  });
  forest.forEach((box) => {
    sortSiblings(box.children);
    box.children.forEach((child) => assignDepth(child, 1, box.key));
    delete box.byId;
    delete box.byHpath;
    delete box.nodes;
  });
  return forest;
}
function countDocuments(forest) {
  let total = 0;
  const walk = (node) => {
    if (!node.isNotebook) {
      total += 1;
    }
    node.children.forEach(walk);
  };
  (Array.isArray(forest) ? forest : []).forEach(walk);
  return total;
}
function findAncestorKeys(forest, id) {
  const target = text(id);
  if (!target) {
    return [];
  }
  const visit = (node, chain) => {
    if (node.id && node.id === target) {
      return chain.concat(node.key);
    }
    for (const child of node.children) {
      const found = visit(child, chain.concat(node.key));
      if (found) {
        return found;
      }
    }
    return null;
  };
  for (const box of Array.isArray(forest) ? forest : []) {
    const found = visit(box, []);
    if (found) {
      return found;
    }
  }
  return [];
}
function fuzzySubsequenceScore(query, target) {
  let qi = 0;
  let firstMatch = -1;
  let prevMatch = -2;
  let gaps = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (target[ti] === query[qi]) {
      if (firstMatch < 0) {
        firstMatch = ti;
      } else {
        gaps += Math.max(0, ti - prevMatch - 1);
      }
      prevMatch = ti;
      qi++;
    }
  }
  if (qi < query.length) {
    return -1;
  }
  const spanRatio = query.length / Math.max(1, prevMatch - firstMatch + 1);
  return Math.max(0, spanRatio - gaps * 0.02 - firstMatch * 0.01);
}
function fuzzyUnorderedScore(query, target) {
  if (!query || !target || query.length > target.length) {
    return -1;
  }
  const counts = /* @__PURE__ */ new Map();
  for (const ch of query) {
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  let need = query.length;
  let left = 0;
  let best = Infinity;
  for (let right = 0; right < target.length; right++) {
    const ch = target[right];
    if (counts.has(ch)) {
      counts.set(ch, counts.get(ch) - 1);
      if (counts.get(ch) >= 0) {
        need--;
      }
    }
    while (need === 0) {
      best = Math.min(best, right - left + 1);
      const leftChar = target[left];
      if (counts.has(leftChar)) {
        counts.set(leftChar, counts.get(leftChar) + 1);
        if (counts.get(leftChar) > 0) {
          need++;
        }
      }
      left++;
    }
  }
  if (best === Infinity) {
    return -1;
  }
  return Math.max(0, query.length / best - 0.05);
}
var TITLE_SEPARATORS = /* @__PURE__ */ new Set(["-", "_", " ", "	", "/", ".", "\xB7"]);
function isTitleBoundary(rawTitle, index) {
  if (index <= 0) {
    return true;
  }
  const prev = rawTitle[index - 1];
  const current = rawTitle[index];
  if (TITLE_SEPARATORS.has(prev)) {
    return true;
  }
  const prevLower = prev >= "a" && prev <= "z";
  const currentUpper = current >= "A" && current <= "Z";
  return prevLower && currentUpper;
}
function titleBoundaryScore(rawTitle, token) {
  for (let index = 1; index <= rawTitle.length - token.length; index++) {
    if (!isTitleBoundary(rawTitle, index)) {
      continue;
    }
    if (rawTitle.slice(index, index + token.length).toLowerCase() === token) {
      const extra = rawTitle.length - index - token.length;
      return 650 - Math.min(30, extra);
    }
  }
  return -1;
}
function hpathSegmentPrefixMatch(hpath, token) {
  if (!hpath) {
    return false;
  }
  if (token.startsWith("/")) {
    return hpath.startsWith(token);
  }
  return hpath.split("/").some((segment) => segment && segment.startsWith(token));
}
function scoreWorkspaceToken(token, rawTitle, lowerTitle, hpath) {
  if (lowerTitle === token) {
    return 1e3;
  }
  if (lowerTitle.startsWith(token)) {
    return 800 - Math.min(50, lowerTitle.length - token.length);
  }
  const boundaryScore = titleBoundaryScore(rawTitle, token);
  if (boundaryScore >= 0) {
    return boundaryScore;
  }
  const titleIndex = lowerTitle.indexOf(token);
  if (titleIndex >= 0) {
    return 500 - Math.min(80, titleIndex * 2);
  }
  if (hpathSegmentPrefixMatch(hpath, token)) {
    return 400;
  }
  const hpathIndex = hpath.indexOf(token);
  if (hpathIndex >= 0) {
    return 300 - Math.min(40, hpathIndex);
  }
  const titleFuzzy = fuzzySubsequenceScore(token, lowerTitle);
  if (titleFuzzy >= 0) {
    return 100 + Math.round(titleFuzzy * 150);
  }
  const titleUnordered = fuzzyUnorderedScore(token, lowerTitle);
  if (titleUnordered >= 0) {
    return 100 + Math.round(titleUnordered * 100);
  }
  for (const segment of hpath.split("/")) {
    if (!segment) {
      continue;
    }
    const segScore = fuzzySubsequenceScore(token, segment);
    if (segScore >= 0) {
      return 50 + Math.round(segScore * 40);
    }
  }
  return -1;
}
function scoreWorkspaceMatch(query, title, hpath) {
  const q = text(query).trim().toLowerCase();
  if (!q) {
    return -1;
  }
  const rawTitle = text(title).trim();
  const lowerTitle = rawTitle.toLowerCase();
  const lowerHpath = text(hpath).trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  if (!tokens.length) {
    return -1;
  }
  if (tokens.length === 1) {
    return scoreWorkspaceToken(tokens[0], rawTitle, lowerTitle, lowerHpath);
  }
  let total = 0;
  for (const token of tokens) {
    const score = scoreWorkspaceToken(token, rawTitle, lowerTitle, lowerHpath);
    if (score < 0) {
      return -1;
    }
    total += score;
  }
  if (lowerTitle === tokens.join(" ")) {
    return 1e3;
  }
  return Math.round(total / tokens.length);
}
function searchWorkspaceRows(forest, query, limit = WORKSPACE_LIMIT) {
  const keyword = text(query).trim();
  if (!keyword) {
    return [];
  }
  const scored = [];
  const walk = (node) => {
    if (!node) {
      return;
    }
    if (!node.isNotebook) {
      const score = scoreWorkspaceMatch(keyword, node.title, node.hpath);
      if (score >= 0) {
        scored.push({
          row: {
            key: node.key,
            id: node.id,
            title: node.title,
            depth: 0,
            hasChildren: false,
            expanded: false,
            isNotebook: false,
            current: false,
            sub: breadcrumbOf(node)
          },
          score,
          order: scored.length
        });
      }
    }
    (Array.isArray(node.children) ? node.children : []).forEach(walk);
  };
  (Array.isArray(forest) ? forest : []).forEach(walk);
  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  return scored.slice(0, limit).map((entry) => entry.row);
}

// src/overlay.js
var OVERLAY_LIMIT = 400;
var lastKnownWorkspaceForest = null;
var lastKnownWorkspaceCurrentId = "";
function renderHighlightedText(value, query) {
  const source = text(value);
  const q = text(query).trim().toLowerCase();
  if (!q) {
    return escapeHtml2(source);
  }
  const tokens = Array.from(new Set(q.split(/\s+/).filter((t) => t.length >= 1))).filter((token) => source.toLowerCase().includes(token)).sort((a, b) => b.length - a.length);
  if (!tokens.length) {
    return escapeHtml2(source);
  }
  const pattern = new RegExp(`(${tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return source.split(pattern).map((part) => {
    const lower = part.toLowerCase();
    const hit = tokens.some((token) => lower === token);
    return hit ? `<mark class="sad-overlay__mark">${escapeHtml2(part)}</mark>` : escapeHtml2(part);
  }).join("");
}
function escapeHtml2(value) {
  return text(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function findNodeInForest(forest, id) {
  const target = text(id);
  if (!target) {
    return null;
  }
  const list = Array.isArray(forest) ? forest : [];
  for (const node of list) {
    if (!node) {
      continue;
    }
    if (!node.isNotebook && text(node.id) === target) {
      return node;
    }
    const found = findNodeInForest(node.children, target);
    if (found) {
      return found;
    }
  }
  return null;
}
function collectSubtreeIds(node, ids = []) {
  if (!node) {
    return ids;
  }
  if (!node.isNotebook && node.id) {
    ids.push(text(node.id));
  }
  (Array.isArray(node.children) ? node.children : []).forEach((child) => collectSubtreeIds(child, ids));
  return ids;
}
function removeNodeFromForest(forest, id) {
  const target = text(id);
  const list = Array.isArray(forest) ? forest : [];
  if (!target) {
    return list.slice();
  }
  let changed = false;
  const next = [];
  for (const node of list) {
    if (!node) {
      continue;
    }
    if (!node.isNotebook && text(node.id) === target) {
      changed = true;
      continue;
    }
    const prevChildren = Array.isArray(node.children) ? node.children : [];
    const children = removeNodeFromForest(prevChildren, target);
    const childChanged = children.length !== prevChildren.length || children.some((child, index) => child !== prevChildren[index]);
    if (childChanged) {
      changed = true;
      next.push({ ...node, children });
    } else {
      next.push(node);
    }
  }
  return changed ? next : list;
}
function renameNodeInForest(forest, id, title) {
  const target = text(id);
  const nextTitle = text(title);
  const list = Array.isArray(forest) ? forest : [];
  if (!target || !nextTitle) {
    return list.slice();
  }
  let changed = false;
  const next = list.map((node) => {
    if (!node) {
      return node;
    }
    if (!node.isNotebook && text(node.id) === target) {
      changed = true;
      return { ...node, title: nextTitle };
    }
    const prevChildren = Array.isArray(node.children) ? node.children : [];
    const children = renameNodeInForest(prevChildren, target, nextTitle);
    const childChanged = children.some((child, index) => child !== prevChildren[index]) || children.length !== prevChildren.length;
    if (childChanged) {
      changed = true;
      return { ...node, children };
    }
    return node;
  });
  return changed ? next : list.slice();
}
function collectVisibleRows(forest, expanded, currentId) {
  const rows = [];
  const walk = (nodes, depth) => {
    (Array.isArray(nodes) ? nodes : []).forEach((node) => {
      if (!node || !node.key) {
        return;
      }
      const isExpanded = expanded && expanded.has(node.key);
      const hasChildren = Boolean(node.children && node.children.length);
      rows.push({
        key: node.key,
        id: node.id,
        title: node.title,
        depth,
        hasChildren,
        expanded: Boolean(isExpanded && hasChildren),
        isNotebook: Boolean(node.isNotebook),
        current: Boolean(node.id) && node.id === currentId,
        sub: ""
      });
      if (isExpanded && hasChildren) {
        walk(node.children, depth + 1);
      }
    });
  };
  walk(forest, 0);
  return rows;
}
var DirectoryOverlay = class {
  constructor(plugin) {
    this.plugin = plugin;
    this.element = null;
    this.input = null;
    this.list = null;
    this.scope = null;
    this.context = null;
    this.forest = [];
    this.expanded = /* @__PURE__ */ new Set();
    this.currentId = "";
    this.rows = [];
    this.visible = [];
    this.activeIndex = 0;
    this.query = "";
    this.loading = false;
    this.scrollToCurrent = false;
    this.previousFocus = null;
    this.pendingRemovals = /* @__PURE__ */ new Map();
    this.pendingRenames = /* @__PURE__ */ new Map();
    this.followupTimer = null;
    this.dragState = { sourceId: "", targetKey: "", position: "" };
    this.onKeydownBound = (event) => this.onKeydown(event);
  }
  get isOpen() {
    return Boolean(this.element);
  }
  open(context) {
    this.context = context || null;
    this.previousFocus = document.activeElement;
    if (!this.element) {
      this.build();
    }
    this.query = "";
    if (this.input) {
      this.input.value = "";
    }
    this.dragState = { sourceId: "", targetKey: "", position: "" };
    this.activeIndex = 0;
    const hadCache = Array.isArray(lastKnownWorkspaceForest) && lastKnownWorkspaceForest.length > 0;
    if (hadCache) {
      const currentId = text(context && context.id) || lastKnownWorkspaceCurrentId;
      this.forest = this.applyPendingToForest(lastKnownWorkspaceForest);
      this.currentId = currentId;
      this.loading = false;
      this.expanded = new Set(findAncestorKeys(this.forest, currentId));
      this.scrollToCurrent = true;
      this.applyFilter();
      this.scope && (this.scope.textContent = this.formatScopeText());
    } else {
      this.forest = [];
      this.expanded = /* @__PURE__ */ new Set();
      this.currentId = "";
      this.loading = true;
      this.scrollToCurrent = false;
      if (this.scope) {
        this.scope.textContent = "\u6B63\u5728\u52A0\u8F7D\u2026";
      }
      this.applyFilter();
    }
    if (this.followupTimer) {
      clearTimeout(this.followupTimer);
      this.followupTimer = null;
    }
    document.addEventListener("keydown", this.onKeydownBound, true);
    window.setTimeout(() => {
      if (this.input) {
        this.input.focus();
      }
    }, 0);
  }
  formatScopeText() {
    const total = countDocuments(this.forest);
    return total ? `${total} \u7BC7\u6587\u6863 \xB7 ${this.forest.length} \u4E2A\u7B14\u8BB0\u672C` : "";
  }
  setWorkspace(forest, currentId) {
    const incoming = Array.isArray(forest) ? forest : [];
    if (incoming.length) {
      lastKnownWorkspaceForest = incoming;
    }
    lastKnownWorkspaceCurrentId = text(currentId);
    const prevActiveKey = this.visible && this.visible[this.activeIndex] ? this.visible[this.activeIndex].key : "";
    const hadRendered = Boolean(this.forest && this.forest.length && !this.loading);
    const prevExpanded = new Set(this.expanded || []);
    this.forest = this.applyPendingToForest(incoming);
    if (typeof currentId === "string" && currentId) {
      this.currentId = currentId;
    }
    this.loading = false;
    if (hadRendered) {
      this.expanded = prevExpanded;
      this.scrollToCurrent = false;
    } else {
      this.expanded = new Set(findAncestorKeys(this.forest, this.currentId));
      this.scrollToCurrent = true;
    }
    if (this.scope) {
      this.scope.textContent = this.formatScopeText();
    }
    this.applyFilter();
    if (hadRendered) {
      const keyIndex = prevActiveKey ? this.visible.findIndex((row) => row.key === prevActiveKey) : -1;
      if (keyIndex >= 0) {
        this.activeIndex = keyIndex;
      } else {
        this.activeIndex = Math.min(Math.max(0, this.activeIndex), Math.max(0, this.visible.length - 1));
      }
      this.renderList();
    } else {
      const curIndex = this.visible.findIndex((row) => row.current);
      if (curIndex >= 0) {
        this.activeIndex = curIndex;
      }
      this.renderList();
    }
  }
  showError(message) {
    this.loading = false;
    this.visible = [];
    this.rows = [];
    if (this.scope) {
      this.scope.textContent = "";
    }
    if (this.list) {
      this.list.innerHTML = '<div class="sad-overlay__empty">' + escapeHtml2(message || "\u52A0\u8F7D\u5DE5\u4F5C\u7A7A\u95F4\u76EE\u5F55\u5931\u8D25") + "</div>";
    }
  }
  applyFilter() {
    if (this.query.trim()) {
      this.visible = searchWorkspaceRows(this.forest, this.query, OVERLAY_LIMIT);
    } else {
      this.visible = collectVisibleRows(this.forest, this.expanded, this.currentId);
    }
    if (this.activeIndex >= this.visible.length) {
      this.activeIndex = Math.max(0, this.visible.length - 1);
    }
    this.renderList();
  }
  build() {
    const wrapper = document.createElement("div");
    wrapper.className = "sad-overlay";
    wrapper.innerHTML = `
  <div class="sad-overlay__backdrop" data-sad-overlay-close></div>
  <div class="sad-overlay__panel" role="dialog" aria-modal="true" aria-label="\u5FEB\u901F\u76EE\u5F55">
    <div class="sad-overlay__head">
      <input class="sad-overlay__search b3-text-field" type="text" placeholder="\u641C\u7D22\u6574\u4E2A\u5DE5\u4F5C\u7A7A\u95F4\u7684\u6587\u6863\u2026" aria-label="\u641C\u7D22\u6587\u6863">
      <span class="sad-overlay__scope"></span>
    </div>
    <div class="sad-overlay__list" role="listbox" aria-label="\u76EE\u5F55\u6587\u6863"></div>
    <div class="sad-overlay__foot">\u2191\u2193 \u9009\u62E9 \xB7 \u2190\u2192 \u6298\u53E0/\u5C55\u5F00 \xB7 Enter \u6253\u5F00 \xB7 \u62D6\u62FD\u79FB\u52A8 \xB7 \u53F3\u952E\u66F4\u591A \xB7 Esc \u5173\u95ED</div>
  </div>`;
    wrapper.addEventListener("mousedown", (event) => {
      if (event.target && event.target.closest && event.target.closest("[data-sad-overlay-close]")) {
        event.preventDefault();
        this.close();
      }
    });
    wrapper.addEventListener("mouseover", (event) => {
      const row = event.target && event.target.closest ? event.target.closest("[data-sad-overlay-row]") : null;
      if (!row) {
        return;
      }
      const index = this.visible.findIndex((entry) => entry.key === row.getAttribute("data-sad-overlay-row"));
      if (index >= 0 && index !== this.activeIndex) {
        this.activeIndex = index;
        this.syncActive();
      }
    });
    wrapper.addEventListener("click", (event) => {
      const target = event.target;
      if (!target || !target.closest) {
        return;
      }
      const row = target.closest("[data-sad-overlay-row]");
      if (!row) {
        return;
      }
      event.preventDefault();
      const key = row.getAttribute("data-sad-overlay-row");
      const index = this.visible.findIndex((entry) => entry.key === key);
      if (index >= 0) {
        this.activeIndex = index;
      }
      const toggle = target.closest("[data-sad-overlay-toggle]");
      if (toggle) {
        this.syncActive();
        this.toggle(key);
        return;
      }
      const item = this.visible.find((entry) => entry.key === key);
      if (!item) {
        return;
      }
      this.pick(item.id);
    });
    wrapper.addEventListener("contextmenu", (event) => {
      this.openContextMenu(event);
    });
    wrapper.addEventListener("dragstart", (event) => this.onDragStart(event));
    wrapper.addEventListener("dragover", (event) => this.onDragOver(event));
    wrapper.addEventListener("dragleave", (event) => this.onDragLeave(event));
    wrapper.addEventListener("drop", (event) => this.onDrop(event));
    wrapper.addEventListener("dragend", () => this.clearDragVisual());
    this.input = wrapper.querySelector(".sad-overlay__search");
    this.list = wrapper.querySelector(".sad-overlay__list");
    this.scope = wrapper.querySelector(".sad-overlay__scope");
    this.input.addEventListener("input", () => {
      this.query = this.input.value;
      this.activeIndex = 0;
      if (this.list) {
        this.list.scrollTop = 0;
      }
      this.applyFilter();
    });
    document.body.appendChild(wrapper);
    this.element = wrapper;
  }
  captureListAnchor() {
    if (!this.list || typeof this.list.getBoundingClientRect !== "function") {
      return null;
    }
    const listRect = this.list.getBoundingClientRect();
    const rows = this.list.querySelectorAll("[data-sad-overlay-row]");
    for (const el of rows) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom > listRect.top) {
        return { key: el.getAttribute("data-sad-overlay-row"), offset: rect.top - listRect.top };
      }
    }
    return { key: "", scrollTop: this.list.scrollTop || 0 };
  }
  restoreListAnchor(anchor) {
    if (!this.list || !anchor) {
      return;
    }
    if (anchor.key) {
      const safe = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(anchor.key) : anchor.key;
      const el = typeof this.list.querySelector === "function" ? this.list.querySelector(`[data-sad-overlay-row="${safe}"]`) : null;
      if (el && typeof el.getBoundingClientRect === "function") {
        const listRect = this.list.getBoundingClientRect();
        this.list.scrollTop += el.getBoundingClientRect().top - listRect.top - anchor.offset;
        return;
      }
    }
    if (typeof anchor.scrollTop === "number") {
      this.list.scrollTop = anchor.scrollTop;
    }
  }
  renderList(options = {}) {
    if (!this.list) {
      return;
    }
    const keepAnchor = options.preserveScroll !== false && !this.scrollToCurrent;
    const anchor = keepAnchor ? this.captureListAnchor() : null;
    if (!this.visible.length) {
      const empty = this.loading ? "\u6B63\u5728\u52A0\u8F7D\u2026" : this.forest.length ? "\u6CA1\u6709\u5339\u914D\u7684\u6587\u6863" : "\u6CA1\u6709\u53EF\u663E\u793A\u7684\u6587\u6863";
      this.list.innerHTML = '<div class="sad-overlay__empty">' + empty + "</div>";
      if (anchor) this.restoreListAnchor(anchor);
      return;
    }
    this.list.innerHTML = this.visible.map((row, index) => {
      const classes = ["sad-overlay__row"];
      if (index === this.activeIndex) {
        classes.push("is-active");
      }
      if (row.current) {
        classes.push("is-current");
      }
      if (row.isNotebook) {
        classes.push("sad-overlay__row--box");
      }
      const twisty = row.hasChildren ? row.expanded ? "\u25BE" : "\u25B8" : "";
      const sub = row.sub ? `<span class="sad-overlay__sub">${escapeHtml2(row.sub)}</span>` : "";
      const badge = row.current ? '<span class="sad-overlay__badge">\u5F53\u524D</span>' : "";
      const draggable = !row.isNotebook && row.id ? ' draggable="true"' : "";
      const titleHtml = row.isNotebook ? escapeHtml2(row.title) : renderHighlightedText(row.title, this.query);
      return `
    <button class="${classes.join(" ")}" type="button" role="option"${draggable} aria-selected="${index === this.activeIndex}" data-sad-overlay-row="${escapeHtml2(row.key)}" style="padding-left:${8 + row.depth * 16}px">
      <span class="sad-overlay__twisty"${row.hasChildren ? ` data-sad-overlay-toggle="${escapeHtml2(row.key)}"` : ""}>${twisty}</span>
      <span class="sad-overlay__body">
        <span class="sad-overlay__title">${titleHtml}</span>
        ${sub}
      </span>
      ${badge}
    </button>`;
    }).join("");
    if (this.scrollToCurrent || options.preserveScroll === false) {
      this.scrollActive();
    } else if (anchor) {
      this.restoreListAnchor(anchor);
    }
  }
  rowDataFromElement(rowEl) {
    if (!rowEl) {
      return null;
    }
    const key = rowEl.getAttribute("data-sad-overlay-row");
    return this.visible.find((row) => row.key === key) || null;
  }
  dropPositionForTarget(row, rowEl, event) {
    if (!row) {
      return "";
    }
    if (row.isNotebook || this.query.trim()) {
      return "inside";
    }
    const rect = rowEl.getBoundingClientRect();
    const ratio = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.5;
    if (ratio < 0.3) {
      return "before";
    }
    if (ratio > 0.7) {
      return "after";
    }
    return "inside";
  }
  clearDragVisual() {
    this.dragState = { sourceId: "", targetKey: "", position: "" };
    if (this.list && typeof this.list.querySelectorAll === "function") {
      this.list.querySelectorAll(".is-dragging, .is-drop-inside, .is-drop-before, .is-drop-after").forEach((el) => {
        el.classList.remove("is-dragging", "is-drop-inside", "is-drop-before", "is-drop-after");
      });
    }
  }
  onDragStart(event) {
    const target = event.target;
    const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
    const row = this.rowDataFromElement(rowEl);
    if (!row || row.isNotebook || !row.id || this.loading) {
      event.preventDefault();
      return;
    }
    if (!this.dragState || !this.dragState.sourceId || this.dragState.sourceId !== row.id) {
      this.clearDragVisual();
    }
    this.dragState = { sourceId: row.id, targetKey: "", position: "" };
    rowEl.classList.add("is-dragging");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", row.id);
    }
  }
  onDragOver(event) {
    const sourceId = this.dragState && this.dragState.sourceId || "";
    if (!sourceId) {
      return;
    }
    const target = event.target;
    const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
    const row = this.rowDataFromElement(rowEl);
    if (!rowEl || !row) {
      this.clearDropTargetClasses();
      return;
    }
    const position = this.dropPositionForTarget(row, rowEl, event);
    const check = evaluateForestDrop(this.forest, sourceId, row.id, position);
    if (!check || !check.ok) {
      this.clearDropTargetClasses();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "none";
      }
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    this.clearDropTargetClasses();
    this.dragState.targetKey = row.key;
    this.dragState.position = position;
    rowEl.classList.add(`is-drop-${position}`);
  }
  clearDropTargetClasses() {
    if (this.dragState) {
      this.dragState.targetKey = "";
      this.dragState.position = "";
    }
    if (this.list && typeof this.list.querySelectorAll === "function") {
      this.list.querySelectorAll(".is-drop-inside, .is-drop-before, .is-drop-after").forEach((el) => {
        el.classList.remove("is-drop-inside", "is-drop-before", "is-drop-after");
      });
    }
  }
  onDragLeave(event) {
    const target = event.target;
    const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
    if (!rowEl) {
      return;
    }
    if (event.relatedTarget && rowEl.contains(event.relatedTarget)) {
      return;
    }
    if (this.dragState && rowEl.getAttribute("data-sad-overlay-row") === this.dragState.targetKey) {
      this.clearDropTargetClasses();
    }
  }
  onDrop(event) {
    const sourceId = this.dragState && this.dragState.sourceId || "";
    if (!sourceId) {
      return;
    }
    const target = event.target;
    const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
    const row = this.rowDataFromElement(rowEl);
    const position = this.dragState && this.dragState.position || this.dropPositionForTarget(row, rowEl, event);
    this.clearDragVisual();
    if (!rowEl || !row) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.requestMoveDocument(sourceId, row.id, position);
  }
  async requestMoveDocument(sourceId, targetId, position) {
    const check = evaluateForestDrop(this.forest, sourceId, targetId, position);
    if (!check || !check.ok) {
      return false;
    }
    const source = findForestNode(this.forest, sourceId);
    const target = findForestNode(this.forest, targetId);
    if (!source || !target) {
      return false;
    }
    const relation = position === "inside" ? "\u5185\uFF0C\u4F5C\u4E3A\u5B83\u7684\u5B50\u6587\u6863" : position === "before" ? "\u4E0A\u65B9\uFF08\u540C\u4E00\u5C42\u7EA7\uFF09" : "\u4E0B\u65B9\uFF08\u540C\u4E00\u5C42\u7EA7\uFF09";
    const confirmConfig = this.plugin && this.plugin.config || {};
    if (confirmConfig.confirmMove === false) {
      return this.performMoveDocument(source, target, position, relation);
    }
    return new Promise((resolve) => {
      const dialog = showMoveConfirm({
        sourceTitle: source.title,
        targetTitle: target.title,
        relation
      }, async ({ dontAsk } = {}) => {
        try {
          if (dontAsk && this.plugin && typeof this.plugin.updateConfig === "function") {
            await this.plugin.updateConfig({ ...this.plugin.config, confirmMove: false });
          }
          const moved = await this.performMoveDocument(source, target, position, relation);
          resolve(moved);
        } catch (error) {
          resolve(false);
        }
      });
      raiseDialogAboveOverlay(dialog);
      const cancel = dialog && dialog.element ? dialog.element.querySelector("[data-sad-move-cancel]") : null;
      if (cancel) {
        cancel.addEventListener("click", () => resolve(false));
      }
    });
  }
  async performMoveDocument(source, target, position, relation) {
    try {
      if (position === "inside") {
        const toID = moveTargetApiId(this.forest, target.id, "inside") || target.id;
        await moveDocsByID([source.id], toID);
      } else {
        const result = await reorderDocs([source.id], target.id, position);
        if (result && result.changed === false) {
          (0, import_siyuan4.showMessage)(result.conflict ? "\u540C\u7EA7\u6392\u5E8F\u5B58\u5728\u81EA\u5B9A\u4E49\u6392\u5E8F\u51B2\u7A81\uFF0C\u8BF7\u5148\u5728\u601D\u6E90\u6587\u6863\u6811\u4E2D\u8C03\u6574\u6392\u5E8F" : "\u76EE\u5F55\u987A\u5E8F\u6CA1\u6709\u53D8\u5316");
          return false;
        }
      }
      this.forest = applyForestMove(this.forest, source.id, target.id, position);
      if (this.plugin && this.plugin.workspaceForest) {
        this.plugin.workspaceForest = null;
        this.plugin.workspaceForestAt = 0;
      }
      if (position === "inside") {
        this.expanded.add(target.isNotebook ? target.key : target.id);
      }
      this.applyFilter();
      (0, import_siyuan4.showMessage)(`\u5DF2\u5C06\u300C${source.title}\u300D\u79FB\u52A8\u5230\u300C${target.title}\u300D${relation}`);
      this.scheduleFollowupRefresh();
      return true;
    } catch (error) {
      console.error("[siyuan-auto-directory] \u79FB\u52A8\u6587\u6863\u5931\u8D25", error);
      (0, import_siyuan4.showMessage)("\u79FB\u52A8\u6587\u6863\u5931\u8D25\uFF1A" + (error && error.message ? error.message : String(error)));
      return false;
    }
  }
  toggle(key) {
    const target = text(key);
    if (!target) {
      return;
    }
    if (this.expanded.has(target)) {
      this.expanded.delete(target);
    } else {
      this.expanded.add(target);
    }
    if (this.query.trim()) {
      this.query = "";
      if (this.input) {
        this.input.value = "";
      }
    }
    this.applyFilter();
  }
  move(delta) {
    if (!this.visible.length) {
      return;
    }
    const next = this.activeIndex + delta;
    this.activeIndex = Math.max(0, Math.min(this.visible.length - 1, next));
    this.syncActive();
    this.renderList({ preserveScroll: false });
  }
  syncActive() {
    if (!this.list) {
      return;
    }
    const items = this.list.querySelectorAll(".sad-overlay__row");
    items.forEach((element, index) => {
      const active = index === this.activeIndex;
      element.classList.toggle("is-active", active);
      element.setAttribute("aria-selected", String(active));
    });
  }
  scrollActive() {
    if (!this.list || typeof this.list.getBoundingClientRect !== "function") {
      return;
    }
    const center = this.scrollToCurrent;
    this.scrollToCurrent = false;
    const target = center && this.list.querySelector(".is-current") || this.list.querySelector(".is-active");
    if (!target || typeof target.getBoundingClientRect !== "function") {
      return;
    }
    const listRect = this.list.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    if (center) {
      this.list.scrollTop += rect.top - listRect.top - (this.list.clientHeight - rect.height) / 2;
      return;
    }
    if (rect.top < listRect.top) {
      this.list.scrollTop += rect.top - listRect.top;
    } else if (rect.bottom > listRect.bottom) {
      this.list.scrollTop += rect.bottom - listRect.bottom;
    }
  }
  expandActive(expand) {
    const row = this.visible[this.activeIndex];
    if (!row) {
      return;
    }
    if (expand && row.hasChildren && !row.expanded) {
      this.toggle(row.key);
      return;
    }
    if (!expand && row.expanded) {
      this.toggle(row.key);
    }
  }
  pick(id) {
    const target = text(id);
    if (!target) {
      return;
    }
    this.close();
    this.plugin.openDocument(target);
  }
  get sharedMenu() {
    if (typeof window === "undefined" || !window.siyuan || !window.siyuan.menus) {
      return null;
    }
    return window.siyuan.menus.menu || null;
  }
  removeContextMenu() {
    const menu = this.sharedMenu;
    if (!menu) {
      return;
    }
    if (menu.removeCB) {
      menu.removeCB();
      menu.removeCB = void 0;
    }
    menu.remove();
  }
  openContextMenu(event) {
    const target = event && event.target;
    const row = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
    if (!row) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const key = row.getAttribute("data-sad-overlay-row");
    const index = this.visible.findIndex((entry) => entry.key === key);
    const item = index >= 0 ? this.visible[index] : null;
    this.removeContextMenu();
    if (!item || item.isNotebook || !item.id) {
      return;
    }
    this.activeIndex = index;
    this.syncActive();
    const menu = this.sharedMenu;
    if (!menu) {
      return;
    }
    menu.addItem({
      icon: "iconCopy",
      label: languageText("copy", "\u590D\u5236"),
      type: "submenu",
      submenu: buildCopySubmenuItems((kind) => this.copyItem(kind, item))
    });
    menu.addItem({
      icon: "iconEdit",
      label: languageText("rename", "\u91CD\u547D\u540D"),
      click: () => this.openRenameDialog(item)
    });
    menu.addItem({
      icon: "iconTrashcan",
      label: languageText("delete", "\u5220\u9664"),
      click: () => this.confirmRemoveItem(item)
    });
    menu.popup({ x: event.clientX, y: event.clientY });
    raisePopupAboveOverlay(menu.element);
  }
  async copyItem(kind, item) {
    const id = item && item.id ? String(item.id) : "";
    if (!id) {
      (0, import_siyuan4.showMessage)("\u590D\u5236\u5931\u8D25\uFF1A\u7F3A\u5C11\u6587\u6863 ID");
      return false;
    }
    if (kind === "copyID" || kind === "copyProtocol") {
      return this.writeCopyValue(formatCopyContent(kind, id), kind === "copyID" ? "\u5DF2\u590D\u5236 ID\uFF1A" : "\u5DF2\u590D\u5236\u94FE\u63A5\uFF1A");
    }
    try {
      const extras = {};
      if (kind === "copyHPath") {
        extras.hPath = await getHPath(id);
      } else if (kind === "copyProtocolInMd" || kind === "copyBlockRef") {
        extras.refText = await getRefText(id);
      } else {
        return false;
      }
      const content = formatCopyContent(kind, id, extras);
      if (!content) {
        (0, import_siyuan4.showMessage)("\u590D\u5236\u5931\u8D25\uFF1A\u672A\u83B7\u53D6\u5230\u6709\u6548\u5185\u5BB9");
        return false;
      }
      return await this.writeCopyValue(content, "\u5DF2\u590D\u5236\uFF1A");
    } catch (error) {
      (0, import_siyuan4.showMessage)("\u590D\u5236\u5931\u8D25\uFF1A" + (error && error.message ? error.message : String(error)));
      return false;
    }
  }
  async writeCopyValue(content, prefix) {
    if (!content) {
      (0, import_siyuan4.showMessage)("\u590D\u5236\u5931\u8D25\uFF1A\u5185\u5BB9\u4E3A\u7A7A");
      return false;
    }
    const ok = await writeClipboardText(content);
    if (!ok) {
      (0, import_siyuan4.showMessage)("\u590D\u5236\u5931\u8D25\uFF1A\u65E0\u6CD5\u5199\u5165\u526A\u8D34\u677F");
      return false;
    }
    const display = content.length > 120 ? content.slice(0, 120) + "\u2026" : content;
    (0, import_siyuan4.showMessage)(prefix + display);
    return true;
  }
  openRenameDialog(item) {
    return (async () => {
      let pathInfo;
      try {
        pathInfo = await (0, import_siyuan4.fetchSyncPost)("/api/filetree/getPathByID", { id: item.id });
      } catch (error) {
        (0, import_siyuan4.showMessage)("\u8BFB\u53D6\u6587\u6863\u8DEF\u5F84\u5931\u8D25\uFF1A" + (error && error.message ? error.message : String(error)));
        return null;
      }
      if (!pathInfo || pathInfo.code !== 0 || !pathInfo.data) {
        (0, import_siyuan4.showMessage)("\u8BFB\u53D6\u6587\u6863\u8DEF\u5F84\u5931\u8D25\uFF1A" + (pathInfo && pathInfo.msg || ""));
        return null;
      }
      const { path, notebook } = pathInfo.data;
      if (!path || !notebook) {
        (0, import_siyuan4.showMessage)("\u8BFB\u53D6\u6587\u6863\u8DEF\u5F84\u5931\u8D25\uFF1A\u8DEF\u5F84\u4FE1\u606F\u4E0D\u5B8C\u6574");
        return null;
      }
      let oldTitle = item.title || "";
      try {
        const info = await getDocInfo(item.id);
        const title = info && (info.ial && info.ial.title || info.name);
        if (title) {
          oldTitle = title;
        }
      } catch {
      }
      const dialog = new import_siyuan4.Dialog({
        title: "\u91CD\u547D\u540D",
        content: `<div class="b3-dialog__content">
  <input class="b3-text-field fn__block" type="text" value="${escapeHtml2(oldTitle)}" aria-label="\u65B0\u6807\u9898">
</div>
<div class="b3-dialog__action">
  <button class="b3-button b3-button--cancel" type="button" data-sad-rename-cancel>${languageText("cancel", "\u53D6\u6D88")}</button>
  <div class="fn__space"></div>
  <button class="b3-button b3-button--text" type="button" data-sad-rename-ok>${languageText("rename", "\u91CD\u547D\u540D")}</button>
</div>`,
        width: "420px",
        height: "auto"
      });
      raiseDialogAboveOverlay(dialog);
      const input = dialog.element.querySelector("input");
      const cancelButton = dialog.element.querySelector("[data-sad-rename-cancel]");
      const okButton = dialog.element.querySelector("[data-sad-rename-ok]");
      if (input) {
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !event.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            if (okButton) {
              okButton.click();
            }
          } else if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            dialog.destroy();
          }
        });
      }
      if (cancelButton) {
        cancelButton.addEventListener("click", () => dialog.destroy());
      }
      if (okButton) {
        okButton.addEventListener("click", async () => {
          const title = input ? input.value.trim() : "";
          if (!title || title === oldTitle) {
            dialog.destroy();
            return;
          }
          okButton.disabled = true;
          try {
            await this.renameDocument(pathInfo.data, title, item.id);
            dialog.destroy();
          } catch (error) {
            okButton.disabled = false;
            (0, import_siyuan4.showMessage)("\u91CD\u547D\u540D\u5931\u8D25\uFF1A" + (error && error.message ? error.message : String(error)));
          }
        });
      }
      const focusRenameInput = () => {
        if (!input) {
          return;
        }
        input.focus();
        if (typeof input.select === "function") {
          try {
            input.select();
          } catch {
          }
        }
      };
      focusRenameInput();
      if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
        window.setTimeout(() => {
          if (input && input.isConnected) {
            focusRenameInput();
          }
        }, 60);
      }
      return dialog;
    })();
  }
  async renameDocument(pathInfo, title, docId) {
    await renameDoc(pathInfo.notebook, pathInfo.path, title);
    const targetId = text(docId) || text(pathInfo && pathInfo.id);
    this.applyOptimisticRename(targetId, title);
    this.refreshAfterAction().catch((error) => {
      console.warn("[siyuan-auto-directory] \u540E\u53F0\u5237\u65B0\u5FEB\u901F\u76EE\u5F55\u5931\u8D25", error);
    });
    (0, import_siyuan4.showMessage)("\u5DF2\u91CD\u547D\u540D");
  }
  applyOptimisticRename(id, title) {
    const targetId = text(id);
    const nextTitle = text(title);
    if (!targetId || !nextTitle) {
      return false;
    }
    if (!this.pendingRenames) {
      this.pendingRenames = /* @__PURE__ */ new Map();
    }
    this.pendingRenames.set(targetId, { title: nextTitle, at: Date.now() });
    if (this.pendingRemovals) {
      this.pendingRemovals.delete(targetId);
    }
    this.forest = renameNodeInForest(this.forest, targetId, nextTitle);
    this.applyFilter();
    this.invalidatePluginForestCache();
    return true;
  }
  invalidatePluginForestCache() {
    if (this.plugin && this.plugin.workspaceForest && (this.pendingRemovals && this.pendingRemovals.size || this.pendingRenames && this.pendingRenames.size)) {
      this.plugin.workspaceForest = null;
      this.plugin.workspaceForestAt = 0;
    }
  }
  applyPendingToForest(inputForest) {
    let forest = Array.isArray(inputForest) ? inputForest : [];
    if (this.pendingRemovals) {
      for (const id of this.pendingRemovals.keys()) {
        if (findNodeInForest(forest, id)) {
          forest = removeNodeFromForest(forest, id);
        }
      }
    }
    if (this.pendingRenames) {
      for (const [id, entry] of this.pendingRenames.entries()) {
        if (Date.now() - entry.at > 1e4) {
          this.pendingRenames.delete(id);
          continue;
        }
        const node = findNodeInForest(forest, id);
        if (node && node.title !== entry.title) {
          forest = renameNodeInForest(forest, id, entry.title);
        }
      }
    }
    return forest;
  }
  applyOptimisticRemoval(item) {
    const targetId = item && item.id ? text(item.id) : "";
    if (!targetId) {
      return [];
    }
    const node = findNodeInForest(this.forest, targetId) || item;
    const allRemovedIds = Array.from(/* @__PURE__ */ new Set([targetId, ...collectSubtreeIds(node)]));
    this.forest = removeNodeFromForest(this.forest, targetId);
    if (this.expanded) {
      allRemovedIds.forEach((id) => this.expanded.delete(id));
    }
    if (!this.pendingRemovals) {
      this.pendingRemovals = /* @__PURE__ */ new Map();
    }
    allRemovedIds.forEach((id) => this.pendingRemovals.set(id, Date.now()));
    if (this.pendingRenames) {
      allRemovedIds.forEach((id) => this.pendingRenames.delete(id));
    }
    if (this.currentId && allRemovedIds.includes(this.currentId)) {
      this.currentId = "";
    }
    this.applyFilter();
    this.invalidatePluginForestCache();
    return allRemovedIds;
  }
  confirmRemoveItem(item) {
    (0, import_siyuan4.confirm)("\u5220\u9664\u6587\u6863", `\u5C06\u5220\u9664\u300C${item.title}\u300D\uFF0C\u786E\u8BA4\u5417\uFF1F`, async () => {
      try {
        const data = await getDocPath(item.id);
        if (!data || !data.path) {
          (0, import_siyuan4.showMessage)("\u6CA1\u6709\u627E\u5230\u53EF\u5220\u9664\u7684\u6587\u6863\u8DEF\u5F84");
          return;
        }
        await removeDocuments([data.path]);
        this.applyOptimisticRemoval(item);
        this.refreshAfterAction().catch((error) => {
          console.warn("[siyuan-auto-directory] \u540E\u53F0\u5237\u65B0\u5FEB\u901F\u76EE\u5F55\u5931\u8D25", error);
        });
        (0, import_siyuan4.showMessage)("\u5DF2\u5220\u9664");
      } catch (error) {
        console.error("[siyuan-auto-directory] \u5220\u9664\u6587\u6863\u5931\u8D25", error);
        (0, import_siyuan4.showMessage)("\u5220\u9664\u5931\u8D25\uFF1A" + (error && error.message ? error.message : String(error)));
      }
    });
  }
  async reconcileForest(loadedForest) {
    let forest = Array.isArray(loadedForest) ? loadedForest : [];
    const now = Date.now();
    if (!this.pendingRemovals) {
      this.pendingRemovals = /* @__PURE__ */ new Map();
    }
    if (!this.pendingRenames) {
      this.pendingRenames = /* @__PURE__ */ new Map();
    }
    const pendingRemovals = this.pendingRemovals;
    const pendingRenames = this.pendingRenames;
    let needFollowup = false;
    for (const [id, state] of Array.from(pendingRemovals.entries())) {
      const st = typeof state === "object" && state ? state : { at: Number(state) || Date.now(), confirmed: 0 };
      pendingRemovals.set(id, st);
      try {
        const check = await (0, import_siyuan4.fetchSyncPost)("/api/filetree/getPathByID", { id }, void 0, false);
        if (check && check.code === 0 && check.data && check.data.path) {
          pendingRemovals.delete(id);
          (0, import_siyuan4.showMessage)("\u5220\u9664\u672A\u751F\u6548\uFF0C\u6587\u6863\u4ECD\u5B58\u5728\uFF1A" + id);
          continue;
        }
        if (findNodeInForest(forest, id)) {
          forest = removeNodeFromForest(forest, id);
          st.confirmed = 0;
          needFollowup = true;
        } else {
          st.confirmed = (st.confirmed || 0) + 1;
          if (st.confirmed >= 2) {
            pendingRemovals.delete(id);
          }
        }
      } catch {
        if (findNodeInForest(forest, id)) {
          forest = removeNodeFromForest(forest, id);
          needFollowup = true;
        }
      }
    }
    for (const [id, entry] of Array.from(pendingRenames.entries())) {
      const node = findNodeInForest(forest, id);
      if (!node) {
        pendingRenames.delete(id);
        continue;
      }
      if (node.title === entry.title) {
        pendingRenames.delete(id);
        continue;
      }
      if (now - entry.at > 1e4) {
        pendingRenames.delete(id);
        continue;
      }
      let fileTreeTitle = "";
      try {
        const hPath = await getHPath(id);
        if (typeof hPath === "string" && hPath) {
          const segments = hPath.split("/").filter(Boolean);
          fileTreeTitle = segments.length ? segments[segments.length - 1] : "";
        }
      } catch {
        fileTreeTitle = "";
      }
      if (fileTreeTitle === entry.title || !fileTreeTitle) {
        forest = renameNodeInForest(forest, id, entry.title);
        needFollowup = true;
      } else {
        pendingRenames.delete(id);
        (0, import_siyuan4.showMessage)("\u91CD\u547D\u540D\u672A\u751F\u6548\uFF0C\u5DF2\u6062\u590D\u539F\u6807\u9898\uFF1A" + node.title);
      }
    }
    if (needFollowup) {
      this.scheduleFollowupRefresh();
    }
    return forest;
  }
  scheduleFollowupRefresh() {
    if (this.followupTimer || !this.isOpen) {
      return;
    }
    const timer = setTimeout(() => {
      this.followupTimer = null;
      if (!this.isOpen || !this.plugin || typeof this.plugin.loadWorkspaceForest !== "function") {
        return;
      }
      this.plugin.workspaceForest = null;
      this.plugin.workspaceForestAt = 0;
      if (typeof this.plugin.forceRefreshAll === "function" && typeof this.plugin.activeProtyle === "function") {
        const activeProtyle = this.plugin.activeProtyle();
        if (activeProtyle) {
          Promise.resolve(this.plugin.forceRefreshAll(activeProtyle)).catch(() => {
          });
        }
      }
      Promise.resolve().then(() => this.plugin.loadWorkspaceForest()).then(async (forest) => {
        if (!this.isOpen || !Array.isArray(forest)) {
          return;
        }
        const reconciled = await this.reconcileForest(forest);
        if (this.isOpen) {
          this.applyForestRefresh(reconciled);
        }
      }).catch(() => {
      });
    }, 850);
    if (timer && typeof timer.unref === "function") {
      timer.unref();
    }
    this.followupTimer = timer;
  }
  applyForestRefresh(forest) {
    if (!this.isOpen) {
      return;
    }
    const query = this.query;
    const expanded = new Set(this.expanded || []);
    const prevActiveKey = this.visible && this.visible[this.activeIndex] ? this.visible[this.activeIndex].key : "";
    this.forest = this.applyPendingToForest(forest);
    if (this.currentId && !findNodeInForest(this.forest, this.currentId)) {
      this.currentId = "";
    }
    this.loading = false;
    this.expanded = expanded;
    this.scrollToCurrent = false;
    if (this.forest.length) {
      lastKnownWorkspaceForest = this.forest;
    }
    if (this.scope) {
      const total = countDocuments(this.forest);
      this.scope.textContent = total ? `${total} \u7BC7\u6587\u6863 \xB7 ${this.forest.length} \u4E2A\u7B14\u8BB0\u672C` : "";
    }
    this.query = query;
    this.applyFilter();
    const keyIndex = prevActiveKey ? this.visible.findIndex((row) => row.key === prevActiveKey) : -1;
    if (keyIndex >= 0) {
      this.activeIndex = keyIndex;
    } else if (this.visible.length) {
      this.activeIndex = Math.min(Math.max(0, this.activeIndex), this.visible.length - 1);
    } else {
      this.activeIndex = 0;
    }
    this.renderList();
  }
  async refreshAfterAction() {
    if (this.plugin) {
      this.plugin.workspaceForest = null;
      this.plugin.workspaceForestAt = 0;
    }
    const tasks = [];
    if (this.plugin && typeof this.plugin.forceRefreshAll === "function") {
      const activeProtyle = typeof this.plugin.activeProtyle === "function" ? this.plugin.activeProtyle() : null;
      if (activeProtyle) {
        Promise.resolve().then(() => this.plugin.forceRefreshAll(activeProtyle)).catch((error) => {
          console.warn("[siyuan-auto-directory] \u5237\u65B0\u7F16\u8F91\u5668\u76EE\u5F55\u5931\u8D25", error);
        });
      }
    }
    if (this.plugin && typeof this.plugin.loadWorkspaceForest === "function") {
      tasks.push(Promise.resolve().then(() => this.plugin.loadWorkspaceForest()).then(async (forest) => {
        if (!this.isOpen || !Array.isArray(forest)) {
          return;
        }
        const reconciled = await this.reconcileForest(forest);
        if (this.isOpen) {
          this.applyForestRefresh(reconciled);
        }
      }).catch((error) => {
        console.error("[siyuan-auto-directory] \u5237\u65B0\u5FEB\u901F\u76EE\u5F55\u5931\u8D25", error);
      }));
    }
    await Promise.all(tasks);
  }
  onKeydown(event) {
    if (!this.isOpen) {
      return;
    }
    if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
      const dialogs = document.querySelectorAll(".b3-dialog, .b3-text-field__mask");
      for (let i = 0; i < dialogs.length; i += 1) {
        const d = dialogs[i];
        if (d.classList && (d.classList.contains("fn__none") || d.getAttribute("data-dialog-closing") === "true")) {
          continue;
        }
        if (this.element && d === this.element) {
          continue;
        }
        if (typeof d.getClientRects === "function" && d.getClientRects().length > 0) {
          return;
        }
      }
    }
    if (event.isComposing) {
      return;
    }
    if (event.key === "Escape") {
      const menu = this.sharedMenu;
      if (isOverlayMenuOpen(menu)) {
        event.preventDefault();
        event.stopPropagation();
        this.removeContextMenu();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      this.move(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      this.expandActive(true);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      event.stopPropagation();
      this.expandActive(false);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      const row = this.visible[this.activeIndex];
      if (!row) {
        return;
      }
      this.pick(row.id);
    }
  }
  close() {
    document.removeEventListener("keydown", this.onKeydownBound, true);
    this.clearDragVisual();
    if (this.followupTimer) {
      clearTimeout(this.followupTimer);
      this.followupTimer = null;
    }
    const menu = this.sharedMenu;
    if (isOverlayMenuOpen(menu)) {
      this.removeContextMenu();
    }
    if (this.element) {
      this.element.remove();
    }
    this.element = null;
    this.input = null;
    this.list = null;
    this.scope = null;
    this.visible = [];
    this.rows = [];
    this.forest = [];
    this.expanded = /* @__PURE__ */ new Set();
    this.context = null;
    if (this.previousFocus && typeof this.previousFocus.focus === "function" && this.previousFocus.isConnected) {
      this.previousFocus.focus();
    }
    this.previousFocus = null;
  }
};

// src/dialog-guard.js
var DIALOG_OPEN_CLASS = "sad-dialog-open";
var DIALOG_SELECTOR = ".b3-dialog, .b3-text-field__mask";
var EXCLUDED_SELECTOR = '.fn__none, [data-dialog-closing="true"]';
var FALLBACK_INTERVAL = 1e3;
function hasVisibleDialog(doc) {
  if (!doc || typeof doc.querySelectorAll !== "function") {
    return false;
  }
  const nodes = doc.querySelectorAll(DIALOG_SELECTOR);
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (typeof node.closest === "function" && node.closest(EXCLUDED_SELECTOR)) {
      continue;
    }
    if (typeof node.getClientRects === "function" && node.getClientRects().length === 0) {
      continue;
    }
    return true;
  }
  return false;
}
function startDialogGuard(doc = typeof document !== "undefined" ? document : null, view = typeof window !== "undefined" ? window : null) {
  const body = doc && doc.body;
  if (!body || !body.classList) {
    return null;
  }
  const sync = () => {
    body.classList.toggle(DIALOG_OPEN_CLASS, hasVisibleDialog(doc));
  };
  let observer = null;
  const ObserverCtor = view && view.MutationObserver || (typeof MutationObserver === "function" ? MutationObserver : null);
  if (ObserverCtor) {
    observer = new ObserverCtor(sync);
    observer.observe(body, { childList: true });
  }
  let timer = null;
  const setTimer = view && view.setInterval ? view.setInterval.bind(view) : typeof setInterval === "function" ? setInterval : null;
  const clearTimer = view && view.clearInterval ? view.clearInterval.bind(view) : typeof clearInterval === "function" ? clearInterval : null;
  if (setTimer) {
    timer = setTimer(sync, FALLBACK_INTERVAL);
    if (timer && typeof timer.unref === "function") {
      timer.unref();
    }
  }
  sync();
  return () => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (timer !== null && clearTimer) {
      clearTimer(timer);
      timer = null;
    }
    body.classList.remove(DIALOG_OPEN_CLASS);
  };
}

// src/outline.js
var ACTIVE_CLASS = "sad-outline-active";
var SCROLL_HIDE_CLASS = "sad-outline-hide-scrollbar";
var READING_OFFSET = 64;
var SELECTION_DELAY = 160;
var SELECTION_HOLD = 800;
var ICON_UP = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 21 16 11l6 10"/></svg>';
var ICON_DOWN = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 11 16 21l6-10"/></svg>';
var ICON_LEFT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 10 12 16l8 6"/></svg>';
var ICON_RIGHT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 10l8 6-8 6"/></svg>';
var ICON_UNFOLD = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 9 16 16l6-7"/><path d="M10 17 16 24l6-7"/></svg>';
var ICON_FOLD = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 23 16 16l6 7"/><path d="M10 15 16 8l6 7"/></svg>';
var OVERFLOW_SLACK = 2;
var COMPACT_ROWS_MAX = 210;
var COMPACT_ROWS_RESERVE = 250;
var EXPAND_CHROME_HEIGHT = 102;
var EXPAND_SAFE_INSET = 56;
function headingLevel(subtype) {
  const match = text(subtype).match(/h?([1-6])/i);
  if (!match) {
    return 1;
  }
  return Math.max(1, Math.min(6, Number(match[1])));
}
function decodeOutlineName(value) {
  const raw = text(value);
  if (!raw) {
    return "";
  }
  if (typeof DOMParser === "function") {
    const parsed = new DOMParser().parseFromString(raw, "text/html");
    return text(parsed.body && parsed.body.textContent).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }
  return raw.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
}
function outlineLevel(node, depth) {
  const subtype = text(node && (node.subType || node.subtype));
  if (/^h?[1-6]$/i.test(subtype)) {
    return headingLevel(subtype);
  }
  const numeric = Number(node && (node.level || node.headingLevel || node.HeadingLevel));
  if (Number.isFinite(numeric) && numeric >= 1 && numeric <= 6) {
    return Math.round(numeric);
  }
  return Math.max(1, Math.min(6, depth + 1));
}
function buildDocOutline(nodes) {
  const list = [];
  const seen = /* @__PURE__ */ new Set();
  const walk = (items, depth) => {
    (Array.isArray(items) ? items : []).forEach((node) => {
      if (!node) {
        return;
      }
      const id = text(node.id);
      if (id && !seen.has(id)) {
        seen.add(id);
        list.push({
          id,
          title: decodeOutlineName(node.name || node.content || node.title) || "\u672A\u547D\u540D\u6807\u9898",
          level: outlineLevel(node, depth),
          order: list.length
        });
      }
      walk(node.blocks || node.children, depth + 1);
    });
  };
  walk(nodes, 0);
  return list;
}
function collectDomHeadings(protyle) {
  const editor = editorElement(protyle);
  if (!editor) {
    return [];
  }
  const list = [];
  const seen = /* @__PURE__ */ new Set();
  editor.querySelectorAll('[data-type="NodeHeading"][data-node-id]').forEach((element) => {
    const id = text(element.getAttribute("data-node-id"));
    if (!id || seen.has(id)) {
      return;
    }
    seen.add(id);
    list.push({
      id,
      title: text(element.textContent).replace(/\u200b/g, "").replace(/\s+/g, " ").trim() || "\u672A\u547D\u540D\u6807\u9898",
      level: headingLevel(element.getAttribute("data-subtype")),
      order: list.length
    });
  });
  return list;
}
function buildOutline(rows) {
  const list = [];
  const seen = /* @__PURE__ */ new Set();
  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const id = text(row && row.id);
    if (!id || seen.has(id)) {
      return;
    }
    seen.add(id);
    list.push({
      id,
      title: text(row && row.content).trim() || "\u672A\u547D\u540D\u6807\u9898",
      level: headingLevel(row && row.subtype),
      order: list.length
    });
  });
  return list;
}
function outlineSignature(headings) {
  return (Array.isArray(headings) ? headings : []).map((heading) => `${heading.id}:${heading.level}:${heading.title}`).join("|");
}
function outlineOverflows(contentHeight, visibleHeight) {
  const content = Number(contentHeight);
  const visible = Number(visibleHeight);
  if (!Number.isFinite(content) || !Number.isFinite(visible) || visible <= 0) {
    return false;
  }
  return content > visible + OVERFLOW_SLACK;
}
function outlineExpandCap(hostHeight, viewportHeight) {
  const host = Number(hostHeight);
  const viewport = Number(viewportHeight);
  const base = Number.isFinite(host) && host > 0 ? host : Number.isFinite(viewport) && viewport > 0 ? viewport : 0;
  const room = base - EXPAND_CHROME_HEIGHT - EXPAND_SAFE_INSET * 2;
  return Math.max(120, Math.round(room));
}
function outlineCompactCap(viewportHeight) {
  const viewport = Number(viewportHeight);
  if (!Number.isFinite(viewport) || viewport <= 0) {
    return COMPACT_ROWS_MAX;
  }
  return Math.min(COMPACT_ROWS_MAX, Math.max(0, Math.round(viewport - COMPACT_ROWS_RESERVE)));
}
function pickCurrentHeading(headings, boxes, line) {
  const list = Array.isArray(headings) ? headings : [];
  if (!list.length) {
    return "";
  }
  let current = "";
  for (const heading of list) {
    const box = boxes && typeof boxes.get === "function" ? boxes.get(heading.id) : null;
    if (!box) {
      continue;
    }
    if (box.top <= line) {
      current = heading.id;
    } else {
      break;
    }
  }
  if (!current) {
    const first = list.find((heading) => boxes && typeof boxes.has === "function" && boxes.has(heading.id));
    current = first ? first.id : "";
  }
  return current;
}
var OutlinePanel = class {
  constructor(plugin, protyle, context, headings) {
    this.plugin = plugin;
    this.protyle = protyle;
    this.context = context;
    this.headings = headings;
    this.signature = outlineSignature(headings);
    this.currentId = "";
    this.collapsed = false;
    this.expanded = false;
    this.lockUntil = 0;
    this.followingSelection = false;
    this.selectionHoldUntil = 0;
    this.edgeTimer = 0;
    this.frame = 0;
    this.resizeTimer = 0;
    this.resizeObserver = null;
    this.selectionTimer = 0;
    this.destroyed = false;
    this.element = null;
    this.list = null;
    this.scrollElement = null;
    this.onScroll = this.onScroll.bind(this);
    this.onClick = this.onClick.bind(this);
    this.onRowHover = this.onRowHover.bind(this);
    this.onRowLeave = this.onRowLeave.bind(this);
    this.onResize = this.onResize.bind(this);
    this.onSelectionChange = this.onSelectionChange.bind(this);
    try {
      this.build();
      this.bind();
      this.applyConfig();
      this.followingSelection = Boolean(editorElement(protyle)?.contains(document.activeElement));
      this.updateCurrent();
      this.updateExpandAvailability();
    } catch (error) {
      this.destroy();
      throw error;
    }
  }
  build() {
    const host = this.protyle && this.protyle.element;
    if (!host) {
      throw new Error("\u627E\u4E0D\u5230\u601D\u6E90\u7F16\u8F91\u5668\u5BB9\u5668");
    }
    if (typeof window !== "undefined" && window.getComputedStyle) {
      const style = window.getComputedStyle(host);
      if (style && style.position === "static") {
        host.style.position = "relative";
      }
    }
    host.classList.add(ACTIVE_CLASS);
    this.element = document.createElement("div");
    this.element.className = "sad-outline";
    this.element.setAttribute("data-sad-outline", text(this.context && this.context.id));
    this.element.innerHTML = `
  <div class="sad-outline__card">
    <div class="sad-outline__collapse">
      <button class="sad-outline__tool" type="button" data-sad-outline-action="collapse" data-tip="\u6536\u8D77\u5927\u7EB2" aria-label="\u6536\u8D77\u5927\u7EB2" aria-expanded="true">${ICON_RIGHT}</button>
    </div>
    <div class="sad-outline__tools">
      <button class="sad-outline__tool" type="button" data-sad-outline-action="expand" data-tip="\u5168\u90E8\u5C55\u5F00" aria-label="\u5168\u90E8\u5C55\u5F00" aria-expanded="false" hidden>${ICON_UNFOLD}</button>
      <button class="sad-outline__tool" type="button" data-sad-outline-action="top" data-tip="\u56DE\u5230\u9876\u90E8" aria-label="\u56DE\u5230\u9876\u90E8">${ICON_UP}</button>
    </div>
    <div class="sad-outline__rows" aria-label="\u6807\u9898\u5927\u7EB2">${this.renderRows()}</div>
    <div class="sad-outline__foot">
      <button class="sad-outline__tool" type="button" data-sad-outline-action="bottom" data-tip="\u53BB\u5230\u5E95\u90E8" aria-label="\u53BB\u5230\u5E95\u90E8">${ICON_DOWN}</button>
    </div>
    <div class="sad-outline__hover" aria-hidden="true"></div>
  </div>`;
    host.appendChild(this.element);
    this.list = this.element.querySelector(".sad-outline__rows");
    this.hoverBubble = this.element.querySelector(".sad-outline__hover");
    this.toggleButton = this.element.querySelector('[data-sad-outline-action="collapse"]');
    this.expandButton = this.element.querySelector('[data-sad-outline-action="expand"]');
  }
  renderRows() {
    return this.headings.map((heading) => `
      <button class="sad-outline__row lv${heading.level}" type="button" data-sad-outline-id="${escapeHtml(heading.id)}" data-level="${heading.level}" data-tip="H${heading.level} \xB7 ${escapeHtml(heading.title)}" aria-label="H${heading.level} ${escapeHtml(heading.title)}">
        <span class="sad-outline__text">${escapeHtml(heading.title)}</span>
        <span class="sad-outline__bar" aria-hidden="true"></span>
      </button>`).join("");
  }
  bind() {
    this.element.addEventListener("click", this.onClick);
    this.element.addEventListener("mouseover", this.onRowHover);
    this.element.addEventListener("mouseout", this.onRowLeave);
    document.addEventListener("selectionchange", this.onSelectionChange);
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this.onResize, { passive: true });
    }
    if (typeof ResizeObserver === "function" && this.protyle && this.protyle.element) {
      this.resizeObserver = new ResizeObserver(this.onResize);
      this.resizeObserver.observe(this.protyle.element);
    }
    this.attachScroll();
  }
  scrollContainer() {
    const protyle = this.protyle;
    const content = contentElement(protyle);
    const fallback = protyle && protyle.element && protyle.element.querySelector(".protyle-content");
    const host = protyle && protyle.element;
    const editor = editorElement(protyle);
    for (let element = editor; element && host && host.contains(element); element = element.parentElement) {
      const overflow = window.getComputedStyle(element).overflowY;
      if (element.scrollHeight > element.clientHeight + 4 && /^(auto|scroll|overlay)$/.test(overflow)) {
        return element;
      }
      if (element === host) {
        break;
      }
    }
    return content || fallback || null;
  }
  attachScroll() {
    const content = this.scrollContainer();
    if (this.scrollElement === content) {
      return;
    }
    if (this.scrollElement) {
      this.scrollElement.removeEventListener("scroll", this.onScroll);
      this.scrollElement.classList.remove(SCROLL_HIDE_CLASS);
    }
    this.scrollElement = content;
    if (content) {
      content.addEventListener("scroll", this.onScroll, { passive: true });
      content.classList.add(SCROLL_HIDE_CLASS);
    }
  }
  update(context, headings) {
    const documentChanged = context && text(context.id) && text(context.id) !== text(this.context && this.context.id);
    if (documentChanged) {
      this.cancelEdgeScroll();
      this.clearSelectionFollow();
      this.lockUntil = 0;
      this.context = context;
      this.element.setAttribute("data-sad-outline", text(context.id));
      this.currentId = "";
      if (this.expanded) {
        this.setExpanded(false);
      }
    }
    const next = outlineSignature(headings);
    const headingsChanged = next !== this.signature;
    if (headingsChanged) {
      const previousId = this.currentId;
      this.signature = next;
      this.headings = headings;
      this.currentId = "";
      if (this.list) {
        this.list.innerHTML = this.renderRows();
      }
      if (headings.some((heading) => heading.id === previousId)) {
        this.setCurrent(previousId);
      }
    }
    this.attachScroll();
    this.applyConfig();
    this.updateExpandAvailability();
    if (documentChanged || headingsChanged || this.followingSelection) {
      this.updateCurrent();
    }
  }
  applyConfig() {
    const config = this.plugin && this.plugin.config || {};
    if (!this.element) {
      return;
    }
    this.element.classList.toggle("is-text-hidden", config.showOutlineText === false);
    const width = Number(config.outlineWidth);
    const safeWidth = Number.isFinite(width) && width >= 200 ? Math.min(340, Math.round(width)) : 240;
    this.element.style.setProperty("--sad-outline-width", `${safeWidth}px`);
    this.updateReserve();
  }
  updateReserve() {
    const host = this.protyle && this.protyle.element;
    if (!host) {
      return;
    }
    const config = this.plugin && this.plugin.config || {};
    const width = Number(config.outlineWidth);
    const safeWidth = Number.isFinite(width) && width >= 200 ? Math.min(340, Math.round(width)) : 240;
    const reserve = this.collapsed ? 40 : config.showOutlineText === false ? 116 : safeWidth + 20;
    host.style.setProperty("--sad-outline-reserve", `${reserve}px`);
  }
  followEnabled() {
    return !this.plugin || !this.plugin.config || this.plugin.config.outlineFollow !== false;
  }
  headingElement(id) {
    const editor = editorElement(this.protyle);
    if (!editor) {
      return null;
    }
    return editor.querySelector(`[data-node-id="${cssEscape(id)}"]`);
  }
  updateCurrent() {
    if (this.destroyed || this.collapsed || !this.followEnabled()) {
      return;
    }
    if (Date.now() < this.lockUntil || this.edgeTimer) {
      return;
    }
    if (this.followingSelection) {
      const block = this.selectionBlock();
      const id2 = block && this.headingAtBlock(block);
      if (id2) {
        this.setCurrent(id2);
        return;
      }
    }
    const container = this.scrollContainer();
    if (!container || typeof container.getBoundingClientRect !== "function") {
      return;
    }
    const rect = container.getBoundingClientRect();
    if (!rect.height) {
      return;
    }
    if (this.highlightAtBottom(container)) {
      return;
    }
    const line = rect.top + READING_OFFSET;
    const boxes = /* @__PURE__ */ new Map();
    this.headings.forEach((heading) => {
      const element = this.headingElement(heading.id);
      if (!element) {
        return;
      }
      const headingRect = element.getBoundingClientRect();
      boxes.set(heading.id, { top: headingRect.top, bottom: headingRect.bottom });
    });
    const id = pickCurrentHeading(this.headings, boxes, line);
    if (id) {
      this.setCurrent(id);
    }
  }
  setCurrent(id) {
    const target = text(id);
    if (!target) {
      return;
    }
    if (target === this.currentId) {
      this.ensureRowVisible(target);
      return;
    }
    this.currentId = target;
    if (!this.list) {
      return;
    }
    this.list.querySelectorAll(".sad-outline__row.is-current").forEach((row2) => {
      row2.classList.remove("is-current");
      row2.removeAttribute("aria-current");
    });
    const row = this.list.querySelector(`[data-sad-outline-id="${cssEscape(target)}"]`);
    if (row) {
      row.classList.add("is-current");
      row.setAttribute("aria-current", "true");
      this.ensureRowVisible(target);
    }
  }
  ensureRowVisible(id) {
    if (!this.list) {
      return;
    }
    const row = this.list.querySelector(`[data-sad-outline-id="${cssEscape(id)}"]`);
    if (!row) {
      return;
    }
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < this.list.scrollTop) {
      this.list.scrollTop = top;
    } else if (bottom > this.list.scrollTop + this.list.clientHeight) {
      this.list.scrollTop = bottom - this.list.clientHeight;
    }
  }
  jumpTo(id) {
    const target = text(id);
    if (!target) {
      return;
    }
    this.cancelEdgeScroll();
    this.clearSelectionFollow();
    this.lockUntil = Date.now() + 600;
    this.setCurrent(target);
    const protyle = this.protyle;
    if (protyle && typeof protyle.scrollToBlock === "function") {
      try {
        protyle.scrollToBlock(target);
        return;
      } catch (error) {
        console.warn("[siyuan-auto-directory] \u6EDA\u52A8\u5230\u6807\u9898\u5931\u8D25", error);
      }
    }
    const element = this.headingElement(target);
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({
        behavior: this.reduceMotion() ? "auto" : "smooth",
        block: "start"
      });
    }
  }
  highlightAtBottom(container, allowShort = false) {
    if (!container || !container.clientHeight) {
      return false;
    }
    const maxTop = container.scrollHeight - container.clientHeight;
    if (!allowShort && maxTop <= 4 || container.scrollTop < maxTop - 2) {
      return false;
    }
    const last = this.headings[this.headings.length - 1];
    if (last) {
      this.setCurrent(last.id);
    }
    return true;
  }
  cancelEdgeScroll() {
    clearTimeout(this.edgeTimer);
    this.edgeTimer = 0;
  }
  onRowHover(event) {
    const row = event.target && typeof event.target.closest === "function" ? event.target.closest("[data-sad-outline-id]") : null;
    if (!row || !this.hoverBubble) {
      return;
    }
    const tip = row.getAttribute("data-tip");
    if (!tip) {
      return;
    }
    const rowRect = row.getBoundingClientRect();
    const cardRect = this.element.getBoundingClientRect();
    this.hoverBubble.textContent = tip;
    this.element.style.setProperty("--sad-hover-y", `${Math.round(rowRect.top - cardRect.top + rowRect.height / 2)}px`);
    this.element.classList.add("is-hovering");
  }
  onRowLeave(event) {
    const next = event.relatedTarget;
    if (next && this.element.contains(next)) {
      return;
    }
    this.element.classList.remove("is-hovering");
  }
  scrollToEdge(edge) {
    this.cancelEdgeScroll();
    this.clearSelectionFollow();
    this.lockUntil = 0;
    this.attachScroll();
    const container = this.scrollElement;
    if (!container) {
      return;
    }
    const behavior = this.reduceMotion() ? "auto" : "smooth";
    if (edge === "top") {
      this.scrollContainerTo(container, 0, behavior);
      return;
    }
    if (this.highlightAtBottom(container, true)) {
      return;
    }
    this.scrollContainerTo(container, container.scrollHeight - container.clientHeight, behavior);
    let attempts = 0;
    const settle = () => {
      this.edgeTimer = 0;
      if (this.destroyed || this.scrollElement !== container || this.highlightAtBottom(container, true)) {
        return;
      }
      this.scrollContainerTo(container, container.scrollHeight - container.clientHeight, "instant");
      if (++attempts < 12) {
        this.edgeTimer = setTimeout(settle, 120);
      } else {
        this.highlightAtBottom(container, true);
      }
    };
    this.edgeTimer = setTimeout(settle, behavior === "smooth" ? 420 : 80);
  }
  scrollContainerTo(container, top, behavior) {
    if (typeof container.scrollTo === "function") {
      try {
        container.scrollTo({ top, behavior });
        return;
      } catch (error) {
      }
    }
    container.scrollTop = top;
  }
  setCollapsed(collapsed) {
    this.collapsed = Boolean(collapsed);
    if (this.collapsed && this.expanded) {
      this.setExpanded(false);
    }
    if (this.element) {
      this.element.classList.toggle("is-collapsed", this.collapsed);
    }
    if (this.toggleButton) {
      this.toggleButton.innerHTML = this.collapsed ? ICON_LEFT : ICON_RIGHT;
      const label = this.collapsed ? "\u5C55\u5F00\u5927\u7EB2" : "\u6536\u8D77\u5927\u7EB2";
      this.toggleButton.setAttribute("data-tip", label);
      this.toggleButton.setAttribute("aria-label", label);
      this.toggleButton.setAttribute("aria-expanded", String(!this.collapsed));
    }
    this.updateReserve();
    this.updateExpandAvailability();
    if (!this.collapsed) {
      this.updateCurrent();
    }
  }
  setExpanded(expanded) {
    const next = Boolean(expanded);
    if (this.expanded === next) {
      this.updateExpandAvailability();
      return;
    }
    this.expanded = next;
    if (this.element) {
      this.applyExpandedCap();
      this.element.classList.toggle("is-expanded", next);
    }
    if (this.expandButton) {
      const label = next ? "\u6536\u8D77\u4E3A\u6EDA\u52A8" : "\u5168\u90E8\u5C55\u5F00";
      this.expandButton.innerHTML = next ? ICON_FOLD : ICON_UNFOLD;
      this.expandButton.setAttribute("data-tip", label);
      this.expandButton.setAttribute("aria-label", label);
      this.expandButton.setAttribute("aria-expanded", String(next));
    }
    this.updateExpandAvailability();
    if (next && this.currentId) {
      this.ensureRowVisible(this.currentId);
    }
  }
  updateExpandAvailability() {
    const button = this.expandButton;
    if (!button) {
      return;
    }
    if (this.collapsed || !this.list) {
      button.hidden = true;
      return;
    }
    const viewport = typeof window !== "undefined" ? window.innerHeight : 0;
    const overflow = outlineOverflows(this.list.scrollHeight, outlineCompactCap(viewport));
    if (this.expanded && !overflow) {
      this.setExpanded(false);
      return;
    }
    button.hidden = !(overflow || this.expanded);
  }
  applyExpandedCap() {
    if (!this.element) {
      return;
    }
    const host = this.protyle && this.protyle.element;
    const hostHeight = host && typeof host.getBoundingClientRect === "function" ? host.getBoundingClientRect().height : 0;
    const viewport = typeof window !== "undefined" ? window.innerHeight : 0;
    this.element.style.setProperty("--sad-outline-expanded-max", `${outlineExpandCap(hostHeight, viewport)}px`);
  }
  onResize() {
    if (this.destroyed) {
      return;
    }
    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer);
    }
    this.resizeTimer = setTimeout(() => {
      this.resizeTimer = 0;
      if (this.destroyed) {
        return;
      }
      if (this.expanded) {
        this.applyExpandedCap();
      }
      this.updateExpandAvailability();
    }, 120);
  }
  reduceMotion() {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  onScroll() {
    if (this.destroyed || this.collapsed || this.frame || !this.followEnabled()) {
      return;
    }
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (Date.now() < Math.max(this.lockUntil, this.selectionHoldUntil) || this.edgeTimer) {
        return;
      }
      this.followingSelection = false;
      this.updateCurrent();
    });
  }
  onSelectionChange() {
    if (this.destroyed || this.collapsed || this.selectionTimer || !this.followEnabled()) {
      return;
    }
    this.selectionTimer = setTimeout(() => {
      this.selectionTimer = 0;
      this.updateFromSelection();
    }, SELECTION_DELAY);
  }
  updateFromSelection() {
    if (this.destroyed || this.collapsed || !this.followEnabled()) {
      return;
    }
    if (Date.now() < this.lockUntil || this.edgeTimer) {
      return;
    }
    const block = this.selectionBlock();
    if (!block) {
      return;
    }
    this.followingSelection = true;
    this.selectionHoldUntil = Date.now() + SELECTION_HOLD;
    const id = this.headingAtBlock(block);
    if (id) {
      this.setCurrent(id);
    }
  }
  selectionBlock() {
    const selection = window.getSelection && window.getSelection();
    const editor = editorElement(this.protyle);
    return selection?.anchorNode && editor?.contains(selection.anchorNode) ? this.blockElement(selection.anchorNode) : null;
  }
  headingAtBlock(block) {
    const selfId = text(block.getAttribute("data-node-id"));
    return this.headings.some((heading) => heading.id === selfId) ? selfId : this.headingBefore(block);
  }
  clearSelectionFollow() {
    clearTimeout(this.selectionTimer);
    this.selectionTimer = 0;
    this.followingSelection = false;
    this.selectionHoldUntil = 0;
  }
  blockElement(node) {
    const element = node && node.nodeType === 1 ? node : node && node.parentElement;
    if (!element || typeof element.closest !== "function") {
      return null;
    }
    return element.closest("[data-node-id]");
  }
  headingBefore(block) {
    let current = "";
    this.headings.forEach((heading) => {
      const element = this.headingElement(heading.id);
      if (!element) {
        return;
      }
      const position = element.compareDocumentPosition(block);
      const inside = position & Node.DOCUMENT_POSITION_CONTAINED_BY;
      const before = position & Node.DOCUMENT_POSITION_FOLLOWING;
      if (before || inside) {
        current = heading.id;
      }
    });
    return current;
  }
  onClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== "function") {
      return;
    }
    const action = target.closest("[data-sad-outline-action]");
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      const name = action.getAttribute("data-sad-outline-action");
      if (name === "collapse") {
        this.setCollapsed(!this.collapsed);
      } else if (name === "expand") {
        this.setExpanded(!this.expanded);
      } else if (name === "top") {
        this.scrollToEdge("top");
      } else if (name === "bottom") {
        this.scrollToEdge("bottom");
      }
      return;
    }
    const row = target.closest("[data-sad-outline-id]");
    if (row) {
      event.preventDefault();
      event.stopPropagation();
      this.jumpTo(row.getAttribute("data-sad-outline-id"));
    }
  }
  destroy() {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.cancelEdgeScroll();
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    if (this.selectionTimer) {
      clearTimeout(this.selectionTimer);
      this.selectionTimer = 0;
    }
    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = 0;
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("resize", this.onResize);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    document.removeEventListener("selectionchange", this.onSelectionChange);
    if (this.scrollElement) {
      this.scrollElement.removeEventListener("scroll", this.onScroll);
      this.scrollElement.classList.remove(SCROLL_HIDE_CLASS);
    }
    this.scrollElement = null;
    const host = this.protyle && this.protyle.element;
    if (host) {
      host.classList.remove(ACTIVE_CLASS);
      host.style.removeProperty("--sad-outline-reserve");
    }
    if (this.element) {
      this.element.removeEventListener("click", this.onClick);
      this.element.removeEventListener("mouseover", this.onRowHover);
      this.element.removeEventListener("mouseout", this.onRowLeave);
      this.element.remove();
    }
    if (this.toggleButton) {
      this.toggleButton.removeEventListener("click", this.onClick);
      this.toggleButton.remove();
    }
    this.element = null;
    this.toggleButton = null;
    this.list = null;
  }
};

// src/plugin.js
var AutoDirectoryPlugin = class extends import_siyuan6.Plugin {
  constructor(options) {
    super(options);
    this.config = { ...DEFAULT_CONFIG };
    this.pins = /* @__PURE__ */ new Set();
    this.panels = /* @__PURE__ */ new Map();
    this.outlinePanels = /* @__PURE__ */ new Map();
    this.timers = /* @__PURE__ */ new Map();
    this.busy = /* @__PURE__ */ new Set();
    this.pending = /* @__PURE__ */ new Set();
    this.outlineBusy = /* @__PURE__ */ new Set();
    this.outlinePending = /* @__PURE__ */ new Set();
    this.protyles = /* @__PURE__ */ new Set();
    this.navigationStacks = /* @__PURE__ */ new Map();
    this.overlay = null;
    this.stopDialogGuard = null;
    this.workspaceForest = null;
    this.workspaceForestAt = 0;
    this.lastForceRefreshAt = 0;
    this.markerPending = /* @__PURE__ */ new Map();
    this.markerPendingAt = /* @__PURE__ */ new Map();
    this.onProtyleEvent = this.onProtyleEvent.bind(this);
    this.onWsMain = this.onWsMain.bind(this);
    this.onGlobalKeydown = this.onGlobalKeydown.bind(this);
  }
  async onload() {
    try {
      const stored = await this.loadData("config");
      this.config = normalizeConfig(stored);
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u914D\u7F6E\u5931\u8D25\uFF0C\u4F7F\u7528\u9ED8\u8BA4\u503C", error);
      this.config = { ...DEFAULT_CONFIG };
    }
    try {
      const storedPins = await this.loadData("pins");
      this.pins = new Set(Array.isArray(storedPins) ? storedPins.map((id) => text(id)).filter(Boolean) : []);
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u7F6E\u9876\u72B6\u6001\u5931\u8D25\uFF0C\u4F7F\u7528\u7A7A\u5217\u8868", error);
      this.pins = /* @__PURE__ */ new Set();
    }
    this.eventBus.on("loaded-protyle-static", this.onProtyleEvent);
    this.eventBus.on("switch-protyle", this.onProtyleEvent);
    this.eventBus.on("ws-main", this.onWsMain);
    this.addTopBar({
      icon: "iconList",
      title: "\u81EA\u52A8\u76EE\u5F55\u8BBE\u7F6E",
      position: "right",
      callback: () => this.openSetting()
    });
    this.overlay = new DirectoryOverlay(this);
    const quickDirectoryLabel = text(this.i18n && this.i18n.quickDirectory) || "\u5FEB\u901F\u76EE\u5F55";
    try {
      this.addCommand({
        langKey: "quickDirectory",
        langText: quickDirectoryLabel,
        hotkey: "\u2303\u2325D",
        callback: () => this.toggleQuickDirectory()
      });
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u6CE8\u518C\u5FEB\u901F\u76EE\u5F55\u547D\u4EE4\u5931\u8D25\uFF0C\u4EC5\u4F7F\u7528\u952E\u76D8\u76D1\u542C", error);
    }
    document.addEventListener("keydown", this.onGlobalKeydown, true);
    this.addTopBar({
      icon: "iconSearch",
      title: `${quickDirectoryLabel}\uFF08Ctrl+Alt+D\uFF09`,
      position: "right",
      callback: () => this.toggleQuickDirectory()
    });
    try {
      (0, import_siyuan6.getAllEditor)().forEach((editor) => this.schedule(editor.protyle, 160));
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u521D\u59CB\u5316\u7F16\u8F91\u5668\u5931\u8D25", error);
    }
    if (typeof document !== "undefined") {
      this.stopDialogGuard = startDialogGuard(document);
    }
  }
  onunload() {
    if (this.stopDialogGuard) {
      this.stopDialogGuard();
      this.stopDialogGuard = null;
    }
    document.removeEventListener("keydown", this.onGlobalKeydown, true);
    if (this.overlay) {
      this.overlay.close();
      this.overlay = null;
    }
    this.eventBus.off("loaded-protyle-static", this.onProtyleEvent);
    this.eventBus.off("switch-protyle", this.onProtyleEvent);
    this.eventBus.off("ws-main", this.onWsMain);
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this.panels.forEach((panel) => panel.destroy());
    this.panels.clear();
    this.outlinePanels.forEach((panel) => panel.destroy());
    this.outlinePanels.clear();
    this.busy.clear();
    this.pending.clear();
    this.outlineBusy.clear();
    this.outlinePending.clear();
    this.protyles.clear();
    this.navigationStacks.clear();
  }
  onProtyleEvent(event) {
    const protyle = event && event.detail && event.detail.protyle;
    if (!protyle || !isUsableProtyle(protyle)) {
      return;
    }
    this.protyles.add(protyle);
    const panel = this.panels.get(protyle);
    const currentId = documentIdOf(protyle);
    if (panel && currentId && panel.context.id !== currentId) {
      panel.showLoading(currentId);
    }
    const outline = this.outlinePanels.get(protyle);
    if (outline && currentId && outline.context.id !== currentId) {
      this.removeOutline(protyle);
    }
    this.schedule(protyle, 80);
  }
  onWsMain(event) {
    const detail = event && event.detail;
    if (!detail || !WS_COMMANDS.has(detail.cmd)) {
      return;
    }
    this.workspaceForest = null;
    this.workspaceForestAt = 0;
    if (Date.now() - this.lastForceRefreshAt < 800) {
      return;
    }
    const delay = detail.cmd === "transactions" ? 650 : 140;
    this.protyles.forEach((protyle) => {
      const element = protyle && protyle.element;
      if (!element || !element.isConnected) {
        this.disposeProtyle(protyle);
        return;
      }
      if (typeof element.getClientRects === "function" && element.getClientRects().length === 0) {
        return;
      }
      this.schedule(protyle, delay);
    });
  }
  disposeProtyle(protyle) {
    const timer = this.timers.get(protyle);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(protyle);
    }
    this.removePanel(protyle);
    this.removeOutline(protyle);
    this.protyles.delete(protyle);
  }
  schedule(protyle, delay = 120) {
    if (!protyle) {
      return;
    }
    this.protyles.add(protyle);
    const timer = this.timers.get(protyle);
    if (timer) {
      clearTimeout(timer);
    }
    this.timers.set(protyle, setTimeout(() => {
      this.timers.delete(protyle);
      this.refreshAll(protyle).catch((error) => {
        console.warn("[siyuan-auto-directory] \u5237\u65B0\u76EE\u5F55\u5931\u8D25", error);
      });
    }, delay));
  }
  async refreshAll(protyle, options = {}) {
    const results = await Promise.allSettled([
      this.refresh(protyle, options),
      this.refreshOutline(protyle)
    ]);
    results.forEach((result) => {
      if (result.status === "rejected") {
        console.warn("[siyuan-auto-directory] \u5237\u65B0\u9762\u677F\u5931\u8D25", result.reason);
      }
    });
  }
  async refreshOutline(protyle) {
    if (!this.config.showOutlinePanel) {
      this.removeOutline(protyle);
      return;
    }
    if (!isUsableProtyle(protyle)) {
      this.removeOutline(protyle);
      return;
    }
    if (this.outlineBusy.has(protyle)) {
      this.outlinePending.add(protyle);
      return;
    }
    if (!documentIdOf(protyle)) {
      this.removeOutline(protyle);
      return;
    }
    this.outlineBusy.add(protyle);
    try {
      const context = await this.resolveContext(protyle);
      if (!context) {
        this.removeOutline(protyle);
        return;
      }
      if (!isCurrentDocument(protyle, context.id)) {
        this.schedule(protyle, 30);
        return;
      }
      let headings = [];
      try {
        headings = buildDocOutline(await queryDocOutline(context.id));
      } catch (error) {
        console.warn("[siyuan-auto-directory] \u67E5\u8BE2\u6807\u9898\u5927\u7EB2\u5931\u8D25\uFF0C\u5C1D\u8BD5\u7F16\u8F91\u5668 DOM", error);
      }
      if (!headings.length) {
        headings = collectDomHeadings(protyle);
      }
      if (!headings.length) {
        try {
          headings = buildOutline(await queryHeadingRows(context.id));
        } catch (error) {
          console.warn("[siyuan-auto-directory] \u67E5\u8BE2\u6807\u9898\u5931\u8D25", error);
          return;
        }
      }
      if (!isUsableProtyle(protyle) || !isCurrentDocument(protyle, context.id)) {
        return;
      }
      if (!headings.length) {
        this.removeOutline(protyle);
        return;
      }
      const panel = this.outlinePanels.get(protyle);
      if (panel) {
        panel.update(context, headings);
      } else {
        this.outlinePanels.set(protyle, new OutlinePanel(this, protyle, context, headings));
      }
    } finally {
      this.outlineBusy.delete(protyle);
      if (this.outlinePending.delete(protyle)) {
        this.schedule(protyle, 60);
      }
    }
  }
  removeOutline(protyle) {
    const panel = this.outlinePanels.get(protyle);
    if (!panel) {
      return;
    }
    panel.destroy();
    this.outlinePanels.delete(protyle);
  }
  async resolveContext(protyle) {
    const block = protyle && protyle.block || {};
    let id = documentIdOf(protyle);
    let notebook = text(protyle && protyle.notebookId || block.boxID || block.box);
    let path = text(protyle && protyle.path);
    if (!id) {
      return null;
    }
    if (!notebook || !path) {
      try {
        const info = await getDocPath(id);
        notebook = notebook || text(info && info.notebook);
        path = path || text(info && info.path);
      } catch (error) {
        console.warn("[siyuan-auto-directory] \u89E3\u6790\u6587\u6863\u4F4D\u7F6E\u5931\u8D25", error);
      }
    }
    if (!notebook) {
      return null;
    }
    return { id, notebook, path, protyle };
  }
  async refresh(protyle, options = {}) {
    if (!isUsableProtyle(protyle)) {
      return;
    }
    if (this.busy.has(protyle)) {
      this.pending.add(protyle);
      return;
    }
    const existing = this.panels.get(protyle);
    if (options.force && existing) {
      existing.signature = "";
    }
    const liveId = documentIdOf(protyle);
    if (existing && liveId && existing.context.id !== liveId) {
      existing.showLoading(liveId);
    }
    this.busy.add(protyle);
    try {
      const context = await this.resolveContext(protyle);
      if (!context) {
        this.removePanel(protyle);
        return;
      }
      if (!isCurrentDocument(protyle, context.id)) {
        if (existing) {
          existing.showLoading(documentIdOf(protyle));
        }
        this.schedule(protyle, 30);
        return;
      }
      if (existing && existing.context.id !== context.id) {
        existing.showLoading(context);
      }
      const loaded = await this.loadTree(context, protyle);
      if (!isUsableProtyle(protyle)) {
        return;
      }
      if (!isCurrentDocument(protyle, context.id)) {
        if (existing) {
          existing.showLoading(documentIdOf(protyle));
        }
        this.schedule(protyle, 30);
        return;
      }
      if (!hasDirectoryContent(loaded.tree)) {
        this.removePanel(protyle);
        return;
      }
      this.renderPanel(protyle, context, loaded);
    } finally {
      this.busy.delete(protyle);
      if (this.pending.delete(protyle)) {
        this.schedule(protyle, 50);
      }
    }
  }
  async loadTree(context, protyle) {
    let hpath = "";
    try {
      hpath = normalizePath(await getHPath(context.id));
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u6587\u6863\u8DEF\u5F84\u5931\u8D25\uFF0C\u53EF\u80FD\u5DF2\u5220\u9664\u6216\u79FB\u52A8", error);
    }
    const notebookRoot = context.id === context.notebook;
    let rows = [];
    try {
      rows = await queryTreeRows(context.notebook, hpath, context.path, context.id, notebookRoot);
    } catch (error) {
      console.warn("[siyuan-auto-directory] SQL \u6587\u6863\u6811\u67E5\u8BE2\u5931\u8D25\uFF0C\u4F7F\u7528 filetree \u515C\u5E95", error);
    }
    if (!Array.isArray(rows) || !rows.some((row) => row && row.id === context.id)) {
      rows = await this.fallbackRows(context, hpath);
    }
    const tree = buildTree(rows, context.id, hpath, context.path, notebookRoot);
    await this.applyFileTreeOrder(context, tree);
    applyPinnedNodes(tree, this.pins);
    this.applyReadMarkers(tree);
    const showRefs = this.config.showReferencedDocs !== false;
    const showTags = this.config.showDocumentTags !== false;
    const refsTask = showRefs ? Promise.all([
      this.mergeReferencedDocs(tree, protyle),
      this.mergeIncomingReferences(tree)
    ]) : Promise.resolve();
    const tagsTask = showTags ? this.mergeDocumentTags(tree) : Promise.resolve();
    const legacyTask = loadLegacyBlocks(context.id);
    const [, , legacyIds] = await Promise.all([refsTask, tagsTask, legacyTask]);
    return { tree, legacyIds };
  }
  async applyFileTreeOrder(context, tree) {
    const orderMap = /* @__PURE__ */ new Map();
    const parentKeys = Array.from(collectParentKeys(tree, context.notebook));
    await Promise.all(parentKeys.map(async (parentID) => {
      try {
        let offset = 0;
        let total = Infinity;
        while (offset < total) {
          const data = await listDocTreeRange(context.notebook, parentID, offset, 500);
          const files = data && Array.isArray(data.files) ? data.files : [];
          files.forEach((file, index) => {
            if (file && file.id) {
              orderMap.set(file.id, offset + index);
            }
          });
          offset += files.length;
          total = data && Number.isFinite(Number(data.total)) ? Number(data.total) : offset;
          if (!files.length) {
            break;
          }
        }
      } catch (error) {
        console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u76EE\u5F55\u987A\u5E8F\u5931\u8D25", parentID, error);
      }
    }));
    if (orderMap.size) {
      applyTreeOrder(tree, orderMap);
    }
  }
  // 读取文档 ial 里的 custom-<name> 标记状态；关闭功能或未配置标记时跳过。
  async applyReadMarkers(tree) {
    const markers = Array.isArray(this.config.readMarkers) ? this.config.readMarkers : [];
    if (!markers.length || !tree || !tree.index) {
      return;
    }
    const names = markers.map((marker) => marker.name);
    const rows = await queryReadMarkerRows(Array.from(tree.index.keys()), names).catch(() => []);
    applyReadMarkers(tree, rows, names);
    this.confirmMarkerPending(tree);
    if (this.markerPending.size) {
      tree.index.forEach((node, id) => {
        const pending = this.markerPending.get(id);
        if (!pending) {
          return;
        }
        if (!node.readMarkers) {
          node.readMarkers = {};
        }
        Object.entries(pending).forEach(([name, state]) => {
          if (state === void 0) {
            delete node.readMarkers[name];
          } else {
            node.readMarkers[name] = state;
          }
        });
      });
    }
  }
  // 记录乐观状态（true=已读 / false=未读 / undefined=清除）。
  // 清除也必须记录：SQL ial 索引有延迟，若不记，刷新会用滞后的旧值
  // （如"已读"）覆盖 node.readMarkers，胶囊自己弹回、三态环绑定错乱。
  noteMarkerPending(nodeId, name, state) {
    const current = this.markerPending.get(nodeId) || {};
    if (state === void 0) {
      delete current[name];
    } else {
      current[name] = state;
    }
    if (Object.keys(current).length) {
      this.markerPending.set(nodeId, current);
      this.markerPendingAt.set(nodeId, Date.now());
    } else {
      this.markerPending.delete(nodeId);
      this.markerPendingAt.delete(nodeId);
    }
  }
  confirmMarkerPending(tree) {
    if (!this.markerPending.size || !tree || !tree.index) {
      return;
    }
    const MIN_PENDING_MS = 2e3;
    const now = Date.now();
    tree.index.forEach((node, id) => {
      const pending = this.markerPending.get(id);
      if (!pending) {
        return;
      }
      const writtenAt = this.markerPendingAt.get(id) || 0;
      if (now - writtenAt < MIN_PENDING_MS) {
        return;
      }
      const confirmed = Object.entries(pending).every(([name, on]) => {
        const actual = node.readMarkers ? node.readMarkers[name] : void 0;
        return actual === on;
      });
      if (confirmed) {
        this.markerPending.delete(id);
        this.markerPendingAt.delete(id);
      }
    });
  }
  async mergeDocumentTags(tree) {
    let rows = [];
    try {
      rows = await queryTagRows(Array.from(tree.index.keys()));
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u67E5\u8BE2\u6587\u6863\u6807\u7B7E\u5931\u8D25", error);
    }
    applyDocumentTags(tree, rows);
  }
  async mergeReferencedDocs(tree, protyle) {
    const sourceIds = Array.from(tree.index.keys());
    let rows = [];
    try {
      rows = await queryReferenceRows(sourceIds);
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u67E5\u8BE2\u5F15\u7528\u6765\u6E90\u5931\u8D25", error);
    }
    rows.forEach((row) => {
      addReference(tree, row.source_id, {
        id: row.target_id,
        title: row.target_title,
        hpath: row.target_hpath,
        path: row.target_path,
        count: row.reference_count
      });
    });
    const root = tree.index.get(tree.id);
    if (root && !root.references.length) {
      await this.mergeDomReferences(tree, protyle);
    }
  }
  async mergeDomReferences(tree, protyle) {
    const root = tree.index.get(tree.id);
    if (!root) {
      return;
    }
    const referenced = collectReferencedIdsFromProtyle(protyle).filter((id) => id && id !== tree.id);
    if (!referenced.length) {
      return;
    }
    let rows = [];
    try {
      rows = await queryDocRows(referenced);
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u67E5\u8BE2 DOM \u5F15\u7528\u6587\u6863\u5931\u8D25", error);
    }
    const byId = new Map(rows.map((row) => [row.id, row]));
    await Promise.all(referenced.map(async (id) => {
      const row = byId.get(id);
      if (row) {
        addReference(tree, tree.id, {
          id: row.id,
          title: row.content,
          hpath: row.hpath,
          path: row.path
        });
        return;
      }
      try {
        const [info, path] = await Promise.all([
          getDocInfo(id).catch(() => ({})),
          getDocPath(id).catch(() => ({}))
        ]);
        const title = info && (info.name || info.title) || "";
        const targetPath = path && path.path;
        const targetHPath = path && path.hpath;
        if (!title && !targetPath && !targetHPath) {
          return;
        }
        addReference(tree, tree.id, {
          id,
          title: title || "\u5F15\u7528\u6587\u6863",
          hpath: targetHPath,
          path: targetPath
        });
      } catch (error) {
        console.warn("[siyuan-auto-directory] \u89E3\u6790\u5F15\u7528\u6587\u6863\u5931\u8D25", id, error);
      }
    }));
  }
  async mergeIncomingReferences(tree) {
    let rows = [];
    try {
      rows = await queryIncomingReferenceRows(Array.from(tree.index.keys()));
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u67E5\u8BE2\u88AB\u5F15\u7528\u6765\u6E90\u5931\u8D25", error);
    }
    applyIncomingReferences(tree, rows, tree.id);
  }
  async fallbackRows(context, hpath) {
    const data = await listDocTree(context.notebook, context.path, true).catch(() => []);
    const ids = [];
    const walk = (nodes) => {
      (nodes || []).forEach((node) => {
        if (node && node.id) {
          ids.push(node.id);
          walk(node.children);
        }
      });
    };
    walk(data);
    const unique = Array.from(new Set(ids));
    const lookupIds = Array.from(/* @__PURE__ */ new Set([...unique, context.id]));
    let metaRows = [];
    try {
      metaRows = await queryDocRows(lookupIds);
    } catch {
    }
    const metaById = new Map(metaRows.map((row) => [row.id, row]));
    const rows = await Promise.all(unique.map(async (id) => {
      const [info, path] = await Promise.all([
        getDocInfo(id).catch(() => ({})),
        getHPath(id).catch(() => "")
      ]);
      const meta = metaById.get(id) || {};
      return {
        id,
        content: info && (info.name || info.title) || "",
        hpath: normalizePath(path || ""),
        path: text(info && info.path),
        created: text(meta.created || info && info.created),
        updated: text(meta.updated || info && info.updated)
      };
    }));
    try {
      const info = await getDocInfo(context.id);
      const meta = metaById.get(context.id) || {};
      rows.push({
        id: context.id,
        content: text(info && info.name) || "\u5F53\u524D\u6587\u6863",
        hpath,
        path: context.path,
        created: text(meta.created || info && info.created),
        updated: text(meta.updated || info && info.updated)
      });
    } catch (error) {
      const meta = metaById.get(context.id) || {};
      rows.push({
        id: context.id,
        content: "\u5F53\u524D\u6587\u6863",
        hpath,
        path: context.path,
        created: text(meta.created),
        updated: text(meta.updated)
      });
    }
    return rows;
  }
  renderPanel(protyle, context, loaded) {
    const panel = this.panels.get(protyle);
    if (panel) {
      panel.update(context, loaded.tree, this.config, loaded.legacyIds);
      return;
    }
    const next = new DirectoryPanel(
      this,
      protyle,
      context,
      loaded.tree,
      this.config,
      loaded.legacyIds
    );
    next.signature = next.currentSignature();
    this.panels.set(protyle, next);
  }
  reloadPanels() {
    this.panels.forEach((panel) => panel.ensurePlacement());
    this.protyles.forEach((protyle) => this.schedule(protyle, 0));
  }
  forceRefreshAll(protyle) {
    this.lastForceRefreshAt = Date.now();
    return this.refreshAll(protyle, { force: true });
  }
  rememberNavigation(context, title, targetId) {
    const target = text(targetId);
    if (!target) {
      return;
    }
    const stack = appendNavigationOrigin(
      this.navigationStacks.get(text(context && context.id)),
      { id: context && context.id, title },
      target
    );
    if (stack.length) {
      this.navigationStacks.set(target, stack);
    } else {
      this.navigationStacks.delete(target);
    }
  }
  navigationFor(documentId) {
    const stack = this.navigationStacks.get(text(documentId)) || [];
    return { trail: stack.slice(-4) };
  }
  removePanel(protyle) {
    const panel = this.panels.get(protyle);
    if (!panel) {
      return;
    }
    panel.destroy();
    this.panels.delete(protyle);
  }
  onGlobalKeydown(event) {
    if (!event || event.repeat || event.isComposing) {
      return;
    }
    const key = text(event.key).toLowerCase();
    if (key === "d" && event.ctrlKey && event.altKey && !event.shiftKey && !event.metaKey) {
      event.preventDefault();
      event.stopPropagation();
      this.toggleQuickDirectory();
    }
  }
  toggleQuickDirectory() {
    const now = Date.now();
    if (now - (this.lastQuickToggle || 0) < 200) {
      return;
    }
    this.lastQuickToggle = now;
    if (this.overlay && this.overlay.isOpen) {
      this.overlay.close();
      return;
    }
    this.openQuickDirectory();
  }
  activeProtyle() {
    let protyles = [];
    try {
      protyles = (0, import_siyuan6.getAllEditor)().map((editor) => editor && editor.protyle).filter((protyle) => protyle && protyle.element && protyle.element.isConnected);
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u83B7\u53D6\u7F16\u8F91\u5668\u5931\u8D25", error);
    }
    if (!protyles.length) {
      return null;
    }
    const focused = protyles.find((protyle) => protyle.element.contains(document.activeElement));
    if (focused) {
      return focused;
    }
    const visible = protyles.filter((protyle) => typeof protyle.element.getClientRects !== "function" || protyle.element.getClientRects().length > 0);
    return visible[0] || protyles[0];
  }
  async loadWorkspaceForest() {
    const now = Date.now();
    if (this.workspaceForest && now - this.workspaceForestAt < 3e3) {
      return this.workspaceForest;
    }
    const [rows, notebooks] = await Promise.all([
      queryWorkspaceDocRows(),
      listNotebooks().catch((error) => {
        console.warn("[siyuan-auto-directory] \u8BFB\u53D6\u7B14\u8BB0\u672C\u5217\u8868\u5931\u8D25", error);
        return [];
      })
    ]);
    const sortMaps = {};
    await Promise.all(notebooks.map(async (notebook) => {
      if (notebook && notebook.id) {
        sortMaps[notebook.id] = await readNotebookSortMap(notebook.id);
      }
    }));
    const forest = buildWorkspaceForest(rows, notebooks, sortMaps);
    this.workspaceForest = forest;
    this.workspaceForestAt = now;
    return forest;
  }
  async openQuickDirectory() {
    const protyle = this.activeProtyle();
    if (!protyle) {
      (0, import_siyuan6.showMessage)("\u6CA1\u6709\u627E\u5230\u53EF\u7528\u7684\u7F16\u8F91\u5668");
      return;
    }
    const context = await this.resolveContext(protyle);
    if (!context) {
      (0, import_siyuan6.showMessage)("\u65E0\u6CD5\u786E\u5B9A\u5F53\u524D\u6587\u6863");
      return;
    }
    if (!this.overlay) {
      return;
    }
    this.overlay.open(context);
    try {
      const forest = await this.loadWorkspaceForest();
      if (this.overlay && this.overlay.isOpen) {
        this.overlay.setWorkspace(forest, context.id);
      }
    } catch (error) {
      console.warn("[siyuan-auto-directory] \u52A0\u8F7D\u5FEB\u901F\u76EE\u5F55\u5931\u8D25", error);
      if (this.overlay && this.overlay.isOpen) {
        this.overlay.showError("\u52A0\u8F7D\u5DE5\u4F5C\u7A7A\u95F4\u76EE\u5F55\u5931\u8D25\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5");
      }
    }
  }
  openDocument(id, options = {}) {
    const targetId = text(id);
    if (!targetId) {
      return;
    }
    if (!options.back && options.fromPanel && options.context) {
      this.rememberNavigation(options.context, options.title, targetId);
    }
    try {
      (0, import_siyuan6.openTab)({ app: this.app, doc: { id: targetId, action: ["cb-get-all"] } });
    } catch (error) {
      console.error("[siyuan-auto-directory] \u6253\u5F00\u6587\u6863\u5931\u8D25", error);
      (0, import_siyuan6.showMessage)("\u6253\u5F00\u6587\u6863\u5931\u8D25\uFF1A" + error.message);
    }
  }
  openSetting() {
    Promise.resolve().then(() => (init_settings(), settings_exports)).then(({ openSettingsDialog: openSettingsDialog2 }) => {
      openSettingsDialog2(this.config, async (next) => {
        await this.updateConfig(next);
        this.panels.forEach((panel) => {
          panel.signature = "";
        });
        (0, import_siyuan6.showMessage)("\u81EA\u52A8\u76EE\u5F55\u8BBE\u7F6E\u5DF2\u4FDD\u5B58");
        this.protyles.forEach((protyle) => this.schedule(protyle, 60));
      }, async () => {
        this.reloadPanels();
      });
    }).catch((error) => {
      console.error("[siyuan-auto-directory] \u6253\u5F00\u8BBE\u7F6E\u5931\u8D25", error);
      (0, import_siyuan6.showMessage)("\u6253\u5F00\u8BBE\u7F6E\u5931\u8D25\uFF1A" + error.message);
    });
  }
  async updateConfig(next) {
    const normalized = normalizeConfig(next);
    await this.saveData("config", normalized);
    this.config = normalized;
    this.panels.forEach((panel) => {
      panel.config = normalized;
    });
    return normalized;
  }
  applyPinState() {
    this.panels.forEach((panel) => {
      if (panel.element && panel.element.classList.contains("is-loading")) {
        return;
      }
      applyPinnedNodes(panel.tree, this.pins);
      panel.signature = "";
      panel.render();
    });
  }
  async togglePin(id) {
    const key = text(id);
    if (!key) {
      return false;
    }
    const next = new Set(this.pins);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    try {
      await this.saveData("pins", Array.from(next));
    } catch (error) {
      console.error("[siyuan-auto-directory] \u4FDD\u5B58\u7F6E\u9876\u72B6\u6001\u5931\u8D25", error);
      (0, import_siyuan6.showMessage)("\u4FDD\u5B58\u7F6E\u9876\u72B6\u6001\u5931\u8D25\uFF1A" + error.message);
      return this.pins.has(key);
    }
    this.pins = next;
    this.applyPinState();
    return this.pins.has(key);
  }
};

// src/entry.js
var entry_default = AutoDirectoryPlugin;
if (module.exports && module.exports.default) { module.exports = module.exports.default; }
