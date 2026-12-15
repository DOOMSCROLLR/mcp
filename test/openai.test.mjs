import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { app } from "../dist/http.js";
import { PROTOCOL, ENDPOINT } from "../dist/metadata.js";
import { POSTS_AUTHORIZE_PATH } from "../dist/oauth.js";

const file = path => readFileSync(new URL(`../openai/${path}`, import.meta.url));
const plugin = JSON.parse(file(".codex-plugin/plugin.json"));
const config = JSON.parse(file(plugin.mcpServers));
const remote = config.mcpServers.doomscrollr;
const review = plugin.extensions["com.openai"].review;
const tools = ["doomscrollr_list_posts", "doomscrollr_top_liked_posts"];

test("OpenAI package identifies the existing listing, remote and review cases", () => {
  assert.equal(plugin.name, "app-69efabfdc5c881918309113a65d82ada");
  assert.equal(plugin.interface.displayName, "DOOMSCROLLR");
  assert.ok(plugin.interface.shortDescription.length <= 30);
  assert.ok(plugin.interface.longDescription.length <= 4000);
  for (const key of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) {
    assert.equal(new URL(plugin.interface[key]).origin, "https://doomscrollr.com");
  }
  const icon = file(plugin.interface.logo);
  assert.equal(icon.readUInt32BE(16), icon.readUInt32BE(20));
  assert.ok(icon.readUInt32BE(16) >= 48);
  assert.deepEqual(file(plugin.interface.composerIcon), icon);
  // The existing app owns authentication. A ZIP override blocks draft creation.
  assert.deepEqual(config, { mcpServers: { doomscrollr: { url: ENDPOINT } } });
  assert.equal(plugin.extensions["com.openai"].auth, undefined);
  assert.equal(plugin.auth, undefined);
  assert.equal(review.commerce, false);
  assert.equal(review.test_cases.positive.length, 5);
  assert.equal(review.test_cases.negative.length, 3);
  for (const entry of review.test_cases.positive) assert.ok(tools.includes(entry.tools_triggered));
});

for (const [label, redirect_uri, path] of [
  ["ChatGPT on the default route", "https://chatgpt.com/connector_platform_oauth_redirect", "/oauth/authorize"],
  ["OpenAI dashboard on the default route", "https://platform.openai.com/apps-manage/oauth", "/oauth/authorize"],
  ["Explicit read-only consent", "https://cursor.com/callback", POSTS_AUTHORIZE_PATH],
]) {
  test(`${label}: only post summaries and likes across protocols and refresh`, t =>
    checkReadOnlyGrant(t, redirect_uri, path));
}

