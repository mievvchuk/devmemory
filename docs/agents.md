# DevMemory agent directory

[Back to setup](../README.md#browser-setup) · [Choose project instructions](../README.md#choose-project-instructions)

The DevMemory 1.1 installer includes all 74 named global targets in the [Skills 1.13.1 catalog](../web/agents.json). The 24 distinct default directories below were verified by installing the skill and reading back a shared handoff in a temporary Linux profile. Individual applications may need extra configuration or permission to load skills and run Node.js.

## Install from a terminal

Choose one or more flags from the table. Replace the example flags in the following command with your choices.

```sh
npx skills@1.13.1 add mievvchuk/devmemory -g -a opencode -a claude-code -a continue --skill devmemory --copy
```

Open the same project root and branch in each client. For an agent with no dedicated shortcut, send “Use the devmemory skill to run init --rules agents in this project.” Include `,claude` or `,gemini` in the rules list when you want their project instruction files. In a later chat ask the agent to use the devmemory skill to run `start`.

## Default global locations

`~` means your home directory. Clients with the same location share their installed files. A **Shared copy** badge confirms that the files match this release. It says nothing about which applications you have installed.

| Agent | Skills flag | Default DevMemory directory |
| --- | --- | --- |
| AdaL | `-a adal` | `~/.adal/skills/devmemory` |
| AiderDesk | `-a aider-desk` | `~/.aider-desk/skills/devmemory` |
| Amp | `-a amp` | `~/.agents/skills/devmemory` |
| Antigravity | `-a antigravity` | `~/.gemini/config/skills/devmemory` |
| Antigravity CLI | `-a antigravity-cli` | `~/.agents/skills/devmemory` |
| AstrBot | `-a astrbot` | `~/.astrbot/data/skills/devmemory` |
| Augment | `-a augment` | `~/.agents/skills/devmemory` |
| Autohand Code CLI | `-a autohand-code` | `~/.agents/skills/devmemory` |
| Claude Code | `-a claude-code` | `~/.claude/skills/devmemory` |
| Cline | `-a cline` | `~/.agents/skills/devmemory` |
| Code Studio | `-a codestudio` | `~/.agents/skills/devmemory` |
| CodeArts Agent | `-a codearts-agent` | `~/.codeartsdoer/skills/devmemory` |
| CodeBuddy | `-a codebuddy` | `~/.codebuddy/skills/devmemory` |
| Codemaker | `-a codemaker` | `~/.codemaker/skills/devmemory` |
| Codex | `-a codex` | `~/.agents/skills/devmemory` |
| Command Code | `-a command-code` | `~/.agents/skills/devmemory` |
| Continue | `-a continue` | `~/.continue/skills/devmemory` |
| Cortex Code | `-a cortex` | `~/.snowflake/cortex/skills/devmemory` |
| Crush | `-a crush` | `~/.agents/skills/devmemory` |
| Cursor | `-a cursor` | `~/.agents/skills/devmemory` |
| Deep Agents | `-a deepagents` | `~/.agents/skills/devmemory` |
| Devin for Terminal | `-a devin` | `~/.agents/skills/devmemory` |
| Dexto | `-a dexto` | `~/.agents/skills/devmemory` |
| Droid | `-a droid` | `~/.agents/skills/devmemory` |
| Firebender | `-a firebender` | `~/.agents/skills/devmemory` |
| ForgeCode | `-a forgecode` | `~/.agents/skills/devmemory` |
| fx | `-a fx` | `~/.agents/skills/devmemory` |
| Gemini CLI | `-a gemini-cli` | `~/.agents/skills/devmemory` |
| GitHub Copilot | `-a github-copilot` | `~/.agents/skills/devmemory` |
| Goose | `-a goose` | `~/.agents/skills/devmemory` |
| Grok Build | `-a grok` | `~/.agents/skills/devmemory` |
| Hermes Agent | `-a hermes-agent` | `~/.hermes/skills/devmemory` |
| IBM Bob | `-a bob` | `~/.bob/skills/devmemory` |
| inference.sh | `-a inference-sh` | `~/.inferencesh/skills/devmemory` |
| Jazz | `-a jazz` | `~/.agents/skills/devmemory` |
| Junie | `-a junie` | `~/.agents/skills/devmemory` |
| Kilo Code | `-a kilo` | `~/.agents/skills/devmemory` |
| Kimchi | `-a kimchi` | `~/.agents/skills/devmemory` |
| Kimi Code CLI | `-a kimi-code-cli` | `~/.agents/skills/devmemory` |
| Kiro CLI | `-a kiro-cli` | `~/.agents/skills/devmemory` |
| Kode | `-a kode` | `~/.kode/skills/devmemory` |
| Lingma | `-a lingma` | `~/.lingma/skills/devmemory` |
| Loaf | `-a loaf` | `~/.agents/skills/devmemory` |
| MCPJam | `-a mcpjam` | `~/.agents/skills/devmemory` |
| MiniMax Code | `-a minimax-code` | `~/.agents/skills/devmemory` |
| Mistral Vibe | `-a mistral-vibe` | `~/.agents/skills/devmemory` |
| Moxby | `-a moxby` | `~/.moxby/skills/devmemory` |
| Mux | `-a mux` | `~/.agents/skills/devmemory` |
| Neovate | `-a neovate` | `~/.neovate/skills/devmemory` |
| Ona | `-a ona` | `~/.ona/skills/devmemory` |
| OpenClaw | `-a openclaw` | `~/.openclaw/skills/devmemory` |
| OpenCode | `-a opencode` | `~/.agents/skills/devmemory` |
| OpenHands | `-a openhands` | `~/.agents/skills/devmemory` |
| Pi | `-a pi` | `~/.agents/skills/devmemory` |
| Pochi | `-a pochi` | `~/.agents/skills/devmemory` |
| Posit Assistant | `-a posit-assistant` | `~/.agents/skills/devmemory` |
| Qoder | `-a qoder` | `~/.agents/skills/devmemory` |
| Qoder CN | `-a qoder-cn` | `~/.agents/skills/devmemory` |
| Qwen Code | `-a qwen-code` | `~/.agents/skills/devmemory` |
| Reasonix | `-a reasonix` | `~/.agents/skills/devmemory` |
| Roo Code | `-a roo` | `~/.agents/skills/devmemory` |
| Rovo Dev | `-a rovodev` | `~/.agents/skills/devmemory` |
| Sarvam Code | `-a sarvam-code` | `~/.agents/skills/devmemory` |
| Tabnine CLI | `-a tabnine-cli` | `~/.agents/skills/devmemory` |
| Terramind | `-a terramind` | `~/.terramind/skills/devmemory` |
| Tinycloud | `-a tinycloud` | `~/.tinycloud/skills/devmemory` |
| Trae | `-a trae` | `~/.trae/skills/devmemory` |
| Trae CN | `-a trae-cn` | `~/.trae-cn/skills/devmemory` |
| Warp | `-a warp` | `~/.agents/skills/devmemory` |
| Windsurf | `-a windsurf` | `~/.agents/skills/devmemory` |
| ZCode | `-a zcode` | `~/.agents/skills/devmemory` |
| Zed | `-a zed` | `~/.agents/skills/devmemory` |
| Zencoder | `-a zencoder` | `~/.agents/skills/devmemory` |
| Zenflow | `-a zenflow` | `~/.agents/skills/devmemory` |

Hermes Agent uses `~/AppData/Local/hermes/skills/devmemory` on Windows. If you have customized the home directory for an agent, use the Skills CLI directly and check the installation location it reports.

## Project-only targets

Skills also lists Eve, PromptScript and Replit as project-only. The global installer leaves them out. To try one, run a project-scoped install from the target checkout, then review the generated files and your agent permissions. Replace `replit` with `eve` or `promptscript` as needed.

```sh
npx skills@1.13.1 add mievvchuk/devmemory -a replit --skill devmemory --copy
```

A hosted or remote agent needs access to the same checkout and Node.js runtime. Local memory is ignored by Git. A fresh remote clone needs its own setup or an [encrypted restore](../README.md#restore-on-a-new-computer).
