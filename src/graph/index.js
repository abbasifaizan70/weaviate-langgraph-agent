import { StateGraph, START, END } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { HumanMessage } from "@langchain/core/messages";
import { getLLM } from "../llm.js";
import { DelegatingState } from "./state.js";
import { getChartConfigTool } from "../tools/chartTool.js";
import { getRagQueryTool } from "../tools/ragAgent.js";

const tools = [getChartConfigTool, getRagQueryTool()];
const toolNode = new ToolNode(tools);

const llm = getLLM();
const modelWithTools = llm.bindTools(tools);

const systemPrompt = `You are a delegating agent. Based on the user's query, you must decide to:
1. Use get_chart_config when the user wants a chart or visualization (e.g. "show me a chart", "graph this data").
2. Use rag_query when the user asks a question about documents or stored knowledge (e.g. "what is the capital of France?", "what does the document say?").
3. You may call BOTH tools if the user wants both (e.g. "answer from the docs and show it as a chart").
4. If the query is general chat and needs neither, answer directly without calling tools.

Always call the appropriate tool(s) when relevant. For chart requests, pass chartType, title, labels, and values when you can infer them. For document questions, pass the user's question as the "query" to rag_query.`;

async function delegatingAgentNode(state) {
  const messages = [{ role: "system", content: systemPrompt }, ...state.messages];
  const response = await modelWithTools.invoke(messages);
  return { messages: [response] };
}

function shouldContinue(state) {
  const last = state.messages[state.messages.length - 1];
  if (last?.tool_calls?.length) return "tools";
  return END;
}

/**
 * Custom tools node: run tools and parse results into state.data for the final response schema.
 */
async function toolsNode(state) {
  const result = await toolNode.invoke(state);
  const dataItems = [];
  for (const msg of result.messages || []) {
    if (msg.content && typeof msg.content === "string") {
      try {
        const parsed = JSON.parse(msg.content);
        if (parsed.type === "chart" && parsed.config) {
          dataItems.push({ type: "chart", config: parsed.config });
        } else if (parsed.type === "rag" && parsed.references) {
          dataItems.push({
            type: "rag",
            references: parsed.references,
            answer: parsed.answer,
          });
        }
      } catch (_) {
        // not JSON, skip
      }
    }
  }
  return {
    messages: result.messages || [],
    data: dataItems,
  };
}

const graphBuilder = new StateGraph(DelegatingState)
  .addNode("delegating_agent", delegatingAgentNode)
  .addNode("tools", toolsNode)
  .addEdge(START, "delegating_agent")
  .addConditionalEdges("delegating_agent", shouldContinue, { tools: "tools", [END]: END })
  .addEdge("tools", "delegating_agent");

export const graph = graphBuilder.compile();

/**
 * Async generator: runs the graph and yields the final response { answer, data }.
 * For true token-level streaming you would stream the last LLM call; here we yield once with the complete result.
 */
export async function* runStreaming(userQuery) {
  const result = await run(userQuery);
  yield result;
}

/**
 * Invoke the graph and return the final response: { answer: string, data: object[] }.
 */
export async function run(userQuery) {
  const initialState = { messages: [new HumanMessage(userQuery)], data: [] };
  const result = await graph.invoke(initialState);

  let answer = "";
  const messages = result.messages || [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    const type = m._getType?.() ?? m.constructor?.name;
    if (type === "ai" || type === "AIMessage") {
      const content = m.content;
      if (typeof content === "string") answer = content;
      else if (Array.isArray(content) && content[0]?.type === "text") answer = content[0].text ?? "";
      else if (content?.[0]?.text) answer = content[0].text;
      break;
    }
  }

  return {
    answer: answer || "I'm not sure how to respond to that.",
    data: result.data || [],
  };
}