async function checkReadOnlyGrant(t, redirect_uri, path) {
  const localFetch = globalThis.fetch;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const { pathname, search } = new URL(url);
    if (pathname.endsWith("/oauth/credentials")) return Response.json({ api_key: "fixture" });
    if (pathname.endsWith("/profile")) return Response.json({ ok: true });
    calls.push([options.method, pathname, search]);
    if (pathname.endsWith("/posts")) {
      if (search.includes("q=error")) return Response.json({ message: "private" }, { status: 500 });
      return Response.json({
        current_page: 1, last_page: 1, total: 1,
        data: [{ title: "Summer", status: "draft", created_at: "2026-06-01", tags: [{ name: "news", pivot: "private" }],
          meta: "private", shoppable: true, subscription_only: true, account_id: 9 }],
      });
    }
    if (pathname.endsWith("/analytics/top-liked-posts")) {
      return Response.json({ days: 30, total_likes: 8, top_posts: [
        { title: "June", tags: [], likes: 8, url: "private", post_id: 3 },
      ] });
    }
    throw new Error("Unexpected upstream call");
  });
  const server = app.listen(0, "127.0.0.1");
  t.after(() => { server.close(); server.closeAllConnections(); });
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const form = (path, data) => localFetch(origin + path, { method: "POST", body: new URLSearchParams(data) });
  const registration = await localFetch(`${origin}/oauth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_name: "MCP client", redirect_uris: [redirect_uri] }),
  });
  assert.equal(registration.status, 201);
  const { client_id } = await registration.json();
  const code_verifier = "a".repeat(43);
  const params = {
    client_id, redirect_uri, response_type: "code", state: "fixture", scope: "mcp",
    code_challenge_method: "S256", code_challenge: createHash("sha256").update(code_verifier).digest("base64url"),
  };
  const consent = await localFetch(`${origin}${path}?${new URLSearchParams(params)}`);
  const html = await consent.text();
  assert.match(html, /Read-only access/);
  assert.match(html, /action="\/oauth\/authorize\/posts"/);
  assert.doesNotMatch(html, /payment intent/);
  const redirect = await form(path, { ...params, email: "demo@example.test", password: "fixture" });
  const code = decodeURIComponent((await redirect.text()).match(/[?&]code=([^&"]+)/)[1]);
  const grant = await form("/oauth/token", { grant_type: "authorization_code", code, client_id, redirect_uri, code_verifier });
  const { access_token, refresh_token } = await grant.json();
  assert.ok(access_token && refresh_token);
  const refreshed = await form("/oauth/token", { grant_type: "refresh_token", client_id, refresh_token });
  const renewed = (await refreshed.json()).access_token;
  assert.ok(renewed);

  async function rpc(token, method, args = {}, modern = false) {
    const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${token}` };
    if (modern) {
      headers["Mcp-Method"] = method;
      headers["MCP-Protocol-Version"] = PROTOCOL;
      if (args.name) headers["Mcp-Name"] = args.name;
      args = { ...args, _meta: { "io.modelcontextprotocol/protocolVersion": PROTOCOL, "io.modelcontextprotocol/clientCapabilities": {} } };
    }
    const res = await localFetch(origin + new URL(remote.url).pathname, {
      method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: args }),
    });
    return res.json();
  }
  const discovery = await rpc(access_token, "server/discover", {}, true);
  assert.deepEqual(discovery.result.capabilities, { tools: {} });
  assert.match(discovery.result._meta["io.modelcontextprotocol/serverInfo"].description, /Read-only/);
  for (const [token, modern] of [[access_token, false], [renewed, true]]) {
    const { result } = await rpc(token, "tools/list", {}, modern);
    assert.deepEqual(result.tools.map(tool => tool.name).sort(), tools);
    if (modern) assert.equal(result.cacheScope, "private");
    for (const { annotations } of result.tools) {
      assert.equal(annotations.readOnlyHint, true);
      assert.equal(annotations.destructiveHint, false);
      assert.equal(annotations.openWorldHint, false);
    }
    for (const name of ["doomscrollr_create_product", "doomscrollr_build_membership", "doomscrollr_publish_post", "doomscrollr_export_audience_csv"]) {
      const reply = await rpc(token, "tools/call", { name, arguments: {} }, modern);
      assert.ok(reply.error || reply.result.isError);
    }
  }
  assert.deepEqual(calls, []);
  const search = await rpc(access_token, "tools/call", { name: tools[0], arguments: { status: "draft", q: "summer" } });
  assert.deepEqual(JSON.parse(search.result.content[0].text).data, [
    { title: "Summer", status: "draft", created_at: "2026-06-01", tags: ["news"] },
  ]);
  const likes = await rpc(renewed, "tools/call", { name: tools[1], arguments: { days: 30, limit: 3 } }, true);
  assert.deepEqual(JSON.parse(likes.result.content[0].text).top_posts, [{ title: "June", tags: [], likes: 8 }]);
  assert.deepEqual(calls.map(([method,, query]) => [method, query]), [["GET", "?q=summer&status=draft"], ["GET", "?limit=3&days=30"]]);
  const failure = await rpc(renewed, "tools/call", { name: tools[0], arguments: { q: "error" } });
  assert.equal(failure.result.isError, true);
  assert.doesNotMatch(failure.result.content[0].text, /private/);
  const full = await rpc("fixture", "tools/list");
  assert.ok(full.result.tools.some(tool => tool.name === "doomscrollr_publish_post"));
}
