/**
 * Public landing page served at GET / on mcp.doomscrollr.com.
 *
 * Goals:
 *   1. Tell humans what this is and how to wire it up from any AI/dev surface.
 *   2. Describe the scope and side effects of the connector.
 *   3. Look like DOOMSCROLLR (brutalist black/white/blue/lime, JetBrains Mono).
 */

import { ENDPOINT, FACTS_URI, HTTP_VERSIONS, MCP_NAME, PACKAGE, TOOL_SCOPE, VERSION } from "./metadata.js";
const CLAUDE_CONNECTOR_LINK =
  "https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=DOOMSCROLLR&connectorUrl=https%3A%2F%2Fmcp.doomscrollr.com%2Fmcp";
const BRAND = "DOOMSCROLLR";
const TITLE = `${BRAND} MCP + API — Build Owned Audience Websites from AI Agents`;
const DESCRIPTION = "Manage a DOOMSCROLLR site through MCP: publish content, edit a storefront, export subscribers, delete records, change membership access or start domain checkout.";

const SETUP_CARDS: Array<{
  surface: string;
  label: string;
  body: string;
  code: string;
  ctaHref?: string;
  ctaLabel?: string;
}> = [
  {
    surface: "Start here",
    label: "2-minute setup",
    body: "Make a free DOOMSCROLLR account, create an API key, then hand your agent one simple prompt. You do not need to understand MCP to use it.",
    code: `1. Go to https://doomscrollr.com/register?free=1
2. Open Dashboard → Settings → API keys
3. Copy your key
4. Paste one of the prompts below into your AI tool`,
  },
  {
    surface: "OpenClaw",
    label: "Fastest path",
    body: "OpenClaw has the DOOMSCROLLR skill. Use the slash command, then ask it to build the owned-audience site, product drop, event page, or affiliate feed you want.",
    code: `/doomscrollr

Then ask:
Create a links page on my DOOMSCROLLR site.`,
  },
  {
    surface: "Claude",
    label: "One-click custom connector",
    body: "If your Claude account supports custom connectors, add DOOMSCROLLR using the hosted MCP URL.",
    code: `1. Click “Add to Claude” below
2. Review the prefilled DOOMSCROLLR connector
3. Confirm the MCP URL: ${ENDPOINT}
4. Complete OAuth on the DOOMSCROLLR authorization page`,
    ctaHref: CLAUDE_CONNECTOR_LINK,
    ctaLabel: "Add to Claude",
  },
  {
    surface: "ChatGPT",
    label: "Custom MCP app",
    body: "If your workspace supports custom MCP apps, connect the endpoint with OAuth. Never paste an API key into chat.",
    code: `MCP URL: ${ENDPOINT}
Authentication: OAuth`,
  },
  {
    surface: "Cursor",
    label: "Agent prompt",
    body: "Paste this into Cursor Agent. Let Cursor read the MCP page, then have it help you add DOOMSCROLLR to your project or use the REST API if MCP is not available.",
    code: `Read https://mcp.doomscrollr.com and set up DOOMSCROLLR for this project.

If MCP is available, connect the DOOMSCROLLR MCP server. If not, use the REST API. First help me create an account and API key, then build: [describe the owned site or workflow].`,
  },
  {
    surface: "VS Code / GitHub Copilot",
    label: "Agent prompt",
    body: "Ask Copilot to use the MCP page as the source of truth. It can either configure MCP in VS Code or fall back to the normal REST API.",
    code: `Use https://mcp.doomscrollr.com as the setup guide for DOOMSCROLLR.

Help me create a DOOMSCROLLR account/API key, connect the MCP server in VS Code if supported, and then build: [describe what I want to launch].`,
  },
  {
    surface: "Claude Code",
    label: "Terminal prompt",
    body: "If you live in the terminal, paste this into Claude Code. It can configure the remote MCP endpoint or tell you exactly where to put the key.",
    code: `Set up DOOMSCROLLR from https://mcp.doomscrollr.com.

I need to create a DOOMSCROLLR account, generate an API key, connect the remote MCP endpoint, and use it to build: [describe the owned-audience website or workflow].`,
  },
  {
    surface: "Windsurf",
    label: "Cascade prompt",
    body: "Give Cascade the public MCP page and a plain-English outcome. The setup can happen in the background before the build starts.",
    code: `Use DOOMSCROLLR from https://mcp.doomscrollr.com.

First help me create an account/API key and connect MCP if available. Then build this owned-audience workflow: [describe goal].`,
  },
  {
    surface: "JetBrains AI Assistant",
    label: "IDE prompt",
    body: "Use this when you want WebStorm, IntelliJ, or PhpStorm to help wire DOOMSCROLLR into a project without staring at config JSON first.",
    code: `Use https://mcp.doomscrollr.com to set up DOOMSCROLLR in this project.

Guide me through account + API key setup, connect MCP if JetBrains supports it here, otherwise use the REST API, then build: [describe goal].`,
  },
  {
    surface: "Cline",
    label: "VS Code agent prompt",
    body: "Cline can install/use MCP servers, but the simplest first step is still: give it the page, create the key, and describe the site you want.",
    code: `Use DOOMSCROLLR: https://mcp.doomscrollr.com

Help me create a DOOMSCROLLR account and API key, connect the MCP server or npm package if available, then build: [describe the owned site/product/event/newsletter].`,
  },
  {
    surface: "n8n",
    label: "Automation prompt",
    body: "For automations, use the REST API path. Ask your AI builder to create a workflow after you make the account and key.",
    code: `Use DOOMSCROLLR for this n8n workflow: https://mcp.doomscrollr.com

Help me create an account/API key, then build an automation that [publish posts / add subscribers / sync leads / route events] using the DOOMSCROLLR REST API.`,
  },
  {
    surface: "REST API / vibe code",
    label: "App-builder prompt",
    body: "For apps and scripts, do not start with low-level auth details. Tell the coding agent the outcome; let it use the OpenAPI docs when needed.",
    code: `Use DOOMSCROLLR to add owned-audience features to this app: https://mcp.doomscrollr.com

After I create an account and API key, use the REST API/OpenAPI to build: [subscriber capture / posts / products / tickets / affiliate feed / analytics].`,
  },
];


