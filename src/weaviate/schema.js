/**
 * Creates the Weaviate schema with multi-tenancy via REST API.
 * Run after Docker is up: npm run setup-weaviate
 */
import { COLLECTION_NAME } from "./client.js";

const WEAVIATE_URL = process.env.WEAVIATE_URL || "http://localhost:8080";

async function createSchemaViaRest() {
  const res = await fetch(`${WEAVIATE_URL}/v1/schema/${COLLECTION_NAME}`);
  if (res.ok) {
    console.log(`Collection ${COLLECTION_NAME} already exists.`);
    return;
  }

  const body = {
    class: COLLECTION_NAME,
    description: "Q&A chunks with file and page references",
    multiTenancyConfig: { enabled: true, autoTenantCreation: true },
    vectorizer: "none",
    properties: [
      {
        name: "fileId",
        dataType: ["string"],
        description: "Identifier for the source file",
        indexFilterable: true,
        indexSearchable: false,
      },
      {
        name: "question",
        dataType: ["text"],
        description: "The question",
        indexFilterable: true,
        indexSearchable: true,
      },
      {
        name: "answer",
        dataType: ["text"],
        description: "The answer",
        indexFilterable: true,
        indexSearchable: true,
      },
      {
        name: "pageNumber",
        dataType: ["text[]"],
        description: "Page number(s) this answer was derived from",
        indexFilterable: true,
        indexSearchable: false,
      },
    ],
  };

  const createRes = await fetch(`${WEAVIATE_URL}/v1/schema`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!createRes.ok) {
    const text = await createRes.text();
    throw new Error(`Schema create failed: ${createRes.status} ${text}`);
  }
  console.log(`Collection ${COLLECTION_NAME} created with multi-tenancy.`);
}

async function main() {
  await createSchemaViaRest();
  console.log("Setup complete. Run npm run seed to insert sample data.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
