/**
 * Sanity-checks the AI markdown renderer: structure + XSS safety.
 * Run: node scripts/markdown-check.mjs   (after bundling src/utils/markdown.ts)
 */
import { renderMarkdown } from './markdown.bundle.mjs';

const sample = `The e-commerce market for "wigs" in West and East Africa is experiencing significant growth.
It is driven by fashion trends, disposable income and online shopping convenience.

## E-commerce Market Trends for Wigs

**Rising Demand:**

*   **Cultural Significance & Fashion:** Wigs are deeply embedded in beauty culture.
*   **Growing Middle Class:** More disposable income for beauty products.

**Opportunities for Sellers:**

1. Niche specialization (human hair vs synthetic)
2. Social media & influencer marketing

- Logistics & delivery
  - Partner with reliable couriers
  - Offer pick-up points

> Cash-on-delivery is still prevalent but carries risk.

### Risks
- Logistics challenges
- Payment fraud

\`\`\`json
{ "price": 180, "currency": "GHS" }
\`\`\`

Use \`60% margin\` as a floor and see [pricing docs](https://kinta.africa/pricing).`;

const html = renderMarkdown(sample);

const checks = [
  ['headings rendered', /<h4 class="md-h md-h4">/.test(html)],
  ['bold rendered', html.includes('<strong>Cultural Significance &amp; Fashion:</strong>')],
  ['unordered list rendered', html.includes('<ul class="md-ul">') && html.includes('<li>')],
  ['ordered list rendered', html.includes('<ol class="md-ol">')],
  ['nested list rendered', (html.match(/<ul class="md-ul">/g) ?? []).length >= 2],
  ['blockquote rendered', html.includes('<blockquote class="md-quote">')],
  ['code fence rendered', html.includes('<pre class="md-pre">')],
  ['inline code rendered', html.includes('<code>60% margin</code>')],
  ['safe link rendered', html.includes('href="https://kinta.africa/pricing"')],
  ['multi-line paragraph uses <br />', html.includes('significant growth.<br />')],
  ['no leftover markdown markers', !/\*\*|^##/m.test(html)],
];

// XSS: no executable tag, attribute or URL may survive.
const evil = renderMarkdown(
  `<script>alert(1)</script> <img src=x onerror="alert(2)"> [click](javascript:alert(3)) **<b>x</b>**`,
);
checks.push(['script tag escaped', !/<script/i.test(evil) && evil.includes('&lt;script&gt;')]);
checks.push(['no real <img> tag', !/<img/i.test(evil)]);
checks.push(['no executable onerror attribute', !/<[^>]*onerror=/i.test(evil)]);
checks.push(['no javascript: href', !/<a [^>]*href="javascript:/i.test(evil)]);
checks.push(['inline html inside bold escaped', evil.includes('&lt;b&gt;x&lt;/b&gt;')]);
checks.push(['only safe tags emitted', !/<(?!\/?(div|p|h[1-6]|ul|ol|li|strong|em|code|pre|blockquote|hr|a|br)\b)[a-z]/i.test(html + evil)]);

let failed = 0;
for (const [label, ok] of checks) {
  console.log(`${ok ? '✅' : '❌'} ${label}`);
  if (!ok) failed += 1;
}

console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
if (failed) {
  console.log('\n--- rendered sample (first 700 chars) ---\n' + html.slice(0, 700));
  console.log('\n--- rendered XSS sample ---\n' + evil);
  process.exit(1);
}
