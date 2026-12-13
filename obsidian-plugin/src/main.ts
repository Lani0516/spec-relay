import { App, Editor, MarkdownView, Notice, Plugin, PluginSettingTab, Setting, TFile } from "obsidian";
import { ActionsModal, NewNoteModal, PromptModal, type Entry, type Source } from "./modals.ts";
import { ProjectModal, FolderPicker } from "./project-modal.ts";
import { defaultFolder, noteLink, noteUri, uniqueHeading, validateFolder } from "./relay.ts";
import { actions, templates, type Template } from "./templates.ts";

export default class SpecRelay extends Plugin {
  folder = defaultFolder;
  projectParent = "/";

  async onload() {
    const stored: unknown = await this.loadData();
    if (stored && typeof stored === "object" && "folder" in stored && typeof stored.folder === "string") {
      try { this.folder = validateFolder(stored.folder); }
      catch { new Notice("Spec Relay 的儲存位置無效，暫用 Agent Notes。"); }
    }
    if (stored && typeof stored === "object" && "projectParent" in stored && typeof stored.projectParent === "string") {
      this.projectParent = stored.projectParent;
    }
    this.addSettingTab(new RelaySettings(this.app, this));
    this.addRibbonIcon("send", "Spec Relay", () => this.openActions());
    this.addCommand({id: "actions", name: "開啟操作選單", callback: () => this.openActions()});
    this.addCommand({id: "create-project", name: "建立專案 · Create Project", callback: () => this.newProject()});
    this.addCommand({id: "new", name: "從範本建立筆記", callback: () => this.create(templates[1])});
    for (const template of templates) {
      this.addCommand({
        id: "new-" + template.id, name: "建立" + template.name + " · " + template.id,
        callback: () => this.create(template)
      });
    }
    this.addCommand({id: "copy-link", name: "複製筆記連結", callback: () => void this.copy(this.source())});
    this.addCommand({id: "copy-heading", name: "複製目前小節連結", callback: () => void this.copy(this.source(), true)});
    this.addCommand({id: "prompt", name: "複製給 Agent", callback: () => this.prepare(this.source())});
    this.addCommand({id: "from-selection", name: "從選取文字建立規格",
      editorCheckCallback: (checking, editor, info) => {
        if (!info.file || !editor.getSelection().trim()) return false;
        if (!checking) this.create(templates[1], this.capture(info.file, editor));
        return true;
      }});
    this.registerEvent(this.app.workspace.on("editor-menu", (menu, editor, info) => {
      if (info.file?.extension !== "md") return;
      const src = this.capture(info.file, editor);
      menu.addItem(item => item.setTitle(src.selection ? "複製選取文字給 Agent" : "複製給 Agent")
        .setIcon("send").onClick(() => this.prepare(src)));
      if (src.heading) menu.addItem(item => item.setTitle("複製小節連結").setIcon("link")
        .onClick(() => this.copy(src, true)));
      if (src.selection) menu.addItem(item => item.setTitle("從選取文字建立規格").setIcon("file-plus")
        .onClick(() => this.create(templates[1], src)));
    }));
    this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => {
      if (!(file instanceof TFile) || file.extension !== "md") return;
      menu.addItem(item => item.setTitle("複製給 Agent").setIcon("send").onClick(() => this.prepare(this.capture(file))));
    }));
  }

  private capture(file: TFile, editor?: Editor): Source {
    const meta = this.app.metadataCache.getFileCache(file);
    const selection = editor?.getSelection();
    return {
      file,
      selection: selection?.trim() ? selection : undefined,
      heading: editor && uniqueHeading(meta?.headings ?? [], editor.getCursor().line),
      template: meta?.frontmatter?.["relay-template"]
    };
  }

  private source() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    const file = view?.file ?? this.app.workspace.getActiveFile();
    if (file?.extension === "md") return this.capture(file, view?.getMode() === "source" ? view.editor : undefined);
  }

  private newProject() {
    new ProjectModal(this.app, this.projectParent).open();
  }

  private create(template: Template, src = this.source()) {
    const parent = src?.file.parent?.path;
    const folder = parent?.startsWith(this.folder + "/") ? parent : this.folder;
    new NewNoteModal(this.app, template, folder, src).open();
  }

  private async copy(src?: Source, section = false) {
    if (!src) { new Notice("請先開啟 Markdown 筆記。"); return; }
    if (section && !src.heading) { new Notice("請把游標移到標題唯一的小節。"); return; }
    try {
      const text = noteLink({vault: this.app.vault.getName(), path: src.file.path, heading: section ? src.heading : undefined});
      await navigator.clipboard.writeText(text);
      new Notice(section ? "已複製小節連結" : "已複製筆記連結");
    } catch { new Notice("無法複製連結，請檢查檔名或剪貼簿權限。"); }
  }

  private prepare(src?: Source, mode = "interview") {
    if (!src) { new Notice("請先開啟 Markdown 筆記。"); return; }
    try {
      noteUri({vault: this.app.vault.getName(), path: src.file.path});
      new PromptModal(this.app, src, mode).open();
    } catch { new Notice("無法建立連結，請檢查筆記名稱。"); }
  }

  private openActions() {
    const src = this.source();
    const entries: Entry[] = [
      {name: "建立專案", alias: "Create Project", icon: "folder-plus", run: () => this.newProject()},
      {name: "從範本建立筆記", alias: "New Note", icon: "file-plus", run: () => this.create(templates[1], src)}
    ];
    if (src) {
      entries.push({name: "複製給 Agent", icon: "send", alias: "prompt", run: () => this.prepare(src)});
      entries.push({name: "複製筆記連結", icon: "link", alias: "link", run: () => void this.copy(src)});
      if (src.heading) entries.push({name: "複製目前小節連結", icon: "heading", alias: "section", run: () => void this.copy(src, true)});
    }
    for (const t of templates) entries.push({searchOnly: true, name: "建立" + t.name, alias: t.id, icon: t.icon, run: () => this.create(t, src)});
    if (src) for (const a of actions) entries.push({
      searchOnly: true, name: "準備提示詞 · " + a.name, alias: a.id, icon: "message-square-text", run: () => this.prepare(src, a.id)
    });
    new ActionsModal(this.app, entries).open();
  }
}