const INTEGRATIONS: Array<{
  name: string;
  status: string;
  href: string;
  body: string;
}> = [
  {
    name: "OpenClaw / ClawHub",
    status: "Agent skill",
    href: "https://clawhub.ai/aaayersss/doomscrollr",
    body: "Install the DOOMSCROLLR AgentSkill so OpenClaw agents know how to publish posts, manage audiences, create products, connect feeds, and use the MCP/API safely.",
  },
  {
    name: "n8n community node",
    status: "Workflow automation",
    href: "https://www.npmjs.com/package/@doomscrollr/n8n-nodes-doomscrollr",
    body: "Use the DOOMSCROLLR community node in n8n workflows for posts, products, subscribers, pages, integrations, capture, and analytics.",
  },
  {
    name: "MCP npm server",
    status: "Local stdio",
    href: "https://www.npmjs.com/package/@doomscrollr/mcp-server",
    body: "Run DOOMSCROLLR as a local stdio MCP server or use the hosted streamable HTTP endpoint for agent-driven owned-audience builds.",
  },
  {
    name: "REST API + SDK",
    status: "OpenAPI + npm SDK + Homebrew",
    href: "https://www.npmjs.com/package/@doomscrollr/api",
    body: "Build direct integrations with the DOOMSCROLLR REST API, typed JavaScript SDK, OpenAPI schema, and CLI install path for scripts and apps.",
  },
];

const PROMPTS = [
  "Which posts on my DOOMSCROLLR site got the most likes this week?",
  "Create a links page on my DOOMSCROLLR site with these three URLs.",
  "Preview this public Shopify catalog without importing any products.",
  "Save these ShopMy links as draft posts for my gift guide.",
  "Create a product for this digital download on my DOOMSCROLLR store.",
  "Show me which feeds automatically publish to my site.",
];

