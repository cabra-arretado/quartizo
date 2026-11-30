import type { MarkdownIt } from 'markdown-it/browser'

// Native Kiro Notes' tag rules (kirocrew 0.14.0rc3, md_notebook/notes.py `TAG_RE`, `_tag_end`,
// `mask_code`, `extract_tags`), also ported in backend/mdsource.py `_tags`. A tag follows the start
// of a line, whitespace or `(`; starts at a letter or digit in any script; continues through letters,
// digits, combining marks, `_`, `/` and `-`; and is NFC-normalized.
// Python's `\s` (str.isspace), not JS `\s`: U+FEFF does not count, U+001C-U+001F and U+0085 do.
const BEFORE = /[\t\n\v\f\r\x1c-\x1f \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000(]/u
const TAG = /^#([\p{L}\p{N}][\p{L}\p{N}\p{M}_/-]*)/u
const TAGS = /(?:^|[\t\n\v\f\r\x1c-\x1f \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000(])#([\p{L}\p{N}][\p{L}\p{N}\p{M}_/-]*)/gu
const FENCED = /```[\s\S]*?(?:```|$)/g
const INLINE_CODE = /`[^`\n]*`/g
/** The index drops longer tags (backend/mdsource.py `MAX_TAG_CHARS`); the preview leaves them as text. */
export const MAX_TAG_CHARS = 128

const blank = (code: string) => code.replace(/[^\n]/g, ' ')
const codePoints = (text: string) => [...text].length

/**
 * Kiro Notes' `extract_tags` over a note body (frontmatter already removed): code blanked with its
 * two simple patterns, then unique tags in first-seen order. Unlike the preview rule, this sees
 * Markdown syntax as plain text, exactly as Kiro Notes and the index do.
 */
export function extractTags(body: string): string[] {
  const text = body.replace(FENCED, blank).replace(INLINE_CODE, blank).normalize('NFC')
  const seen = new Set<string>()
  // `^` without the m flag: Python's ^ (re.MULTILINE) only follows \n, which BEFORE already covers.
  for (const line of text.split('\n')) {
    for (const match of line.matchAll(TAGS)) seen.add(match[1])
  }
  return [...seen]
}

/**
 * Render `#tag` as a chip: `<button type="button" class="qz-tag" data-tag="...">#tag</button>`, or a
 * `<span>` with the same class and data inside a link, where a button would be nested interactive
 * content. markdown-it already keeps code spans, fences and indented code away from inline rules.
 */
export function installTags(markdown: MarkdownIt): void {
  markdown.inline.ruler.push('tag', (state, silent) => {
    const { pos, src } = state
    if (src.charCodeAt(pos) !== 0x23 /* # */) return false
    // Inline rules see one block's inline content, so the start of it counts as a line start.
    if (pos > 0 && !BEFORE.test(src[pos - 1])) return false
    const match = TAG.exec(src.slice(pos, state.posMax))
    if (!match) return false
    const tag = match[1].normalize('NFC')
    if (codePoints(tag) > MAX_TAG_CHARS) return false
    if (!silent) {
      const token = state.push('tag', '', 0)
      token.content = match[0]
      token.meta = { tag, inLink: state.linkLevel > 0 }
    }
    state.pos += match[0].length
    return true
  })
  markdown.renderer.rules.tag = (tokens, index) => {
    const token = tokens[index]
    const meta = token.meta as { tag: string; inLink: boolean }
    const label = markdown.utils.escapeHtml(token.content)
    const tag = markdown.utils.escapeHtml(meta.tag)
    return meta.inLink
      ? `<span class="qz-tag" data-tag="${tag}">${label}</span>`
      : `<button type="button" class="qz-tag" data-tag="${tag}">${label}</button>`
  }
}
