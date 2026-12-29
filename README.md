# DevMemory

**Start in Codex, continue in Cursor and pick up the same task in Claude Code.** DevMemory keeps a short project map, the reasons behind decisions and the last handoff for each Git branch. Agents working in the same checkout can read the same notes.

> **On Friday** you leave “Check how refunds round half a cent” on the refunds branch.
> **On Monday** you open the same checkout in a different agent. Ask it to run `devmemory start` and pick up that exact test.

[Try the branch demo](docs/compare.md#try-the-branch-test) · [DevMemory vs Claude-Mem](docs/compare.md) · [What’s new in 1.1](https://github.com/mievvchuk/devmemory/releases/tag/v1.1.0)

The local installer lists **[74 coding agents](docs/agents.md)** from Skills 1.13.1, including Gemini CLI, GitHub Copilot, OpenCode, Windsurf and Cline.

Install the skill once per computer. Enable it separately for each project. The memory tool runs locally with Node.js and needs no API key, database or background service.

**One command opens the setup wizard.** Use Node.js 22.20.0+ and Git.

```sh
npx mievvchuk/devmemory
```

If npm asks for confirmation, review the GitHub source and press `y`. The DevMemory logo animates in your terminal and the local setup page opens in your browser. Keep the terminal open, choose your agents and click **Install & test**. You can also pick **Try without installing**. No agent names or flags are required.

[Animated terminal installer](#animated-terminal-installer) · [Browser setup](#browser-setup) · [Skills CLI](#install-with-the-skills-cli) · [First session](#start-in-your-project) · [Encrypted backups](#back-up-before-reinstalling-your-os) · [Recovery](#restore-on-a-new-computer)

![Searchable agent picker with Codex, Claude Code and Gemini CLI selected](docs/images/setup.png)

## Before you start

- Install [Node.js](https://nodejs.org/) **22.20.0 or newer** with npm and npx. The installer uses [Skills](https://github.com/vercel-labs/skills) 1.13.1.
- Install [Git](https://git-scm.com/downloads) for installation from GitHub and branch-aware history. The memory commands also work in a plain directory.
- For a real session, use an agent that can load a local SKILL.md, run Node.js and access your checkout. You can try the memory check before installing any agent.
- Allow internet access for the initial download and Skills installation. The memory commands and browser test make no AI calls. Your chosen agent still uses its usual account and permissions.

Check your tools in PowerShell, Terminal or another shell.

```sh
node --version
npx --version
git --version
```

## Browser setup

### Open the installer

Run the [quick start command](#devmemory) above. If the tab is already open, [choose your agents](#choose-where-to-install).

To inspect the files first or use a computer without Git, [download the ZIP](https://github.com/mievvchuk/devmemory/archive/refs/heads/main.zip), extract it and open a terminal in the directory containing `setup.mjs`. Run these commands.

```sh
npm ci --ignore-scripts
node setup.mjs
```

If you prefer Git, you can download and run the same installer from a terminal.

```sh
git clone https://github.com/mievvchuk/devmemory.git
cd devmemory
npm ci --ignore-scripts
node setup.mjs
```

The short command uses npm’s GitHub shorthand and handles dependencies automatically. Its full form is `npx github:mievvchuk/devmemory`. A browser tab opens on `127.0.0.1`. If it stays closed, open the full private link printed in the terminal on the same computer. Keep the terminal running while you use the page. To print the link without opening a tab, append `--no-open` to the launch command.

### Choose where to install

Codex and Claude Code are preselected on a fresh computer. Click **Clear** to start with an empty list. Scroll the cards or search by name or Skills ID. Your choices persist across searches. Click the selection count to review them before installing.

| Agent | Skills ID | Default folder |
| --- | --- | --- |
| Codex | `codex` | `~/.agents/skills/devmemory` |
| Claude Code | `claude-code` | `~/.claude/skills/devmemory` |
| Cursor | `cursor` | `~/.agents/skills/devmemory` |
| Gemini CLI | `gemini-cli` | `~/.agents/skills/devmemory` |
| GitHub Copilot | `github-copilot` | `~/.agents/skills/devmemory` |
| OpenCode | `opencode` | `~/.agents/skills/devmemory` |
| Windsurf | `windsurf` | `~/.agents/skills/devmemory` |
| Cline | `cline` | `~/.agents/skills/devmemory` |

See the [full agent directory](docs/agents.md) for all 74 targets, installation flags and paths. The installer uses default profile paths. Use the terminal method for custom agent configurations.

**Shared copy** means the current skill is already in a folder used by several agents. For example, choosing Codex and Cursor uses one folder. Adding Claude Code brings the total to two. Other tools that scan a shared folder can also discover the skill. The installer checks skill files independently of whether an agent application is installed.

1. **Try without installing** runs the bundled code in a temporary project and leaves your agent folders alone.
2. Choose **Install & test** to install with the Skills CLI. **Run memory check** checks matching copies. **Update & test** refreshes pristine v1.0 copies only after you click it. Custom copies show **Check version** and stay untouched.
3. On **Test a handoff**, enter a short example such as `Keep invoice totals in cents. Test rounding at checkout.` Click **Run again**. Check that the same text appears below the results.
4. Under **Start in your project**, pick an agent from the menu and click its prompt to copy it. Send the prompt once in a new chat in the target project.
5. Click **Finish**. **Exit** and Ctrl+C also stop the server. It shuts down after 15 minutes of inactivity.

![Checking two installed skill folders for three agents and copying an initialization prompt](docs/images/memory-check.png)

### What the four checks prove

The installer creates a temporary project with the appropriate instruction files, runs `init` and `save` using one copy, then runs `start` and `find` in fresh processes through every distinct installed copy. It compares your note with the journal, each brief and each search result. It removes the temporary project afterward.

These checks run local scripts. They do not open agent apps, make model calls or verify how each client discovers skills. Some clients need a restart, a trusted workspace or explicit permission to run tools. Try the [two-session example](#try-a-real-handoff) to verify the workflow inside your agent.

## Animated terminal installer

Use DevMemory 1.2 directly from a terminal to install for the listed agents and check the handoff without opening a browser.

```sh
npx mievvchuk/devmemory --install codex claude-code
```

Supply one or more [agent IDs](docs/agents.md) after `--install`. For example, use `--install cursor gemini-cli opencode`. In an extracted checkout with dependencies installed, use `node setup.mjs --install codex`. Add `--update` to approve upgrading a pristine 1.0 installation. Preserve any local modifications before replacing a different copy.

The browser and terminal launchers both call the Skills 1.13.1 library through `installSkills()`. The terminal logo pulses during installation and the four local checks. Use `--no-animation` for plain output. Narrow terminals, redirected logs and CI use plain output automatically. The standalone Skills CLI below controls its own display.

## Install with the Skills CLI

For a terminal-only installation, run the following command and review the confirmation prompt. This route skips the browser setup.

```sh
npx skills@1.13.1 add mievvchuk/devmemory -g -a codex -a claude-code --skill devmemory --copy
```

Repeat `-a` for each agent you want. For example, this installs the skill for Cursor, Gemini CLI and GitHub Copilot.

```sh
npx skills@1.13.1 add mievvchuk/devmemory -g -a cursor -a gemini-cli -a github-copilot --skill devmemory --copy
```

For one agent, use the matching command.

```sh
# Codex
npx skills@1.13.1 add mievvchuk/devmemory -g -a codex --skill devmemory --copy

# Claude Code
npx skills@1.13.1 add mievvchuk/devmemory -g -a claude-code --skill devmemory --copy
```

`-g` makes the skill available across projects in your user profile. `--copy` puts the files in the selected skill directories, so you can move the downloaded installer later. If you already downloaded the ZIP or cloned the repository, run this from the extracted root to use your local copy.

```sh
npx skills@1.13.1 add ./skills/devmemory -g -a codex -a claude-code --skill devmemory --copy
npx skills@1.13.1 list -g
```

## Start in your project

Open a **new agent session** in the project you want to remember. If you are recovering an archive, [restore it first](#restore-on-a-new-computer). Otherwise send the **init** prompt in one agent just once. These prompts belong in the agent chat.

| Task | Codex | Claude Code |
| --- | --- | --- |
| Enable memory | `$devmemory init` | `/devmemory init` |
| Resume the current branch | `$devmemory start` | `/devmemory start` |
| Find an earlier decision | `$devmemory find rounding` | `/devmemory find rounding` |
| Record progress before closing | `$devmemory save` | `/devmemory save` |

For other agents, ask in plain language. For example, send “Use the devmemory skill to run init --rules agents in this project.” For a new session send “Use the devmemory skill to run start and summarize the next step.” Skill menus and slash commands vary by client.

### Choose project instructions

The browser generates a prompt for all selected agents. To choose the files yourself, use these arguments. Keep the list comma-separated with no spaces.

| Command | Instruction files to create or extend |
| --- | --- |
| `init --rules agents` | `AGENTS.md` |
| `init` or `init --rules agents,claude` | `AGENTS.md` and `CLAUDE.md` |
| `init --rules agents,gemini` | `AGENTS.md` and `GEMINI.md` |
| `init --rules agents,claude,gemini` | All three files |

The shared block goes into an existing nonempty `AGENTS.override.md` in preference to `AGENTS.md`. If your client ignores these files, call the skill explicitly. Claude Code gets an import in an empty file or a managed block in a file with existing rules. Gemini CLI gets its own managed block. Repeating setup can add files for new agents while preserving older instructions and local notes. Use `--dry-run` with `init` to preview the changes. DevMemory creates no commits.

The instructions ask the agent to read a brief at the start and save progress after meaningful changes. This depends on the agent following those instructions and having file access. Use explicit `start` and `save` prompts if a session is about to end or you want to be sure.

### Try a real handoff

1. In a scratch project, ask Codex to run `$devmemory init` and make a short project map from verified files.
2. Send this message in Codex.

   > $devmemory save — We decided to store invoice totals in cents. No tests run. The next step is to test rounding at checkout.

3. Open the same folder and branch in a fresh Claude Code session and send `/devmemory start`. You should see the rounding task. You can also use `$devmemory start` in a fresh Codex session.
4. In another agent such as OpenCode or Cursor, open the same checkout and ask “Use the devmemory skill to find cents in project memory.” You should see the earlier entry.

### What stays in the project

| File | Purpose |
| --- | --- |
| `.devmemory/PROJECT.md` | Project map, entry points and checks. The agent maintains this file. The brief shows up to 1,200 characters. |
| `.devmemory/DECISIONS.md` | Decisions and reasons shared across branches in this checkout. Keep one decision per line. |
| `.devmemory/sessions.jsonl` | Changes, checks, next step, paths, branch and revision for each handoff. |
| `.devmemory/.gitignore` | Keeps the local notes and backup settings out of ordinary Git adds. |
| `.devmemory/backup.local.json` | Optional backup location and derived encryption key. Keep this file private. |

`start` includes the latest handoff for the current branch and up to eight paths per Git change list. `find` returns up to eight matches from the map, decisions and current branch history. Review the actual code when the brief is incomplete or stale.

Each clone or worktree has separate local memory. Without Git, always run commands from the same project root. Notes are plain text on disk. Do not put credentials, personal data or full chat transcripts in them. Once you ask a coding agent to read a note, it can become part of that agent’s model context.

## Use the memory tool directly

Run these commands **from your project**, using the installed script. These examples use the shared `.agents` folder. For Claude Code alone, replace `.agents` with `.claude`. For other paths, use the [agent directory](docs/agents.md) and append `/scripts/devmemory.mjs`. The CLI uses English by default and Ukrainian on Ukrainian systems. Set `DEVMEMORY_LANG` to `en` or `uk` to override the language.

**Windows PowerShell**

```powershell
$dm = Join-Path $HOME ".agents/skills/devmemory/scripts/devmemory.mjs"
node $dm init --dry-run
node $dm init
node $dm save "Added CSV import" "4 tests passed" "Check duplicates" "src/import.ts"
node $dm start
node $dm find "duplicates"
```

**macOS and Linux**

```sh
dm="$HOME/.agents/skills/devmemory/scripts/devmemory.mjs"
node "$dm" init --dry-run
node "$dm" init
node "$dm" save "Added CSV import" "4 tests passed" "Check duplicates" "src/import.ts"
node "$dm" start
node "$dm" find "duplicates"
```

`save` accepts three required fields and an optional list of paths in one string. Each field has a 400-character limit. `init --dry-run` previews file changes without writing them.

## Back up before reinstalling your OS

**Reinstalling the skill only restores the tool.** To recover project memory, keep a password-protected `.dmem` archive outside the project on a separate drive or in a synced folder. Back up the source code separately. The archive contains the map, decisions and session history only.

1. Choose an existing folder and a new filename. Use one archive per project. The commands below assume the default Codex path and a configured OneDrive folder on Windows or a mounted external drive on macOS.
2. Run `backup` in your own terminal. Enter a unique password of at least 12 characters twice at the hidden prompts. Keep the password somewhere you can access after a reinstall. Never paste it into an agent chat.
3. Run `verify` and enter the password again. It checks integrity and compares against local notes. If you use a cloud folder, wait for sync to finish and confirm the archive is accessible from another device.

**Windows PowerShell**

```powershell
$dm = Join-Path $HOME ".agents/skills/devmemory/scripts/devmemory.mjs"
$archive = Join-Path $env:OneDrive "Cafe.dmem"
node $dm backup $archive
node $dm verify
```

**macOS and Linux** — change the mount path to match your drive.

```sh
dm="$HOME/.agents/skills/devmemory/scripts/devmemory.mjs"
archive="/Volumes/Backup/Cafe.dmem"
node "$dm" backup "$archive"
node "$dm" verify
```

Each successful `save` attempts to refresh the linked snapshot. Run `backup` without a path after manually editing the map or decisions. Run `verify` again before wiping a disk. `disconnect` removes the local backup link and leaves both the archive and local notes in place.

The archive uses AES-256-GCM with a password-derived scrypt key. For unattended updates, the project stores the derived key in `backup.local.json`. Anyone who can read that file can decrypt the associated archive. Keep the entire `.devmemory/` folder private. Sync only the encrypted archive. A single snapshot has no built-in version history.

## Restore on a new computer

1. Reinstall Node.js, Git, your agent and DevMemory. Retrieve your project and the `.dmem` file. Keep the archive outside the project.
2. Open a terminal at the root of a clean checkout. Switch to the branch you worked on. Existing nonempty notes block recovery to protect local work.
3. Run the commands for your shell. Adjust the archive path and enter your password when prompted.

**Windows PowerShell**

```powershell
$dm = Join-Path $HOME ".agents/skills/devmemory/scripts/devmemory.mjs"
$archive = Join-Path $env:OneDrive "Cafe.dmem"
node $dm restore $archive
node $dm start
```

**macOS and Linux**

```sh
dm="$HOME/.agents/skills/devmemory/scripts/devmemory.mjs"
node "$dm" restore "/Volumes/Backup/Cafe.dmem"
node "$dm" start
```

If you switched agents, use the [same rules options](#choose-project-instructions) after the archive path. For example, `node "$dm" restore "$archive" --rules agents,gemini` restores your history and creates rules for Gemini CLI without creating a new Claude file. Without `--rules`, recovery retains the original shared and Claude defaults.

`restore` recreates the notes and project instructions. It also reconnects the archive for subsequent saves. Keep one active writer per archive. If another checkout has changed it, DevMemory stops the update so you can review both versions.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| PowerShell blocks `npx.ps1` | Use `npx.cmd` in place of `npx`. |
| The setup tab cannot connect | Restart `node setup.mjs` and open the new private link. Keep the terminal open. |
| The installer says **Check version** | Review the copy in your agent directory. Preserve any edits before updating through the terminal. |
| The agent cannot find the skill | Run `npx skills@1.13.1 list -g`, check the directory and restart the agent. |
| There is no handoff | Check the folder and Git branch. Run an explicit `save` followed by `start`. |
| `save` exits with code 2 | The local handoff succeeded. Reconnect the drive or fix sync and retry `backup` alone to avoid duplicating the entry. |
| The archive changed elsewhere | Keep both versions. Use `backup` with a new filename for the current project. |

### Update or remove

Review local edits before updating. Use **Update & test** for an unmodified v1.0 installation or repeat the terminal install command. For removal, replace the example IDs with your own and review the confirmation prompt. Removing a shared folder can affect every client using it.

```sh
npx skills@1.13.1 remove devmemory -g -a codex -a claude-code
```

Project files remain in place. To retire DevMemory from a project, verify your backup first and review the blocks between `<!-- DevMemory:begin -->` and `<!-- DevMemory:end -->` in the instruction files. Remove only those blocks. Keep needed notes and archives.

### Development

Run `npm test` from a checkout of this repository with Node.js and Git installed. The tests use temporary projects and a loopback server. They cover the agent catalog, shared folders, project instructions, branch history, recovery, backup failures and request validation.

The local installer includes [Manrope](https://github.com/googlefonts/manrope) under the [SIL Open Font License 1.1](web/Manrope-LICENSE.txt).
