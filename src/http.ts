#!/usr/bin/env node

import cors from "cors";
import express from "express";
import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import { isJSONRPCNotification, isJSONRPCRequest } from "@modelcontextprotocol/sdk/types.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { createServer } from "./server.js";
import { createPostsServer } from "./posts-server.js";
import { AI_CATALOG, CARD_TYPE, PROTOCOL, SERVER_CARD } from "./metadata.js";
import { complete, isModern, validateOrDiscover } from "./protocol.js";
import { renderLandingPage, LLMS_TXT, DISCOVERY_JSON } from "./landing.js";
import {
  authorizationServerMetadata,
  completeAuthorize,
  exchangeToken,
  POSTS_AUTHORIZE_PATH,
  protectedResourceMetadata,
  registerOAuthClient,
  renderAuthorizePage,
  resolveMcpAccess,
} from "./oauth.js";

// Generated from the actual tool registrations by npm run build. A stale hand-written
// fallback would advertise different actions and schemas to directory clients.
const generatedServerCard = require("../dist/server-card.json");

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const baseUrl = process.env.DOOMSCROLLR_API_BASE || process.env.DOOMSCROLLR_API_URL || "https://doomscrollr.com/api/v1";
const allowedOrigins = (process.env.MCP_ALLOWED_ORIGINS || "*")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;

  return /^Bearer +([^\s,]+)$/i.exec(authHeader)?.[1] ?? null;
}

function unauthorized(res: Response) {
  res.setHeader("WWW-Authenticate", 'Bearer realm="DOOMSCROLLR MCP", resource_metadata="https://mcp.doomscrollr.com/.well-known/oauth-protected-resource", error="invalid_token", error_description="Provide Authorization: Bearer <DOOMSCROLLR_API_KEY> or an OAuth access token"');
  return res.status(401).json({
    jsonrpc: "2.0",
    error: {
      code: -32001,
      message: "Unauthorized",
      data: "Provide Authorization: Bearer <DOOMSCROLLR_API_KEY>",
    },
    id: null,
  });
}

export const app = createMcpExpressApp({ host });

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  // The SDK's JSON parser runs before application middleware.
  res.set("Cache-Control", "no-store");
  next(err);
});
app.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function publicMetadata(req: Request, res: Response, next: NextFunction) {
  res.vary("Authorization").vary("Cookie").vary("Mcp-Session-Id");
  if (!["authorization", "cookie", "mcp-session-id"].some(key => key in req.headers)
      && !req.originalUrl.includes("?") && !res.hasHeader("Set-Cookie")) {
    res.set("Cache-Control", "public, max-age=300, must-revalidate");
  }
  next();
}

app.use("/mcp", (req, res, next) => {
  const origin = req.header("Origin");
  if (origin !== undefined && (!/^https?:\/\/[^/?#@\s]+$/i.test(origin)
      || (!allowedOrigins.includes("*") && !allowedOrigins.includes(origin)))) {
    res.sendStatus(403);
    return;
  }
  next();
});
app.use(
  cors({
    origin: allowedOrigins.includes("*") ? true : allowedOrigins,
    credentials: false,
    methods: ["GET", "HEAD", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
      "Mcp-Session-Id",
      "MCP-Protocol-Version",
      "Mcp-Method",
      "Mcp-Name",
      "Last-Event-ID",
    ],
    exposedHeaders: ["Mcp-Session-Id", "MCP-Protocol-Version", "WWW-Authenticate", "ETag"],
  })
);

app.get("/", publicMetadata, (req, res) => {
  res.vary("Accept");
  if (req.accepts(["html", "json"]) === "json") {
    res.json(DISCOVERY_JSON);
    return;
  }

  res
    .status(200)
    .set("Content-Type", "text/html; charset=utf-8")
    .send(renderLandingPage());
});

app.get("/.well-known/ai-catalog.json", publicMetadata, (_req, res) => {
  res.type("application/ai-catalog+json").json(AI_CATALOG);
});

app.get("/mcp/server-card", publicMetadata, (_req, res) => {
  res.type(CARD_TYPE).json(SERVER_CARD);
});

app.get("/.well-known/mcp", publicMetadata, (_req, res) => {
  res.json(DISCOVERY_JSON);
});

app.get("/.well-known/mcp/server-card.json", publicMetadata, (_req, res) => {
  res.json(generatedServerCard);
});

app.get("/.well-known/mcp-registry-auth", (_req, res) => {
  // HTTP auth proof for the official MCP Registry. Public key only.
  res
    .type("text/plain")
    .send(
      process.env.MCP_REGISTRY_AUTH_RECORD ||
        "v=MCPv1; k=ed25519; p=ACw/HxhiYuzDFvrn/pClu7N61pVaoivkp/6RdS6jTlM="
    );
});

app.get("/.well-known/openai-apps-challenge", (_req, res) => {
  const token = process.env.OPENAI_APPS_CHALLENGE_TOKEN || "66K8q2ggOB94eP5nwf1CFnGE_SysqT_i-pCe-TGu0dM";
  res.type("text/plain").send(token);
});

app.get(["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"], (req, res) => {
  res.json(protectedResourceMetadata(req));
});

app.get(["/.well-known/oauth-authorization-server", "/.well-known/openid-configuration"], (req, res) => {
  res.json(authorizationServerMetadata(req));
});

app.post("/oauth/register", (req, res) => {
  registerOAuthClient(req, res);
});

const authorizePaths = ["/oauth/authorize", POSTS_AUTHORIZE_PATH];
app.get(authorizePaths, (req, res) => {
  renderAuthorizePage(req, res);
});

app.post(authorizePaths, express.urlencoded({ extended: false }), (req, res) => {
  completeAuthorize(req, res, baseUrl).catch((error) => {
    console.error("OAuth authorize error:", error);
    if (!res.headersSent) {
      res.status(500).send("OAuth authorization failed.");
    }
  });
});

app.post("/oauth/token", express.urlencoded({ extended: false }), (req, res) => {
  exchangeToken(req, res);
});

app.get("/llms.txt", publicMetadata, (_req, res) => {
  res.set("Content-Type", "text/plain; charset=utf-8").send(LLMS_TXT);
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "doomscrollr-mcp-http" });
});

