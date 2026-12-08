# Build Your Own Claude Code

[![CodeCrafters progress](https://backend.codecrafters.io/progress/claude-code/2fd4eca8-441b-4b82-8427-6767d3a2a3ca)](https://app.codecrafters.io/users/rafaself?r=2qF)

I built a coding agent in TypeScript with Bun for the [CodeCrafters challenge](https://codecrafters.io/challenges/claude-code). It sends a prompt to a model through OpenRouter, runs the tools the model requests, and feeds the results back until the model returns an answer.

- Reads and writes files and runs Bash commands.
- Loads local skills from `.claude/skills` and delegates tasks to subagents.
- Uses the CodeCrafters LSP bridge (`CODECRAFTERS_LSP_URL`) to jump to definitions, find references, and report diagnostics.

## Run locally

Install Bun 1.3 and set `OPENROUTER_API_KEY` to your [OpenRouter API key](https://openrouter.ai/keys).

```sh
bun install
./your_program.sh -p 'Read app/main.ts and explain how the CLI starts.'
```
