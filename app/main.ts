import { MainAgent } from "./agent/agent";

async function main() {
  const [, , flag, prompt] = process.argv;
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  const agent = new MainAgent();
  await agent.run(prompt)
}

main();
