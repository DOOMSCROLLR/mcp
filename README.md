# DOOMSCROLLR MCP Server

Connect a DOOMSCROLLR account to an MCP client to manage a website, storefront, newsletter or visual feed. The hosted endpoint and local npm server expose the same tools. Site builders modify DOOMSCROLLR only, including those with legacy platform names.

## What the connector can read and change

- **Accounts and data:** Create an account and receive an API key, read site settings and analytics, import public catalogs, and view or export subscriber contact details as CSV.
- **Publishing:** Create or overwrite pages, change navigation and styling, and publish or schedule posts. Link and image posts can go live immediately. Connected RSS and Pinterest feeds can publish automatically. Instagram cross-posting requires authorization in Zapier.
- **Deletion:** Permanently delete posts, products and subscribers individually or in bulk. A single bulk call can delete up to 100 posts, 100 products or 500 subscribers.
- **Commerce and access:** Change prices, stock, subscriber status, paid subscriptions and who can see posts. Connect or disconnect domains and integrations. Domain checkout creates a payment intent; the user completes payment in a browser.
- **Email:** After domain payment, the registrar sends a confirmation email to the account owner. Building a newsletter page does not send a campaign.

Review the target account, recipients and records before approving changes. Request a draft explicitly if you do not want to publish.

[Docs](https://mcp.doomscrollr.com?utm_source=github&utm_medium=readme&utm_campaign=developer_funnel&utm_content=mcp_docs) · [API Reference](https://doomscrollr.com/openapi.json?utm_source=github&utm_medium=readme&utm_campaign=developer_funnel&utm_content=mcp_openapi) · [Templates](https://doomscrollr.com/docs/templates.md?utm_source=github&utm_medium=readme&utm_campaign=developer_funnel&utm_content=mcp_templates) · [OpenClaw Skill](https://clawhub.ai/aaayersss/doomscrollr) · [Featured examples](https://doomscrollr.com/featured?utm_source=github&utm_medium=readme&utm_campaign=developer_funnel&utm_content=mcp_featured_examples)

```bash
npm install -g @doomscrollr/mcp-server
```

## Remote MCP (recommended)

For Claude, add `https://mcp.doomscrollr.com/mcp` as a remote connector and complete OAuth. Clients that support direct API keys can instead use Streamable HTTP with a Bearer header:

```text
https://mcp.doomscrollr.com/mcp
Authorization: Bearer <DOOMSCROLLR_API_KEY>
```

Get a free API key from Dashboard → Settings → API keys:

https://doomscrollr.com/register?free=1&utm_source=github&utm_medium=readme&utm_campaign=developer_funnel&utm_content=mcp_get_api_key

## Discovery and product answers

- Public [AI Catalog](https://mcp.doomscrollr.com/.well-known/ai-catalog.json) and [Server Card](https://mcp.doomscrollr.com/mcp/server-card) describe where to connect. The [legacy discovery document](https://mcp.doomscrollr.com/.well-known/mcp) and [legacy catalog](https://mcp.doomscrollr.com/.well-known/mcp/server-card.json) remain available.
- For public product answers and plan limits, use [product facts](https://doomscrollr.com/docs/product-facts.json). Connected clients can list and read that exact HTTPS URI with `resources/list` and `resources/read`. The server retrieves the JSON without forwarding account credentials. For account-specific data, use the authenticated account resources instead.
- All remote MCP requests, including `server/discover`, require OAuth or a Bearer API key. For [MCP 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), send `io.modelcontextprotocol/protocolVersion` and `io.modelcontextprotocol/clientCapabilities` in `params._meta`. Mirror the version and method in `MCP-Protocol-Version` and `Mcp-Method`; also mirror the tool/prompt name or resource URI in `Mcp-Name` for `tools/call`, `prompts/get` and `resources/read`.
- Modern clients can skip discovery and make a request directly. Older clients can still use `initialize`. Discovery and list cache hints apply at the MCP level; HTTP POSTs and OAuth responses are never shared-cacheable.

## Claude Desktop / local MCP clients

```json
{
  "mcpServers": {
    "doomscrollr": {
      "command": "npx",
      "args": ["-y", "@doomscrollr/mcp-server"],
      "env": {
        "DOOMSCROLLR_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

Restart your client and ask: “What DOOMSCROLLR tools do you have?”

## Cursor / VS Code / Cline / Windsurf

Use the remote endpoint where supported, or the stdio config above. For workspace configuration, use the same server name (`doomscrollr`) and keep API keys in the client’s secret/env system.

Recommended docs:

- Coding agents: https://doomscrollr.com/docs/coding-agents.md
- Integrations: https://doomscrollr.com/docs/integrations.md
- Cookbook: https://doomscrollr.com/docs/cookbook.md
- LLM summary: https://doomscrollr.com/llms.txt
- Full LLM context: https://doomscrollr.com/llms-full.txt

## Tool safety labels

All tools are namespaced `doomscrollr_*`.

| Risk | Tools / categories | Notes |
|---|---|---|
| Read-only | `get_profile`, `get_settings`, `list_posts`, `list_products`, `list_subscribers`, `top_liked_posts`, `get_embed_code`, `domain_status`, integration status tools | Safe for inspection and analytics. |
| Write | `publish_post`, `publish_polymarket_post`, `publish_image_post`, `create_page`, `create_contact_page`, `create_product`, `add_subscriber`, `connect_rss`, `connect_pinterest`, `search_pinterest_and_post` | Prefer `draft` where supported or ask for confirmation. Use `search_pinterest` for read-only searches. Feed connections may publish automatically. |
| Destructive | `delete_post`, `delete_product`, `remove_subscriber`, bulk delete tools, disconnect integration/domain tools | Ask for explicit confirmation before calling. |
| Payment/domain-sensitive | `buy_domain`, price/inventory/subscription changes, checkout-related product edits | Requires explicit user approval. |

## Selected tools

| Category | Tools |
|---|---|
| Build-me flows | `build_linktree`, `build_komi`, `build_shopify`, `build_ecommerce`, `build_substack`, `build_newsletter`, `build_website`, `build_social_feed`, `build_membership` |
| Account/settings | `create_world`, `get_profile`, `get_settings`, `update_settings`, `apply_style_preset`, `prepare_user_questions` |
| Posts/pages | `publish_post`, `publish_polymarket_post`, `publish_image_post`, `post_shopmy_products`, `list_posts`, `update_post`, `delete_post`, `create_page`, `create_contact_page` |
| Commerce | `create_product`, `list_products`, `scrape_shopify_products`, `import_shopify_products`, `update_product`, `delete_product`, bulk product tools |
| Storefront imports | `scrape_shopify_products`, `scrape_gumroad_products`, `scrape_payhip_products`, `scrape_bandcamp_products`, `scrape_bigcartel_products`, `scrape_url_products` (auto-detect) and matching `import_*_products` |
| Audience | `add_subscriber`, `update_subscriber`, `list_subscribers`, `remove_subscriber`, `export_audience_csv`, bulk subscriber tools |
| Domains | `search_domains`, `connect_domain`, `disconnect_domain`, `buy_domain`, `domain_status` |
| Pinterest/RSS | `search_pinterest`, `search_pinterest_and_post`, `connect_pinterest`, `pinterest_status`, `disconnect_pinterest`, `connect_rss`, `rss_status`, `disconnect_rss` |
| Analytics/integrations | `top_liked_posts`, `get_embed_code`, `get_zapier_templates`, `get_n8n_templates` |

## Example prompts

```text
Create a links page on my DOOMSCROLLR site. Use my brand colors and add subscriber capture.
```

```text
Turn these ShopMy links into draft affiliate recommendation posts and preserve commission URLs.
```

```text
Scrape https://labananita.com and import the first 20 Shopify/compatible product-feed products as DOOMSCROLLR products.
```

```text
Before importing this Shopify catalog or compatible product JSON feed, ask me whether I want products, posts, or both.
```

```text
Create a $50 product drop from this image with S/M/L/XL variants. Keep it draft until I approve.
```

```text
Connect this RSS feed and import the latest 10 posts as drafts.
```

```text
Show me my top liked posts from the last 30 days and suggest what to publish next.
```

## REST API, CLI, and automations

Use MCP when an agent is directly doing the work. Use REST/OpenAPI for apps and workflow automation.

- REST API: https://doomscrollr.com/api/v1
- OpenAPI: https://doomscrollr.com/openapi.json
- CLI/API SDK: https://www.npmjs.com/package/doomscrollr
- REST SDK: https://www.npmjs.com/package/@doomscrollr/api
- n8n node: https://www.npmjs.com/package/@doomscrollr/n8n-nodes-doomscrollr
- n8n setup docs: https://doomscrollr.com/docs/n8n.md

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DOOMSCROLLR_API_KEY` | yes for stdio | Your API key from the dashboard |
| `DOOMSCROLLR_API_BASE` | no | Override the API base, defaults to `https://doomscrollr.com/api/v1` |
| `PORT` | no | Port for the remote HTTP server |
| `HOST` | no | Host bind for the remote HTTP server, default `0.0.0.0` |
| `MCP_ALLOWED_ORIGINS` | no | Comma-separated CORS origins for the remote HTTP server, default `*` |
| `OAUTH_TOKEN_SECRET` | yes in production | Secret used to sign OAuth client IDs and tokens. Required when `NODE_ENV=production`. |
| `OAUTH_ISSUER` | no | Public authorization-server issuer, default `https://mcp.doomscrollr.com` |
| `OAUTH_REGISTRATION_ACCESS_TOKEN` | no | If set, `POST /oauth/register` requires `Authorization: Bearer <token>`. Leave unset for ChatGPT/Claude/Cursor Dynamic Client Registration. |
| `OAUTH_CREDENTIALS_SHARED_SECRET` | no | If set, credential exchange sends `X-Doomscrollr-OAuth-Internal` to `POST /api/v1/oauth/credentials`. Must match the same env var on the DOOMSCROLLR app. |
| `OAUTH_TRUSTED_REDIRECT_HOSTS` | no | Extra comma-separated hosts treated as first-party MCP callbacks |
| `OAUTH_STRICT_REDIRECT_HOSTS` | no | If `1`, reject registration and authorization for callbacks outside the trusted-host list |

## Development

The three experimental inbox tools are not registered in the HTTP or stdio release. For development with a backend implementing `/inbox` and `/inbox/test`, `createServer` accepts `{ inbox: true }` as its third argument. This enables forwarding status, changes to DNS and mail routing, and sending verification and test emails. Confirm recipients and any replacement of existing mail routing first.

`npm test` builds the server and runs local fixtures for HTTP, stdio, OAuth, widgets and scrapers. Runtime identity, outgoing client headers and discovery documents use the release in `package.json`. Registry publication is a separate step: a local manifest is not proof of a published version or directory listing.

```bash
npm install
npm run build
DOOMSCROLLR_API_KEY=*** node dist/index.js
PORT=3000 npm run start:http
```

Test with the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

## Security and privacy

- API keys are provided by the user and must stay in the client secret/env system.
- The MCP server should not log API keys or request bodies.
- Tools that mutate or delete data should be confirmed by the user when intent is unclear.
- Domain purchases and payment-affecting changes require explicit approval.
- MCP OAuth keeps Dynamic Client Registration available for ChatGPT/Claude/Cursor. Client IDs are signed and bound to registered redirect URIs, PKCE S256 is required, and the consent screen shows the callback host. Rotating the account API key revokes outstanding MCP OAuth tokens.
- OAuth registrations with a ChatGPT or OpenAI callback have read-only access to `doomscrollr_list_posts` and `doomscrollr_top_liked_posts`. This applies to existing connections as well as new ones. Other OAuth clients can opt into the same limit at `/oauth/authorize/posts`.

## License

MIT
