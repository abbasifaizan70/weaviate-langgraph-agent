/**
 * Entry point: run the delegating agent with a query and print the streamed response { answer, data }.
 * Set GOOGLE_API_KEY in .env or: GOOGLE_API_KEY=xxx npm start -- "Your question here"
 */
import "dotenv/config";
import { run, runStreaming } from "./graph/index.js";

const query = process.argv.slice(2).join(" ") || "What is the capital of France? Show me a bar chart of the top 3 cities.";

async function main() {
  console.log("Query:", query);
  console.log("---");

  for await (const chunk of runStreaming(query)) {
    console.log("Answer:", chunk.answer);
    console.log("Data:", JSON.stringify(chunk.data, null, 2));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
