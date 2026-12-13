import { App, Modal, Notice, SuggestModal, TFile, TFolder, normalizePath, setIcon } from "obsidian";
import { actions, templates, type Template } from "./templates.ts";
import { destination, noteLink, noteUri, promptFor, renderNote, type Target } from "./relay.ts";

export type Source = { file: TFile; selection?: string; heading?: string; template?: string };
export type Entry = { name: string; alias: string; icon: string; searchOnly?: boolean; run: () => void };

export class ActionsModal extends SuggestModal<Entry> {
  entries: Entry[];
  constructor(app: App, entries: Entry[]) {
    super(app);
    this.entries = entries;
    this.modalEl.addClass("spec-relay-actions");
    this.setPlaceholder("Spec Relay · 搜尋操作或範本");
    this.emptyStateText = "沒有符合的項目";
    this.setInstructions([{command: "↑↓", purpose: "選擇"}, {command: "↵", purpose: "開啟"}, {command: "Esc", purpose: "關閉"}]);
  }
  getSuggestions(query: string) {
    const q = query.trim().toLowerCase().replace(/^\//, "");
    if (!q) return this.entries.filter(e => !e.searchOnly);
    const terms = q.split(/\s+/);
    return this.entries.filter(e => terms.every(term => (e.alias + " " + e.name).toLowerCase().includes(term)));
  }
  renderSuggestion(item: Entry, el: HTMLElement) {
    const row = el.createDiv("sr-item");
    setIcon(row.createSpan("sr-icon"), item.icon);
    row.createSpan({text: item.name});
    row.createSpan({text: item.alias, cls: "sr-alias"});
  }
  onChooseSuggestion(item: Entry) { item.run(); }
}

function feedback(el: HTMLElement, error: unknown) {
  el.setText(error instanceof Error ? error.message : "操作未完成，請再試一次。");
}

function field(parent: HTMLElement, label: string) {
  const wrapper = parent.createEl("label", {cls: "sr-field"});
  wrapper.createSpan({text: label});
  return wrapper;
}

function selector(parent: HTMLElement, label: string, options: {id: string; name: string}[], value: string) {
  const el = field(parent, label).createEl("select", {cls: "dropdown"});
  options.forEach(item => el.createEl("option", {text: item.name, value: item.id}));
  el.value = value;
  return el;
}

function footer(modal: Modal, form: HTMLFormElement, action: string) {
  const error = form.createDiv({cls: "sr-error", attr: {role: "alert"}});
  const row = form.createDiv("modal-button-container");
  row.createEl("button", {attr: {type: "button"}, text: "取消"}).onclick = () => modal.close();
  const submit = row.createEl("button", {attr: {type: "submit"}, text: action, cls: "mod-cta"});
  return {error, submit};
}

export class NewNoteModal extends Modal {
  private template: Template;
  private folder: string;
  private source?: Source;

  constructor(app: App, template: Template, folder: string, source?: Source) {
    super(app);
    this.template = template;
    this.folder = folder;
    this.source = source;
  }

  onOpen() {
    const {source, app} = this;
    this.modalEl.addClass("spec-relay");
    this.setTitle("建立筆記");
    const form = this.contentEl.createEl("form");
    const title = field(form, "標題").createEl("input", {type: "text", attr: {placeholder: "例如　相機與滑鼠互動"}});
    const row = form.createDiv("sr-pair");
    const type = selector(row, "範本", templates, this.template.id);
    const folder = field(row, "儲存資料夾").createEl("input", {type: "text"});
    folder.value = this.folder;
    const outline = form.createDiv({cls: "sr-outline", attr: {"aria-live": "polite"}});
    const update = () => {
      this.template = templates.find(t => t.id === type.value)!;
      outline.empty();
      setIcon(outline.createSpan("sr-icon"), this.template.icon);
      outline.createSpan({text: this.template.fields.join("　·　")});
    };
    type.onchange = update;
    update();
    let related: HTMLInputElement | undefined;
    if (source) {
      const label = form.createEl("label", {cls: "sr-related"});
      related = label.createEl("input", {type: "checkbox"});
      related.checked = Boolean(source.selection || source.template);
      label.createSpan({text: (source.selection ? "附上選取文字並連回 " : "連回 ") + source.file.basename});
    }
    const {error, submit} = footer(this, form, "建立並開啟");
    const create = async () => {
      if (submit.disabled) return;
      submit.disabled = true;
      error.empty();
      try {
        const target = destination(folder.value, title.value);
        const path = normalizePath(target.path);
        const directory = path.slice(0, path.lastIndexOf("/"));
        const existing = app.vault.getAbstractFileByPath(directory);
        if (existing && !(existing instanceof TFolder)) throw Error("儲存位置已被檔案占用，請改用其他資料夾。");
        if (app.vault.getAbstractFileByPath(path) || await app.vault.adapter.exists(path)) {
          title.focus();
          throw Error("同名筆記已存在，請更換標題或資料夾。");
        }
        if (!this.modalEl.isConnected) return;
        const linked = related?.checked ? source : undefined;
        if (linked && app.vault.getFileByPath(linked.file.path) !== linked.file) {
          throw Error("來源筆記已移除，請取消勾選或重新開啟。");
        }
        const link = linked ? app.fileManager.generateMarkdownLink(linked.file, path) : "";
        const content = renderNote(this.template, target.title, linked?.selection, link);
        if (!existing) await app.vault.createFolder(directory);
        if (!this.modalEl.isConnected) return;
        const file = await app.vault.create(path, content);
        this.close();
        try { await app.workspace.getLeaf("tab").openFile(file); }
        catch { new Notice("筆記已儲存，請從檔案列表開啟 " + path); }
      } catch (e) {
        feedback(error, e);
        submit.disabled = false;
      }
    };
    form.onsubmit = e => { e.preventDefault(); void create(); };
    title.focus();
  }