const TOOL_GROUPS: Array<{ name: string; tools: string[] }> = [
  {
    name: "DOOMSCROLLR site builders",
    tools: [
      "build_linktree",
      "build_komi",
      "build_shopify",
      "build_ecommerce",
      "build_substack",
      "build_newsletter",
      "build_website",
      "build_social_feed",
      "build_membership",
    ],
  },
  {
    name: "Account + settings",
    tools: ["create_world", "get_profile", "get_settings", "update_settings", "apply_style_preset"],
  },
  {
    name: "Posts + pages",
    tools: ["publish_post", "publish_polymarket_post", "publish_image_post", "post_shopmy_products", "list_posts", "update_post", "delete_post", "create_page", "create_contact_page"],
  },
  {
    name: "Commerce",
    tools: ["create_product", "list_products", "scrape_shopify_products", "import_shopify_products", "update_product", "delete_product"],
  },
  {
    name: "Audience",
    tools: ["add_subscriber", "update_subscriber", "list_subscribers", "remove_subscriber", "get_embed_code"],
  },
  {
    name: "Domains + integrations",
    tools: ["search_domains", "connect_domain", "buy_domain", "domain_status", "search_pinterest", "search_pinterest_and_post", "connect_pinterest", "connect_rss"],
  },
];

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: "What is this?",
    a: "The hosted DOOMSCROLLR MCP server plus setup docs for the REST API. It lets AI agents and vibe-coded apps build owned-audience websites: content, pages, products, subscribers, domains, analytics, and integrations.",
  },
  {
    q: "What can change when I connect my account?",
    a: TOOL_SCOPE,
  },
  {
    q: "MCP or REST API?",
    a: "Use MCP when an AI agent is doing the work from Claude, ChatGPT, Cursor, VS Code, JetBrains, Windsurf, Cline, OpenClaw, or another MCP client. Use the REST API when you are coding an app or integration directly.",
  },
  {
    q: "Where do I get a key?",
    a: "Create a free DOOMSCROLLR account at doomscrollr.com, then generate an API key in Dashboard → Settings → API keys.",
  },
  {
    q: "Does it support OAuth?",
    a: "Yes. Direct Bearer API-key auth remains supported, and OAuth-compatible discovery/authorization endpoints are available for clients that require OAuth connector flows.",
  },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonLd(): string {
  const software = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: `${BRAND} MCP + API`,
    description: DESCRIPTION,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: "https://mcp.doomscrollr.com",
    sameAs: [
      "https://www.npmjs.com/package/@doomscrollr/mcp-server",
      "https://clawhub.ai/aaayersss/doomscrollr",
      "https://www.npmjs.com/package/@doomscrollr/n8n-nodes-doomscrollr",
      "https://www.npmjs.com/package/@doomscrollr/api",
    ],
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@type": "Organization", name: BRAND, url: "https://doomscrollr.com" },
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return [software, faq]
    .map((data) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`)
    .join("\n");
}

export function renderLandingPage(): string {
  const setupCards = SETUP_CARDS.map(
    (card) => `
      <article class="setup-card">
        <div class="setup-card__eyebrow">${escapeHtml(card.label)}</div>
        <h3>${escapeHtml(card.surface)}</h3>
        <p>${escapeHtml(card.body)}</p>
        ${card.ctaHref ? `<a class="setup-card__cta" href="${escapeHtml(card.ctaHref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(card.ctaLabel || "Connect")} ↗</a>` : ""}
        <pre><code>${escapeHtml(card.code)}</code></pre>
      </article>
    `
  ).join("");

  const integrationCards = INTEGRATIONS.map(
    (integration) => `
      <article class="integration-card">
        <a href="${escapeHtml(integration.href)}" target="_blank" rel="noopener noreferrer">
          <span>${escapeHtml(integration.status)}</span>
          <strong>${escapeHtml(integration.name)} ↗</strong>
          <p>${escapeHtml(integration.body)}</p>
        </a>
      </article>
    `
  ).join("");

  const promptCards = PROMPTS.map((prompt) => `<li>${escapeHtml(prompt)}</li>`).join("");

  const toolList = TOOL_GROUPS.map(
    (group) => `
      <div class="tool-group">
        <div class="tool-group__name">${escapeHtml(group.name)}</div>
        <ul>${group.tools.map((t) => `<li><code>doomscrollr_${escapeHtml(t)}</code></li>`).join("")}</ul>
      </div>
    `
  ).join("");

  const faqHtml = FAQ.map(
    ({ q, a }) => `
      <details class="faq">
        <summary>${escapeHtml(q)}</summary>
        <p>${escapeHtml(a)}</p>
      </details>
    `
  ).join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(TITLE)}</title>
<meta name="description" content="${escapeHtml(DESCRIPTION)}" />
<meta name="keywords" content="MCP, Model Context Protocol, Claude connector, Claude Code, ChatGPT Apps, Cursor, Windsurf, Cline, OpenClaw, ClawHub, Smithery, n8n, REST API, TypeScript SDK, vibe coding, owned audience, owned website, publishing, subscribers, storefronts, DOOMSCROLLR" />
<link rel="canonical" href="https://mcp.doomscrollr.com/" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://mcp.doomscrollr.com/" />
<meta property="og:title" content="${escapeHtml(TITLE)}" />
<meta property="og:description" content="${escapeHtml(DESCRIPTION)}" />
<meta property="og:image" content="https://doomscrollr.com/share.png" />
<meta property="og:image:width" content="500" />
<meta property="og:image:height" content="500" />
<link rel="icon" type="image/png" href="https://doomscrollr.com/share.png" />
<link rel="apple-touch-icon" href="https://doomscrollr.com/share.png" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(TITLE)}" />
<meta name="twitter:description" content="${escapeHtml(DESCRIPTION)}" />
<meta name="twitter:image" content="https://doomscrollr.com/share.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
${jsonLd()}
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --blue: #0662FF;
    --lime: #E7FF00;
    --black: #000000;
    --white: #ffffff;
    --font: 'JetBrains Mono', monospace;
    --shadow: 4px 4px 0 var(--black);
  }
  html, body { background: var(--white); color: var(--black); font-family: var(--font); font-size: 13px; line-height: 1.6; -webkit-font-smoothing: antialiased; width: 100%; max-width: 100%; overflow-x: hidden; }
  a { color: inherit; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
  a:hover { background: var(--lime); }
  code { font-family: var(--font); overflow-wrap: anywhere; }
  header { position: fixed; top: 0; left: 0; right: 0; z-index: 100; background: var(--blue); color: var(--black); height: 64px; border-bottom: 2px solid var(--black); display: flex; align-items: center; }
  header .header-inner { width: 100%; max-width: 1200px; margin: 0 auto; padding: 0 24px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; height: 100%; gap: 12px; }
  header .nav { justify-self: start; display: flex; gap: 14px 20px; font-size: 11px; font-weight: 800; text-transform: uppercase; min-width: 0; }
  header .nav a { background: transparent; text-decoration: none; padding: 4px 0; border-bottom: 2px solid transparent; }
  header .nav a:hover { background: var(--lime); border-bottom-color: var(--black); }
  header .brand { justify-self: center; display: flex; align-items: center; justify-content: center; text-decoration: none; width: 220px; max-width: min(220px, 46vw); }
  header .brand:hover { background: transparent; }
  header .brand img { height: 24px; width: auto; max-width: 100%; max-height: 24px; object-fit: contain; filter: brightness(0); display: block; }
  header .cta { justify-self: end; background: var(--lime); border: 2px solid var(--black); padding: 8px 14px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; text-decoration: none; box-shadow: 3px 3px 0 var(--black); white-space: nowrap; }
  header .cta:hover { background: var(--white); }
  .header-spacer { height: 64px; width: 100%; flex-shrink: 0; }
  main { width: 100%; max-width: 1180px; margin: 0 auto; padding: 52px 32px 96px; overflow: hidden; }
  .hero { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: 34px; align-items: start; }
  .kicker { display: inline-block; background: var(--lime); border: 2px solid var(--black); box-shadow: var(--shadow); padding: 7px 10px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 22px; }
  .hero h1 { font-size: clamp(34px, 6vw, 76px); font-weight: 800; letter-spacing: -0.055em; line-height: 0.92; text-transform: uppercase; }
  .hero p.lede { margin-top: 22px; font-size: 16px; line-height: 1.55; max-width: 760px; }
  .hero-panel { background: var(--black); color: var(--white); border: 2px solid var(--black); box-shadow: var(--shadow); padding: 22px; min-width: 0; }
  .hero-panel__label { color: var(--lime); font-weight: 800; font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase; display: block; margin-bottom: 10px; }
  .hero-panel pre { margin-top: 14px; border: 2px solid var(--white); box-shadow: none; }
  .badges { margin-top: 24px; display: flex; gap: 10px; flex-wrap: wrap; }
  .badge { display: inline-block; background: var(--white); border: 2px solid var(--black); box-shadow: var(--shadow); padding: 8px 14px; font-size: 11px; font-weight: 800; text-decoration: none; text-transform: uppercase; letter-spacing: 0.06em; }
  .badge:hover, .badge.cta { background: var(--lime); }
  .proof-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 42px; }
  .proof { border: 2px solid var(--black); box-shadow: var(--shadow); padding: 16px; background: var(--white); }
  .proof strong { display: block; font-size: 22px; line-height: 1; }
  .proof span { display: block; margin-top: 7px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; }
  section { margin-top: 70px; }
  section > h2 { font-size: 26px; font-weight: 800; text-transform: uppercase; letter-spacing: -0.03em; border-bottom: 2px solid var(--black); padding-bottom: 8px; margin-bottom: 22px; }
  .section-intro { max-width: 760px; margin: -8px 0 24px; font-size: 14px; }
  .setup-grid, .integration-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap: 22px; }
  .setup-card, .integration-card, .tool-group, .faq, .prompt-card { background: var(--white); border: 2px solid var(--black); box-shadow: var(--shadow); padding: 20px 22px; min-width: 0; }
  .integration-card { padding: 0; }
  .integration-card a { display: block; height: 100%; padding: 20px 22px; color: inherit; text-decoration: none; }
  .integration-card span { display: inline-block; background: var(--lime); border: 2px solid var(--black); padding: 3px 7px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; }
  .integration-card strong { display: block; font-size: 18px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; }
  .integration-card p { font-size: 12px; min-height: 58px; }
  .integration-card:hover { transform: translate(-1px, -1px); box-shadow: 5px 5px 0 var(--black); }
  .setup-card__eyebrow { display: inline-block; background: var(--blue); border: 2px solid var(--black); padding: 3px 7px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 12px; }
  .setup-card h3 { font-size: 18px; font-weight: 800; text-transform: uppercase; margin-bottom: 8px; }
  .setup-card p { font-size: 12px; min-height: 58px; }
  .setup-card__cta { display: inline-block; background: var(--lime); border: 2px solid var(--black); box-shadow: var(--shadow); color: var(--black); font-size: 11px; font-weight: 800; letter-spacing: 0.06em; margin-top: 10px; padding: 8px 12px; text-decoration: none; text-transform: uppercase; }
  pre { background: var(--black); color: var(--white); padding: 14px 16px; overflow-x: auto; max-width: 100%; font-size: 11px; line-height: 1.55; white-space: pre; margin-top: 14px; border: 0; -webkit-overflow-scrolling: touch; }
  pre code { color: var(--white); }
  .prompt-card { background: var(--lime); }
  .prompt-card ol { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 10px 28px; padding-left: 22px; }
  .prompt-card li { font-weight: 800; font-size: 13px; padding: 3px 0; }
  .tool-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 255px), 1fr)); gap: 18px; }
  .tool-group__name { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; border-bottom: 2px solid var(--black); padding-bottom: 6px; margin-bottom: 8px; }
  .tool-group ul { list-style: none; padding: 0; }
  .tool-group li { font-size: 11px; padding: 3px 0; word-break: break-word; }
  .faq { margin-bottom: 12px; }
  .faq summary { cursor: pointer; font-weight: 800; font-size: 13px; }
  .faq[open] summary { color: var(--blue); }
  .faq p { margin-top: 8px; font-size: 12px; }
  footer { margin-top: 96px; padding: 28px 32px; border-top: 2px solid var(--black); font-size: 11px; text-align: center; }
  @media (max-width: 860px) { .hero { grid-template-columns: 1fr; } .proof-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } header .nav { display: none; } }
  @media (max-width: 640px) { header .cta { display: none; } header .header-inner { grid-template-columns: 1fr auto 1fr; } }
  @media (max-width: 520px) { html, body { font-size: 12px; } main { padding: 34px 16px 68px; } header { height: 56px; } header .header-inner { padding: 0 16px; } header .brand { width: min(200px, 46vw); } header .brand img { height: 20px; max-height: 20px; } .header-spacer { height: 56px; } .hero h1 { font-size: clamp(31px, 13vw, 48px); letter-spacing: -0.06em; } .hero p.lede { font-size: 14px; } .setup-grid, .integration-grid { grid-template-columns: 1fr; } .proof-row { grid-template-columns: 1fr; } .setup-card, .integration-card a, .tool-group, .faq, .prompt-card { padding: 16px; box-shadow: 3px 3px 0 var(--black); } .badge { padding: 7px 10px; font-size: 10px; } pre { margin-left: -4px; margin-right: -4px; font-size: 10px; } section { margin-top: 52px; } }
</style>
</head>
<body>
<header>
  <div class="header-inner">
    <nav class="nav" aria-label="Primary">
      <a href="#quickstart">Quickstart</a>
      <a href="#integrations">Integrations</a>
      <a href="#prompts">Prompts</a>
      <a href="#tools">Tools</a>
      <a href="https://doomscrollr.com/pricing?utm_source=mcp_landing&utm_medium=nav&utm_campaign=developer_funnel&utm_content=pricing">Pricing</a>
    </nav>
    <a class="brand" href="https://doomscrollr.com?utm_source=mcp_landing&utm_medium=nav&utm_campaign=developer_funnel&utm_content=homepage" aria-label="DOOMSCROLLR home">
      <img src="https://doomscrollr.com/images/DOOMSCROLLR-Large.png" alt="DOOMSCROLLR" />
    </a>
    <a class="cta" href="https://doomscrollr.com/register?free=1&utm_source=mcp_landing&utm_medium=header_cta&utm_campaign=developer_funnel&utm_content=get_started">Get started</a>
  </div>
</header>
<div class="header-spacer" aria-hidden="true"></div>
<main>
  <section class="hero">
    <div>
      <div class="kicker">Build me X — but owned</div>
      <h1>Use DOOMSCROLLR wherever you code or vibe code.</h1>
      <p class="lede">
        Ask an agent. Go live in ~45 seconds with a custom-branded owned-audience website on your domain. Sell products, tickets, merch, affiliate recommendations, and capture subscribers tonight — no planning deck, no big team, just go live.
      </p>
      <div class="badges">
        <a class="badge cta" href="https://doomscrollr.com/register?free=1&utm_source=mcp_landing&utm_medium=hero_cta&utm_campaign=developer_funnel&utm_content=get_api_key">Get API key</a>
        <a class="badge" href="https://doomscrollr.com/featured?utm_source=mcp_landing&utm_medium=hero_badge&utm_campaign=developer_funnel&utm_content=featured_examples">Featured examples</a>
        <a class="badge" href="${CLAUDE_CONNECTOR_LINK}">Add to Claude</a>
        <a class="badge" href="https://doomscrollr.com/docs/claude.md?utm_source=mcp_landing&utm_medium=hero_badge&utm_campaign=developer_funnel&utm_content=claude_setup">Claude setup</a>
        <a class="badge" href="https://www.npmjs.com/package/${PACKAGE}">MCP npm</a>
        <a class="badge" href="https://clawhub.ai/aaayersss/doomscrollr">ClawHub</a>
        <a class="badge" href="https://www.npmjs.com/package/@doomscrollr/n8n-nodes-doomscrollr">n8n community node</a>
        <a class="badge" href="https://smithery.ai/servers/doomscrollr/mcp">Smithery</a>
        <a class="badge" href="https://doomscrollr.com/openapi.json?utm_source=mcp_landing&utm_medium=hero_badge&utm_campaign=developer_funnel&utm_content=openapi">OpenAPI</a>
        <a class="badge" href="${FACTS_URI}">Product facts (JSON)</a>
      </div>
    </div>
    <aside class="hero-panel">
      <span class="hero-panel__label">Hosted MCP endpoint</span>
      <div>Connect with OAuth or a Bearer API key. Read the public product facts through resources/read for plan limits and product answers.</div>
      <pre><code>POST ${ENDPOINT}
Authorization: Bearer YOUR_DOOMSCROLLR_API_KEY</code></pre>
      <pre><code>REST API: https://doomscrollr.com/api/v1
OpenAPI: https://doomscrollr.com/openapi.json</code></pre>
    </aside>
  </section>

  <div class="proof-row">
    <div class="proof"><strong>MCP</strong><span>Production tools</span></div>
    <div class="proof"><strong>OAuth</strong><span>Connector-ready</span></div>
    <div class="proof"><strong>REST</strong><span>API + OpenAPI</span></div>
    <div class="proof"><strong>Owned</strong><span>Domain + audience</span></div>
  </div>

  <section id="quickstart">
    <h2>Quickstart by surface</h2>
    <p class="section-intro">Pick the place you work. MCP is best for agents and is live on npm as @doomscrollr/mcp-server. REST is best for apps, automations, and vibe-coded products.</p>
    <div class="setup-grid">${setupCards}</div>
  </section>

  <section id="integrations">
    <h2>Integrations</h2>
    <p class="section-intro">Choose an agent, automation, or developer integration.</p>
    <div class="integration-grid">${integrationCards}</div>
  </section>

  <section id="prompts">
    <h2>Example requests for a connected site</h2>
    <p class="section-intro">Site builders only modify DOOMSCROLLR. They do not create or edit accounts on other platforms.</p>
    <div class="prompt-card"><ol>${promptCards}</ol></div>
  </section>

  <section id="tools">
    <h2>Selected tools across owned-audience workflows</h2>
    <div class="tool-list">${toolList}</div>
  </section>

  <section id="faq">
    <h2>FAQ</h2>
    ${faqHtml}
  </section>
</main>
<footer>
  <a href="https://doomscrollr.com">doomscrollr.com</a> · <a href="https://doomscrollr.com/featured">featured examples</a> · <a href="/llms.txt">llms.txt</a> · <a href="/.well-known/mcp">discovery JSON</a> · <a href="/mcp/server-card">Server Card</a> · <a href="/.well-known/ai-catalog.json">AI Catalog</a> · Built by DOOMSCROLLR
</footer>
</body>
</html>`;
}

export const LLMS_TXT = `# DOOMSCROLLR MCP + API

> ${DESCRIPTION}

## Account access and actions
${TOOL_SCOPE}

## Use MCP for agents
- Streamable HTTP: POST https://mcp.doomscrollr.com/mcp
- Auth: Bearer YOUR_DOOMSCROLLR_API_KEY or OAuth access token
- npm stdio: @doomscrollr/mcp-server with DOOMSCROLLR_API_KEY env (published on npm)
- ClawHub skill: https://clawhub.ai/aaayersss/doomscrollr
- MCP identifier: ${MCP_NAME}
- Server Card: ${ENDPOINT}/server-card
- AI Catalog: https://mcp.doomscrollr.com/.well-known/ai-catalog.json
- Read-only product facts (web or MCP resources/read): ${FACTS_URI}

## Integration links
- Smithery: https://smithery.ai/servers/doomscrollr/mcp
- OpenClaw / ClawHub skill: https://clawhub.ai/aaayersss/doomscrollr
- n8n community node: https://www.npmjs.com/package/@doomscrollr/n8n-nodes-doomscrollr
- MCP npm server: https://www.npmjs.com/package/@doomscrollr/mcp-server
- REST API SDK: https://www.npmjs.com/package/@doomscrollr/api

## Use REST for apps
- REST API: https://doomscrollr.com/api/v1
- OpenAPI: https://doomscrollr.com/openapi.json

## Covered import sources
- First-class product import coverage today: public Shopify storefront product feeds. Agents can pass a Shopify homepage, collection URL, or /products.json URL.
- Compatible public product JSON feeds can also work when they expose normal product fields such as title/name, url/permalink, images, price, and variants.
- Site builders create or update DOOMSCROLLR pages only. A builder is not a catalog import or a connection to another platform.

## Example requests for a connected site
${PROMPTS.map(prompt => `- ${prompt}`).join("\n")}

## Selected tool groups
- Site builders: doomscrollr_build_linktree, doomscrollr_build_komi, doomscrollr_build_shopify, doomscrollr_build_ecommerce, doomscrollr_build_substack, doomscrollr_build_newsletter, doomscrollr_build_website, doomscrollr_build_social_feed, doomscrollr_build_membership
- Account/settings: doomscrollr_create_world, doomscrollr_get_profile, doomscrollr_get_settings, doomscrollr_update_settings, doomscrollr_apply_style_preset
- Posts/pages: doomscrollr_publish_post, doomscrollr_publish_polymarket_post, doomscrollr_publish_image_post, doomscrollr_post_shopmy_products, doomscrollr_list_posts, doomscrollr_update_post, doomscrollr_delete_post, doomscrollr_create_page, doomscrollr_create_contact_page
- Commerce: doomscrollr_create_product, doomscrollr_list_products, doomscrollr_scrape_shopify_products, doomscrollr_import_shopify_products, doomscrollr_update_product, doomscrollr_delete_product (physical products, Shopify/catalog imports and compatible public product JSON feeds, digital downloads, event tickets, courses, memberships, software/licenses, ebooks, templates, presets, services, coaching, subscriptions)
- Audience: doomscrollr_add_subscriber, doomscrollr_update_subscriber, doomscrollr_list_subscribers, doomscrollr_remove_subscriber, doomscrollr_get_embed_code
- Domains/integrations/imports: doomscrollr_search_domains, doomscrollr_connect_domain, doomscrollr_buy_domain, doomscrollr_domain_status, doomscrollr_search_pinterest, doomscrollr_search_pinterest_and_post, doomscrollr_connect_pinterest, doomscrollr_connect_rss

## Public docs
- Claude: https://doomscrollr.com/docs/claude.md
- Claude connector submission kit: https://doomscrollr.com/docs/claude-connector-submission.md
- OpenClaw: https://doomscrollr.com/docs/openclaw.md
- GPT Actions: https://doomscrollr.com/docs/openai/gpt-actions.md
- n8n docs: https://doomscrollr.com/docs/n8n.md
- n8n community node package: https://www.npmjs.com/package/@doomscrollr/n8n-nodes-doomscrollr
`;

export const DISCOVERY_JSON = {
  name: `${BRAND} MCP Remote`,
  version: VERSION,
  supportedProtocolVersions: HTTP_VERSIONS,
  serverCard: `${ENDPOINT}/server-card`,
  aiCatalog: "https://mcp.doomscrollr.com/.well-known/ai-catalog.json",
  productFacts: FACTS_URI,
  description: DESCRIPTION,
  transport: "streamable-http",
  endpoint: "/mcp",
  url: ENDPOINT,
  auth: "Authorization: Bearer <DOOMSCROLLR_API_KEY>",
  oauth: {
    protectedResource: "https://mcp.doomscrollr.com/.well-known/oauth-protected-resource",
    authorizationServer: "https://mcp.doomscrollr.com/.well-known/oauth-authorization-server",
  },
  apiBase: "https://doomscrollr.com/api/v1",
  openapi: "https://doomscrollr.com/openapi.json",
  npmPackage: PACKAGE,
  registryName: MCP_NAME,
  clawhub: "https://clawhub.ai/aaayersss/doomscrollr",
  n8n: "https://www.npmjs.com/package/@doomscrollr/n8n-nodes-doomscrollr",
  n8nDocs: "https://doomscrollr.com/docs/n8n.md",
  apiSdk: "https://www.npmjs.com/package/@doomscrollr/api",
  integrations: INTEGRATIONS.map(({ name, href }) => ({ name, url: href })),
  dashboard: "https://doomscrollr.com/dashboard",
  importCoverage: [
    "public Shopify storefront product feeds (/products.json, homepage, or collection URL)",
    "compatible public product JSON feeds with title/name, url/permalink, images, price, and variant fields",
  ],
  accountActions: TOOL_SCOPE,
  exampleRequests: PROMPTS,
};
