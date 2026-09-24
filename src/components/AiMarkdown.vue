<script setup lang="ts">
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown'

/**
 * Renders AI output as formatted content (headings, lists, bold, code) instead of
 * a raw markdown blob.
 *
 * Safety: `renderMarkdown()` escapes all HTML *before* generating markup and only
 * ever emits a fixed allow-list of tags (div/p/h/ul/ol/li/strong/em/code/pre/
 * blockquote/hr/a/br), so the `v-html` below cannot execute model-generated script.
 */
const props = withDefaults(
  defineProps<{ text?: string | null; variant?: 'prose' | 'chat' }>(),
  { text: '', variant: 'prose' },
)

const html = computed(() => renderMarkdown(props.text, props.variant))
const hasContent = computed(() => !!props.text && props.text.trim().length > 0)
</script>

<template>
  <div v-if="hasContent" class="ai-md" v-html="html" />
  <span v-else class="muted"><slot /></span>
</template>

<style scoped>
/* v-html content is not touched by scoped styles, so target it via :deep(). */
.ai-md {
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--ink-2);
  word-break: break-word;
}

.ai-md :deep(.md-p) {
  margin: 0 0 10px;
}
.ai-md :deep(.md-p:last-child) {
  margin-bottom: 0;
}

/* Headings — kept compact so AI section titles do not dominate the panel */
.ai-md :deep(.md-h) {
  font-family: var(--font-head);
  color: var(--ink);
  font-weight: 800;
  line-height: 1.3;
  margin: 18px 0 8px;
}
.ai-md :deep(.md-h:first-child) {
  margin-top: 0;
}
.ai-md :deep(.md-h3) { font-size: 16px; }
.ai-md :deep(.md-h4) { font-size: 14.5px; }
.ai-md :deep(.md-h5),
.ai-md :deep(.md-h6) {
  font-size: 13.5px;
  text-transform: none;
  letter-spacing: 0;
}

.ai-md :deep(.md-ul),
.ai-md :deep(.md-ol) {
  margin: 0 0 10px;
  padding-left: 20px;
}
.ai-md :deep(.md-ul) {
  list-style: disc;
}
.ai-md :deep(.md-ol) {
  list-style: decimal;
}
.ai-md :deep(li) {
  margin-bottom: 5px;
}
.ai-md :deep(li::marker) {
  color: var(--accent);
  font-weight: 700;
}
/* Nested lists sit tighter */
.ai-md :deep(li > ul),
.ai-md :deep(li > ol) {
  margin: 5px 0 0;
}
.ai-md :deep(li > ul) {
  list-style: circle;
}

.ai-md :deep(strong) {
  color: var(--ink);
  font-weight: 700;
}
.ai-md :deep(em) {
  font-style: italic;
}

.ai-md :deep(code) {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 12.5px;
  background: var(--surface-3);
  color: var(--ink);
  padding: 1px 5px;
  border-radius: 5px;
}
.ai-md :deep(.md-pre) {
  margin: 0 0 10px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  overflow-x: auto;
}
.ai-md :deep(.md-pre code) {
  background: none;
  padding: 0;
  font-size: 12px;
  line-height: 1.55;
  white-space: pre;
}

.ai-md :deep(.md-quote) {
  margin: 0 0 10px;
  padding: 8px 14px;
  border-left: 3px solid var(--accent);
  background: var(--surface);
  border-radius: 0 8px 8px 0;
  color: var(--muted);
  font-style: italic;
}

.ai-md :deep(.md-hr) {
  border: none;
  border-top: 1px solid var(--border);
  margin: 14px 0;
}

.ai-md :deep(a) {
  color: var(--accent);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 2px;
}

/* Chat bubbles: tighter spacing */
.ai-md.md-chat :deep(.md-p) {
  margin-bottom: 6px;
}
.ai-md.md-chat :deep(.md-h) {
  margin: 10px 0 6px;
  font-size: 14px;
}
.ai-md.md-chat :deep(.md-ul),
.ai-md.md-chat :deep(.md-ol) {
  margin-bottom: 6px;
}
</style>
