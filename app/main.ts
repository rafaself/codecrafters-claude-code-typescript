import { agentLoop } from "./agent-loop";
import { client, model } from "./config";

async function main() {
  const [, , flag, prompt] = process.argv;
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  await agentLoop(
    client,
    model,
    prompt.startsWith("/") ?
      prompt :
      "You are the main agent. You must follow strictly what is prompted to you. Answer exactly what the prompt is asking to. Also, you must follow strictly what is stated in the skills guidances in IMPORTANT NOTES and must execute what is in the body of the skill if it's your duty. Execute the following prompt: " + prompt
  )
  // console.log(mainAgentLoopResponse)
}

main();
