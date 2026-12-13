// Built from ui/main.jsx · MIT
window.__ModuleLoader__.load({id: "dsh-plugin-model-deck", factory(require) {
const module = {exports:{}};
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ui/main.jsx
var main_exports = {};
__export(main_exports, {
  default: () => main_default
});
module.exports = __toCommonJS(main_exports);
var import_react3 = __toESM(require("react"), 1);

// ui/Deck.jsx
var import_react2 = __toESM(require("react"), 1);

// ui/Codex.jsx
var import_react = __toESM(require("react"), 1);
function visibility(hidden, id) {
  return {
    action: "codex-visibility",
    hidden: hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id]
  };
}
function Codex({ request: request2 }) {
  const [data, setData] = import_react.default.useState(null);
  const [pending, setPending] = import_react.default.useState({ action: "codex-status" });
  const [failed, setFailed] = import_react.default.useState(false);
  import_react.default.useEffect(() => {
    if (!pending) return;
    let cancelled = false;
    async function load(payload) {
      try {
        const { codex } = await request2(payload);
        if (cancelled) return;
        if (codex?.state === "ready" && (!Array.isArray(codex.models) || !Array.isArray(codex.hidden))) {
          throw Error();
        }
        setData(codex);
        setFailed(false);
      } catch {
        if (cancelled) return;
        if (payload.action !== "codex-visibility") setData(null);
        setFailed(true);
      }
      setPending(null);
    }
    load(pending);
    return () => {
      cancelled = true;
    };
  }, [request2, pending]);
  const ready = data?.state === "ready";
  const models = ready ? data.models : [];
  const hidden = new Set(data?.hidden || []);
  const visible = models.filter((m) => !hidden.has(m.id)).length;
  const status = pending ? pending.action === "codex-visibility" ? "保存中…" : "检测中…" : failed ? "操作失败" : ready ? `${visible}/${models.length} 个模型可见` : data?.state === "signedOut" ? "未登录" : data?.state === "loading" ? "仍在加载" : "不可用";
  return /* @__PURE__ */ import_react.default.createElement("details", { className: "codex" }, /* @__PURE__ */ import_react.default.createElement("summary", null, /* @__PURE__ */ import_react.default.createElement("strong", null, "Codex · 本机"), " ", /* @__PURE__ */ import_react.default.createElement("span", { className: "note", role: "status" }, status)), /* @__PURE__ */ import_react.default.createElement("div", { className: "line" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "note grow" }, "使用本机官方 CLI 会话，工具有限。不导入旧订阅账号，也无需配置 API 密钥。"), /* @__PURE__ */ import_react.default.createElement(
    "button",
    {
      type: "button",
      disabled: !!pending,
      "aria-label": "刷新 Codex",
      onClick: () => setPending({ action: "codex-refresh" })
    },
    "刷新"
  )), !pending && (failed || !ready) && /* @__PURE__ */ import_react.default.createElement("div", { className: "note", role: "status" }, data?.state === "loading" ? "检测尚未完成，请稍后刷新。" : /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, "请先在终端运行 ", /* @__PURE__ */ import_react.default.createElement("code", null, "codex login"), "，再刷新。")), models.map(({ id, name, contextWindow, estimated }) => {
    const concealed = hidden.has(id);
    const action = concealed ? "恢复" : "隐藏";
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "line row", key: id }, /* @__PURE__ */ import_react.default.createElement("span", { className: "grow" + (concealed ? " muted" : ""), title: id }, name || id, concealed && " · 已隐藏", contextWindow && /* @__PURE__ */ import_react.default.createElement("small", { className: "note" }, " · ", estimated ? "估算" : "", "上下文预算 ", contextWindow.toLocaleString(), " tokens")), /* @__PURE__ */ import_react.default.createElement(
      "button",
      {
        type: "button",
        className: "plain",
        disabled: !!pending,
        "aria-label": `${action} ${id}`,
        onClick: () => setPending(visibility(data.hidden, id))
      },
      action
    ));
  }));
}

