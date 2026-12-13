# Spec Relay

[繁體中文](README.zh-TW.md) · [Download](https://github.com/Lani0516/spec-relay/releases/latest) · [Plugin guide](obsidian-plugin/README.md)

Write a spec in Obsidian, select the part you want to discuss, and copy a prompt into Codex, Claude Code, OpenCode, or another coding agent. Keep decisions and acceptance examples in the note so the next session can pick up where you left off.

Spec Relay runs locally on **Obsidian desktop 1.12.3 or later**. The interface, templates, and generated prompts are in **Traditional Chinese**. The plugin needs no API key, MCP server, or background service. You choose what to paste and when to send it.

## Install the plugin

1. Download `spec-relay-0.2.1.zip` from [release 0.2.1](https://github.com/Lani0516/spec-relay/releases/tag/0.2.1). Choose the plugin ZIP under Assets, not GitHub’s source archive.
2. Extract `main.js`, `manifest.json`, and `styles.css` directly into `<vault>/.obsidian/plugins/spec-relay/`. If you use a custom configuration folder, substitute it for `.obsidian`.
3. Restart Obsidian. In **Settings → Community plugins**, enable community plugins if needed, then turn on **Spec Relay**.

To update, replace only those three files and keep your local `data.json`.

## Try a requirements interview

1. Click the paper plane in the ribbon and search for `Create Project` (建立專案). Choose a parent folder, name the project `Roster`, and select 功能規格 (feature spec) alongside the default overview.
2. Open `Roster/功能規格.md`. Write “The same student ID appears twice with different names. Which rows should we import?” Select the sentence.
3. Open the paper plane menu, search for `prompt` (複製給 Agent), and choose 需求訪談 (interview). Check that the preview includes the selection. Copy the prompt and paste it into your agent.
4. Once you decide how to handle conflicts, use 整理並寫回筆記 to update the note if your agent has write access. Choose 實作與測試 separately when you want code changes.

See the [worked example](examples/roster.md) for the exact rows to keep and the checks to run. The [plugin guide](obsidian-plugin/README.md) covers templates, commands, and shortcuts.

## Install the optional agent skill

The plugin prepares prompts that request `$planning-with-file`. The [skill](skills/planning-with-file/SKILL.md) helps an agent ask about missing requirements, record decisions, and resume work. You can use it with plain Markdown alone.

Copy the entire `skills/planning-with-file` directory from the [source archive](https://github.com/Lani0516/spec-relay/archive/refs/tags/0.2.1.zip) or a checkout into your agent’s skills directory. Keep the folder name. For hosts that scan `~/.agents/skills`, run this from the repository root in a POSIX shell.

```sh
mkdir -p ~/.agents/skills
test ! -e ~/.agents/skills/planning-with-file && cp -R skills/planning-with-file ~/.agents/skills/
```

This skips an existing installation. Compare and back up local edits before updating. Start a new agent session and try this request from the checkout, adapting the skill invocation to your host.

> $planning-with-file Read examples/roster.md. Show what would happen if we kept the last row for each ID. Which acceptance case would fail? Discuss only. Leave files unchanged.

For ongoing plans, the skill can maintain a short `AGENT_STATE.md` when writes are authorized. A one-off note edit does not opt the project into tracking.

## What leaves the vault?

The plugin creates notes and copies text locally. A note or section prompt contains an [Obsidian URI](https://obsidian.md/help/uri) with the vault name, relative path, and optional heading. A selection prompt also includes the selected text. Check the preview before sharing it with an external service. A scope in a prompt does not restrict filesystem access.

To resolve a URI locally, the agent needs access to the same vault. With Obsidian running and the [Obsidian CLI](https://obsidian.md/help/cli) enabled, try the read-only Python helper from the checkout using your own URI.

```sh
python3 skills/planning-with-file/scripts/obsidian_note.py 'obsidian://open?vault=Notes&file=Roster%2FSpec.md%23Decisions'
```

The result includes an absolute local path. Keep it private. The helper rejects ambiguous vaults and missing files. If the agent cannot open the note, paste just the relevant excerpt.

## Development

See [build and release instructions](RELEASING.md) and [skill evaluations](skills/planning-with-file/evals/README.md). The plugin and skill are independently usable and maintained together so prompt changes can be checked against the same workflow.

Inspired by [craftzdog’s note-driven coding workflow in Inkdrop](https://docs.inkdrop.app/start-guide/note-driven-agentic-coding).

[MIT](LICENSE) © 2026 Lani Liu
