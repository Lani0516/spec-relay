import { App, MarkdownView, Modal, Notice, SuggestModal, setIcon } from "obsidian";
import { templates } from "./templates.ts";
import { createProject, projectPath, starterIds } from "./project.ts";

export class FolderPicker extends SuggestModal<string> {
  private folders: string[];
  private choose: (path: string) => void;

  constructor(app: App, choose: (path: string) => void) {
    super(app);
    this.choose = choose;
    this.folders = ["/", ...app.vault.getAllFolders(false).map(f => f.path)
      .filter(path => path !== "/").sort((a, b) => a.localeCompare(b, "zh-TW", {numeric: true}))];
    this.setPlaceholder("搜尋上層資料夾");
    this.emptyStateText = "找不到這個資料夾";
  }

  getSuggestions(query: string) {
    const term = query.trim().toLowerCase().replace(/^\//, "");
    return this.folders.filter(path => path.toLowerCase().includes(term));
  }
  renderSuggestion(path: string, el: HTMLElement) {
    const row = el.createDiv("sr-folder-item");
    setIcon(row.createSpan(), path === "/" ? "vault" : "folder");
    row.createSpan({text: path === "/" ? "/　根目錄" : path});
  }
  onChooseSuggestion(path: string) { this.choose(path); }
}

export class ProjectModal extends Modal {
  private parent: string;
  constructor(app: App, parent: string) {
    super(app);
    this.parent = parent;
  }

  onOpen() {
    this.modalEl.addClass("spec-relay", "sr-project");
    this.setTitle("建立專案");
    const form = this.contentEl.createEl("form");
    const label = form.createEl("label", {cls: "sr-field"});
    label.createSpan({text: "專案名稱"});
    const name = label.createEl("input", {type: "text", attr: {placeholder: "例如: my-project", autocomplete: "off"}});
    const group = form.createDiv("sr-field");
    group.createSpan({text: "上層資料夾"});
    const location = group.createEl("button", {cls: "sr-location", attr: {type: "button"}});
    setIcon(location.createSpan(), "folder");
    const path = location.createSpan();
    setIcon(location.createSpan(), "chevrons-up-down");
    const choices = form.createEl("fieldset", {cls: "sr-choices"});
    const legend = choices.createEl("legend");
    legend.createSpan({text: "起始範本"});
    const count = legend.createSpan({cls: "sr-count"});
    const grid = choices.createDiv("sr-grid");
    const selected = new Set(starterIds);
    for (const item of templates) {
      const option = grid.createEl("label");
      const checkbox = option.createEl("input", {type: "checkbox", value: item.id});
      checkbox.checked = selected.has(item.id);
      checkbox.onchange = () => {
        if (checkbox.checked) selected.add(item.id);
        else selected.delete(item.id);
        update();
      };
      option.createSpan({text: item.name});
    }
    const preview = form.createDiv({cls: "sr-path"});
    const error = form.createDiv({cls: "sr-error", attr: {role: "alert"}});
    const buttons = form.createDiv("modal-button-container");
    const cancel = buttons.createEl("button", {text: "取消", attr: {type: "button"}});
    cancel.onclick = () => this.close();
    const submit = buttons.createEl("button", {text: "建立專案", cls: "mod-cta", attr: {type: "submit"}});
    const update = () => {
      path.setText(this.parent === "/" ? "/　根目錄" : this.parent);
      location.setAttribute("aria-label", "選擇上層資料夾，目前為 " + path.textContent);
      location.title = this.parent;
      count.setText("已選 " + selected.size + " 份");
      error.empty();
      try {
        const value = projectPath(this.parent, name.value.trim() || "專案名稱");
        preview.setText("/" + value + "/");
      } catch { preview.empty(); }
      if (!selected.size) error.setText("請至少勾選一種範本。");
      submit.disabled = !selected.size;
    };
    location.onclick = () => new FolderPicker(this.app, parent => {
      this.parent = parent;
      update();
      location.focus();
    }).open();
    name.oninput = update;
    update();
    const create = async () => {
      if (submit.disabled) return;
      error.empty();
      const lock = (busy: boolean) => {
        submit.disabled = cancel.disabled = choices.disabled = name.disabled = location.disabled = busy;
        submit.setText(busy ? "建立中…" : "建立專案");
      };
      lock(true);
      try {
        const first = await createProject(this.app.vault, this.parent, name.value, selected);
        if (!this.modalEl.isConnected) {
          new Notice("專案已建立：" + first.parent?.path);
          return;
        }
        this.close();
        try {
          const leaf = this.app.workspace.getLeaf("tab");
          await leaf.openFile(first, {active: true, state: {mode: "source"}});
          if (leaf.view instanceof MarkdownView && leaf.view.file === first) {
            const editor = leaf.view.editor;
            const heading = editor.getValue().split("\n").findIndex(line => line.startsWith("## "));
            if (heading >= 0) editor.setCursor({line: heading + 2, ch: 0});
          }
        } catch { new Notice("專案已建立，請從檔案列表開啟 " + first.path); }
      } catch (e) {
        const message = e instanceof Error ? e.message : "無法建立專案，請檢查儲存位置。";
        if (!this.modalEl.isConnected) { new Notice(message); return; }
        lock(false);
        error.setText(message);
        name.focus();
      }
    };
    form.onsubmit = event => { event.preventDefault(); void create(); };
    name.focus();
  }

  onClose() { this.contentEl.empty(); }
}
