import test from "node:test";
import assert from "node:assert/strict";
import { createProject, projectNotes, projectPath, starterIds } from "../src/project.ts";
import { templates } from "../src/templates.ts";

function fakeVault() {
  const writes = [];
  return {
    writes,
    getFolderByPath: p => p === "Projects/Web",
    getAbstractFileByPath: () => null,
    adapter: { exists: async () => false },
    async createFolder(p) { writes.push(p); },
    async create(path, content) { writes.push(path); return {path,content}; }
  };
}

test("default root, one project folder and only the project overview", async () => {
  const vault = fakeVault();
  const first = await createProject(vault, "/", "  新網站  ", new Set(starterIds));
  assert.deepEqual(vault.writes, ["新網站", "新網站/專案概述.md"]);
  assert.equal(first.path, vault.writes[1]);
  assert.match(first.content, /# 新網站\n/);
  assert.match(first.content, /relay-template: project/);
});

test("custom selection below nested parent opens first selected in template order", async () => {
  const vault = fakeVault();
  const first = await createProject(vault, "Projects/Web", "demo-site", new Set(["decision", "design"]));
  assert.deepEqual(vault.writes, ["Projects/Web/demo-site", "Projects/Web/demo-site/設計規格.md", "Projects/Web/demo-site/技術決策.md"]);
  assert.match(first.content, /relay-template: design/);
});

test("all template ids produce distinct editable drafts", () => {
  const {notes} = projectNotes("/", "P", new Set(templates.map(t => t.id)));
  assert.equal(new Set(notes.map(n=>n.path)).size, templates.length);
  for (const [i,n] of notes.entries()) {
    assert.ok(n.content.includes("status: draft"));
    assert.ok(n.content.includes("relay-template: " + templates[i].id));
    assert.ok(!n.content.includes(templates[i].guide));
  }
});

test("invalid locations, blank names and empty selections never write", async () => {
  for (const name of ["","   ","..","../other",".obsidian","a/b","a\\b","x#y","長".repeat(100)]) {
    assert.throws(() => projectPath("/", name));
  }
  for (const parent of ["", "/assets", "a//b", "a/..", ".obsidian", "a/./b"]) {
    assert.throws(() => projectPath(parent, "project"));
  }
  const vault = fakeVault();
  await assert.rejects(createProject(vault, "/", "P", new Set()), /勾選/);
  await assert.rejects(createProject(vault, "gone", "P", new Set(starterIds)), /移動/);
  assert.deepEqual(vault.writes, []);
});

test("reject indexed and unindexed collisions, including an empty folder", async () => {
  for (const indexed of [true,false]) {
    const vault = fakeVault();
    vault.getAbstractFileByPath = () => indexed ? {} : null;
    vault.adapter.exists = async () => !indexed;
    await assert.rejects(createProject(vault, "/", "P", new Set(starterIds)), /同名/);
    assert.deepEqual(vault.writes, []);
  }
});

test("partial failure is explicit, never deletes or silently retries", async () => {
  const vault = fakeVault();
  const create = vault.create.bind(vault);
  vault.create = (path, body) => {
    if (path.includes("功能規格")) throw Error("full");
    return create(path, body);
  };
  await assert.rejects(createProject(vault, "/", "P", new Set(["project", "spec"])), /建立 1 份.*功能規格/);
  assert.deepEqual(vault.writes, ["P", "P/專案概述.md"]);
});