// ui/Deck.jsx
var custom = { id: "custom", name: "自定义兼容服务", baseUrl: "", models: [] };
function groupName(group) {
  if (/^(cn|china|domestic)$/i.test(group)) return "国内";
  if (/^(intl|international|global|overseas|foreign|us)$/i.test(group)) return "海外";
  if (/^local$/i.test(group)) return "本地";
  return group || "自定义";
}
function matches(query, ...fields) {
  const text = fields.join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every((part) => text.includes(part));
}
function groups(items, classify) {
  const result = /* @__PURE__ */ new Map();
  for (const item of items) {
    const name = groupName(classify(item));
    if (!result.has(name)) result.set(name, []);
    result.get(name).push(item);
  }
  return [...result];
}
function newProvider(preset, providers) {
  let name = preset.id === custom.id ? "" : preset.name;
  for (let n = 2; name && providers.some((p) => p.name === name); n++) {
    name = `${preset.name} ${n}`;
  }
  return { preset: preset.id, name, baseUrl: preset.baseUrl, hidden: false, models: [] };
}
function urlProblem(value, hasKey) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return "请输入完整的 API 基础地址。";
  }
  if (!/^https?:\/\//i.test(value) || /[\s\\?#]/.test(value) || url.username || url.password) {
    return "请填写 HTTP(S) 地址，不要包含凭据、空格、参数或片段。";
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol === "http:" && !local) return "远程服务必须使用 HTTPS，只有环回地址可使用 HTTP。";
  if (/\/chat\/completions(?:\/|$)/i.test(url.pathname)) {
    return "请移除 /chat/completions，保留版本路径。";
  }
  if (!local && !hasKey) return "远程服务需要 API 密钥。";
}
function savePayload(revision, draft, key) {
  const { id, name, preset, baseUrl, hidden, models } = draft;
  const provider = { name: name.trim(), preset, baseUrl: baseUrl.trim(), hidden, models };
  if (id != null) provider.id = id;
  const payload = { action: "save", revision, provider };
  if (key?.trim()) payload.key = key.trim();
  if (draft.clearKey && !payload.key) payload.clearKey = true;
  return payload;
}
function appendModel(models, id) {
  if (!id || models.some((m) => m.id === id)) return models;
  return [...models, { id, hidden: false }];
}
function toggleModel(models, id) {
  return models.map((m) => m.id === id ? { ...m, hidden: !m.hidden } : m);
}
function Icon({ name }) {
  const paths = {
    plus: "M4 12h16M12 4v16",
    back: "M10 5l-7 7 7 7M3 12h18",
    next: "M9 5l7 7-7 7",
    tick: "M4 12l5 5L20 6",
    search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
    stack: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
    refresh: "M20 10a8 8 0 1 0-1 7M20 4v6h-6"
  };
  return /* @__PURE__ */ import_react2.default.createElement(
    "svg",
    {
      width: "16",
      height: "16",
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ import_react2.default.createElement("path", { d: paths[name] })
  );
}
function Button({ children, ...props }) {
  return /* @__PURE__ */ import_react2.default.createElement("button", { type: "button", ...props }, children);
}
function Search({ value, setValue, label }) {
  return /* @__PURE__ */ import_react2.default.createElement("label", { className: "finder line" }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "search" }), /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      type: "search",
      placeholder: label,
      "aria-label": label,
      value,
      onChange: (event) => setValue(event.target.value)
    }
  ));
}
function Catalog({ presets: presets2, choose, cancel }) {
  const [query, setQuery] = import_react2.default.useState("");
  const found = presets2.filter((p) => p.id !== custom.id && matches(
    query,
    p.name,
    p.id,
    p.keywords,
    groupName(p.group),
    p.baseUrl,
    ...p.models
  ));
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", onClick: cancel }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "back" }), "返回"), /* @__PURE__ */ import_react2.default.createElement("strong", { className: "grow title" }, "添加服务商"), /* @__PURE__ */ import_react2.default.createElement(Button, { onClick: () => choose(custom) }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "plus" }), "自定义兼容服务")), /* @__PURE__ */ import_react2.default.createElement(Search, { value: query, setValue: setQuery, label: "搜索预设、模型或关键词" }), /* @__PURE__ */ import_react2.default.createElement("div", { className: "note" }, "选择预设后可修改地址和模型。同一服务商可以添加多次。"), !found.length && /* @__PURE__ */ import_react2.default.createElement("div", { className: "empty" }, "没有匹配的预设，可选择自定义兼容服务。"), groups(found, (p) => p.group).map(([group, entries]) => /* @__PURE__ */ import_react2.default.createElement("div", { key: group }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "caption" }, group, " · ", entries.length), /* @__PURE__ */ import_react2.default.createElement("div", { className: "directory" }, entries.map((p) => /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain option", key: p.id, onClick: () => choose(p) }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "grow" }, /* @__PURE__ */ import_react2.default.createElement("strong", null, p.name), /* @__PURE__ */ import_react2.default.createElement("span", { className: "note clip" }, (query.trim() && p.models.some((id) => matches(query, id)) ? p.models.filter((id) => matches(query, id)) : p.models).slice(0, 2).join(" · ") || p.baseUrl)), /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "next" })))))));
}
function Editor({ initial, preset, cancel, save, remove, error, busy }) {
  const [draft, setDraft] = import_react2.default.useState(initial);
  const [input, setInput] = import_react2.default.useState("");
  const [confirm, setConfirm] = import_react2.default.useState(false);
  const [issue, setIssue] = import_react2.default.useState("");
  const secret = import_react2.default.useRef(null);
  const editing = initial.id != null;
  const changed = editing && draft.baseUrl.trim() !== initial.baseUrl;
  const { models } = draft;
  const pending = input.trim();
  const selected = new Set(models.map((m) => m.id));
  const duplicate = selected.has(pending);
  const examples = [...new Set(preset.models)];
  function patch(fields) {
    setIssue("");
    setDraft({ ...draft, ...fields });
  }
  function add() {
    if (!pending || duplicate) return;
    patch({ models: appendModel(models, pending) });
    setInput("");
  }
  function submit() {
    const key = secret.current.value.trim();
    const next = appendModel(models, pending);
    const problem = !draft.name.trim() && "请填写服务商名称。" || urlProblem(draft.baseUrl.trim(), key || !changed && initial.hasKey && !draft.clearKey) || !next.length && "请添加至少一个模型。";
    if (problem) return setIssue(problem);
    save({ ...draft, models: next }, key);
  }
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", onClick: cancel }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "back" }), "返回"), /* @__PURE__ */ import_react2.default.createElement("strong", { className: "title grow" }, editing ? "编辑服务商" : "添加服务商"), /* @__PURE__ */ import_react2.default.createElement("span", { className: "note" }, preset.name, initial.hidden && " · 已隐藏")), /* @__PURE__ */ import_react2.default.createElement("label", null, "API 基础地址", /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      className: "mono",
      value: draft.baseUrl,
      spellCheck: false,
      autoComplete: "off",
      placeholder: "https://example.com/v1",
      onChange: (e) => {
        secret.current.value = "";
        patch({ baseUrl: e.target.value });
      }
    }
  ), /* @__PURE__ */ import_react2.default.createElement("span", { className: "note" }, "保留 /v1 等路径，不含 /chat/completions。仅环回地址可用 HTTP。"), changed && /* @__PURE__ */ import_react2.default.createElement("span", { className: "danger" }, "地址已变更，原密钥不再沿用。")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "fields" }, /* @__PURE__ */ import_react2.default.createElement("label", null, "服务商名称", /* @__PURE__ */ import_react2.default.createElement("input", { value: draft.name, placeholder: "为此实例命名", onChange: (e) => patch({ name: e.target.value }) })), /* @__PURE__ */ import_react2.default.createElement("label", null, "API 密钥", /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      type: "password",
      ref: secret,
      autoComplete: "new-password",
      spellCheck: false,
      onChange: () => setIssue(""),
      placeholder: changed ? "远程必填，本地可留空" : initial.hasKey ? "已配置，留空沿用" : "远程必填，本地可留空"
    }
  ))), initial.hasKey && !changed && !urlProblem(draft.baseUrl.trim(), false) && /* @__PURE__ */ import_react2.default.createElement("label", null, /* @__PURE__ */ import_react2.default.createElement("input", { type: "checkbox", checked: !!draft.clearKey, onChange: (e) => patch({ clearKey: e.target.checked }) }), "清除本地服务密钥"), /* @__PURE__ */ import_react2.default.createElement("div", { className: "line rule wrap" }, /* @__PURE__ */ import_react2.default.createElement("strong", null, "模型 · ", models.length), /* @__PURE__ */ import_react2.default.createElement("span", { className: "note" }, "隐藏后不再出现在主模型选择中")), examples.length > 0 && /* @__PURE__ */ import_react2.default.createElement("div", { className: "line wrap samples" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "note" }, "示例 · 可多选"), examples.map((id) => /* @__PURE__ */ import_react2.default.createElement(Button, { key: id, "aria-pressed": selected.has(id), onClick: () => patch({
    models: selected.has(id) ? models.filter((m) => m.id !== id) : appendModel(models, id)
  }) }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: selected.has(id) ? "tick" : "plus" }), /* @__PURE__ */ import_react2.default.createElement("span", null, id)))), /* @__PURE__ */ import_react2.default.createElement("div", { className: "line" }, /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      className: "mono grow",
      placeholder: "自定义模型 ID，例如 org/model",
      "aria-label": "自定义模型 ID",
      spellCheck: false,
      value: input,
      onChange: (e) => setInput(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          add();
        }
      }
    }
  ), /* @__PURE__ */ import_react2.default.createElement(Button, { disabled: !pending || duplicate, onClick: add }, duplicate ? "已添加" : "添加模型")), models.length > 0 ? /* @__PURE__ */ import_react2.default.createElement("div", null, models.map((m) => /* @__PURE__ */ import_react2.default.createElement("div", { className: "line row", key: m.id }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "grow mono" + (m.hidden ? " muted" : "") }, m.id, m.hidden && " · 已隐藏"), /* @__PURE__ */ import_react2.default.createElement("label", { className: "note" }, "上下文 (tokens) ", /* @__PURE__ */ import_react2.default.createElement(
    "input",
    {
      type: "number",
      min: 1024,
      max: 1e8,
      placeholder: "估算 131072",
      style: { width: 132 },
      "aria-label": `${m.id} 上下文窗口`,
      value: m.contextWindow ?? "",
      onChange: (e) => {
        const contextWindow = e.target.value === "" ? void 0 : Number(e.target.value);
        patch({ models: models.map((row) => row.id === m.id ? { ...row, contextWindow } : row) });
      }
    }
  )), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", onClick: () => patch({ models: toggleModel(models, m.id) }) }, m.hidden ? "恢复" : "隐藏"), /* @__PURE__ */ import_react2.default.createElement(
    Button,
    {
      className: "plain danger",
      "aria-label": `删除模型 ${m.id}`,
      onClick: () => patch({ models: models.filter((item) => item.id !== m.id) })
    },
    "删除"
  )))) : /* @__PURE__ */ import_react2.default.createElement("div", { className: "note" }, editing ? "请至少保留一个模型。如需全部移除，请删除服务商。" : "请选择示例或输入模型 ID。"), (issue || error) && /* @__PURE__ */ import_react2.default.createElement("div", { role: "alert", className: "danger" }, issue || error), confirm ? /* @__PURE__ */ import_react2.default.createElement("div", { className: "line rule wrap", role: "alert" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "grow" }, "删除「", initial.name, "」及其所有模型和密钥？此操作无法撤销。"), /* @__PURE__ */ import_react2.default.createElement(Button, { onClick: () => setConfirm(false) }, "取消"), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "danger", onClick: () => remove(initial.id) }, "确认删除")) : /* @__PURE__ */ import_react2.default.createElement("div", { className: "line rule wrap" }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "grow" }, editing && /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain danger", onClick: () => {
    setIssue("");
    setConfirm(true);
  } }, "删除服务商")), /* @__PURE__ */ import_react2.default.createElement(Button, { onClick: cancel }, "取消"), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "primary", onClick: submit, disabled: !models.length && !pending }, busy ? "保存中…" : "保存")));
}
function Library({ request: request2, data, busy, error, refresh, ...props }) {
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "note" }, "Model Deck · 主对话模型。管理本机 Codex 和自定义 API；订阅登录、额度及用量历史属于独立的订阅插件。"), /* @__PURE__ */ import_react2.default.createElement(Codex, { request: request2 }), /* @__PURE__ */ import_react2.default.createElement("fieldset", { disabled: busy, "aria-busy": busy }, error && /* @__PURE__ */ import_react2.default.createElement("div", { className: "line wrap", role: "alert" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "danger grow" }, error), /* @__PURE__ */ import_react2.default.createElement(Button, { onClick: refresh }, "重新加载")), data ? /* @__PURE__ */ import_react2.default.createElement(Providers, { ...props, providers: data.providers, refresh }) : busy && /* @__PURE__ */ import_react2.default.createElement("div", { className: "note", role: "status" }, "正在加载 API 服务商…")));
}
function Providers({ providers, presets: presets2, add, edit, update, refresh, hidden, switchView, status }) {
  const [query, setQuery] = import_react2.default.useState("");
  const catalog = new Map(presets2.map((p) => [p.id, p]));
  const mine = providers.filter((p) => !p.hidden);
  const archived = providers.filter((p) => p.hidden || p.models.some((m) => m.hidden));
  const found = (hidden ? archived : mine).filter((p) => {
    const preset = catalog.get(p.preset);
    return matches(
      query,
      p.name,
      p.baseUrl,
      preset?.name,
      preset?.keywords,
      groupName(preset?.group),
      ...p.models.filter((m) => !hidden || p.hidden || m.hidden).map((m) => m.id)
    );
  });
  return /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "line tabs", role: "group", "aria-label": "查看服务商" }, /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", "aria-pressed": !hidden, onClick: () => switchView(false) }, "API 服务商 ", mine.length), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", "aria-pressed": hidden, onClick: () => switchView(true) }, "已隐藏 ", archived.length)), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "primary", onClick: add }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "plus" }), "添加服务商")), /* @__PURE__ */ import_react2.default.createElement("div", { className: "line" }, /* @__PURE__ */ import_react2.default.createElement(Search, { value: query, setValue: setQuery, label: "搜索服务商或模型 ID" }), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", "aria-label": "刷新列表", title: "刷新列表", onClick: refresh }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "refresh" }))), status && /* @__PURE__ */ import_react2.default.createElement("div", { className: "note", role: "status" }, status), !found.length ? /* @__PURE__ */ import_react2.default.createElement("div", { className: "empty" }, /* @__PURE__ */ import_react2.default.createElement(Icon, { name: "stack" }), query.trim() ? "没有匹配的 API 服务商或模型。" : hidden ? "暂无隐藏的 API 服务商或模型。" : "暂无可见的 API 服务商。") : /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("div", { className: "note" }, hidden ? "恢复服务商时，单独隐藏的模型会保持隐藏。" : "隐藏服务商或模型后，主模型选择中将不再显示。"), groups(found, (p) => catalog.get(p.preset)?.group).map(([group, items]) => /* @__PURE__ */ import_react2.default.createElement("div", { key: group }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "caption" }, group, " · ", items.length), items.map((p) => {
    const concealed = p.models.filter((m) => m.hidden);
    const visible = p.models.filter((m) => !m.hidden);
    const partial = hidden && !p.hidden;
    return /* @__PURE__ */ import_react2.default.createElement("div", { className: "entry", key: p.id }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "line wrap" }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "grow summary" }, /* @__PURE__ */ import_react2.default.createElement("strong", null, p.name), /* @__PURE__ */ import_react2.default.createElement("span", { className: "note" }, p.hidden ? "服务商已隐藏" : `${visible.length}/${p.models.length} 个模型可见`), /* @__PURE__ */ import_react2.default.createElement("div", { className: "clip note" }, p.baseUrl)), /* @__PURE__ */ import_react2.default.createElement("div", { className: "line" }, /* @__PURE__ */ import_react2.default.createElement(Button, { onClick: () => edit(p) }, "编辑"), !partial && /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", onClick: () => update(
      { ...p, hidden: !p.hidden },
      p.hidden ? "服务商已恢复" : "服务商已隐藏，可在“已隐藏”中恢复"
    ) }, p.hidden ? "恢复" : "隐藏"))), partial ? concealed.map((m) => /* @__PURE__ */ import_react2.default.createElement("div", { className: "line", key: m.id }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "mono muted grow" }, m.id), /* @__PURE__ */ import_react2.default.createElement(Button, { className: "plain", onClick: () => update({ ...p, models: toggleModel(p.models, m.id) }, "模型已恢复") }, "恢复模型"))) : /* @__PURE__ */ import_react2.default.createElement("div", { className: "line wrap samples" }, p.models.map((m) => /* @__PURE__ */ import_react2.default.createElement("span", { className: m.hidden ? "muted" : "", key: m.id }, m.id, m.hidden && " · 已隐藏"))));
  })))));
}
function Deck({ request: request2, presets: presets2 = [] }) {
  const [data, setData] = import_react2.default.useState(null);
  const [hidden, setHidden] = import_react2.default.useState(false);
  const [adding, setAdding] = import_react2.default.useState(false);
  const [initial, setInitial] = import_react2.default.useState(null);
  const [busy, setBusy] = import_react2.default.useState(true);
  const [error, setError] = import_react2.default.useState("");
  const [status, setStatus] = import_react2.default.useState("");
  const active = import_react2.default.useRef(false);
  function resetMessages() {
    setError("");
    setStatus("");
  }
  async function run(payload, message) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    resetMessages();
    try {
      const next = await request2(payload);
      setData(next);
      if (initial) {
        setInitial(null);
        setAdding(false);
        if (adding) setHidden(false);
      }
      setStatus(message || "");
    } catch (cause) {
      const text = cause?.message || "操作失败，请重试。";
      setError(payload.key ? text.replaceAll(payload.key, "••••") : text);
    } finally {
      active.current = false;
      setBusy(false);
    }
  }
  const refresh = () => run({ action: "list" });
  import_react2.default.useEffect(() => {
    refresh();
  }, []);
  return /* @__PURE__ */ import_react2.default.createElement("section", { className: "mdk", "aria-label": "模型库" }, /* @__PURE__ */ import_react2.default.createElement("style", null, styles), initial || adding ? /* @__PURE__ */ import_react2.default.createElement("fieldset", { disabled: busy, "aria-busy": busy }, initial && error.includes("配置已更新") && /* @__PURE__ */ import_react2.default.createElement(Button, { onClick: refresh }, "放弃本次编辑并重新加载"), initial ? /* @__PURE__ */ import_react2.default.createElement(
    Editor,
    {
      initial,
      preset: presets2.find((p) => p.id === initial.preset) || custom,
      busy,
      error,
      cancel: () => {
        resetMessages();
        setInitial(null);
      },
      save: (draft, key) => run(savePayload(data.revision, draft, key), "已保存"),
      remove: (id) => run({ action: "delete", id, revision: data.revision }, "服务商已删除")
    }
  ) : /* @__PURE__ */ import_react2.default.createElement(
    Catalog,
    {
      presets: presets2,
      cancel: () => setAdding(false),
      choose: (preset) => setInitial(newProvider(preset, data.providers))
    }
  )) : /* @__PURE__ */ import_react2.default.createElement(
    Library,
    {
      request: request2,
      data,
      busy,
      error,
      presets: presets2,
      refresh,
      hidden,
      status: busy ? "正在更新…" : status,
      switchView: (value) => {
        resetMessages();
        setHidden(value);
      },
      add: () => {
        resetMessages();
        setAdding(true);
      },
      edit: (p) => {
        resetMessages();
        setInitial(p);
      },
      update: (p, message) => run(savePayload(data.revision, p), message)
    }
  ));
}
var styles = `
.mdk {
  --ink: var(--dsw-alias-label-primary, CanvasText);
  --muted: var(--dsw-alias-label-secondary, GrayText);
  --edge: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 16%, transparent));
  --tint: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 6%, transparent));
  --accent: var(--dsw-alias-border-selected, Highlight);
  width:100%; min-width:0; color:var(--ink); font:inherit; font-size:var(--dsh-content-font-size,14px);
  line-height:1.5; overflow-wrap:anywhere; text-align:start;
}
.mdk * { box-sizing:border-box; min-width:0 }
.mdk fieldset { display:flex; flex-direction:column; gap:13px; padding:2px; margin:0; border:0 }
.mdk strong { font-weight:600 }
.mdk .codex { border-bottom:1px solid var(--edge); padding-bottom:6px; margin-bottom:10px }
.mdk .codex summary { cursor:pointer; padding:7px 8px; border-radius:8px }
.mdk .codex summary:hover { background:var(--tint) }
.mdk .codex summary .note { margin-inline-start:8px }
.mdk .codex .line { padding:4px 8px }
.mdk .line { display:flex; align-items:center; gap:8px }
.mdk .wrap { flex-wrap:wrap }
.mdk .grow { flex:1 }
.mdk .note, .mdk .caption { color:var(--muted); font-size:.89em }
.mdk .caption { font-weight:600; letter-spacing:.04em; margin:5px 0 }
.mdk .clip { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
.mdk .title { font-size:1.1em }
.mdk .rule, .mdk .entry, .mdk .row { border-top:1px solid var(--edge); padding-top:12px }
.mdk .row { padding:4px 0 }
.mdk .entry { display:grid; gap:6px; padding:11px 0 }
.mdk .summary { flex-basis:155px }
.mdk .summary strong { margin-inline-end:10px }
.mdk .fields, .mdk .directory { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr)); gap:10px }
.mdk .directory { gap:2px 12px; border-top:1px solid var(--edge); padding-top:4px }
.mdk :is(input,button) { font:inherit; color:inherit; background:transparent; border:1px solid var(--edge); border-radius:8px; padding:6px 10px }
.mdk button { display:inline-flex; justify-content:center; align-items:center; gap:5px; cursor:pointer; font-size:.94em; max-width:100%; line-height:1.4 }
.mdk button.plain { border-color:transparent; padding:6px 8px }
.mdk button.option { text-align:start; padding:9px 8px }
.mdk button:enabled:hover, .mdk button[aria-pressed=true] { background:var(--tint) }
.mdk button.primary { background:var(--dsw-alias-button-primary-fill,var(--ink)); color:var(--dsw-alias-label-primary-inverted,Canvas); font-weight:600; padding:7px 12px }
.mdk button.primary:enabled:hover { background:var(--dsw-alias-button-primary-hover,var(--ink)); opacity:.88 }
.mdk button:disabled { opacity:.5; cursor:default }
.mdk button:focus-visible, .mdk input:focus, .mdk .finder:focus-within { outline:2px solid var(--accent); outline-offset:1px }
.mdk svg { flex:none }
.mdk label { display:grid; gap:5px }
.mdk input { width:100% }
.mdk .mono, .mdk .samples { font-family:var(--ds-font-family-code,monospace); font-size:.92em }
.mdk .samples { gap:6px }
.mdk .samples > span:not(.note) { padding:2px 6px; border-radius:5px; background:var(--tint) }
.mdk .samples button { padding:4px 8px; border-radius:7px }
.mdk .samples button[aria-pressed=true] { border-color:var(--accent) }
.mdk .finder { flex:1; gap:0; padding-inline:10px 0; border-radius:9px; background:var(--tint) }
.mdk .finder input { border:none; outline:none; color:var(--ink) }
.mdk .tabs { gap:2px; margin-inline-end:auto; flex-wrap:wrap }
.mdk .tabs button, .mdk .muted, .mdk .finder { color:var(--muted) }
.mdk .tabs button[aria-pressed=true] { color:var(--ink); font-weight:600 }
.mdk .danger { color:var(--dsw-alias-state-error-primary,#c44444) }
.mdk button.danger:enabled:hover { background:var(--dsw-alias-interactive-bg-hover-danger,var(--tint)) }
.mdk .empty { display:grid; justify-items:center; gap:10px; padding:34px 14px; color:var(--muted); text-align:center }
.mdk .empty svg { width:28px; height:28px }
`;

