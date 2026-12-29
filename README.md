# DevMemory

**Pick up a project in Codex or Claude Code where you left it.** DevMemory keeps a short project map, the reasons behind decisions and the last handoff for each Git branch. Both agents can read the same notes when they work in the same checkout.

Install the skill once per computer. Enable it separately for each project. The memory tool runs locally with Node.js and needs no API key, database or background service.

**Open the local installer** with Node.js 22.20.0+ and Git. This downloads and runs the setup page from this repository. Choose your agents in the browser, or try the memory check before installing anything.

```sh
npx --yes github:mievvchuk/devmemory
```

[Browser setup](#browser-setup) · [Skills CLI](#install-with-the-skills-cli) · [First session](#start-in-your-project) · [Encrypted backups](#back-up-before-reinstalling-your-os) · [Recovery](#restore-on-a-new-computer)

![DevMemory setup showing the Codex and Claude Code choices and the three local memory files](docs/images/setup.png)

## Before you start

- Install [Node.js](https://nodejs.org/) **22.20.0 or newer** with npm and npx. The installer uses [Skills](https://github.com/vercel-labs/skills) 1.13.1.
- Install [Git](https://git-scm.com/downloads) for installation from GitHub and branch-aware history. The memory commands also work in a plain directory.
- Have Codex, Claude Code or both available for real sessions. You can try the local memory check before installing either agent.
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

To inspect the files first or use a computer without Git, [download the ZIP](https://github.com/mievvchuk/devmemory/archive/refs/heads/main.zip), extract it and open a terminal in the directory containing `setup.mjs`. Run this command.

```sh
node setup.mjs
```

If you prefer Git, you can download and run the same installer from a terminal.

```sh
git clone https://github.com/mievvchuk/devmemory.git
cd devmemory
node setup.mjs
```

No `npm install` step is necessary. A browser tab opens on `127.0.0.1`. If it stays closed, open the full private link printed in the terminal on the same computer. Keep the terminal running while you use the page. To print the link without opening a tab, append `--no-open` to the launch command.

### Choose where to install

| Your workflow | Select | Default skill directory |
| --- | --- | --- |
| You use Codex | **Codex** | `~/.agents/skills/devmemory` |
| You use Claude Code | **Claude Code** | `~/.claude/skills/devmemory` |
| You switch between them on the same project | **Both** | Both directories above |

The setup page uses the default directories under your home folder. Use the terminal method if you have a custom agent configuration. These choices install the DevMemory skill only. They leave your agent applications and account settings alone.

1. Select one or both agents. **Try without installing** runs the bundled code in a temporary project and leaves your agent folders alone.
2. Choose **Install & test** to install with the Skills CLI in your user profile. Existing matching copies show **Run memory check**. Setup stops if a selected copy differs from this version.
3. On **Test a handoff**, enter a short example such as `Keep invoice totals in cents. Test rounding at checkout.` Click **Run again**. Check that the same text appears below the results.
4. Copy an initialization prompt and click **Finish**. **Exit** and Ctrl+C also stop the server. It shuts down after 15 minutes of inactivity.

![Installed skill passing initialization, save, start and search with a note passed from the Codex copy to the Claude Code copy](docs/images/memory-check.png)

### What the four checks prove

The installer creates a temporary project, runs `init` and `save`, then starts fresh processes for `start` and `find`. It compares your note with the journal, the new session brief and the search result. With both agents installed, it writes through the Codex copy and reads through the Claude Code copy. It removes the temporary project afterward.

This tests the actual memory scripts. To check that your agent loads the skill and follows the instructions, try the [two-session example](#try-a-real-handoff) below.

## Install with the Skills CLI

For a terminal-only installation, run the following command and review the confirmation prompt. This route skips the browser setup.

```sh
npx skills@1.13.1 add mievvchuk/devmemory -g -a codex -a claude-code --skill devmemory --copy
```

For one agent, use the matching command.

```sh
# Codex
npx skills@1.13.1 add mievvchuk/devmemory -g -a codex --skill devmemory --copy

# Claude Code
npx skills@1.13.1 add mievvchuk/devmemory -g -a claude-code --skill devmemory --copy
```

`-g` makes the skill available across projects in your user profile. `--copy` gives each agent its own files, so you can move the downloaded installer later. If you already downloaded the ZIP or cloned the repository, run this from the extracted root to use your local copy.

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

`init` adds a marked block to `AGENTS.md` or an existing nonempty `AGENTS.override.md`. It sets up `CLAUDE.md` with an import or appends a block when the file already has its own rules. It preserves unrelated instructions and existing notes. Review the diff before committing any instruction files. DevMemory creates no commits.

The instructions ask the agent to read a brief at the start and save progress after meaningful changes. This depends on the agent following those instructions and having file access. Use explicit `start` and `save` prompts if a session is about to end or you want to be sure.

### Try a real handoff

1. In a scratch project, ask Codex to run `$devmemory init` and make a short project map from verified files.
2. Send this message in Codex.

   > $devmemory save — We decided to store invoice totals in cents. No tests run. The next step is to test rounding at checkout.

3. Open the same folder and branch in a fresh Claude Code session and send `/devmemory start`. You should see the rounding task. You can also use `$devmemory start` in a fresh Codex session.
4. Ask for `/devmemory find cents` to check the earlier decision.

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

Run these commands **from your project**, using the installed script. For Claude Code alone, replace `.agents` with `.claude` in the examples. The CLI uses English by default and Ukrainian on Ukrainian systems. Set `DEVMEMORY_LANG` to `en` or `uk` to override the language.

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

Review local edits before updating. Repeat the Skills CLI install command for the agents you use. To remove both installed copies, run the command below and review the confirmation prompt.

```sh
npx skills@1.13.1 remove devmemory -g -a codex -a claude-code
```

Project files remain in place. To retire DevMemory from a project, verify your backup first and review the blocks between `<!-- DevMemory:begin -->` and `<!-- DevMemory:end -->` in the instruction files. Remove only those blocks. Keep needed notes and archives.

### Development

Run `npm test` from a checkout of this repository with Node.js and Git installed. The tests use temporary projects and a loopback server. They cover setup, branch history, recovery, backup failures and request validation.

The local installer includes [Manrope](https://github.com/googlefonts/manrope) under the [SIL Open Font License 1.1](web/Manrope-LICENSE.txt).
