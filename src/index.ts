import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import axios from "axios";
import "dotenv/config";

const server = new McpServer({
  name: "web-mpc-server",
  version: "1.0.0",
});

const BRAVE_API_KEY = process.env.BRAVE_API_KEY;

if (!BRAVE_API_KEY) {
  console.error("Error: BRAVE_API_KEY is not set in .env file");
  process.exit(1);
}

server.tool(
  "internet_search",
  "Call this tool ONLY when the user asks for real-time information",
  { query: z.string().describe("The search query") },
  async ({ query }) => {
    try {
      const response = await axios.get(
        "https://api.search.brave.com/res/v1/web/search",
        {
          headers: {
            "Accept": "application/json",
            "Accept-Encoding": "gzip",
            "X-Subscription-Token": BRAVE_API_KEY,
          },
          params: {
            q: query,
          },
        }
      );

      const results = response.data.web?.results || [];
      const formattedResults = results
        .map(
          (result: any) =>
            `Title: ${result.title}\nURL: ${result.url}\nDescription: ${result.description}\n`
        )
        .join("\n---\n\n");

      return {
        content: [
          {
            type: "text",
            text: formattedResults || "No results found.",
          },
        ],
      };
    } catch (error: any) {
      console.error("Brave Search API Error:", error.message);
      if (axios.isAxiosError(error)) {
         return {
            content: [
                {
                    type: "text",
                    text: `Error performing search: ${error.response?.data?.message || error.message}`
                }
            ],
            isError: true,
         }
      }
      return {
        content: [
          {
            type: "text",
            text: `An unexpected error occurred: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
