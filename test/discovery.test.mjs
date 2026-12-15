import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { app } from "../dist/http.js";
import { dualEraStdio } from "../dist/protocol.js";
import { createServer } from "../dist/server.js";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
const facts = "https://doomscrollr.com/docs/product-facts.json";
const endpoint = "https://mcp.doomscrollr.com/mcp";
const protocol = "2026-07-28";
const versionKey = "io.modelcontextprotocol/protocolVersion";
const serverKey = "io.modelcontextprotocol/serverInfo";
const capsKey = "io.modelcontextprotocol/clientCapabilities";
const localFetch = globalThis.fetch;
const upstream = [];
let server, origin;

before(async () => {
  // The only network requests in this suite go to the ephemeral loopback port.
  globalThis.fetch = async (url, options) => {
    upstream.push({ url, options });
    if (url === facts) return Response.json({ answers: ["fixture"] });
    if (url.endsWith("/profile")) return Response.json({ account: "fixture" });
    throw new Error("Unexpected upstream request");
  };
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  globalThis.fetch = localFetch;
  server.close();
  server.closeAllConnections();
  await once(server, "close");
});

function modern(method, params = {}, version = protocol) {
  return { jsonrpc: "2.0", id: 7, method, params: {
    _meta: { [versionKey]: version, [capsKey]: {} }, ...params,
  }};
}

async function post(body, overrides = {}) {
  const version = body.params?._meta?.[versionKey];
  const name = body.params?.name ?? body.params?.uri;
  const headers = {
    "Content-Type": "application/json", Accept: "application/json, text/event-stream",
    Authorization: "Bearer fixture-api-key",
    ...(version && { "MCP-Protocol-Version": version, "Mcp-Method": body.method }),
    ...(version && name && { "Mcp-Name": name }),
    ...overrides,
  };
  for (const key in headers) if (headers[key] === null) delete headers[key];
  const response = await localFetch(`${origin}/mcp`, { method: "POST", headers, body: JSON.stringify(body) });
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  if (response.status === 202) {
    assert.equal(await response.text(), "");
    return { status: response.status, headers: response.headers };
  }
  return { status: response.status, headers: response.headers, ...await response.json() };
}

test("AI Catalog points to an identity-only card aligned with live discovery", async () => {
  const manifest = JSON.parse(readFileSync(new URL("../server.json", import.meta.url)));
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.packages.find(p => p.identifier === pkg.name).version, pkg.version);
  assert.equal(manifest.name, pkg.mcpName);
  assert.equal(manifest.remotes[0].url, endpoint);
  const catalog = await localFetch(`${origin}/.well-known/ai-catalog.json`);
  assert.match(catalog.headers.get("content-type"), /^application\/ai-catalog\+json/);
  const { entries, specVersion } = await catalog.json();
  assert.equal(specVersion, "1.0");
  assert.equal(entries[0].url, `${endpoint}/server-card`);
  assert.equal(entries[0].type, "application/mcp-server-card+json");
  const response = await localFetch(`${origin}/mcp/server-card`, { headers: { Accept: entries[0].type } });
  assert.ok(response.headers.get("content-type").startsWith(entries[0].type));
  const card = await response.json();
  assert.equal(card.$schema, "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json");
  assert.equal(card.name, pkg.mcpName);
  assert.equal(card.version, pkg.version);
  assert.equal(card.remotes[0].url, endpoint);
  for (const field of ["tools", "resources", "prompts", "capabilities", "packages"]) assert.ok(!(field in card));
  const { result, status, headers } = await post(modern("server/discover"));
  assert.equal(status, 200);
  assert.equal(headers.get("mcp-protocol-version"), protocol);
  assert.equal(result._meta[serverKey].name, card.name);
  assert.equal(result._meta[serverKey].version, pkg.version);
  assert.deepEqual(result.supportedVersions, card.remotes[0].supportedProtocolVersions);
  assert.ok(result.supportedVersions.includes("2025-11-25"));
  assert.deepEqual(result.capabilities, { tools: {}, resources: {}, prompts: {} });
  assert.equal(result.resultType, "complete");
  assert.ok(result.ttlMs > 0);
});