app.get("/mcp", (_req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed. Use POST for MCP requests.",
    },
    id: null,
  });
});

app.delete("/mcp", (_req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed.",
    },
    id: null,
  });
});

app.post("/mcp", async (req, res) => {
  const bearerToken = extractBearerToken(req.header("authorization"));
  const access = bearerToken ? resolveMcpAccess(bearerToken) : null;

  if (!access?.apiKey) {
    return unauthorized(res);
  }

  const { apiKey, postsOnly } = access;
  const makeServer = postsOnly ? createPostsServer : createServer;
  const message: unknown = req.body;
  if (isJSONRPCRequest(message)) {
    const reply = validateOrDiscover(message, req.headers, postsOnly);
    if (reply) {
      const status = "error" in reply ? (reply.error.code === -32601 ? 404 : 400) : 200;
      if (status === 200) res.set("MCP-Protocol-Version", PROTOCOL);
      return res.status(status).json(reply);
    }
    if (isModern(message, req.headers)) {
      // One JSON response per request. SDK 1.x's HTTP binding rejects new
      // version headers, so only use its RPC handlers for the modern binding.
      const server = makeServer(apiKey, baseUrl);
      const transport: Transport = {
        async start() {},
        async close() { transport.onclose?.(); },
        async send(response) {
          if (!res.destroyed && !res.headersSent && "id" in response) {
            res.set("MCP-Protocol-Version", PROTOCOL).json(complete(message, response, postsOnly));
          }
        },
      };
      res.once("close", () => void server.close().catch(() => undefined));
      try {
        await server.connect(transport);
        transport.onmessage?.(message);
      } catch {
        if (!res.headersSent) res.status(500).json({
          jsonrpc: "2.0", id: message.id, error: { code: -32603, message: "Internal server error" },
        });
      }
      return;
    }
  } else {
    // Legacy clients can mirror notifications/initialized in Mcp-Method too.
    // Let the SDK validate the protocol and acknowledge notifications with 202.
    const method = req.header("Mcp-Method");
    if (req.header("Mcp-Name") !== undefined || req.header("MCP-Protocol-Version") === PROTOCOL ||
        (method !== undefined && (!isJSONRPCNotification(message) || method !== message.method))) {
      return res.status(400).json({ jsonrpc: "2.0", error: { code: -32600, message: "Invalid request" } });
    }
  }

  const server = makeServer(apiKey, baseUrl);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    onsessioninitialized: (sessionId) => {
      if (sessionId) {
        console.log(`Initialized MCP session ${sessionId}`);
      }
    },
  });

  res.on("close", () => {
    transport.close().catch(() => undefined);
    server.close().catch(() => undefined);
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("Error handling MCP request:", error);

    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Internal server error",
        },
        id: null,
      });
    }
  }
});

if (require.main === module) app.listen(port, host, () => {
  console.log(`DOOMSCROLLR MCP HTTP listening on http://${host}:${port}/mcp`);
  console.log(`Use Authorization: Bearer <DOOMSCROLLR_API_KEY>`);
  console.log(`Instance ${randomUUID()}`);
});