// catalog.js
var presets = [
  // ── 国内 ────────────────────────────────────────────────────────────────
  {
    id: "zhipu",
    name: "智谱 AI",
    group: "国内",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    models: ["glm-4.6", "glm-4.5-air"],
    keywords: "智谱 智谱AI GLM ChatGLM 清华 大模型 国产"
  },
  {
    id: "dashscope",
    name: "阿里云百炼（通义千问）",
    group: "国内",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    models: ["qwen3-max", "qwen-plus", "qwen-turbo"],
    keywords: "阿里 阿里云 百炼 通义 通义千问 千问 Qwen DashScope 兼容模式"
  },
  {
    id: "deepseek",
    name: "DeepSeek 深度求索",
    group: "国内",
    baseUrl: "https://api.deepseek.com/v1",
    models: ["deepseek-chat", "deepseek-reasoner"],
    keywords: "深度求索 DeepSeek V3 R1 推理 国产 官方"
  },
  {
    id: "moonshot",
    name: "月之暗面 Kimi",
    group: "国内",
    baseUrl: "https://api.moonshot.cn/v1",
    models: ["kimi-k2-0905-preview", "moonshot-v1-8k"],
    keywords: "月之暗面 Kimi Moonshot 长文本 国产"
  },
  {
    id: "siliconflow",
    name: "硅基流动 SiliconFlow",
    group: "国内",
    baseUrl: "https://api.siliconflow.cn/v1",
    models: ["deepseek-ai/DeepSeek-V3", "Qwen/Qwen3-8B"],
    keywords: "硅基流动 SiliconFlow 聚合 开源模型 推理加速"
  },
  {
    id: "volcengine",
    name: "火山方舟（豆包）",
    group: "国内",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    models: ["doubao-seed-1-6", "doubao-1-5-pro-32k"],
    keywords: "字节 火山引擎 火山方舟 豆包 Doubao Ark 国产"
  },
  {
    id: "hunyuan",
    name: "腾讯混元",
    group: "国内",
    baseUrl: "https://api.hunyuan.cloud.tencent.com/v1",
    models: ["hunyuan-turbos-latest", "hunyuan-lite"],
    keywords: "腾讯 混元 Hunyuan 元宝 国产"
  },
  {
    id: "spark",
    name: "讯飞星火",
    group: "国内",
    baseUrl: "https://spark-api-open.xf-yun.com/v1",
    models: ["generalv3.5", "4.0Ultra", "spark-lite"],
    keywords: "讯飞 星火 Spark 科大讯飞 国产"
  },
  {
    id: "minimax",
    name: "MiniMax",
    group: "国内",
    baseUrl: "https://api.minimax.chat/v1",
    models: ["MiniMax-M1", "MiniMax-Text-01"],
    keywords: "MiniMax 稀宇 海螺 abab 国产"
  },
  {
    id: "qianfan",
    name: "百度智能云千帆（文心）",
    group: "国内",
    baseUrl: "https://qianfan.baidubce.com/v2",
    models: ["ernie-4.5-turbo-128k", "ernie-speed-128k"],
    keywords: "百度 千帆 文心 ERNIE 智能云 国产"
  },
  // ── 国际 ────────────────────────────────────────────────────────────────
  {
    id: "openai",
    name: "OpenAI",
    group: "国际",
    baseUrl: "https://api.openai.com/v1",
    models: ["gpt-4o-mini", "gpt-4.1", "o4-mini"],
    keywords: "OpenAI GPT ChatGPT o系列 官方 海外"
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    group: "国际",
    baseUrl: "https://api.anthropic.com/v1",
    models: ["claude-sonnet-4-20250514", "claude-3-5-haiku-20241022"],
    keywords: "Anthropic Claude 克劳德 官方 海外 兼容层"
  },
  {
    id: "gemini",
    name: "Google Gemini",
    group: "国际",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    models: ["gemini-2.5-pro", "gemini-2.5-flash"],
    keywords: "Google 谷歌 Gemini 双子星 AI Studio 官方 海外"
  },
  {
    id: "mistral",
    name: "Mistral AI",
    group: "国际",
    baseUrl: "https://api.mistral.ai/v1",
    models: ["mistral-large-latest", "codestral-latest"],
    keywords: "Mistral 米斯特拉尔 Codestral 欧洲 海外"
  },
  {
    id: "xai",
    name: "xAI Grok",
    group: "国际",
    baseUrl: "https://api.x.ai/v1",
    models: ["grok-4", "grok-3-mini"],
    keywords: "xAI Grok 马斯克 海外"
  },
  {
    id: "groq",
    name: "Groq",
    group: "国际",
    baseUrl: "https://api.groq.com/openai/v1",
    models: ["llama-3.3-70b-versatile", "qwen/qwen3-32b"],
    keywords: "Groq LPU 低延迟 开源模型 海外"
  },
  // ── 聚合 ────────────────────────────────────────────────────────────────
  {
    id: "openrouter",
    name: "OpenRouter",
    group: "聚合",
    baseUrl: "https://openrouter.ai/api/v1",
    models: ["openai/gpt-4o-mini", "anthropic/claude-sonnet-4", "google/gemini-2.5-flash"],
    keywords: "OpenRouter 聚合 路由 多模型 统一网关"
  },
  {
    id: "together",
    name: "Together AI",
    group: "聚合",
    baseUrl: "https://api.together.xyz/v1",
    models: ["meta-llama/Llama-3.3-70B-Instruct-Turbo", "Qwen/Qwen2.5-72B-Instruct-Turbo"],
    keywords: "Together 聚合 开源模型 推理 托管"
  },
  {
    id: "fireworks",
    name: "Fireworks AI",
    group: "聚合",
    baseUrl: "https://api.fireworks.ai/inference/v1",
    models: ["accounts/fireworks/models/llama-v3p3-70b-instruct"],
    keywords: "Fireworks 聚合 推理 托管 开源模型"
  },
  {
    id: "github-models",
    name: "GitHub Models",
    group: "聚合",
    baseUrl: "https://models.github.ai/inference",
    models: ["gpt-4o-mini", "gpt-4.1"],
    keywords: "GitHub Models 聚合 多厂商 试用"
  },
  // ── 本地 ────────────────────────────────────────────────────────────────
  {
    id: "ollama",
    name: "Ollama",
    group: "本地",
    baseUrl: "http://127.0.0.1:11434/v1",
    models: ["llama3.2", "qwen2.5:7b", "deepseek-r1:7b"],
    keywords: "Ollama 本地 离线 私有 自托管"
  },
  {
    id: "lmstudio",
    name: "LM Studio",
    group: "本地",
    baseUrl: "http://127.0.0.1:1234/v1",
    models: ["local-model"],
    keywords: "LM Studio 本地 桌面 GUI 离线 私有"
  },
  {
    id: "vllm",
    name: "vLLM",
    group: "本地",
    baseUrl: "http://127.0.0.1:8000/v1",
    models: ["Qwen/Qwen2.5-7B-Instruct"],
    keywords: "vLLM 本地 推理引擎 自托管 GPU"
  },
  {
    id: "llamacpp",
    name: "llama.cpp",
    group: "本地",
    baseUrl: "http://127.0.0.1:8080/v1",
    models: ["local-model"],
    keywords: "llama.cpp GGUF 本地 CPU 离线"
  },
  {
    id: "xinference",
    name: "Xinference",
    group: "本地",
    baseUrl: "http://127.0.0.1:9997/v1",
    models: ["qwen2.5-instruct"],
    keywords: "Xinference 本地 模型服务 自托管 推理"
  },
  // ── 自定义 ──────────────────────────────────────────────────────────────
  {
    id: "custom",
    name: "自定义端点",
    group: "自定义",
    baseUrl: "",
    models: [],
    keywords: "自定义 自建 私有 网关 代理 中转 手动填写"
  }
];

// ui/main.jsx
async function request(payload) {
  const res = await fetch("/api/model-deck/manage", {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: { "content-type": "application/json", "x-model-deck": "1" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15e3)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.providers) throw Error(data?.error || "无法访问模型库，请刷新页面或检查权限。");
  return data;
}
var main_default = {
  inject: ["slots"],
  apply(ctx) {
    ctx.slots.inject("settings.section", () => ctx.slots.register({
      name: "settings.section",
      id: "model-deck",
      order: 73,
      label: () => "模型库"
    }, () => /* @__PURE__ */ import_react3.default.createElement(Deck, { request, presets })));
  }
};

return module.exports.default;
}});