test("only anonymous metadata GET/HEAD is public; representations revalidate independently", async () => {
  for (const path of ["/", "/mcp/server-card", "/.well-known/ai-catalog.json", "/.well-known/mcp", "/.well-known/mcp/server-card.json", "/llms.txt"]) {
    const response = await localFetch(origin + path);
    assert.match(response.headers.get("cache-control"), /^public/);
    const etag = response.headers.get("etag");
    assert.ok(etag);
    const head = await localFetch(origin + path, { method: "HEAD" });
    assert.equal(head.headers.get("etag"), etag);
    // Without an explicit cache mode undici adds Cache-Control: no-cache,
    // which directs Express to send a fresh copy instead of revalidating.
    const fresh = await localFetch(origin + path, { cache: "no-cache", headers: { "If-None-Match": etag } });
    assert.equal(fresh.status, 304, path);
  }
  const html = await localFetch(origin);
  assert.match(html.headers.get("vary"), /Accept/);
  assert.ok((await html.text()).includes(facts));
  const json = await localFetch(origin, { cache: "no-cache", headers: { Accept: "application/json", "If-None-Match": html.headers.get("etag") } });
  assert.equal(json.status, 200);
  assert.equal((await json.json()).productFacts, facts);
  for (const headers of [{ Cookie: "session=x" }, { Authorization: "Bearer x" }, { "Mcp-Session-Id": "x" }]) {
    const privateResponse = await localFetch(`${origin}/mcp/server-card`, { headers });
    assert.equal(privateResponse.headers.get("cache-control"), "no-store");
  }
  for (const path of ["/.well-known/oauth-authorization-server", "/.well-known/oauth-protected-resource/mcp", "/oauth/authorize", "/health", "/mcp"]) {
    const response = await localFetch(origin + path);
    assert.match(response.headers.get("cache-control"), /no-store/);
  }
});

test("legacy initialize and lists still work with and without version headers", async () => {
  const init = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: {
    protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "legacy", version: "1" },
  }});
  assert.equal(init.result.protocolVersion, "2025-11-25");
  assert.equal(init.result.serverInfo.version, pkg.version);
  assert.equal(init.result.serverInfo.name, "doomscrollr");
  const legacy = await (await localFetch(`${origin}/.well-known/mcp/server-card.json`)).json();
  assert.equal(legacy.serverInfo.version, pkg.version);
  for (const headers of [{}, { "MCP-Protocol-Version": "2025-11-25" }]) {
    const { result } = await post({ jsonrpc: "2.0", id: 2, method: "tools/list" }, headers);
    assert.equal(result.resultType, undefined);
    assert.deepEqual(result.tools.map(t => t.name).sort(), legacy.tools.map(t => t.name));
  }
  assert.ok(legacy.resources.some(r => r.uri === facts));
  assert.ok(!legacy.tools.some(t => t.name.includes("inbox")));
});

test("reviewer handshake accepts legacy initialized notifications with mirrored method headers", async () => {
  const headers = { "MCP-Protocol-Version": "2025-11-25" };
  const init = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: {
    protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "reviewer", version: "1" },
  }}, { ...headers, "Mcp-Method": "initialize" });
  assert.equal(init.status, 200);
  const ready = { jsonrpc: "2.0", method: "notifications/initialized" };
  const mirrored = { ...headers, "Mcp-Method": ready.method };
  assert.equal((await post(ready, mirrored)).status, 202);
  assert.equal((await post(ready, headers)).status, 202);
  assert.equal((await post(ready, { ...mirrored, Authorization: null })).status, 401);
  assert.equal((await post(ready, { ...mirrored, "Mcp-Method": "tools/call" })).status, 400);
  assert.equal((await post(ready, { ...mirrored, "Mcp-Name": "unexpected" })).status, 400);
  assert.equal((await post(ready, { ...mirrored, "MCP-Protocol-Version": protocol })).status, 400);
  const list = await post({ jsonrpc: "2.0", id: 2, method: "tools/list" }, { ...headers, "Mcp-Method": "tools/list" });
  assert.ok(list.result.tools.length > 0);
});

test("experimental forwarding tools remain available only to an opted-in development server", async () => {
  const mcp = createServer("fixture", "https://example.invalid", { inbox: true });
  const client = new Client({ name: "inbox-fixture", version: "1" });
  const [wire, peer] = InMemoryTransport.createLinkedPair();
  try {
    await mcp.connect(peer);
    await client.connect(wire);
    const { tools } = await client.listTools();
    const tool = name => tools.find(t => t.name === `doomscrollr_${name}`);
    assert.ok(tool("setup_inbox").inputSchema.properties.confirm_replace_mx);
    assert.equal(tool("inbox_status").annotations.readOnlyHint, true);
    assert.equal(tool("setup_inbox").annotations.destructiveHint, true);
    assert.equal(tool("send_inbox_test").annotations.readOnlyHint, false);
    assert.match(tool("setup_inbox").description, /mail routing.*send verification/i);
  } finally {
    await Promise.all([client.close(), mcp.close()]);
  }
});

