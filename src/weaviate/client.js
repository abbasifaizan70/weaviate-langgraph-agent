import weaviate from "weaviate-client";

const WEAVIATE_URL = process.env.WEAVIATE_URL || "http://localhost:8080";

function parseUrl(url) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: parseInt(u.port || "8080", 10),
    secure: u.protocol === "https:",
  };
}

export async function getWeaviateClient() {
  const { host, port, secure } = parseUrl(WEAVIATE_URL);
  return weaviate.connectToCustom({
    httpHost: host,
    httpPort: port,
    httpSecure: secure,
    grpcHost: host,
    grpcPort: port === 8080 ? 50051 : port + 1,
    grpcSecure: secure,
  });
}

export const COLLECTION_NAME = "DocumentChunk";
export const DEFAULT_TENANT = "tenant1";
