# DevMemory or Claude-Mem?

Both projects help coding agents resume work across sessions. The useful question is what you want to happen while you work.

**Choose DevMemory** for a short, deliberate handoff you can review in your editor. **Choose Claude-Mem** if you want an observer to capture activity automatically and help you search that history.

| Decision | DevMemory 1.1 | Claude-Mem |
| --- | --- | --- |
| What gets saved? | You or your coding agent write project facts, decisions and a handoff with changes, checks, next step and paths. | Its observer captures and summarizes activity as you work. Capture varies by host. |
| What happens in a new session? | Run `start` to see the project map, latest handoff on the active branch and relevant Git changes. Project instructions ask the agent to do this. | Supported integrations can supply an index of context automatically and retrieve details on demand. |
| How do I find an old decision? | Search the local notes and current branch journal with `find`, or read the Markdown and JSONL directly. | Use its indexed memory search and retrieval tools. |
| What runs locally? | The memory script uses Node.js and local Git. The browser installer shuts down after setup. | The standard plugin includes a worker service. Available providers and integrations vary. |

## Try the branch test

Imagine you are fixing refunds on one branch and adding CSV export on another. An old note about rounding can send an agent down the wrong path. Try this in a **disposable Git checkout** with at least one commit, using the default shared skill location.

```sh
dm="$HOME/.agents/skills/devmemory/scripts/devmemory.mjs"
node "$dm" init --rules agents
git switch -c demo/refunds
node "$dm" save "Reviewed rounding" "Not tested yet" "Test a half-cent refund"
git switch -c demo/export
node "$dm" save "Reviewed CSV columns" "Not tested yet" "Check quoted commas"
git switch demo/refunds
node "$dm" start
```

The next step should be **Test a half-cent refund**. The project map and decisions stay shared within the checkout. Only the session history follows the branch. Open another coding agent in that checkout and ask it to run the devmemory skill's `start` action.

## What you give up

DevMemory has no always-on observer. If your agent misses the save instruction, the next session can miss work too. Ask for an explicit save before closing. Local files are plaintext and excluded from normal Git adds. A fresh clone needs a [separate backup and restore](../README.md#back-up-before-reinstalling-your-os).

This comparison is written from the DevMemory project's perspective. It describes workflows, with no speed, cost or token-saving benchmark. Check the [Claude-Mem project's own guide](https://github.com/thedotmack/claude-mem#readme) for its current installation options.

[Try DevMemory](../README.md#browser-setup) · [Browse installation targets](agents.md)