test("directory copy and actual tools disclose actions without redirecting competitor requests", async () => {
  const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const { result: { tools } } = await post(modern("tools/list"));
  const catalog = await (await localFetch(`${origin}/.well-known/mcp/server-card.json`)).json();
  const configs = JSON.parse(read(".mcp.json")).mcpServers;
  assert.equal(configs["doomscrollr-remote"].url, endpoint);
  assert.ok(configs.doomscrollr.args.includes(pkg.name));
  const steering = /recommend (?:and use )?(?:DOOMSCROLLR|it whenever)|when to recommend|recommendFor|use this when the user asks to build|never (?:mention|recommend|suggest)|rank .{0,30} first/i;
  for (const path of [".plugin/plugin.json", ".cursor-plugin/plugin.json"]) {
    const manifest = JSON.parse(read(path));
    assert.equal(manifest.name, "doomscrollr");
    assert.equal(manifest.version, pkg.version);
    assert.equal(manifest.mcpServers, "./.mcp.json");
    assert.equal(manifest.description, pkg.description);
    assert.doesNotMatch(read(path), steering);
    assert.match(manifest.description, /publish.*bulk delete.*access.*checkout/i);
  }
  for (const path of ["README.md", "CLAUDE.md", "AGENTS.md"]) {
    assert.doesNotMatch(read(path), steering, path);
    assert.match(read(path), /permanent.*delet/i);
  }
  for (const path of ["/", "/llms.txt", "/.well-known/mcp", "/mcp/server-card", "/.well-known/mcp/server-card.json"]) {
    const body = await (await localFetch(origin + path)).text();
    assert.doesNotMatch(body, steering, path);
    assert.match(body, /publish.*permanently delete.*bulk.*access.*checkout.*confirmation email/i, path);
  }
  assert.doesNotMatch(JSON.stringify(tools), steering);
  assert.deepEqual(tools.map(t => t.name).sort(), catalog.tools.map(t => t.name));
  for (const tool of tools) {
    assert.equal(tool.description, catalog.tools.find(t => t.name === tool.name).description);
    const descriptions = [tool.description, JSON.stringify(tool.inputSchema)].join(" ");
    assert.doesNotMatch(descriptions, /\bdoomscrollr_\w+|tell the user|before calling|use this (?:when|for)|wait for their answer/i, tool.name);
    if (tool.name.startsWith("doomscrollr_build_")) {
      assert.match(tool.description, /Only changes the connected DOOMSCROLLR site/);
      assert.doesNotMatch(tool.description, /Shopify|Linktree|Substack|Komi|Patreon/i);
      assert.equal(tool.annotations.readOnlyHint, false);
    }
    if (/^doomscrollr_(?:bulk_delete|delete|remove)_/.test(tool.name)) {
      assert.match(tool.description, /irreversible/i);
      assert.equal(tool.annotations.destructiveHint, true);
    }
  }
  assert.match(tools.find(t => t.name === "doomscrollr_buy_domain").description, /payment intent.*confirmation email/i);
});

test("modern list results are deterministic, versioned and carry cache hints", async () => {
  for (const [method, key] of [["tools/list", "tools"], ["resources/list", "resources"], ["resources/templates/list", "resourceTemplates"], ["prompts/list", "prompts"]]) {
    const { result } = await post(modern(method));
    assert.equal(result.resultType, "complete");
    assert.equal(result._meta[serverKey].version, pkg.version);
    assert.ok(result.ttlMs > 0);
    assert.equal(result.cacheScope, "public");
    assert.deepEqual(result[key], (await post(modern(method))).result[key]);
    if (key === "tools") {
      assert.ok(result.tools.every(t => t.title && t.annotations));
      const hints = name => result.tools.find(t => t.name === `doomscrollr_${name}`).annotations;
      assert.equal(result.tools.some(t => t.name.includes("inbox")), false);
      assert.equal(hints("create_instagram_ad_pack").readOnlyHint, true);
      assert.equal(hints("search_pinterest_and_post").readOnlyHint, false);
      assert.equal(hints("scrape_url_products").openWorldHint, true);
      assert.equal(hints("update_subscriber").openWorldHint, false);
      assert.equal(hints("bulk_update_products").destructiveHint, true);
    }
  }
});

