/**
 * LLM factory: OpenAI | Groq (free key) | Ollama | Google Gemini.
 * Priority: OPENAI_API_KEY → GROQ_API_KEY → USE_OLLAMA → GOOGLE_API_KEY.
 */
import { ChatGoogle } from "@langchain/google";
import { ChatGroq } from "@langchain/groq";
import { ChatOllama } from "@langchain/ollama";
import { ChatOpenAI } from "@langchain/openai";

const useOllama =
  process.env.USE_OLLAMA === "1" ||
  process.env.USE_OLLAMA === "true" ||
  process.env.OLLAMA_BASE_URL;

export function getLLM() {
  if (process.env.OPENAI_API_KEY) {
    return new ChatOpenAI({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  if (process.env.GROQ_API_KEY) {
    return new ChatGroq({
      model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  if (useOllama) {
    return new ChatOllama({
      model: process.env.OLLAMA_MODEL || "llama3.2",
      baseUrl: process.env.OLLAMA_BASE_URL || "http://localhost:11434",
    });
  }
  return new ChatGoogle({
    model: process.env.GEMINI_MODEL || "gemini-1.5-flash",
    apiKey: process.env.GOOGLE_API_KEY,
  });
}
