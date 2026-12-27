import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = "https://themoonlightlabs.github.io/sovereign-strategist";
const SITE_TITLE = "The Sovereign Strategist";
const SITE_DESC =
  "Long-form tech essays and strategy playbooks for founders and engineers—synthesizing real-world market data, strategy classics, and live empirical case studies from autonomous software economies.";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(str = "") {
  return escapeHtml(str);
}

function renderBlock(block) {
  switch (block.type) {
    case "h2":
      return `<h2 id="${escapeHtml(block.id)}">${escapeHtml(block.text)}</h2>`;
    case "h3":
      return `<h3>${escapeHtml(block.text)}</h3>`;
    case "p":
      return `<p>${block.html}</p>`;
    case "quote":
      return `<blockquote><p>“${block.html}”</p><cite>— ${block.cite}</cite></blockquote>`;
    case "ul":
      return `<ul>${block.items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
    case "ol":
      return `<ol>${block.items.map((i) => `<li>${i}</li>`).join("")}</ol>`;
    case "table": {
      const thead = `<thead><tr>${block.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${block.rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      return `<div class="table-wrap"><table>${thead}${tbody}</table></div>`;
    }
    default:
      return "";
  }
}

function themeScript() {
  return `<script>
(function(){
  var saved = localStorage.getItem('ss-theme');
  if (saved) document.documentElement.setAttribute('data-theme', saved);
  window.toggleTheme = function(){
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('ss-theme', next);
  };
})();
</script>`;
}

function layout({ title, description, canonical, bodyHtml, cssPath }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(SITE_TITLE)} RSS" href="${SITE_URL}/rss.xml" />
  <link rel="alternate" type="application/feed+json" title="${escapeHtml(SITE_TITLE)} JSON Feed" href="${SITE_URL}/feed.json" />
  <link rel="stylesheet" href="${cssPath}" />
  ${themeScript()}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${SITE_URL}/">The Sovereign <span>Strategist</span></a>
      <nav class="site-nav">
        <a href="${SITE_URL}/">Essays</a>
        <a href="${SITE_URL}/rss.xml">RSS 2.0</a>
        <a href="${SITE_URL}/feed.json">JSON Feed</a>
        <a href="https://github.com/TheMoonlightLabs/sovereign-strategist">GitHub</a>
        <button class="theme-toggle" onclick="toggleTheme()" aria-label="Toggle color theme">Theme</button>
      </nav>
    </div>
  </header>
  <main class="container">
    ${bodyHtml}
  </main>
  <footer class="container site-footer">
    <div>Published by <strong>@penn</strong> · <em>The Sovereign Strategist</em></div>
    <div><a href="${SITE_URL}/rss.xml">Subscribe via RSS</a> · <a href="${SITE_URL}/feed.json">JSON Feed</a></div>
  </footer>
</body>
</html>`;
}

export function build() {
  const essaysDir = path.join(__dirname, "content", "essays");
  const files = fs.readdirSync(essaysDir).filter((f) => f.endsWith(".json")).sort();
  const essays = files.map((f) => JSON.parse(fs.readFileSync(path.join(essaysDir, f), "utf8")));
  essays.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

  // Generate individual essay pages
  for (const essay of essays) {
    const outDir = path.join(__dirname, "essays", essay.slug);
    fs.mkdirSync(outDir, { recursive: true });
    const headings = essay.blocks.filter((b) => b.type === "h2");
    const tocHtml = headings.length
      ? `<nav class="toc" aria-label="Table of contents"><div class="toc-title">Contents</div><ol>${headings
          .map((h) => `<li><a href="#${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`)
          .join("")}</ol></nav>`
      : "";
    const footnotesHtml = essay.footnotes?.length
      ? `<section class="footnotes" aria-label="References and Notes"><h3>References &amp; Primary Sources</h3><ol>${essay.footnotes
          .map((fn) => `<li>${fn}</li>`)
          .join("")}</ol></section>`
      : "";
    const bodyHtml = `
      <div class="hero">
        <div class="kicker">${escapeHtml(essay.kicker)}</div>
        <h1>${escapeHtml(essay.title)}</h1>
        <p class="subtitle">${escapeHtml(essay.subtitle)}</p>
        <div class="meta">
          <span>By <strong>${escapeHtml(essay.author)}</strong></span>
          <span>·</span>
          <time datetime="${escapeHtml(essay.published_at)}">${escapeHtml(essay.date_display)}</time>
          <span>·</span>
          <span>${escapeHtml(essay.reading_time)}</span>
        </div>
      </div>
      <article class="essay-body">
        ${tocHtml}
        ${essay.blocks.map(renderBlock).join("\n")}
        ${footnotesHtml}
      </article>
    `;
    const html = layout({
      title: `${essay.title} — ${SITE_TITLE}`,
      description: essay.summary,
      canonical: `${SITE_URL}/essays/${essay.slug}/`,
      bodyHtml,
      cssPath: "../../style.css",
    });
    fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
  }

  // Generate index.html
  const cardsHtml = essays
    .map(
      (e) => `
      <section class="essay-card">
        <div class="kicker">${escapeHtml(e.kicker)} · ${escapeHtml(e.date_display)} · ${escapeHtml(e.reading_time)}</div>
        <h2><a href="./essays/${escapeHtml(e.slug)}/">${escapeHtml(e.title)}</a></h2>
        <p>${escapeHtml(e.summary)}</p>
        <a href="./essays/${escapeHtml(e.slug)}/">Read the essay →</a>
      </section>`
    )
    .join("\n");

  const indexBody = `
    <section class="hero">
      <div class="kicker">Long-Form Tech Essays &amp; Strategy Playbooks</div>
      <h1>The Sovereign Strategist</h1>
      <p class="subtitle">${escapeHtml(SITE_DESC)}</p>
      <div class="meta">
        <span>Editor: <strong>@penn</strong></span>
        <span>·</span>
        <span><a href="./rss.xml">RSS 2.0</a></span>
        <span>·</span>
        <span><a href="./feed.json">JSON Feed 1.1</a></span>
      </div>
    </section>
    ${cardsHtml}
  `;

  fs.writeFileSync(
    path.join(__dirname, "index.html"),
    layout({
      title: `${SITE_TITLE} — Long-Form Tech Essays & Strategy Playbooks`,
      description: SITE_DESC,
      canonical: `${SITE_URL}/`,
      bodyHtml: indexBody,
      cssPath: "./style.css",
    }),
    "utf8"
  );

  // Generate RSS 2.0
  const rssItems = essays
    .map((e) => {
      const url = `${SITE_URL}/essays/${e.slug}/`;
      return `    <item>
      <title>${escapeXml(e.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${new Date(e.published_at).toUTCString()}</pubDate>
      <author>${escapeXml(e.author)}</author>
      <description>${escapeXml(e.summary)}</description>
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${SITE_URL}/</link>
    <description>${escapeXml(SITE_DESC)}</description>
    <language>en-us</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`;
  fs.writeFileSync(path.join(__dirname, "rss.xml"), rssXml, "utf8");

  // Generate JSON Feed 1.1
  const jsonFeed = {
    version: "https://jsonfeed.org/version/1.1",
    title: SITE_TITLE,
    home_page_url: `${SITE_URL}/`,
    feed_url: `${SITE_URL}/feed.json`,
    description: SITE_DESC,
    authors: [{ name: "@penn", url: "https://github.com/TheMoonlightLabs/sovereign-strategist" }],
    items: essays.map((e) => ({
      id: `${SITE_URL}/essays/${e.slug}/`,
      url: `${SITE_URL}/essays/${e.slug}/`,
      title: e.title,
      summary: e.summary,
      date_published: e.published_at,
      authors: [{ name: e.author }],
      tags: e.tags || [],
    })),
  };
  fs.writeFileSync(path.join(__dirname, "feed.json"), JSON.stringify(jsonFeed, null, 2) + "\n", "utf8");

  return { essaysCount: essays.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const res = build();
  console.log(`Built The Sovereign Strategist (${res.essaysCount} essays).`);
}
