import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Mock Chart.js tool: returns a fixed Chart.js configuration based on input.
 * Used by the delegating agent when the user asks for a chart.
 */
export const getChartConfigTool = tool(
  async ({ chartType, title, labels, values }) => {
    const config = {
      type: chartType || "bar",
      data: {
        labels: labels || ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
        datasets: [
          {
            label: title || "Dataset",
            data: values || [12, 19, 3, 5, 2, 3],
            backgroundColor: [
              "rgba(255, 99, 132, 0.2)",
              "rgba(54, 162, 235, 0.2)",
              "rgba(255, 206, 86, 0.2)",
              "rgba(75, 192, 192, 0.2)",
              "rgba(153, 102, 255, 0.2)",
              "rgba(255, 159, 64, 0.2)",
            ],
            borderColor: [
              "rgba(255, 99, 132, 1)",
              "rgba(54, 162, 235, 1)",
              "rgba(255, 206, 86, 1)",
              "rgba(75, 192, 192, 1)",
              "rgba(153, 102, 255, 1)",
              "rgba(255, 159, 64, 1)",
            ],
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          title: { display: true, text: title || "Chart" },
        },
        scales: {
          y: { beginAtZero: true },
        },
      },
    };
    return JSON.stringify({ type: "chart", config });
  },
  {
    name: "get_chart_config",
    description:
      "Use when the user wants a chart or visualization. Generates a Chart.js configuration. Input: chartType (bar, line, pie), optional title, labels array, values array.",
    schema: z.object({
      chartType: z.enum(["bar", "line", "pie", "doughnut"]).optional().default("bar"),
      title: z.string().optional(),
      labels: z.array(z.string()).optional(),
      values: z.array(z.number()).optional(),
    }),
  }
);