  onClose() { this.contentEl.empty(); }
}

export class PromptModal extends Modal {
  private source: Source;
  private mode: string;

  constructor(app: App, source: Source, mode: string) {
    super(app);
    this.source = source;
    this.mode = mode;
  }

  onOpen() {
    this.modalEl.addClass("spec-relay", "sr-prompt");
    this.setTitle("複製給 Agent");
    const form = this.contentEl.createEl("form");
    const {file, selection, heading, template} = this.source;
    const row = form.createDiv("sr-pair");
    const mode = selector(row, "操作", actions, this.mode);
    const scopes = [{id: "note", name: "整份筆記"}];
    if (heading) scopes.push({id: "heading", name: "目前小節"});
    if (selection) scopes.push({id: "selection", name: "選取文字"});
    const scope = selector(row, "範圍", scopes, selection ? "selection" : "note");
    const source = form.createDiv("sr-source");
    setIcon(source.createSpan("sr-icon"), "grip-vertical");
    const drag = source.createEl("a", {attr: {draggable: "true", title: "拖曳連結，或點按複製"}});
    const preview = field(form, "提示詞預覽").createEl("textarea", {attr: {readonly: "", spellcheck: "false"}});
    const hint = form.createDiv({cls: "sr-hint", attr: {"aria-live": "polite"}});
    const {error, submit} = footer(this, form, "複製提示詞");
    const path = file.path;
    const valid = () => this.app.vault.getFileByPath(file.path) === file && file.path === path;
    const current = (): Target => ({
      vault: this.app.vault.getName(), path,
      heading: scope.value === "heading" ? heading : undefined,
      selection: scope.value === "selection" ? selection : undefined
    });
    const render = () => {
      const target = current();
      const action = actions.find(a => a.id === mode.value)!;
      drag.href = noteUri(target);
      drag.setText(file.basename + (target.heading ? " › " + target.heading : ""));
      preview.value = promptFor(target, action, template);
      preview.scrollTop = 0;
      hint.setText(target.selection ? "提示詞會包含選取的原文。拖曳僅提供筆記連結。" : "只複製提示詞與連結，不會自動傳送。");
      error.empty();
    };
    scope.onchange = mode.onchange = render;
    render();
    drag.ondragstart = e => {
      if (!valid() || !e.dataTransfer) { e.preventDefault(); error.setText("筆記位置已變動，請重新開啟。"); return; }
      e.dataTransfer.effectAllowed = "copy";
      e.dataTransfer.setData("text/plain", noteLink(current()));
      e.dataTransfer.setData("text/uri-list", noteUri(current()));
    };
    const copy = async (link: boolean) => {
      if (!valid()) { error.setText("筆記位置已變動，請重新開啟。"); return; }
      const text = link ? noteLink(current()) : preview.value;
      error.empty();
      try {
        await navigator.clipboard.writeText(text);
        new Notice(link ? "已複製筆記連結" : "已複製提示詞");
        if (!link) this.close();
      } catch {
        error.setText("無法使用剪貼簿，請手動複製已選取的" + (link ? "連結。" : "提示詞。"));
        const fallback = link ? error.createEl("input", {
          type: "text", attr: {readonly: "", "aria-label": "筆記連結"}
        }) : preview;
        fallback.value = text;
        fallback.focus();
        fallback.select();
      }
    };
    drag.onclick = e => { e.preventDefault(); void copy(true); };
    form.onsubmit = e => { e.preventDefault(); void copy(false); };
    this.scope.register(["Mod"], "Enter", () => { submit.click(); return false; });
    mode.focus();
  }

  onClose() { this.contentEl.empty(); }
}
