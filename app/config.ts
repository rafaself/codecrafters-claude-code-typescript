import OpenAI from "openai";

const apiKey = process.env.OPENROUTER_API_KEY;
const baseURL =
  process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

if (!apiKey) {
  throw new Error("OPENROUTER_API_KEY is not set.");
}

export const model =
  process.env.OPENROUTER_MODEL ?? "anthropic/claude-haiku-4.5";

export const client = new OpenAI({
  apiKey,
  baseURL,
});