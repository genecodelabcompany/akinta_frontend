/**
 * Minimal, dependency-free Markdown renderer for AI output.
 *
 * Why not a library? The AI tools must not add a runtime dependency just to
 * format text, and AI output is treated as UNTRUSTED: every input is HTML-escaped
 * *before* any markup is produced, so a model response containing `<script>` or
 * `<img onerror=…>` can never execute.
 *
 * Supported: headings (#..######), bold, italic, inline code, fenced code blocks,
 * bullet lists (nested), ordered lists, blockquotes, horizontal rules, links
 * (http/https/mailto only) and paragraphs.
 */

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Inline formatting. Input must already be escaped. */
function inline(text: string): string {
  let out = text

  // Inline code first so its contents are not reformatted.
  const codeSlots: string[] = []
  out = out.replace(/`([^`]+)`/g, (_m, code: string) => {
    codeSlots.push(code)
    return `\u0000CODE${codeSlots.length - 1}\u0000`
  })

  // Links — only safe schemes become anchors, everything else stays literal text.
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g,
    (_m, label: string, href: string) =>
      `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`,
  )

  // Bold before italic so ** is not consumed as two single markers.
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  out = out.replace(/(^|[\s([{])\*([^*\n]+)\*(?=[\s.,;:!?)\]}*]|$)/g, '$1<em>$2</em>')
  out = out.replace(/(^|[\s([{])_([^_\n]+)_(?=[\s.,;:!?)\]}*]|$)/g, '$1<em>$2</em>')

  // Restore inline code (content was captured before escaping side effects).
  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_m, i: string) => `<code>${codeSlots[Number(i)]}</code>`)

  return out
}

const BULLET = /^(\s*)[-*•]\s+(.*)$/
const ORDERED = /^(\s*)(\d+)[.)]\s+(.*)$/
const HEADING = /^(#{1,6})\s+(.*)$/
const RULE = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/
/**
 * Blockquote marker.
 *
 * Lines are escaped before parsing (the safest order for untrusted model output),
 * so a literal `>` has already become `&gt;` by the time we look at it — both
 * forms must match.
 */
const QUOTE = /^\s*(?:&gt;|>)\s?(.*)$/
const FENCE = /^\s*```(.*)$/

/**
 * Render markdown to an HTML string.
 *
 * `variant` tunes block styling: 'prose' (documents/panels) or 'chat' (compact bubbles).
 */
export function renderMarkdown(
  markdown: string | null | undefined,
  variant: 'prose' | 'chat' = 'prose',
): string {
  if (!markdown) return ''

  const lines = escapeHtml(String(markdown).replace(/\r\n?/g, '\n')).split('\n')
  const html: string[] = []
  let i = 0

  /** Open list containers, tracked by their indent width. */
  const listStack: { tag: 'ul' | 'ol'; indent: number }[] = []

  const closeLists = () => {
    while (listStack.length) html.push(`</${listStack.pop()!.tag}>`)
  }

  while (i < lines.length) {
    const line = lines[i]

    // ── Fenced code block ────────────────────────────────────────────────
    const fence = line.match(FENCE)
    if (fence) {
      closeLists()
      const lang = fence[1].trim()
      const body: string[] = []
      i += 1
      while (i < lines.length && !FENCE.test(lines[i])) {
        body.push(lines[i])
        i += 1
      }
      i += 1 // consume the closing fence
      html.push(
        `<pre class="md-pre"><code${lang ? ` class="language-${lang}"` : ''}>${body.join('\n')}</code></pre>`,
      )
      continue
    }

    // ── Blank line ───────────────────────────────────────────────────────
    if (!line.trim()) {
      closeLists()
      i += 1
      continue
    }

    // ── Horizontal rule ──────────────────────────────────────────────────
    if (RULE.test(line)) {
      closeLists()
      html.push('<hr class="md-hr" />')
      i += 1
      continue
    }

    // ── Heading ──────────────────────────────────────────────────────────
    const heading = line.match(HEADING)
    if (heading) {
      closeLists()
      // Shift down two levels so an AI "## Heading" fits the page hierarchy.
      const level = Math.min(heading[1].length + 2, 6)
      html.push(`<h${level} class="md-h md-h${level}">${inline(heading[2].trim())}</h${level}>`)
      i += 1
      continue
    }

    // ── Blockquote ───────────────────────────────────────────────────────
    if (QUOTE.test(line)) {
      closeLists()
      const quote: string[] = []
      while (i < lines.length && QUOTE.test(lines[i])) {
        quote.push(lines[i].match(QUOTE)![1])
        i += 1
      }
      html.push(`<blockquote class="md-quote">${inline(quote.join('<br />'))}</blockquote>`)
      continue
    }

    // ── Bullet list ──────────────────────────────────────────────────────
    const bullet = line.match(BULLET)
    if (bullet) {
      const indent = bullet[1].length
      while (listStack.length && indent < listStack[listStack.length - 1].indent) {
        html.push(`</${listStack.pop()!.tag}>`)
      }
      if (!listStack.length || indent > listStack[listStack.length - 1].indent) {
        listStack.push({ tag: 'ul', indent })
        html.push('<ul class="md-ul">')
      }
      html.push(`<li>${inline(bullet[2].trim())}</li>`)
      i += 1
      continue
    }

    // ── Ordered list ─────────────────────────────────────────────────────
    const ordered = line.match(ORDERED)
    if (ordered) {
      const indent = ordered[1].length
      while (listStack.length && indent < listStack[listStack.length - 1].indent) {
        html.push(`</${listStack.pop()!.tag}>`)
      }
      if (!listStack.length || indent > listStack[listStack.length - 1].indent) {
        listStack.push({ tag: 'ol', indent })
        html.push('<ol class="md-ol">')
      }
      html.push(`<li>${inline(ordered[3].trim())}</li>`)
      i += 1
      continue
    }

    // ── Paragraph (consecutive non-blank lines) ──────────────────────────
    closeLists()
    const paragraph: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !BULLET.test(lines[i]) &&
      !ORDERED.test(lines[i]) &&
      !HEADING.test(lines[i]) &&
      !RULE.test(lines[i]) &&
      !QUOTE.test(lines[i]) &&
      !FENCE.test(lines[i])
    ) {
      paragraph.push(lines[i].trim())
      i += 1
    }
    html.push(`<p class="md-p">${inline(paragraph.join('<br />'))}</p>`)
  }

  closeLists()
  return `<div class="md md-${variant}">${html.join('')}</div>`
}

export default renderMarkdown
