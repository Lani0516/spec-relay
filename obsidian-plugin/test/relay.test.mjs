import test from "node:test";
import assert from "node:assert/strict";
import { actions, templates } from "../src/templates.ts";
import { destination, noteLink, noteUri, promptFor, renderNote, uniqueHeading } from "../src/relay.ts";

const target = {vault: "測試 & Work", path: "App (Mac)/選取 & 試用 + 100%.md"};
test("deep links round-trip without interpreting a literal plus, %, parentheses or &", () => {
  const uri = noteUri({...target, heading: "設計 #1"});
  const u = new URL(uri);
  assert.equal(u.searchParams.get("vault"), target.vault);
  assert.equal(u.searchParams.get("file"), target.path + "#設計 #1");
  assert.doesNotMatch(uri, /[() ]/);
  assert.equal(noteLink(target), "[選取 & 試用 + 100%](" + noteUri(target) + ")");
  assert.throws(() => noteUri({...target, path:"a#b.md"}));
  assert.throws(() => noteUri({...target, path:"a.jpg"}));
});
test("each template has its own outline without prompting instructions", () => {
  assert.deepEqual(templates.map(t => t.id), ["project", "spec", "plan", "design", "architecture", "decision"]);
  for (const t of templates) {
    const note = renderNote(t, "實測");
    assert.ok(note.startsWith("---\nrelay-template: " + t.id + "\nstatus: draft\n---"));
    assert.ok(!note.includes(t.guide));
    assert.ok(t.fields.every(f => note.includes("## " + f + "\n")));
    assert.ok(promptFor(target, actions[0], t.id).includes(t.guide));
  }
});
test("selection is quoted in the related note and never embedded in its URI", () => {
  const selection = "Private text\n## injected";
  const note = renderNote(templates[1], "測試", selection, "[[來源]]");
  assert.match(note, /來源：\[\[來源\]\]/);
  assert.ok(note.includes("> Private text\n> ## injected"));
  assert.ok(!noteLink({...target, selection}).includes("Private"));
  assert.ok(promptFor({...target, selection}, actions[0]).includes(JSON.stringify({selection})));
});
test("scope and permissions are visible in every prompt", () => {
  assert.equal(new Set(actions.map(a => a.id)).size, 8);
  for (const a of actions) {
    const prompt = promptFor({...target, heading:"範例"}, a, "unknown");
    assert.ok(prompt.includes(a.instruction));
    assert.ok(prompt.includes("小節"));
    assert.ok(!prompt.includes("undefined"));
  }
  assert.match(promptFor(target, actions.find(a=>a.id==="interview")), /不改檔/);
  assert.match(promptFor(target, actions.find(a=>a.id==="draft")), /只編輯這份筆記/);
});
test("only visible relative folders, one title, no traversal", () => {
  assert.equal(destination("a/中文", " N.v2.md ").path, "a/中文/N.v2.md");
  for (const f of ["", "../b", "a//b", "a/..", ".obsidian", "/a", "a\\b", "a/.cache", "D:/"]) {
    assert.throws(() => destination(f, "valid"));
  }
  for (const t of [".md", "..", "a/b", "a#b", "a\nb", "a[b]", "太".repeat(100)]) {
    assert.throws(() => destination("a", t));
  }
});
test("heading requires a unique match before the cursor", () => {
  const items=["Intro","Details","intro"].map((heading, line) => ({heading,position:{start:{line:line+1}}}));
  assert.equal(uniqueHeading(items, 0), undefined);
  assert.equal(uniqueHeading(items, 1), undefined);
  assert.equal(uniqueHeading(items, 2), "Details");
});

test("retired templates remain readable by the prompt generator", () => {
  const original = {research: "可核對的來源", bug: "最小重現條件", verify: "已過期的證據", handoff: "接手者"};
  for (const [id, hint] of Object.entries(original)) {
    assert.ok(promptFor(target, actions[0], id).includes(hint));
  }
});
