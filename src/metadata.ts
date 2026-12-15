import { SUPPORTED_PROTOCOL_VERSIONS } from "@modelcontextprotocol/sdk/types.js";

// package.json ships next to dist/ for npm, HTTP and local stdio installs.
export const { name: PACKAGE, version: VERSION, mcpName: MCP_NAME } = require("../package.json") as {
  name: string;
  version: string;
  mcpName: string;
};

export const ENDPOINT = "https://mcp.doomscrollr.com/mcp";
export const FACTS_URI = "https://doomscrollr.com/docs/product-facts.json";
export const FACTS_RESOURCE = {
  name: "doomscrollr-product-facts",
  uri: FACTS_URI,
  title: "DOOMSCROLLR product facts",
  description: "Public product answers, plan limits and sources. Does not describe a connected account.",
  mimeType: "application/json",
};

export const PROTOCOL = "2026-07-28";
// Streamable HTTP first appeared in 2025-03-26.
export const HTTP_VERSIONS = [PROTOCOL, ...SUPPORTED_PROTOCOL_VERSIONS.filter(v => v >= "2025-03-26")];
export const TOOL_SCOPE = [
  "The connector can create an account, read analytics, export subscriber data, publish or schedule posts, and permanently delete posts, products and subscribers individually or in bulk.",
  "It can edit pages, prices and membership access, connect or disconnect domains and feeds, and enable automatic publishing.",
  "Domain checkout creates a payment intent. After you pay in a browser, the domain is registered and connected and the registrar sends a confirmation email.",
].join(" ");
export const SERVER_INFO = {
  name: MCP_NAME,
  version: VERSION,
  title: "DOOMSCROLLR",
  description: "Manage a DOOMSCROLLR website. " + TOOL_SCOPE,
  websiteUrl: "https://mcp.doomscrollr.com",
};
export const LEGACY_INFO = { ...SERVER_INFO, name: "doomscrollr" };
export const POSTS_INFO = {
  ...SERVER_INFO,
  description: "Read-only access to post titles, tags, publication status, dates and like counts on the selected DOOMSCROLLR hub, including drafts and scheduled posts. No publishing, account changes, purchases or subscriber access.",
};

// SEP-2127: only identity and connection details belong in a public Server Card.
export const CARD_TYPE = "application/mcp-server-card+json";
export const SERVER_CARD = {
  $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
  ...SERVER_INFO,
  remotes: [{ type: "streamable-http", url: ENDPOINT, supportedProtocolVersions: HTTP_VERSIONS }],
};
export const AI_CATALOG = {
  specVersion: "1.0",
  entries: [{
    identifier: "urn:air:doomscrollr.com:mcp:mcp",
    type: CARD_TYPE,
    url: `${ENDPOINT}/server-card`,
    version: VERSION,
  }],
};