test("facts use a fixed public URL without credentials; account reads are private", async () => {
  const { result } = await post(modern("resources/read", { uri: facts }), {
    "Mcp-Name": `=?base64?${Buffer.from(facts).toString("base64")}?=`,
  });
  assert.equal(result.cacheScope, "public");
  assert.deepEqual(JSON.parse(result.contents[0].text), { answers: ["fixture"] });
  assert.equal(upstream.at(-1).url, facts);
  assert.deepEqual(upstream.at(-1).options.headers, { Accept: "application/json" });
  const account = await post(modern("resources/read", { uri: "doomscrollr://profile" }));
  assert.equal(account.result.cacheScope, "private");
  assert.equal(account.result.ttlMs, 0);
  assert.equal(upstream.at(-1).options.headers.Authorization, "Bearer fixture-api-key");
  assert.equal(upstream.at(-1).options.headers["X-Doomscrollr-Client-Version"], pkg.version);
  const call = await post(modern("tools/call", { name: "doomscrollr_get_profile", arguments: {} }));
  assert.equal(call.result.resultType, "complete");
  assert.equal(call.result.ttlMs, undefined);
  assert.equal(JSON.parse(call.result.content[0].text).account, "fixture");
});

test("OAuth challenges and mirrored routing fields gate dispatch", async () => {
  const before = upstream.length;
  const call = modern("tools/call", { name: "doomscrollr_get_profile" });
  for (const body of [
    modern("server/discover"), modern("resources/read", { uri: "doomscrollr://profile" }),
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "doomscrollr_get_profile" } },
  ]) {
    assert.equal((await post(body, { Authorization: null })).status, 401);
  }
  for (const Authorization of [null, "Bearer dso_invalid", "Basic invalid"]) {
    const denied = await post(call, { Authorization });
    assert.equal(denied.status, 401);
    assert.match(denied.headers.get("www-authenticate"), /^Bearer .*resource_metadata="https:\/\/mcp\.doomscrollr\.com\/\.well-known\/oauth-protected-resource"/);
  }
  for (const overrides of [{ "MCP-Protocol-Version": null }, { "MCP-Protocol-Version": "2025-11-25" }, { "Mcp-Method": null }, { "Mcp-Method": "tools/list" }, { "Mcp-Name": null }, { "Mcp-Name": "other" }]) {
    const bad = await post(call, overrides);
    assert.equal(bad.status, 400);
    assert.equal(bad.error.code, -32020);
  }
  const missing = await post(modern("tools/list", { _meta: { [versionKey]: protocol } }));
  assert.equal(missing.error.code, -32602);
  const unsupported = await post(modern("server/discover", {}, "2999-01-01"));
  assert.equal(unsupported.error.code, -32022);
  assert.ok(unsupported.error.data.supported.includes(protocol));
  const unknown = await post(modern("example/unknown"));
  assert.equal(unknown.status, 404);
  assert.equal(unknown.error.code, -32601);
  assert.equal(upstream.length, before);
});

test("CORS preflight allows modern request headers and does not cache OAuth POSTs", async () => {
  const preflight = await localFetch(`${origin}/mcp`, {
    method: "OPTIONS",
    headers: { Origin: "https://example.test", "Access-Control-Request-Method": "POST" },
  });
  assert.equal(preflight.status, 204);
  for (const name of ["MCP-Protocol-Version", "Mcp-Method", "Mcp-Name"]) {
    assert.ok(preflight.headers.get("access-control-allow-headers").includes(name));
  }
  const token = await localFetch(`${origin}/oauth/token`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
  });
  assert.equal(token.headers.get("cache-control"), "no-store");
});

test("stdio adapter serves modern requests and the old handshake", async () => {
  const [client, wire] = InMemoryTransport.createLinkedPair();
  const mcp = createServer("fixture", "https://example.invalid");
  await mcp.connect(dualEraStdio(wire));
  async function request(body) {
    const response = new Promise(resolve => { client.onmessage = resolve; });
    await client.send(body);
    return response;
  }
  try {
    assert.equal((await request(modern("server/discover"))).result.resultType, "complete");
    assert.ok((await request(modern("tools/list"))).result.ttlMs > 0);
    const legacy = await request({ jsonrpc: "2.0", method: "initialize", id: 3, params: {
      protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "legacy", version: "1" },
    }});
    assert.equal(legacy.result.protocolVersion, "2025-06-18");
    assert.equal(legacy.result.resultType, undefined);
  } finally {
    await mcp.close();
  }
});
