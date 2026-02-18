import { getWeaviateClient, COLLECTION_NAME, DEFAULT_TENANT } from "../weaviate/client.js";
import { getLLM } from "../llm.js";

/**
 * Fetches relevant chunks from Weaviate. Uses fetchObjects (no vector search) when
 * vectorizer is "none"; can be extended to use nearText when an embedding model is available.
 */
async function fetchChunks(query, limit = 5) {
  const client = await getWeaviateClient();
  try {
    const coll = client.collections.get(COLLECTION_NAME);
    const withTenant = coll.withTenant(DEFAULT_TENANT);

    // No vectorizer: use fetchObjects with limit. With vectorizer you could use query.nearText(query, { limit }).
    const result = await withTenant.query.fetchObjects({ limit });
    const objects = [];
    for await (const obj of result.objects) {
      objects.push({
        fileId: obj.properties?.fileId,
        question: obj.properties?.question,
        answer: obj.properties?.answer,
        pageNumber: obj.properties?.pageNumber || [],
      });
    }
    return objects;
  } finally {
    client.close();
  }
}

/**
 * Build reference list: unique fileIds in order, each with pages. Display format "n- Page X".
 */
function buildReferences(chunks) {
  const byFileId = new Map();
  const fileIdOrder = [];
  for (const c of chunks) {
    const fid = c.fileId || "unknown";
    if (!byFileId.has(fid)) {
      fileIdOrder.push(fid);
      byFileId.set(fid, { fileId: fid, pages: [] });
    }
    const pages = Array.isArray(c.pageNumber) ? c.pageNumber : [c.pageNumber].filter(Boolean);
    for (const p of pages) {
      if (p && !byFileId.get(fid).pages.includes(String(p))) {
        byFileId.get(fid).pages.push(String(p));
      }
    }
  }
  const references = fileIdOrder.map((fid, idx) => {
    const r = byFileId.get(fid);
    const n = idx + 1;
    const display = r.pages.sort().map((p) => `${n}- Page ${p}`).join(", ");
    return { ...r, display, index: n };
  });
  return references;
}

/**
 * RAG agent: query Weaviate, generate answer with LLM, return answer text and references.
 */
export async function ragQuery(userQuery) {
  const chunks = await fetchChunks(userQuery);
  const references = buildReferences(chunks);

  if (chunks.length === 0) {
    return {
      answer: "I couldn't find any relevant information in the database for that question.",
      references: references,
      referencesDisplay: references.map((r) => r.display).join("; "),
    };
  }

  const context = chunks
    .map(
      (c, i) =>
        `[${i + 1}] Q: ${c.question}\nA: ${c.answer}\n(File: ${c.fileId}, Pages: ${(c.pageNumber || []).join(", ")})`
    )
    .join("\n\n");

  const refDisplay = references.map((r) => r.display).join("; ");
  const llm = getLLM();

  const { content } = await llm.invoke([
    {
      role: "system",
      content: `You are a helpful assistant. Answer the user's question using ONLY the provided context. 
Include inline references in the format " (n- Page X)" where n is the file index and X is the page number. 
Use the exact reference labels: ${refDisplay}. 
If the context doesn't contain the answer, say so and do not make up information.`,
    },
    {
      role: "user",
      content: `Context:\n${context}\n\nUser question: ${userQuery}`,
    },
  ]);

  const answer = typeof content === "string" ? content : (content && content[0]?.text) || String(content);
  return {
    answer,
    references,
    referencesDisplay: refDisplay,
  };
}

import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Tool wrapper for the delegating agent: takes a query, returns JSON string with answer and references.
 */
export function getRagQueryTool() {
  return tool(
    async ({ query }) => {
      const result = await ragQuery(query);
      return JSON.stringify({
        type: "rag",
        answer: result.answer,
        references: result.references,
      });
    },
    {
      name: "rag_query",
      description:
        "Use when the user asks a question about documents or data that might be in the knowledge base. Retrieves relevant chunks and returns an answer with file and page references in the format 'n- Page X'.",
      schema: z.object({
        query: z.string().describe("The user's question to answer from the database"),
      }),
    }
  );
}

export { buildReferences };
