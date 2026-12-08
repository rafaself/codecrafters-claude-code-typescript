# Build Your Own Claude Code

[![CodeCrafters progress](https://backend.codecrafters.io/progress/claude-code/2fd4eca8-441b-4b82-8427-6767d3a2a3ca)](https://app.codecrafters.io/users/rafaself?r=2qF)

I built a terminal coding agent in TypeScript and Bun for CodeCrafters. [Build Your Own Claude Code challenge](https://codecrafters.io/challenges/claude-code)

## What the agent can do

- **Inspect and edit files.** Read source files to explain how code works, create new files, and write updated content.
- **Run shell commands.** Inspect the working tree or run project checks in the current directory. `BashCommand` returns stdout, stderr, and the exit code.
- **Navigate Python code.** Find symbol definitions and references through the CodeCrafters LSP bridge. The agent tracks open documents and feeds diagnostics back to the model.
- **Load project skills.** Discover `.claude/skills/*/SKILL.md` files and load their instructions on demand. Start a prompt with `/skill-name` to invoke a skill directly and pass arguments.
- **Delegate tasks.** Give a focused task to a subagent with its own message history, then use its result in the main agent. Delegation runs one level deep.

## How the agent harness works

1. The CLI takes a prompt with `-p` and starts the main agent. [CLI entry point](app/main.ts)
2. The agent sends its in-memory message history and tool schemas to OpenRouter via the OpenAI-compatible Chat Completions API. [Agent loop](app/agent/agent.ts)
3. When the model requests tools, the executor runs them in order and adds each result or execution error to the history with its tool call ID. [Tool executor](app/tools/tool-executor.ts)
4. The loop repeats until the model returns a final answer, up to 42 iterations per agent.

Challenge submissions use the same CLI entry point through the CodeCrafters runner. [Runner scripts](.codecrafters/)

## Run locally

Install Bun 1.3 and set `OPENROUTER_API_KEY`. [Get an OpenRouter API key](https://openrouter.ai/keys)

```sh
bun install
./your_program.sh -p 'Read app/main.ts and explain how a prompt reaches the agent loop.'
```

Set `OPENROUTER_MODEL` to choose the model. LSP features require the CodeCrafters bridge URL in `CODECRAFTERS_LSP_URL`.
