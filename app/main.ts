import { agentLoop } from "./agent-loop";
import { client, model } from "./config";

async function main() {
  const [, , flag, prompt] = process.argv;
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  const mainAgentLoopResponse = await agentLoop(client, model, "You are the main agent. Execute the following prompt: " + prompt)

  console.log(mainAgentLoopResponse)
}

main();
