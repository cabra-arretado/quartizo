import { readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it/browser'
import { describe, expect, it } from 'vitest'
import { installWikilinks, makeWikilinkResolver } from '../src/wikilinks'

interface Fixture {
  notes: { path: string; title: string }[]
  resolve: { target: string; expected: string | null }[]
  parse: { markdown: string; links: { target: string; alias: string | null }[] }[]
}

// Shared with tests/backend/test_note_links.py, so both resolvers and parsers agree.
const fixture = JSON.parse(readFileSync(new URL('../../tests/fixtures/wikilinks.json', import.meta.url), 'utf8')) as Fixture

const unescape = (text: string) =>
  text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

describe('shared wikilink fixture', () => {
  const resolve = makeWikilinkResolver(fixture.notes)
  it.each(fixture.resolve)('resolves $target', ({ target, expected }) => {
    expect(resolve(target)?.path ?? null).toBe(expected)
  })

  it.each(fixture.parse)('parses $markdown', ({ markdown, links }) => {
    const md = new MarkdownIt({ html: false })
    installWikilinks(md)
    // Every target resolves to a note named after it, so each button shows the target and its label.
    const html = md.render(markdown, { resolveWikilink: (target: string) => ({ path: target, title: target }) })
    const found = [...html.matchAll(/<button type="button" class="qz-wikilink" data-note-path="([^"]*)">([^<]*)<\/button>/g)]
      .map(match => ({ target: unescape(match[1]), label: unescape(match[2]) }))
    expect(found).toEqual(links.map(({ target, alias }) => ({ target, label: alias?.trim() || target })))
  })
})

describe('wikilinks', () => {
  const guide = { path: 'Projects/Guide.md', title: 'Project guide' }
  const notes = [guide, { path: 'Archive/Guide.md', title: 'Old documentation' }]

  it('resolves a workspace path or unique name without choosing between ambiguous matches', () => {
    const resolve = makeWikilinkResolver(notes)
    expect(resolve(' PROJECTS/GUIDE ')).toEqual(guide)
    expect(resolve('/Projects/Guide.md')).toEqual(guide)
    expect(resolve('pRoJeCt GuIdE')).toEqual(guide)
    expect(resolve('Guide')).toBeNull()
    expect(resolve('../Projects/Guide')).toBeNull()
    expect(resolve('https://example.com/Guide.md')).toBeNull()
    expect(makeWikilinkResolver([guide])('guide')).toEqual(guide)
  })

  it('prefers a unique title and leaves duplicate titles unresolved', () => {
    const namedGuide = { path: 'Index.md', title: 'Guide' }
    expect(makeWikilinkResolver([...notes, namedGuide])('guide')).toEqual(namedGuide)
    const other = { path: 'Other.md', title: 'Guide' }
    expect(makeWikilinkResolver([guide, namedGuide, other])('guide')).toBeNull()
  })

  it('labels a path link with the note title but keeps a typed name as written', () => {
    const markdown = new MarkdownIt({ html: false })
    installWikilinks(markdown)
    const html = markdown.render('[[Projects/Guide]] [[project guide]]', { resolveWikilink: makeWikilinkResolver(notes) })
    expect(html).toContain('>Project guide</button>')
    expect(html).toContain('>project guide</button>')
    expect(html).not.toContain('>Projects/Guide</button>')
  })

  it('renders aliases as safe buttons and leaves code, escaped, or unresolved text alone', () => {
    const markdown = new MarkdownIt({ html: false })
    installWikilinks(markdown)
    const unsafe = { path: 'Some "file".md', title: 'Escaping fixture' }
    const html = markdown.render([
      '**[[Escaping fixture|<read>]]** [[Guide|unclear]] `[[Escaping fixture]]` \\[[Escaping fixture]]',
      '',
      '```',
      '[[Escaping fixture]]',
      '```',
    ].join('\n'), { resolveWikilink: makeWikilinkResolver([...notes, unsafe]) })
    expect(html).toContain('<strong><button type="button" class="qz-wikilink" data-note-path="Some &quot;file&quot;.md">&lt;read&gt;</button></strong>')
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).toContain('[[Guide|unclear]]')
    expect(html).toContain('<code>[[Escaping fixture]]</code>')
  })

  it('preserves ordinary Markdown links and finds wikilinks in nested paragraphs', () => {
    const markdown = new MarkdownIt({ html: false })
    installWikilinks(markdown)
    const html = markdown.render([
      '[See [[Project guide]]](https://example.com) [[Project guide]](https://example.org)',
      '',
      '- A list item',
      '',
      '    [[Project guide]]',
    ].join('\n'), { resolveWikilink: makeWikilinkResolver(notes) })
    expect(html).toContain('<a href="https://example.com">See [[Project guide]]</a>')
    expect(html).toContain('<a href="https://example.org">[Project guide]</a>')
    expect(html.match(/<button/g)).toHaveLength(1)
  })

  it('keeps the 256-unit limit on the target and on the alias', () => {
    const markdown = new MarkdownIt({ html: false })
    installWikilinks(markdown)
    const env = { resolveWikilink: (target: string) => ({ path: target, title: target }) }
    const long = 'x'.repeat(256)
    expect(markdown.render(`[[${long}|${long}]]`, env)).toContain(`>${long}</button>`)
    expect(markdown.render(`[[${long}x]] [[a|${long}x]]`, env)).not.toContain('<button')
    // An astral character counts as two units.
    expect(markdown.render(`[[${'😀'.repeat(128)}]] [[${'😀'.repeat(129)}]]`, env).match(/<button/g)).toHaveLength(1)
  })
})
