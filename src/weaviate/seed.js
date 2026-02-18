/**
 * Inserts at least three fictional Q&A entries into the multi-tenant Weaviate collection.
 * Run after setup-weaviate: npm run seed
 */
import { getWeaviateClient, COLLECTION_NAME, DEFAULT_TENANT } from "./client.js";

const FICTIONAL_ENTRIES = [
  {
    fileId: "file-001",
    question: "What is the capital of France?",
    answer: "The capital of France is Paris. It has been the country's capital since the 10th century.",
    pageNumber: ["1", "2"],
  },
  {
    fileId: "file-002",
    question: "How does photosynthesis work?",
    answer: "Photosynthesis is the process by which plants convert sunlight, water, and carbon dioxide into glucose and oxygen, using chlorophyll in their leaves.",
    pageNumber: ["3", "4"],
  },
  {
    fileId: "file-001",
    question: "What is the population of Paris?",
    answer: "As of recent estimates, the city of Paris has a population of approximately 2.1 million within its administrative limits, with over 12 million in the metropolitan area.",
    pageNumber: ["5"],
  },
];

async function main() {
  const client = await getWeaviateClient();
  try {
    const coll = client.collections.get(COLLECTION_NAME);
    const withTenant = coll.withTenant(DEFAULT_TENANT);

    for (const entry of FICTIONAL_ENTRIES) {
      await withTenant.data.insert(entry);
    }
    console.log(`Inserted ${FICTIONAL_ENTRIES.length} entries into tenant "${DEFAULT_TENANT}".`);
  } finally {
    client.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
