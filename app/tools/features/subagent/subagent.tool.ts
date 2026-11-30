import { type Agent, Subagent } from "../../../agent/agent";

export async function callSubagentTool(
  args: {
    caller: Agent,
    prompt: string,
  }
): Promise<string> {
  const { caller, prompt } = args;
  const subagent = new Subagent(caller);

  console.log("Subagent prompt:", prompt);

  const subagentMessage = await subagent.run(
    "The prompt given to you is: " + prompt
  );

  return `Subagent returned: ${subagentMessage}`;
}