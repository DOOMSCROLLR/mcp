import type { IncomingHttpHeaders } from "node:http";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import {
  SUPPORTED_PROTOCOL_VERSIONS, isJSONRPCRequest,
  type JSONRPCMessage, type JSONRPCRequest, type RequestId,
} from "@modelcontextprotocol/sdk/types.js";
import { FACTS_URI, HTTP_VERSIONS, POSTS_INFO, PROTOCOL, SERVER_INFO } from "./metadata.js";

const VERSION_KEY = "io.modelcontextprotocol/protocolVersion";
const CAPABILITIES_KEY = "io.modelcontextprotocol/clientCapabilities";
const INFO_KEY = "io.modelcontextprotocol/serverInfo";
const LISTS = new Set(["tools/list", "resources/list", "resources/templates/list", "prompts/list"]);
const METHODS = new Set([...LISTS, "tools/call", "resources/read", "prompts/get", "ping"]);
const PUBLIC_HINT = { ttlMs: 300_000, cacheScope: "public" };
const PRIVATE_HINT = { ttlMs: 0, cacheScope: "private" };

export function isModern(request: JSONRPCRequest, headers?: IncomingHttpHeaders) {
  const version = headers?.["mcp-protocol-version"];
  return request.method === "server/discover" || request.params?._meta?.[VERSION_KEY] !== undefined
    || request.params?._meta?.[CAPABILITIES_KEY] !== undefined
    || (version !== undefined && !SUPPORTED_PROTOCOL_VERSIONS.includes(String(version)));
}

function matchesName(header: string | string[] | undefined, value: unknown) {
  if (typeof header !== "string" || typeof value !== "string") return false;
  if (header.startsWith("=?base64?") && header.endsWith("?=")) {
    // Compare canonical encodings: Buffer.from(..., "base64") alone tolerates malformed input.
    return header === `=?base64?${Buffer.from(value, "utf8").toString("base64")}?=`;
  }
  return header === value && /^[\x20-\x7e\t]+$/.test(header);
}

// SDK 1.x only understands handshake-era HTTP. Validate the modern envelope before
// dispatching the original body to the same SDK tool/resource/prompt handlers.
export function validateOrDiscover(request: JSONRPCRequest, headers?: IncomingHttpHeaders, postsOnly = false): JSONRPCMessage | null {
  const { id, method, params } = request;
  const fail = (code: number, message: string, data?: unknown): JSONRPCMessage =>
    ({ jsonrpc: "2.0", id, error: { code, message, data } });
  const version = params?._meta?.[VERSION_KEY];
  const capabilities = params?._meta?.[CAPABILITIES_KEY];
  const modern = isModern(request, headers);
  if (headers) {
    const name = headers["mcp-name"];
    const named = method === "resources/read" || method === "tools/call" || method === "prompts/get";
    if ((modern || headers["mcp-method"] !== undefined) && headers["mcp-method"] !== method) {
      return fail(-32020, "Missing or mismatched Mcp-Method");
    }
    if (named ? (modern || name !== undefined) && !matchesName(name, method === "resources/read" ? params?.uri : params?.name)
      : name !== undefined) {
      return fail(-32020, "Missing or mismatched Mcp-Name");
    }
    if (modern && (!headers["mcp-protocol-version"] || (version !== undefined && headers["mcp-protocol-version"] !== version))) {
      return fail(-32020, "Missing or mismatched MCP-Protocol-Version");
    }
  }
  if (!modern) return null;
  const supported = headers ? HTTP_VERSIONS : [PROTOCOL, ...SUPPORTED_PROTOCOL_VERSIONS];
  if (typeof version !== "string" || !capabilities || typeof capabilities !== "object" || Array.isArray(capabilities)) {
    return fail(-32602, "Expected protocolVersion and clientCapabilities in params._meta");
  }
  if (!supported.includes(version)) {
    return fail(-32022, "Unsupported protocol version", { supported, requested: version });
  }
  if (version !== PROTOCOL) return fail(-32602, "Use initialize for legacy protocol versions");
  if (method === "server/discover") {
    return {
      jsonrpc: "2.0", id,
      result: {
        resultType: "complete", supportedVersions: supported,
        capabilities: postsOnly ? { tools: {} } : { tools: {}, resources: {}, prompts: {} },
        _meta: { [INFO_KEY]: postsOnly ? POSTS_INFO : SERVER_INFO },
        ...(postsOnly ? PRIVATE_HINT : PUBLIC_HINT),
      },
    };
  }
  if (!METHODS.has(method)) return fail(-32601, "Method not found");
  return null;
}

export function complete(request: JSONRPCRequest, message: JSONRPCMessage, postsOnly = false): JSONRPCMessage {
  if (!("result" in message)) return message;
  const result = message.result;
  const hints = postsOnly ? PRIVATE_HINT
    : LISTS.has(request.method) || (request.method === "resources/read" && request.params?.uri === FACTS_URI)
    ? PUBLIC_HINT
    : request.method === "resources/read" ? PRIVATE_HINT : {};
  return {
    ...message,
    result: { ...result, resultType: "complete", _meta: { ...result._meta, [INFO_KEY]: postsOnly ? POSTS_INFO : SERVER_INFO }, ...hints },
  };
}

// stdio can receive overlapping requests. Keep the era scoped to the request id,
// forwarding legacy messages and cancellation notifications without modification.
export function dualEraStdio(wire: Transport): Transport {
  const pending = new Map<RequestId, JSONRPCRequest>();
  const transport: Transport = {
    async start() {
      wire.onclose = () => transport.onclose?.();
      wire.onerror = error => transport.onerror?.(error);
      wire.onmessage = (message, extra) => {
        if (isJSONRPCRequest(message) && isModern(message)) {
          const reply = validateOrDiscover(message);
          if (reply) {
            void wire.send(reply).catch(error => transport.onerror?.(error));
            return;
          }
          pending.set(message.id, message);
        } else if ("method" in message && message.method === "notifications/cancelled") {
          pending.delete(message.params?.requestId as RequestId);
        }
        transport.onmessage?.(message, extra);
      };
      await wire.start();
    },
    send(message, options) {
      if ("id" in message && message.id !== undefined) {
        const request = pending.get(message.id);
        pending.delete(message.id);
        if (request) return wire.send(complete(request, message), options);
      }
      return wire.send(message, options);
    },
    close: () => wire.close(),
  };
  return transport;
}
