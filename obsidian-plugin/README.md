# Using Spec Relay

[Installation](../README.md#install-the-plugin) · [繁體中文](README.zh-TW.md) · [Build from source](../RELEASING.md)

Open the paper plane menu or search the command palette for `Spec Relay`. The menu accepts English search terms even though its labels are in Traditional Chinese.

## Create a folder or a single note

Search for `Create Project` (建立專案) to create a new folder. Choose an existing parent or use `/` for the vault root. Select at least one template. The first selected note in template order opens after creation.

| Search term | Template | What to record |
| --- | --- | --- |
| `project` | 專案概述 | Goals and constraints |
| `spec` | 功能規格 | Requirements and acceptance cases |
| `plan` | 實作計畫 | Steps, checks, and handoff |
| `design` | 設計規格 | Interactions and states |
| `architecture` | 架構設計 | Components and interfaces |
| `decision` | 技術決策 | Alternatives and rationale |

For a single draft, choose the corresponding template command. Single notes default to `Agent Notes`. Change defaults under **Settings → Spec Relay**. An existing project path stops creation. If a write fails partway through, check the reported files before retrying.

To turn a passage into a new spec, select it and run 從選取文字建立規格. Include the source to quote the selection with a link. The original note stays intact.

## Prepare a prompt

With a Markdown note active, search for `prompt`. Pick a scope and review the preview before copying.

- 閱讀 (read), 探索方案 (explore), 需求訪談 (interview), and 規劃實作 (plan) request discussion without edits.
- 整理並寫回筆記 (write back) requests edits within the specified note scope.
- 實作與測試 (implement and test) requests project changes and checks, excluding note edits, commits, and publishing.
- 審查 (review) and 驗證 (verify) request findings or non-destructive checks.

Use `section` for a unique heading. If headings repeat, select the passage instead. Click the note name in the prompt dialog to copy a Markdown link, or drag it into a compatible app. Dragging shares the link alone. Recreate external links after moving or renaming a note.

## Optional shortcuts

Assign your own keys under **Settings → Hotkeys**. With [Slash Commander](https://github.com/alephpiece/obsidian-slash-commander), map aliases such as `/spec` and `/prompt` to the corresponding commands yourself. A shortcut for the project overview creates a single note. Use **Create Project** for a folder.
