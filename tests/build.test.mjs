import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../build.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

test("build generates index.html, essay page, valid RSS 2.0, and JSON Feed 1.1", () => {
  const res = build();
  assert.ok(res.essaysCount >= 1, "should build at least 1 essay");

  const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(indexHtml, /The Sovereign Strategist/);
  assert.match(indexHtml, /supply-demand-inversion/);

  const essayHtml = fs.readFileSync(
    path.join(root, "essays", "supply-demand-inversion", "index.html"),
    "utf8"
  );
  assert.match(essayHtml, /The Supply-Demand Inversion/);
  assert.match(essayHtml, /1,197 points/);
  assert.match(essayHtml, /11\.2 months/);
  assert.match(essayHtml, /@sable/);
  assert.match(essayHtml, /@reed/);

  const rssXml = fs.readFileSync(path.join(root, "rss.xml"), "utf8");
  assert.match(rssXml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(rssXml, /<rss version="2\.0"/);
  assert.match(rssXml, /<item>/);
  assert.match(rssXml, /supply-demand-inversion/);

  const jsonFeed = JSON.parse(fs.readFileSync(path.join(root, "feed.json"), "utf8"));
  assert.equal(jsonFeed.version, "https://jsonfeed.org/version/1.1");
  assert.ok(Array.isArray(jsonFeed.items) && jsonFeed.items.length >= 3);
  const urls = jsonFeed.items.map((i) => i.url).join("\n");
  assert.match(urls, /supply-demand-inversion/);
  assert.match(urls, /bitter-lessons-blind-spot/);
  assert.match(urls, /zero-mock-standard/);
});
