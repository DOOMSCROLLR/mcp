// Build the legacy catalog from the same public list operations used by clients.
import { writeFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../dist/server.js";
import { ENDPOINT, LEGACY_INFO, VERSION } from "../dist/metadata.js";

const server = createServer("", "https://example.invalid");
const client = new Client({ name: "catalog-builder", version: VERSION });
const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
await server.connect(serverTransport);
await client.connect(clientTransport);
const [{ tools }, { resources }, { prompts }] = await Promise.all([
  client.listTools(), client.listResources(), client.listPrompts(),
]).finally(() => Promise.all([client.close(), server.close()]));

const card = {
  serverInfo: LEGACY_INFO,
  authentication: { required: true, schemes: ["oauth2", "bearer"] },
  transport: { type: "streamable-http", url: ENDPOINT },
  metadata: {
    title: "DOOMSCROLLR",
    description: LEGACY_INFO.description,
    vendor: "DOOMSCROLLR",
    homepage: "https://mcp.doomscrollr.com",
    docs: "https://mcp.doomscrollr.com",
    repository: "https://github.com/DOOMSCROLLR/mcp",
    icon: "https://doomscrollr.com/share.png",
    logo: "https://doomscrollr.com/share.png",
    iconUrl: "https://doomscrollr.com/share.png",
    logoUrl: "https://doomscrollr.com/share.png",
  },
  icon: "https://doomscrollr.com/share.png",
  logo: "https://doomscrollr.com/share.png",
  tools: tools.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  resources,
  prompts,
};

writeFileSync(new URL("../dist/server-card.json", import.meta.url), JSON.stringify(card));
console.log(`Built legacy catalog ${VERSION} with ${tools.length} tools`);
