import { Annotation } from "@langchain/langgraph";

/**
 * State for the delegating agent graph:
 * - messages: conversation + tool calls/responses
 * - data: accumulated reference objects (chart configs, RAG references) for the final response
 */
export const DelegatingState = Annotation.Root({
  messages: Annotation({
    reducer: (left, right) => (Array.isArray(right) ? left.concat(right) : left.concat([right])),
    default: () => [],
  }),
  data: Annotation({
    reducer: (left, right) => {
      const next = Array.isArray(right) ? right : [right];
      return left.concat(next.filter(Boolean));
    },
    default: () => [],
  }),
});
