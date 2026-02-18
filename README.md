# Assessment App: Weaviate + LangGraph Delegating Agent

Node.js application that combines a **Weaviate** vector database (Docker, multi-tenant) with a **LangGraph** delegating agent that can call a **Chart.js mock tool** and a **RAG agent**, returning a streamed response `{ answer, data }`.

## Requirements

- Node.js 18+
- Docker (for Weaviate)
- **LLM** (choose one):
  - **Groq** – **free API key, no card.** [console.groq.com/keys](https://console.groq.com/keys) → set `GROQ_API_KEY` in `.env`.
  - **Ollama** – no key, runs locally. [ollama.com](https://ollama.com) → set `USE_OLLAMA=1` in `.env`.
  - **OpenAI** – paid. Key at [platform.openai.com](https://platform.openai.com/api-keys).
  - **Google Gemini** – free tier may require card. [aistudio.google.com](https://aistudio.google.com/).

## Setup

### 1. Install dependencies

```bash
cd assessment-app
npm install --legacy-peer-deps
```

(Use `--legacy-peer-deps` if you see peer dependency conflicts between `@langchain/core` and `@langchain/google`.)

### 2. Start Weaviate

```bash
docker compose up -d
```

Wait until Weaviate is up (e.g. `curl http://localhost:8080/v1/meta`).

### 3. Create schema and seed data

```bash
npm run setup-weaviate
npm run seed
```

### 4. Environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

**Free keys (no card):**

| Option | Where to get key | In `.env` |
|--------|-------------------|-----------|
| **Groq** | [console.groq.com/keys](https://console.groq.com/keys) – sign up, create key | `GROQ_API_KEY=gsk_...` |
| **Ollama** | No key – install from [ollama.com](https://ollama.com), run `ollama run llama3.2` | `USE_OLLAMA=1` |

**Other options:**

**OpenAI** (paid) – `OPENAI_API_KEY=sk-...` from [platform.openai.com/api-keys](https://platform.openai.com/api-keys). Default model **gpt-4o-mini**.

**Google Gemini** (free tier may require card) – `GOOGLE_API_KEY=...` from [aistudio.google.com](https://aistudio.google.com/). Default **gemini-1.5-flash**.

**Priority:** OpenAI → Groq → Ollama → Gemini (first set key wins).

**Ollama setup (local, no key):**  

1. **Install Ollama**  
   - **macOS:** download from [ollama.com](https://ollama.com) or `brew install ollama`.  
   - **Linux:** `curl -fsSL https://ollama.com/install.sh | sh`  
   - **Windows:** download the installer from [ollama.com](https://ollama.com).

2. **Start Ollama and pull a model** (first time can take a few minutes):
   ```bash
   ollama run llama3.2
   ```
   Leave that running, or run `ollama serve` in the background and then `ollama pull llama3.2`. Other options: `llama3.1`, `mistral`, `phi3`.

3. **Configure the app** – in your `.env` add or set:
   ```bash
   USE_OLLAMA=1
   OLLAMA_MODEL=llama3.2
   ```
   (Omit `OLLAMA_MODEL` to use the default `llama3.2`; set it to the model you pulled if different.)

4. Run the app (see **Run** below). It will use your local Ollama.

## Run

```bash
npm start
# Or with a query:
npm start -- "What is the capital of France?"
npm start -- "Show me a pie chart of sales"
npm start -- "What does the document say about Paris? Then show it as a bar chart"
```

Output is the delegating agent response: `{ answer: string, data: object[] }`.  
- **answer**: Text response (from direct reply, RAG, or summary of tools).  
- **data**: References: Chart.js configs (`{ type: "chart", config }`) and/or RAG references (`{ type: "rag", references: [{ fileId, pages, display }] }`).

## Project structure

- `docker-compose.yml` – Weaviate (vectorizer `none` for simplicity; RAG uses fetchObjects).
- `src/llm.js` – LLM factory (Gemini or Ollama from env).
- `src/weaviate/` – Client, schema (multi-tenant), seed script.
- `src/tools/` – Chart.js mock tool, RAG agent (Weaviate + LLM, references in “n- Page X” format).
- `src/graph/` – LangGraph state, delegating agent graph, `run()` / `runStreaming()`.
- `src/index.js` – CLI entry; runs a query and prints `{ answer, data }`.

## API

- **`run(query)`** – Returns `Promise<{ answer: string, data: object[] }>`.
- **`runStreaming(query)`** – Async generator yielding the same shape (one chunk with the full result).

## Multi-tenancy

The Weaviate collection `DocumentChunk` has `multiTenancyConfig: { enabled: true, autoTenantCreation: true }`. Seed data is inserted under tenant `tenant1`. The RAG agent queries the same tenant.

## Reference format

RAG references are grouped by `fileId` with pages. Display format: `"n- Page X"` where `n` is the 1-based index of the file in the returned list (e.g. `"1- Page 3"`, `"2- Page 5"`).
