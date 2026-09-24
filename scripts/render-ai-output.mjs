/**
 * End-to-end check: pulls a REAL AI response from the running API and renders it
 * with the frontend markdown formatter, reporting the structure it produced.
 *
 * Run: node scripts/render-ai-output.mjs
 */
import { renderMarkdown } from './markdown.bundle.mjs';

const BASE = process.env.API_BASE ?? 'http://localhost:3000/api/v1';
const EMAIL = process.env.ADMIN_EMAIL ?? 'admin@kinta.africa';
const PASSWORD = process.env.ADMIN_PASSWORD ?? 'Admin@KINTA2024!';

const login = await fetch(`${BASE}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
}).then((r) => r.json());

const token = login?.data?.accessToken;
if (!token) {
  console.error('login failed');
  process.exit(1);
}

const res = await fetch(`${BASE}/ai/generate/trends`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  body: JSON.stringify({ category: 'wigs' }),
});
const body = await res.json();
const markdown = body?.data?.analysis ?? '';

console.log(`API status: ${res.status} | raw length: ${markdown.length} chars`);
console.log(`raw still contains markdown: ${/\*\*|^#{1,3} /m.test(markdown)}\n`);

const html = renderMarkdown(markdown);
const count = (re) => (html.match(re) ?? []).length;

console.log('rendered structure:');
console.log(`  headings        : ${count(/<h[3-6] /g)}`);
console.log(`  paragraphs      : ${count(/<p class="md-p">/g)}`);
console.log(`  bullet lists    : ${count(/<ul class="md-ul">/g)}`);
console.log(`  ordered lists   : ${count(/<ol class="md-ol">/g)}`);
console.log(`  list items      : ${count(/<li>/g)}`);
console.log(`  bold spans      : ${count(/<strong>/g)}`);
console.log(`  escaped HTML    : ${count(/&lt;/g)} (must be 0 for a plain answer)`);
console.log(`  leftover "**"   : ${(html.match(/\*\*/g) ?? []).length} (must be 0)`);

console.log('\nfirst rendered blocks:');
html
  .replace(/></g, '>\n<')
  .split('\n')
  .slice(0, 12)
  .forEach((l) => console.log('  ' + l.slice(0, 120)));

const ok =
  count(/<h[3-6] /g) > 0 &&
  count(/<li>/g) > 0 &&
  (html.match(/\*\*/g) ?? []).length === 0;

console.log(ok ? '\n✅ output is structured and free of raw markdown' : '\n❌ formatting incomplete');
process.exit(ok ? 0 : 1);