class RelaySettings extends PluginSettingTab {
  private plugin: SpecRelay;
  constructor(app: App, plugin: SpecRelay) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const {containerEl, plugin} = this;
    containerEl.empty();
    new Setting(containerEl).setName("專案預設位置")
      .setDesc("建立專案時會在這裡新增資料夾。/ 代表筆記庫根目錄。")
      .addButton(b => b.setButtonText(plugin.projectParent).setTooltip("選擇專案預設位置")
        .onClick(() => new FolderPicker(this.app, async parent => {
          try {
            await plugin.saveData({folder: plugin.folder, projectParent: parent});
            plugin.projectParent = parent;
            b.setButtonText(parent);
            new Notice("已更新專案預設位置");
          } catch { new Notice("無法儲存專案預設位置，請再試一次。"); }
        }).open()));
    let value = plugin.folder;
    new Setting(containerEl).setName("單篇筆記預設位置").setDesc("使用庫內相對路徑。建立筆記時可以再改。")
      .addText(t => t.setValue(value).setPlaceholder(defaultFolder).onChange(v => value = v))
      .addButton(b => b.setButtonText("儲存").onClick(async () => {
        try {
          const folder = validateFolder(value);
          await plugin.saveData({folder, projectParent: plugin.projectParent});
          plugin.folder = folder;
          new Notice("已更新預設資料夾");
        } catch (e) { new Notice(e instanceof Error ? e.message : "無法儲存設定"); }
      }));
    new Setting(containerEl).setName("快速操作").setDesc("在快捷鍵設定搜尋 Spec Relay，或按左側紙飛機開啟選單。")
      .addButton(b => b.setButtonText("開啟範本").onClick(() => new NewNoteModal(this.app, templates[1], plugin.folder).open()));
  }
}
