import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DoomscrollrClient } from "./api-client.js";
import { POSTS_INFO } from "./metadata.js";

const status = z.enum(["published", "draft", "scheduled"]);
const count = z.number().int().nonnegative();
const pageSize = z.number().int().min(1).max(50);
const annotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

// Project the API responses, including nested tags. Full records can contain
// internal account IDs, third-party embed HTML, original URLs and metadata.
const posts = z.object({
  current_page: count,
  last_page: count,
  total: count,
  data: z.array(z.object({
    title: z.string().nullable(),
    status,
    created_at: z.string().nullable(),
    publish_at: z.string().nullish(),
    tags: z.array(z.object({ name: z.string() })).transform(tags => tags.map(tag => tag.name)),
  })),
});
const likes = z.object({
  days: count,
  total_likes: count,
  top_posts: z.array(z.object({
    title: z.string(),
    likes: count,
    tags: z.array(z.string()),
  })),
});

async function readSummary(load: () => Promise<unknown>) {
  try {
    return { content: [{ type: "text" as const, text: JSON.stringify(await load()) }] };
  } catch {
    // Upstream errors may include the entire response. Do not forward it.
    return {
      isError: true,
      content: [{ type: "text" as const, text: "Could not read this hub. Check the connection and try again." }],
    };
  }
}

// A separate registry enforces the permission on direct calls as well as lists.
export function createPostsServer(apiKey: string, baseUrl: string) {
  const client = new DoomscrollrClient(apiKey, baseUrl);
  const server = new McpServer({ ...POSTS_INFO, name: "doomscrollr" });
  server.registerTool("doomscrollr_list_posts", {
    title: "Search hub posts",
    description: "List post titles, tags, status and dates on the connected hub, newest created first. Includes drafts and scheduled posts unless filtered. Does not return post bodies.",
    annotations,
    inputSchema: {
      q: z.string().trim().min(1).max(200).optional().describe("Search titles, descriptions or URLs"),
      tag: z.string().trim().min(1).max(200).optional().describe("Exact tag name"),
      status: status.optional(),
      per_page: pageSize.optional().describe("Posts per page, default 20"),
      page: z.number().int().positive().optional().describe("Page number, starting at 1"),
    },
  }, params => readSummary(async () => posts.parse(await client.listPosts(params))));

  server.registerTool("doomscrollr_top_liked_posts", {
    title: "Rank posts by likes",
    description: "Rank posts by likes received on the connected hub since the start of the requested day in Pacific time. Returns titles, tags, like counts and total likes for the window, not individual readers.",
    annotations,
    inputSchema: {
      days: z.number().int().min(1).max(3650).optional().describe("Days to look back, default 30"),
      limit: pageSize.optional().describe("Maximum ranked posts, default 10"),
    },
  }, params => readSummary(async () => likes.parse(await client.topLikedPosts(params))));
  return server;
}
