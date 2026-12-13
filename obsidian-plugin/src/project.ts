import { renderNote, validPart } from "./relay.ts";
import { templates } from "./templates.ts";

export const starterIds = ["project"];

export function projectPath(parent: string, input: string) {
  const name = input.trim();
  if (!validPart(name)) throw Error("請輸入專案名稱，不可包含路徑或特殊符號。");
  if (new TextEncoder().encode(name).length > 255) throw Error("專案名稱太長，請縮短後再試。");
  if (parent !== "/" && !parent.split("/").every(part =>
    part.length && !part.startsWith(".") && !/[\\#\x00-\x1f]/.test(part))) {
    throw Error("請選擇有效的庫內資料夾。");
  }
  return parent === "/" ? name : parent + "/" + name;
}

export function projectNotes(parent: string, input: string, selected: Set<string>) {
  const path = projectPath(parent, input);
  const notes = templates.filter(t => selected.has(t.id)).map(t => ({
    path: path + "/" + t.name + ".md",
    content: renderNote(t, t.id === "project" ? input.trim() : t.name)
  }));
  if (!notes.length) throw Error("請至少勾選一種範本。");
  return { path, notes };
}

interface ProjectVault<File> {
  getFolderByPath(path: string): unknown;
  getAbstractFileByPath(path: string): unknown;
  adapter: {exists(path: string): Promise<boolean>};
  createFolder(path: string): Promise<unknown>;
  create(path: string, content: string): Promise<File>;
}

export async function createProject<File>(
  vault: ProjectVault<File>, parent: string, name: string, selected: Set<string>
) {
  const {path, notes} = projectNotes(parent, name, selected);
  if (parent !== "/" && !vault.getFolderByPath(parent)) throw Error("上層資料夾已移動，請重新選擇。");
  if (vault.getAbstractFileByPath(path) || await vault.adapter.exists(path)) {
    throw Error("這個位置已有同名檔案或資料夾，請換個名稱或位置。");
  }
  await vault.createFolder(path);
  const files: File[] = [];
  for (const note of notes) {
    try {
      files.push(await vault.create(note.path, note.content));
    } catch {
      throw Error("已在 /" + path + " 建立 " + files.length + " 份筆記。無法建立「" +
        note.path.split("/").pop() + "」，請檢查資料夾與寫入權限。");
    }
  }
  return files[0];
}
