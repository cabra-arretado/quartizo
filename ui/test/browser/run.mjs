import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const here = path.dirname(fileURLToPath(import.meta.url))
const ui = path.resolve(here, '../..')
const root = path.dirname(ui)
const artifacts = mkdtempSync(path.join(tmpdir(), 'quartizo-ui-regression-'))
const bundle = path.join(artifacts, 'app.js')
const python = process.env.PYTHON || (existsSync(path.join(root, '.venv/bin/python')) ? path.join(root, '.venv/bin/python') : 'python3')
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const executablePath = process.env.QUARTIZO_BROWSER_EXECUTABLE || (process.platform === 'darwin' && existsSync(chrome) ? chrome : undefined)
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

async function eventually(check, message) {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (await check()) return
    await delay(100)
  }
  throw new Error(message)
}
const textbox = (page, name) => page.getByRole('textbox', { name, exact: typeof name === 'string' })
const button = (page, name) => page.getByRole('button', { name, exact: true })
const tab = (page, name) => page.getByRole('tab', { name, exact: true })
const select = (page, name) => page.getByRole('combobox', { name, exact: true })
const settingsSection = (page, name) => button(page.getByRole('navigation', { name: 'Settings sections' }), name)
const noteView = (page, name) => page.getByRole('radio', { name, exact: true })

async function startFixture(hostVersion = '0.13.1', flags = []) {
  const process = spawn(python, [path.join(here, 'bridge.py'), '--bundle', bundle, '--host-version', hostVersion, ...flags], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
  })
  let stderr = ''
  process.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-15000) })
  const line = await new Promise((resolve, reject) => {
    readline.createInterface({ input: process.stdout }).once('line', resolve)
    process.once('error', reject)
    process.once('exit', code => reject(new Error(`Fixture exited ${code}: ${stderr}`)))
  })
  return {
    ...JSON.parse(line),
    async stop() {
      if (process.exitCode !== null) return
      const ended = once(process, 'exit')
      process.kill('SIGTERM')
      const timeout = setTimeout(() => process.kill('SIGKILL'), 3000)
      await ended
      clearTimeout(timeout)
    },
  }
}

/** A card's Move to buttons live in its ⋯ menu; a ticket without a column keeps a column picker on the card. */
const moveButtons = (page, name) => page.getByRole('button', { name: new RegExp(`^Move ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} to (?!column$)`), includeHidden: true })

async function ready(page, name = 'First') {
  const controls = select(page, `Move ${name} to column`).or(moveButtons(page, name))
  await eventually(async () => await controls.count() > 0 && await controls.first().isEnabled().catch(() => false),
    `Ticket ${name} did not become editable`)
}

/** Opens a card's ⋯ menu and moves it to the column with this label. */
async function moveTicket(page, name, column) {
  await page.locator(`summary[aria-label="Actions for ${name}"]`).click()
  await button(page, `Move ${name} to ${column}`).click()
}

/** The board refreshes by itself; before, the tests pressed Refresh, which now shows only after a failed load. */
async function refreshBoard(page) {
  const refresh = button(page, 'Refresh')
  if (await refresh.count()) await refresh.click()
}

/** Note actions other than Rendered/Raw and Done are in the note's ⋯ menu. */
async function noteAction(page, name) {
  await button(page, 'More note actions').click()
  await button(page, name).click()
}

/** The TODO filters sit behind the Filter button, whose name carries the count of active filters. */
async function openTodoFilters(page) {
  const toggle = page.getByRole('button', { name: /^Filter(, \d+ active)?$/ })
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click()
}

/** Board actions other than New ticket are in the board's ⋯ menu. */
async function boardAction(page, name) {
  await button(page, 'More board actions').click()
  await button(page, name).click()
}

async function draftAndRequestRegression(page, fixture) {
  await page.goto(fixture.origin)
  await tab(page, 'Tasks').click()
  await ready(page)
  await button(page, 'New ticket').click()
  await textbox(page, /^Note path in /).fill('draft.md')
  await textbox(page, 'Title').fill('Draft title')
  await textbox(page, /^Description/).fill('Important unsaved description')
  await tab(page, 'TODOs').click()
  await tab(page, 'Tasks').click()
  assert.equal(await textbox(page, 'Title').inputValue(), 'Draft title')
  assert.equal(await textbox(page, /^Description/).inputValue(), 'Important unsaved description')
  await boardAction(page, 'Use existing note')
  await textbox(page, /^Note path in /).fill('ordinary.md')
  await button(page, 'New ticket').click()
  assert.equal(await textbox(page, 'Title').inputValue(), 'Draft title')
  await select(page, 'Workspace').selectOption({ label: 'Other vault' })
  await button(page, 'New ticket').click()
  await textbox(page, 'Title').fill('Other workspace draft')
  await select(page, 'Workspace').selectOption({ label: 'Browser vault' })
  assert.equal(await textbox(page, 'Title').inputValue(), 'Draft title')

  let release
  let intercepted
  const paused = new Promise(resolve => { release = resolve })
  const entered = new Promise(resolve => { intercepted = resolve })
  await page.route('**/tickets', async route => { intercepted(); await paused; await route.continue() })
  await ready(page)
  const response = page.waitForResponse(value => value.url().endsWith('/tickets'))
  await button(page, 'Create ticket').click()
  await entered
  await tab(page, 'TODOs').click()
  release()
  await eventually(() => existsSync(path.join(fixture.vault, 'draft.md')), 'Request stopped after leaving Tasks')
  assert.equal((await response).status(), 201)
  await delay(150)
  await tab(page, 'Tasks').click()
  await ready(page, 'Draft title')
  assert.equal(await button(page, 'Create ticket').count(), 0, 'Successful hidden request left the old form open')
  await select(page, 'Workspace').selectOption({ label: 'Other vault' })
  assert.equal(await textbox(page, 'Title').inputValue(), 'Other workspace draft')
  await select(page, 'Workspace').selectOption({ label: 'Browser vault' })
  await page.unroute('**/tickets')
  console.log('PASS draft preservation across tabs, modes, workspaces and request completion')
}

async function selfDropRegression(page, fixture) {
  await ready(page)
  const icon = button(page, 'Open note: First').locator('svg')
  assert.ok(await icon.evaluate(node => {
    const box = node.getBoundingClientRect()
    return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('button') === node.closest('button')
  }), 'The actions menu covers the open-note icon')
  const openIcon = await icon.boundingBox()
  const menuIcon = await page.locator('summary[aria-label="Actions for First"] svg').boundingBox()
  assert.ok(Math.abs(openIcon.y + openIcon.height / 2 - menuIcon.y - menuIcon.height / 2) < 1, 'Card icons are misaligned')
  assert.ok(menuIcon.x - openIcon.x - openIcon.width >= 12, 'Card icons are too close together')
  const before = readFileSync(path.join(fixture.vault, 'second.md'))
  let moves = 0
  const countMove = request => { if (request.url().endsWith('/tickets/move')) moves++ }
  page.on('request', countMove)
  const card = page.locator('li').filter({ has: button(page, 'Open note: Second') })
  await card.dragTo(card, { sourcePosition: { x: 25, y: 15 }, targetPosition: { x: 110, y: 45 } })
  await delay(500)
  assert.equal(moves, 0, 'Self-drop sent a mutation')
  assert.deepEqual(readFileSync(path.join(fixture.vault, 'second.md')), before)
  assert.equal(await page.getByRole('region', { name: 'Ready', exact: true }).getByRole('button', { name: /Open note:/ }).first().getAttribute('aria-label'), 'Open note: First')
  page.off('request', countMove)
  console.log('PASS native mouse self-drop is a no-op')
}

async function cancelledPreviewRegression(page, fixture) {
  await page.goto(fixture.origin)
  await tab(page, 'Tasks').click()
  await ready(page)
  let release
  let intercepted
  const paused = new Promise(resolve => { release = resolve })
  const entered = new Promise(resolve => { intercepted = resolve })
  await page.route('**/source?*', async route => {
    intercepted()
    await paused
    await route.continue()
  }, { times: 1 })
  const form = page.getByRole('region', { name: 'Use existing note', exact: true })
  await boardAction(page, 'Use existing note')
  await textbox(page, /^Note path in /).fill('ordinary.md')
  const response = page.waitForResponse(value => new URL(value.url()).pathname.endsWith('/source'))
  await button(page, 'Preview note').click()
  await entered
  await button(page, 'Cancel').click()
  await boardAction(page, 'Use existing note')
  release()
  assert.equal((await response).status(), 200)
  await delay(150)
  assert.equal(await textbox(page, /^Note path in /).inputValue(), '')
  assert.equal(await form.locator('pre').count(), 0, 'Cancelled note preview reappeared')
  await textbox(page, /^Note path in /).fill('ordinary.md')
  await button(page, 'Preview note').click()
  await form.locator('pre').waitFor()
  await button(page, 'Cancel').click()
  console.log('PASS cancelling an in-flight note preview discards its response')
}

async function rebalance(page) {
  await button(page, 'Repair column…').click()
  await button(page, 'Repair column').click()
  await eventually(() => button(page, 'Repair column').count().then(count => count === 0), 'Repair did not finish')
}

async function exhaustionRegression(page, fixture) {
  const first = path.join(fixture.vault, 'first.md')
  const exhausted = 'f'.repeat(31) + 'e'
  writeFileSync(first, readFileSync(first, 'utf8').replace('status: ready', 'status: backlog').replace(/order: "[a-f0-9]{32}"/, `order: "${exhausted}"`))
  await refreshBoard(page)
  await eventually(async () => await button(page.getByRole('region', { name: 'Backlog', exact: true }), 'Open note: First').count() > 0, 'Exhaustion fixture did not refresh')
  await ready(page)
  await button(page, 'New ticket').click()
  await textbox(page, /^Note path in /).fill('exhaustion.md')
  await textbox(page, 'Title').fill('Recovered creation')
  await button(page, 'Create ticket').click()
  await page.getByRole('alert').filter({ hasText: 'rebalancing' }).waitFor()
  await button(page, 'Repair column…').waitFor()
  await rebalance(page)
  await button(page, 'Create ticket').click()
  await ready(page, 'Recovered creation')

  const created = path.join(fixture.vault, 'exhaustion.md')
  writeFileSync(created, readFileSync(created, 'utf8').replace(/order: "[a-f0-9]{32}"/, `order: "${exhausted}"`))
  await refreshBoard(page)
  await ready(page, 'Recovered creation')
  await boardAction(page, 'Use existing note')
  assert.equal(await textbox(page, /^Note path in /).inputValue(), 'ordinary.md', 'Promotion draft was not retained')
  await button(page, 'Preview note').click()
  await eventually(() => button(page, 'Add to board').isEnabled(), 'Promotion preview did not load')
  assert.equal(await page.locator('img').count(), 0)
  await button(page, 'Add to board').click()
  await page.getByRole('alert').filter({ hasText: 'rebalancing' }).waitFor()
  await rebalance(page)
  await button(page, 'Add to board').click()
  await ready(page, 'Ordinary')
  assert.match(readFileSync(path.join(fixture.vault, 'ordinary.md'), 'utf8'), /custom: "keep" # comment/)
  assert.equal(await page.evaluate(() => Boolean(window.hostileExecuted)), false)
  console.log('PASS create and promote recover from exhausted ranks without losing drafts')
}

async function migrationRegression(page, fixture) {
  await tab(page, 'Settings').click()
  await settingsSection(page, 'Workspaces').click()
  await page.getByRole('region', { name: 'Browser vault', exact: true }).locator('summary').filter({ hasText: /^Advanced$/ }).click()
  await button(page, 'Preview migration').click()
  await button(page, 'Back up and migrate').click()
  await page.getByText('1 ticket note(s) migrated. Migration verified.', { exact: true }).waitFor()
  const journalPath = path.join(fixture.data, readdirSync(fixture.data).find(name => /^migration-[a-f0-9]+\.json$/.test(name)))
  const journal = JSON.parse(readFileSync(journalPath, 'utf8'))
  // This is the exact durable state after all file steps, before the final
  // completion record. Simulate a process interruption at that boundary.
  journal.complete = false
  writeFileSync(journalPath, JSON.stringify(journal))
  const renamed = path.join(fixture.vault, 'renamed-converted.md')
  renameSync(path.join(fixture.vault, 'Quartizo tickets', 'd'.repeat(32) + '.md'), renamed)
  writeFileSync(renamed, readFileSync(renamed, 'utf8') + '\nMy external writing\n')
  await button(page, 'Preview migration').click()
  const dialog = page.getByRole('alertdialog', { name: 'Confirm old task migration' })
  assert.match(await dialog.innerText(), /renamed-converted.md/)
  await dialog.getByRole('checkbox').check()
  await button(page, 'Resume and verify migration').click()
  await page.getByText('1 ticket note(s) migrated. Migration verified.', { exact: true }).waitFor()
  assert.equal(JSON.parse(readFileSync(journalPath, 'utf8')).complete, true)
  assert.match(readFileSync(renamed, 'utf8'), /My external writing\n$/)
  console.log('PASS renamed and edited migration output exposes consent and resumes')
}

async function customColumnsRegression(page, fixture) {
  await settingsSection(page, 'Board').click()
  const folder = page.getByRole('region', { name: 'Browser vault', exact: true })
  const disclosure = name => folder.locator('summary').filter({ hasText: new RegExp(`^${name}$`) })
  await textbox(folder, 'Name for ready').fill('Up next')
  await select(folder, 'Color for ready').selectOption('custom')
  await textbox(folder, 'Color for ready hex').fill('#146b5a')
  await button(folder, 'Move column ready up').click()
  await textbox(folder, 'New column name').fill('On hold')
  assert.equal(await textbox(folder, 'New status value').inputValue(), 'on_hold')
  await button(folder, 'Add column').click()
  await button(folder, 'Save columns').click()
  await folder.getByText('Board columns saved.', { exact: true }).waitFor()
  await settingsSection(page, 'Workspaces').click()
  await disclosure('Agent instructions').click()
  const prompt = await textbox(folder, 'Agent prompt').inputValue()
  assert.ok(prompt.includes(fixture.vault))
  assert.match(prompt, /- ready \("Up next"\)[\s\S]*- on_hold \("On hold"\)/)
  assert.match(prompt, /status: "ready"/)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await button(folder, 'Copy agent prompt').click()
  await folder.getByText('Agent prompt copied.', { exact: true }).waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), prompt)
  // The agent is reached from the Chat tab and Ask in Chat; Settings keeps no Ask button.
  assert.equal(await page.getByRole('button', { name: /^Ask / }).count(), 0, 'Settings still offers an Ask button')

  await settingsSection(page, 'Agents').click()
  const agents = page.getByRole('region', { name: 'Agents', exact: true })
  await agents.getByText('Browser vault', { exact: true }).waitFor()
  await button(agents, 'Copy commands').click()
  await agents.getByText('Commands copied.', { exact: true }).waitFor()
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /--kiro-agent quartizo-notes/)

  await tab(page, 'Tasks').click()
  const board = page.getByRole('group', { name: 'Board of Browser vault' })
  const lane = name => board.getByRole('region', { name, exact: true })
  await lane('On hold').waitFor()
  assert.equal(await board.getByRole('region').first().getAttribute('aria-label'), 'Up next')
  assert.match(await lane('Up next').getAttribute('style'), /#146b5a/)
  await ready(page)
  await button(page, 'New ticket').click()
  assert.equal(await select(page, 'Initial status').inputValue(), 'ready')
  await select(page, 'Initial status').selectOption('on_hold')
  await textbox(page, /^Note path in /).fill('hold.md')
  await textbox(page, 'Title').fill('Held ticket')
  await textbox(page, /^Description/).fill('- [ ] Held task')
  await button(page, 'Create ticket').click()
  await button(lane('On hold'), 'Open note: Held ticket').waitFor()
  const file = path.join(fixture.vault, 'hold.md')
  const original = readFileSync(file, 'utf8')
  assert.match(original, /status: "on_hold"/)

  await tab(page, 'TODOs').click()
  await page.getByRole('heading', { name: 'Held ticket On hold', exact: true }).waitFor()
  await tab(page, 'Settings').click()
  await settingsSection(page, 'Board').click()
  await button(folder, 'Remove column on_hold').click()
  await button(folder, 'Save columns').click()
  await folder.getByText('Board columns saved.', { exact: true }).waitFor()
  assert.equal(readFileSync(file, 'utf8'), original)
  await tab(page, 'Tasks').click()
  await button(lane('Needs a column'), 'Open note: Held ticket').waitFor()
  await ready(page, 'Held ticket')
  await select(page, 'Move Held ticket to column').selectOption('ready')
  await button(lane('Up next'), 'Open note: Held ticket').waitFor()
  assert.match(readFileSync(file, 'utf8'), /status: "ready"/)

  await page.reload()
  await tab(page, 'Tasks').click()
  await lane('Up next').waitFor()
  assert.equal(await lane('On hold').count(), 0)
  await select(page, 'Workspace').selectOption({ label: 'Other vault' })
  await page.getByRole('group', { name: 'Board of Other vault' }).getByRole('region', { name: 'Ready', exact: true }).waitFor()

  // An unsaved Board draft survives switching to another folder and back.
  await tab(page, 'Settings').click()
  await settingsSection(page, 'Board').click()
  const other = page.getByRole('region', { name: 'Other vault', exact: true })
  await textbox(other, 'Name for ready').fill('Draft name')
  await select(page, 'Workspace').selectOption({ label: 'Browser vault' })
  await textbox(folder, 'Name for ready').waitFor()
  await select(page, 'Workspace').selectOption({ label: 'Other vault' })
  assert.equal(await textbox(other, 'Name for ready').inputValue(), 'Draft name', 'Switching folders dropped the Board draft')
  await textbox(other, 'Name for ready').fill('Ready')
  console.log('PASS custom columns persist per folder, keep notes recoverable, and reach the clipboard')
}

async function notesRegression(page, fixture) {
  let automaticRescans = 0
  const countRescan = request => {
    if (request.method() === 'POST' && request.url().endsWith('/companion/refresh')) automaticRescans++
  }
  page.on('request', countRescan)
  try {
    await page.goto(fixture.origin)
    // KiroCrew mounts routed apps inside a height-constrained flex column.
    await page.addStyleTag({ content: '#root { display: flex; flex-direction: column; height: calc(100vh - 48px); overflow: auto; } svg { display: block; }' })
    await tab(page, 'Tasks').click()
    await select(page, 'Workspace').selectOption({ label: 'Browser vault' })
    await button(page, 'Open note: First').click()
    const editor = textbox(page, 'Note Markdown')
    const preview = page.getByLabel('Markdown preview')
    await preview.getByRole('heading', { name: 'First', exact: true }).waitFor()
    assert.equal(await preview.evaluate(element => getComputedStyle(element).fontSize), '16px')
    const readingWidth = await preview.evaluate(element => element.getBoundingClientRect().width)
    await noteAction(page, 'Full width')
    assert.ok(await preview.evaluate(element => element.getBoundingClientRect().width) > readingWidth)
    await noteView(page, 'Raw').click()
    await eventually(async () => (await editor.inputValue().catch(() => '')).includes('# First'), 'Task did not open its source note')
    const viewport = page.viewportSize()
    try {
      for (const size of [viewport, { width: 390, height: 1500 }]) {
        await page.setViewportSize(size)
        const remaining = await editor.evaluate(element =>
          document.getElementById('root').getBoundingClientRect().bottom - element.getBoundingClientRect().bottom)
        assert.ok(remaining >= 0 && remaining < 90, `Raw editor did not fill the pane at ${size.width}px (${remaining}px left)`)
      }
    } finally {
      await page.setViewportSize(viewport)
    }
    assert.equal(await select(page, 'Workspace').inputValue(), String(fixture.workspaceId))
    await tab(page, 'TODOs').click()
    await button(page, 'Open note: First TODO').click()
    assert.match(await editor.inputValue(), /- \[ \] First TODO/)

    await button(page, 'New note').click()
    await textbox(page, 'Note path').fill('Projects/notes-regression.md')
    await button(page, 'Create note').click()
    const notePath = path.join(fixture.vault, 'Projects', 'notes-regression.md')
    await eventually(() => existsSync(notePath), 'Nested note was not created')
    await page.locator('code[title="Projects/notes-regression.md"]').waitFor()
    const folder = page.locator('summary[title="Projects"]')
    await folder.waitFor()
    const rowCenters = await folder.evaluate(element => Array.from(element.children, child => {
      const { top, height } = child.getBoundingClientRect()
      return Math.round(top + height / 2)
    }))
    assert.equal(rowCenters.length, 3)
    assert.equal(new Set(rowCenters).size, 1, 'Folder arrow, icon, and name should share a row')
    await folder.press('Enter')
    assert.equal(await folder.evaluate(element => element.parentElement.open), false)
    await folder.press('Enter')
    assert.equal(await folder.evaluate(element => element.parentElement.open), true)
    let saved = '---\ntitle: Notes regression\n---\n# Notes regression\n\nEditable body.\n\n- [ ] Shared index check\n\n```js\nconst value = 1\n```\n\n<script>window.hostileExecuted = true</script>\n\n![pixel](https://example.com/pixel.png)\n'
    await editor.fill(saved)
    assert.notEqual(readFileSync(notePath, 'utf8'), saved, 'Raw note was saved before leaving the editor')
    await tab(page, 'Settings').click()
    await eventually(() => readFileSync(notePath, 'utf8') === saved, 'Clicking away from Raw did not save the note')
    await tab(page, 'Notes').click()
    assert.equal(await editor.inputValue(), saved)
    for (const choice of ['Replace draft', 'Keep draft']) {
      await editor.fill(saved + 'Pending edit')
      await noteAction(page, 'Reload from disk')
      await button(page, choice).waitFor()
      await delay(1000)
      assert.equal(readFileSync(notePath, 'utf8'), saved, 'Autosave ran during reload confirmation')
      await button(page, choice).click()
      if (choice === 'Replace draft') {
        await eventually(async () => await editor.inputValue() === saved && await editor.isEditable(), 'Reload did not restore disk text')
      } else {
        await eventually(() => readFileSync(notePath, 'utf8') === saved + 'Pending edit', 'Keeping the draft did not resume autosave')
        await editor.fill(saved)
        await eventually(() => readFileSync(notePath, 'utf8') === saved, 'Autosave did not resume')
      }
    }
    await noteView(page, 'Rendered').click()
    await page.getByRole('heading', { name: 'Notes regression', exact: true }).waitFor()
    assert.equal(await page.locator('img').count(), 0, 'Preview rendered a remote image')
    assert.equal(await page.evaluate(() => Boolean(window.hostileExecuted)), false)
    assert.equal(await preview.locator('.hljs-keyword').textContent(), 'const')

    const task = preview.getByRole('checkbox', { name: 'Shared index check', exact: true })
    let releaseWrite
    const holdFirstWrite = new Promise(resolve => { releaseWrite = resolve })
    const writes = []
    const captureWrite = async route => {
      if (route.request().method() === 'PUT') {
        writes.push(route.request().postDataJSON())
        if (writes.length === 1) await holdFirstWrite
      }
      await route.continue()
    }
    await page.route('**/source', captureWrite)
    try {
      await task.check()
      await eventually(() => writes.length === 1, 'Checkbox did not autosave on click')
      assert.equal(await task.evaluate(element => element === document.activeElement), true)
      await task.uncheck()
      assert.equal(writes.length, 1, 'The second write ran before the first response')
      await button(page, 'First').click()
      await preview.getByRole('heading', { name: 'First', exact: true }).waitFor()
      releaseWrite()
      await eventually(() => writes.length === 2, 'Queued checkbox update did not run after navigating away')
      assert.equal(writes[0].content, saved.replace('- [ ]', '- [x]'))
      assert.equal(writes[1].content, saved)
      assert.notEqual(writes[0].expectedHash, writes[1].expectedHash)
      await eventually(() => readFileSync(notePath, 'utf8') === saved, 'Unchecking did not persist')
    } finally {
      releaseWrite()
      await page.unroute('**/source', captureWrite)
    }
    if (!await folder.evaluate(element => element.parentElement.open)) await folder.click()
    await page.locator('button[title="Projects/notes-regression.md"]').click()
    await preview.getByRole('heading', { name: 'Notes regression', exact: true }).waitFor()

    const blockEditor = textbox(page, 'Block Markdown')
    // A single click reads; a double-click opens the block's Markdown.
    await preview.getByText('Editable body.', { exact: true }).click()
    assert.equal(await blockEditor.count(), 0)
    await preview.getByText('Editable body.', { exact: true }).dblclick()
    assert.equal(await blockEditor.inputValue(), 'Editable body.')
    await blockEditor.fill('Discard this block edit.')
    await button(preview, 'Cancel').click()
    await preview.getByText('Editable body.', { exact: true }).waitFor()
    assert.equal(readFileSync(notePath, 'utf8'), saved)
    const editBlock = button(preview, 'Edit block at line 6')
    // Cancel can leave a save or reload in flight; the note is briefly read-only and ignores Enter.
    await eventually(async () => {
      if (await blockEditor.isVisible()) return true
      if (await editBlock.isVisible()) await editBlock.press('Enter', { timeout: 1000 }).catch(() => {})
      return blockEditor.isVisible()
    }, 'Enter on the edit button did not open the block editor')
    await blockEditor.fill('Updated body.\n\nSecond paragraph.')
    await page.getByRole('searchbox', { name: 'Search notes' }).click()
    await preview.getByText('Second paragraph.', { exact: true }).waitFor()
    saved = saved.replace('Editable body.', 'Updated body.\n\nSecond paragraph.')
    await eventually(() => readFileSync(notePath, 'utf8') === saved, 'Block edit changed other lines or failed to save')

    // A pristine inline editor must not reuse its old source range after a refresh.
    await preview.getByText('Updated body.', { exact: true }).dblclick()
    await blockEditor.waitFor()
    await tab(page, 'Settings').click()
    saved = saved.replace('Second paragraph.', 'Refreshed by a Bot.')
    writeFileSync(notePath, saved)
    await tab(page, 'Notes').click()
    await preview.getByText('Refreshed by a Bot.', { exact: true }).waitFor()
    await blockEditor.waitFor({ state: 'hidden' })

    await tab(page, 'TODOs').click()
    await page.getByRole('checkbox', { name: 'Complete Shared index check', exact: true }).waitFor()
    await button(page, 'Open note: Shared index check').click()
    if (await noteView(page, 'Raw').getAttribute('aria-checked') !== 'true') await noteView(page, 'Raw').click()
    await editor.waitFor()
    const draft = saved + '\nMy unsaved changes\n'
    await editor.fill(draft)
    const onDisk = saved + '\nBot wrote first\n'
    writeFileSync(notePath, onDisk)
    const response = page.waitForResponse(value => new URL(value.url()).pathname.endsWith('/source') && value.request().method() === 'PUT')
    await page.getByRole('searchbox', { name: 'Search notes' }).click()
    assert.equal((await response).status(), 409)
    await page.getByRole('alert').filter({ hasText: 'The note changed on disk' }).waitFor()
    assert.equal(await editor.inputValue(), draft, 'Conflicting save discarded the draft')
    assert.equal(readFileSync(notePath, 'utf8'), onDisk, 'Conflicting save overwrote the Bot edit')

    writeFileSync(path.join(fixture.vault, 'Projects', 'from-bot.md'), '# Added by a Bot\n')
    await page.getByRole('searchbox', { name: 'Search notes' }).fill('from-bot')
    await page.getByRole('button', { name: /Added by a Bot/ }).waitFor()
    assert.equal(automaticRescans, 0, 'The views sent an automatic full scan request')
    console.log('PASS Notes autosaves edits, serializes checkbox updates, preserves conflicts, and lays out folder rows')
  } finally {
    page.off('request', countRescan)
  }
}

async function prerequisiteRegression(browser) {
  const fixture = await startFixture('0.12.0rc6')
  const page = await browser.newPage()
  try {
    await page.goto(fixture.origin)
    await tab(page, 'Tasks').click()
    await page.getByRole('button', { name: 'Open note: First', exact: true }).waitFor()
    assert.equal(await moveButtons(page, 'First').first().isDisabled(), true)
    await button(page, 'New ticket').click()
    await textbox(page, /^Note path in /).fill('blocked.md')
    await textbox(page, 'Title').fill('Must not write')
    assert.equal(await button(page, 'Create ticket').isDisabled(), true)
    await button(page, 'More board actions').click()
    assert.equal(await button(page, 'Use existing note').isDisabled(), false)
    await page.keyboard.press('Escape')
    await tab(page, 'TODOs').click()
    await page.getByRole('checkbox', { name: 'Complete First TODO', exact: true }).waitFor()
    assert.equal(await page.getByRole('checkbox', { name: 'Complete First TODO', exact: true }).isDisabled(), true)
    await button(page, 'Open note: First TODO').click()
    const preview = page.getByLabel('Markdown preview')
    const noteTask = preview.getByRole('checkbox', { name: 'First TODO', exact: true })
    await noteTask.waitFor()
    assert.equal(await noteTask.isDisabled(), true)
    assert.equal(await preview.getByRole('button', { name: /Edit block/ }).count(), 0)
    await tab(page, 'Settings').click()
    await settingsSection(page, 'Workspaces').click()
    await page.getByRole('region', { name: 'Browser vault', exact: true }).locator('summary').filter({ hasText: /^Advanced$/ }).click()
    await button(page, 'Preview migration').click()
    assert.equal(await button(page, 'Back up and migrate').isDisabled(), true)
    assert.equal(existsSync(path.join(fixture.vault, 'blocked.md')), false)
    console.log('PASS unfixed host remains browsable with all note writes disabled')
  } finally {
    await page.close()
    await fixture.stop()
  }
}

async function wikilinkRegression(page, fixture) {
  const sourcePath = path.join(fixture.vault, 'Projects', 'link-source.md')
  const targetPath = path.join(fixture.vault, 'Projects', 'link-target.md')
  const source = '# Link source\n\nSee [[Projects/link-target|Release checklist]].\n'
  writeFileSync(targetPath, '# Target note\n')
  writeFileSync(sourcePath, source)

  await page.goto(fixture.origin)
  await tab(page, 'Notes').click()
  await page.getByRole('searchbox', { name: 'Search notes' }).fill('link-source')
  await page.getByRole('button', { name: /Link source/ }).click()
  const editor = textbox(page, 'Note Markdown')
  // The earlier visit switched notes to Raw from the toolbar and Find; that must not change the saved default.
  assert.equal(await noteView(page, 'Rendered').getAttribute('aria-checked'), 'true', 'A toolbar view switch changed the default')
  await button(page, 'More note actions').click()
  assert.equal(await button(page, 'Full width').getAttribute('aria-pressed'), 'true')
  await page.keyboard.press('Escape')
  await noteView(page, 'Raw').click()
  const updated = source + '\nSaved on view change\n'
  await editor.fill(updated)
  await noteView(page, 'Rendered').click()
  await eventually(async () => await noteView(page, 'Rendered').getAttribute('aria-checked') === 'true', 'Rendered view did not stay selected')
  await button(page, 'Release checklist').click()
  await page.locator('code[title="Projects/link-target.md"]').waitFor()
  const backlinks = page.getByRole('region', { name: 'Backlinks' })
  await backlinks.getByRole('button', { name: /Link source/ }).click()
  await page.locator('code[title="Projects/link-source.md"]').waitFor()
  await noteView(page, 'Raw').click()
  assert.equal(await editor.inputValue(), updated)
  await eventually(() => readFileSync(sourcePath, 'utf8') === updated, 'Note did not save while navigating via wikilink')

  await noteView(page, 'Rendered').click()
  await button(page, 'Release checklist').click()
  await backlinks.getByRole('button', { name: /Link source/ }).waitFor()
  writeFileSync(sourcePath, '# Link source\n\nRemoved the reference outside Quartizo.\n')
  await backlinks.getByRole('button', { name: /Link source/ }).waitFor({ state: 'hidden' })
  console.log('PASS wikilinks and backlinks navigate to exact notes, preserve edits, and reflect external changes')
}

async function notesFeaturesRegression(page, fixture) {
  const vault = fixture.vault
  const sourcePath = path.join(vault, 'Ideas', 'suggest-source.md')
  const historyPath = path.join(vault, 'history-note.md')
  const movePath = path.join(vault, 'move-target.md')
  const linkerPath = path.join(vault, 'move-linker.md')
  const source = '# Suggest source\n\nBody\n'
  const firstVersion = '# History note\n\nFirst version\n'
  mkdirSync(path.join(vault, 'Ideas'), { recursive: true })
  writeFileSync(path.join(vault, 'Ideas', 'proposal.md'), '# Project proposal\n\n#roadmap ahead\n')
  writeFileSync(sourcePath, source)
  writeFileSync(historyPath, firstVersion)
  writeFileSync(movePath, '# Move target\n\nBody\n')
  writeFileSync(linkerPath, '# Move linker\n\nSee [[move-target]] here.\n')

  await page.goto(fixture.origin)
  await tab(page, 'Notes').click()
  const search = page.getByRole('searchbox', { name: 'Search notes' })
  const openNote = async (query, title) => {
    await search.fill(query)
    await page.getByRole('button', { name: title }).click()
  }
  await search.fill('proposal')
  await page.getByRole('button', { name: /Project proposal/ }).waitFor()
  await search.fill('move-linker')
  await page.getByRole('button', { name: /Move linker/ }).waitFor()

  // 5a/5b: `[[` and `#` suggestions in Raw, inserted with the browser's undo kept.
  await openNote('suggest-source', /Suggest source/)
  await noteView(page, 'Raw').click()
  const editor = textbox(page, 'Note Markdown')
  await eventually(async () => (await editor.inputValue().catch(() => '')) === source, 'Suggest source did not open')
  await editor.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.type('\n[[pro')
  const notesList = page.getByRole('listbox', { name: 'Notes to link' })
  await notesList.getByRole('option', { name: /Project proposal/ }).first().waitFor()
  assert.equal(await editor.getAttribute('aria-controls'), await notesList.getAttribute('id'))
  assert.ok(await editor.getAttribute('aria-activedescendant'))
  assert.equal(await editor.getAttribute('aria-autocomplete'), 'list')
  await page.keyboard.press('Enter')
  await notesList.waitFor({ state: 'hidden' })
  assert.equal(await editor.inputValue(), `${source}\n[[Project proposal]]`)
  await page.keyboard.press('ControlOrMeta+z')
  await eventually(async () => (await editor.inputValue()) === `${source}\n[[pro`, 'Undo did not restore the typed text')
  await editor.fill(`${source}\n[[Project proposal]]`)
  await page.keyboard.press('Control+End')
  await page.keyboard.type(' #road')
  const tagList = page.getByRole('listbox', { name: 'Tags' })
  await tagList.getByRole('option', { name: /#roadmap/ }).waitFor()
  await page.keyboard.press('Tab')
  await tagList.waitFor({ state: 'hidden' })
  const linked = `${source}\n[[Project proposal]] #roadmap`
  assert.equal(await editor.inputValue(), linked)
  // `/` at the start of a line offers the insert menu.
  await page.keyboard.type('\n/head')
  const insertList = page.getByRole('listbox', { name: 'Insert' })
  await insertList.getByRole('option', { name: 'Heading 1' }).waitFor()
  await page.keyboard.press('Escape')
  await insertList.waitFor({ state: 'hidden' })
  await editor.fill(linked)
  await noteView(page, 'Rendered').click()
  await eventually(() => readFileSync(sourcePath, 'utf8') === linked, 'Suggested link did not save')
  const preview = page.getByLabel('Markdown preview')
  await button(preview, 'Project proposal').waitFor()
  await button(preview, '#roadmap').click()
  assert.equal(await select(page, 'Filter by tag').inputValue(), 'roadmap')
  await page.getByRole('button', { name: 'Clear tag filter #roadmap' }).click()

  // 5d: Find and Replace all from Rendered switches to Raw and makes one draft change.
  await noteAction(page, 'Find in note')
  assert.equal(await noteView(page, 'Raw').getAttribute('aria-checked'), 'true')
  const finder = page.getByRole('search', { name: 'Find in note' })
  await textbox(finder, 'Find').fill('body')
  await finder.getByText('1 of 1', { exact: true }).waitFor()
  // The textarea hides its selection while the Find field has focus, so the match is drawn over it.
  const mark = page.locator('.qz-find-mark')
  await mark.waitFor()
  const [markBox, editorBox] = [await mark.boundingBox(), await editor.boundingBox()]
  assert.ok(markBox.width > 10 && markBox.y >= editorBox.y && markBox.y + markBox.height <= editorBox.y + editorBox.height, 'Find mark is not over the editor')
  // Opening History narrows the editor; the mark follows the text instead of staying where it was.
  await noteAction(page, 'History')
  const historyPanel = page.getByRole('complementary', { name: 'History' })
  await historyPanel.waitFor()
  await eventually(async () => {
    const [m, e] = [await mark.boundingBox(), await editor.boundingBox()]
    return m && e && m.x >= e.x && m.x + m.width <= e.x + e.width && m.y >= e.y && m.y + m.height <= e.y + e.height
  }, 'Find mark did not follow the editor when History opened')
  await button(historyPanel, 'Close history').click()
  await textbox(finder, 'Replace with').fill('Text')
  await button(finder, 'Replace all').click()
  assert.equal(await editor.inputValue(), linked.replace('Body', 'Text'))
  await button(finder, 'Close find').click()
  await button(page, 'Done').click()
  await eventually(() => readFileSync(sourcePath, 'utf8') === linked.replace('Body', 'Text'), 'Replace all did not save')

  // 1.6: restore an earlier version from History; the bytes on disk match it.
  await openNote('history-note', /History note/)
  await eventually(async () => (await editor.inputValue().catch(() => '')) === firstVersion, 'History note did not open')
  await editor.fill('# History note\n\nSecond version\n')
  await button(page, 'Done').click()
  await eventually(() => readFileSync(historyPath, 'utf8').includes('Second version'), 'History note did not save')
  await noteAction(page, 'History')
  const panel = page.getByRole('complementary', { name: 'History' })
  const versions = panel.getByRole('list', { name: 'Versions' }).getByRole('button')
  await eventually(async () => (await versions.count()) >= 2, 'History did not list two versions')
  await versions.last().click()
  await button(panel, 'Restore this version').click()
  await eventually(() => readFileSync(historyPath, 'utf8') === firstVersion, 'Restore did not write the earlier version')
  await eventually(async () => (await editor.inputValue()) === firstVersion, 'Editor did not show the restored version')
  await button(panel, 'Close history').click()

  // 6: rename with link updates, then open the new path.
  await openNote('move-target', /Move target/)
  await noteAction(page, 'Rename or move…')
  const dialog = page.getByRole('dialog', { name: 'Rename or move note' })
  await textbox(dialog, 'New path').fill('moved/renamed-target.md')
  const update = dialog.getByRole('checkbox', { name: 'Update 1 link in other notes' })
  await update.waitFor()
  assert.ok(await update.isChecked())
  await dialog.getByText('move-linker.md', { exact: true }).waitFor()
  await button(dialog, 'Move').click()
  await page.getByText('Moved. Updated links in 1 note.', { exact: true }).waitFor()
  await page.locator('code[title="moved/renamed-target.md"]').waitFor()
  assert.ok(!existsSync(movePath))
  assert.equal(readFileSync(path.join(vault, 'moved', 'renamed-target.md'), 'utf8'), '# Move target\n\nBody\n')
  assert.equal(readFileSync(linkerPath, 'utf8'), '# Move linker\n\nSee [[moved/renamed-target]] here.\n')
  // Delete asks first, then Undo puts the same bytes back.
  const renamedPath = path.join(vault, 'moved', 'renamed-target.md')
  await noteAction(page, 'Delete…')
  const confirm = page.getByRole('alertdialog', { name: 'Delete note' })
  await confirm.getByText('You can undo it right after.').waitFor()
  await button(confirm, 'Delete note').click()
  await eventually(() => !existsSync(renamedPath), 'Delete did not remove the note')
  const deletedNotice = page.locator('.qz-note-deleted')
  await deletedNotice.getByText('moved/renamed-target.md', { exact: true }).waitFor()
  await button(deletedNotice, 'Undo').click()
  await eventually(() => existsSync(renamedPath) && readFileSync(renamedPath, 'utf8') === '# Move target\n\nBody\n', 'Undo did not restore the note')
  await page.locator('code[title="moved/renamed-target.md"]').waitFor()
  await deletedNotice.waitFor({ state: 'hidden' })
  await noteView(page, 'Rendered').click()
  console.log('PASS Notes suggests links and tags, finds and replaces, restores a version, and renames with link updates')
}

async function noteAppearanceRegression(page, fixture) {
  const notePath = path.join(fixture.vault, 'appearance-example.md')
  const markdown = '# Appearance example\n\n### Section details\n\nBody text.\n'
  writeFileSync(notePath, markdown)
  await page.goto(fixture.origin)
  const showNote = async () => {
    await tab(page, 'Notes').click()
    await page.getByRole('searchbox', { name: 'Search notes' }).fill('appearance-example')
    await button(page, 'Appearance example').click()
  }
  const heading = page.getByLabel('Markdown preview').getByRole('heading', { name: 'Section details' })
  const headingStyle = () => heading.evaluate(element => {
    const style = getComputedStyle(element)
    return [style.color, style.borderInlineStartWidth, style.borderBlockEndWidth, style.borderBlockEndColor]
  })
  await showNote()
  const defaults = await headingStyle()
  assert.deepEqual(defaults.slice(1, 3), ['2px', '0px'])

  await tab(page, 'Settings').click()
  await settingsSection(page, 'Notes').click()
  const settings = page.getByRole('region', { name: 'Notes appearance' })
  await select(settings, 'Heading text color').selectOption('custom')
  await settings.getByLabel('Custom heading text color').fill('#124ca8')
  await select(settings, 'Heading lines').selectOption('all')
  await select(settings, 'Heading line color').selectOption('custom')
  await settings.getByLabel('Custom heading line color').fill('#a8235b')
  assert.equal(await settings.getByRole('group', { name: 'Light background preview' }).locator('h3').evaluate(element => getComputedStyle(element).borderBlockEndColor), 'rgb(168, 35, 91)')
  await tab(page, 'Notes').click()
  const customized = ['rgb(18, 76, 168)', '0px', '1px', 'rgb(168, 35, 91)']
  assert.deepEqual(await headingStyle(), customized)
  await page.reload()
  await showNote()
  assert.deepEqual(await headingStyle(), customized)

  await tab(page, 'Settings').click()
  await settingsSection(page, 'Notes').click()
  const viewport = page.viewportSize()
  try {
    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(await settings.evaluate(element => element.scrollWidth <= element.clientWidth), true)
    await select(settings, 'Heading lines').selectOption('none')
    assert.equal(await select(settings, 'Heading line color').isDisabled(), true)
    await tab(page, 'Notes').click()
    assert.deepEqual((await headingStyle()).slice(1, 3), ['0px', '0px'])
    await tab(page, 'Settings').click()
    await button(settings, 'Reset defaults').click()
  } finally {
    await page.setViewportSize(viewport)
  }
  await tab(page, 'Notes').click()
  assert.deepEqual(await headingStyle(), defaults)
  assert.equal(readFileSync(notePath, 'utf8'), markdown)
  console.log('PASS heading colors and lines apply in Settings and Notes, persist on reload, and reset independently of Markdown')
}

async function personalizationRegression(browser) {
  const fixture = await startFixture()
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const preferencesUrl = '**/api/preferences'
  const synced = async patch => {
    await eventually(async () => {
      const response = await page.request.get(`${fixture.origin}/apps/quartizo/api/preferences`)
      const { preferences } = await response.json()
      return Object.entries(patch).every(([key, value]) => JSON.stringify(preferences[key]) === JSON.stringify(value))
    }, 'Preferences did not reach the backend')
  }
  try {
    await page.addInitScript(() => {
      localStorage.setItem('quartizo-notes-view', 'raw')
      localStorage.setItem('quartizo-notes-full-width', 'true')
    })
    await page.goto(fixture.origin)
    await tab(page, 'Tasks').click()
    await ready(page)
    await synced({ noteView: 'raw', noteWidth: 'full' })

    await tab(page, 'Settings').click()
    // Chat is the default start tab; this scenario restores the last used tab in a second browser below.
    await settingsSection(page, 'Defaults').click()
    await select(page, 'Start on').selectOption('last')
    await synced({ startOn: 'last' })
    await settingsSection(page, 'Workspaces').click()
    await textbox(page, 'Folder path').fill(`${fixture.vault}-missing`)
    await page.getByRole('status').filter({ hasText: 'workspace path does not exist' }).waitFor()
    assert.equal(await button(page, 'Add Workspace').isDisabled(), true)
    await page.getByRole('region', { name: 'Browser vault', exact: true }).getByLabel('Folder emoji').fill('📌')
    assert.equal(await select(page, 'Workspace').count(), 0, 'Workspace selector should not crowd Settings')
    await tab(page, 'Tasks').click()
    assert.equal(await select(page, 'Workspace').locator('option:checked').textContent(), '📌 Browser vault')
    await tab(page, 'Settings').click()

    await settingsSection(page, 'Notes').click()
    assert.equal(await select(page, 'Note view').inputValue(), 'raw')
    assert.equal(await select(page, 'Reading width').inputValue(), 'full')
    await select(page, 'Reading width').selectOption('narrow')
    await select(page, 'Reading text size').selectOption('large')
    await select(page, 'Raw editor text size').selectOption('small')
    await select(page, 'Heading text color').selectOption('custom')
    await textbox(page, 'Heading text color hex').fill('#ffffff')
    await page.getByRole('status').filter({ hasText: 'Low contrast' }).waitFor()
    await page.getByRole('group', { name: 'Dark background preview' }).waitFor()
    await button(page, 'Reset heading text color').click()

    await tab(page, 'Tasks').click()
    await boardAction(page, 'View options')
    const view = page.getByRole('region', { name: 'Board view settings' })
    await select(view, 'Card density').selectOption('compact')
    await view.getByRole('checkbox', { name: 'Note path' }).uncheck()
    await view.getByRole('checkbox', { name: 'Hide empty columns' }).check()
    await select(view, 'Ready order').selectOption('title')
    const board = page.getByRole('group', { name: 'Board of Browser vault' })
    assert.equal(await board.getAttribute('data-density'), 'compact')
    assert.equal(await board.getByRole('region', { name: 'Backlog', exact: true }).count(), 0)
    assert.equal(await board.locator('.qz-ticket-content .qz-path').count(), 0)
    assert.equal(await board.locator('.qz-ticket-content .qz-folder-label').first().textContent(), '📌Browser vault')
    await button(page, 'Open note: First').click()
    const editor = textbox(page, 'Note Markdown')
    await editor.waitFor()
    assert.equal(await editor.evaluate(element => getComputedStyle(element).fontSize), '14px')
    await noteAction(page, 'Pin note')
    await page.getByRole('region', { name: 'Pinned' }).getByRole('button', { name: 'First' }).waitFor()
    await noteView(page, 'Rendered').click()
    const preview = page.getByLabel('Markdown preview')
    await preview.waitFor()
    assert.equal(await preview.evaluate(element => getComputedStyle(element).fontSize), '19px')
    assert.ok(await preview.evaluate(element => element.getBoundingClientRect().width <= 620))
    await page.keyboard.press('/')
    assert.equal(await page.getByRole('searchbox', { name: 'Search notes' }).evaluate(el => el === document.activeElement), true)
    await page.keyboard.press('Meta+n')
    await textbox(page, 'Note path').waitFor()
    await button(page, 'Cancel').click()
    await button(page, 'Back to board').click()
    await board.waitFor()

    await tab(page, 'TODOs').click()
    await openTodoFilters(page)
    await select(page, 'Search in').selectOption('workspace')
    await select(page, 'Show').selectOption('open')
    await page.getByRole('searchbox', { name: 'Search', exact: true }).fill('first')
    await page.locator('summary').filter({ hasText: /^Saved filters$/ }).click()
    await textbox(page, 'Filter name').fill('First in this folder')
    await button(page, 'Save current filter').click()
    await button(page, 'Open note: First TODO').click()
    await button(page, 'Back to TODOs').click()
    assert.equal(await page.getByRole('searchbox', { name: 'Search', exact: true }).inputValue(), 'first')
    // The toolbar's Rendered click above lasts for this visit only; the saved default stays Raw.
    await synced({ lastTab: 'todos', noteWidth: 'narrow', noteView: 'raw', todoScope: 'workspace', boardDensity: 'compact' })

    const second = await browser.newPage()
    try {
      await second.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw Error('Blocked by the browser') } }))
      await second.goto(fixture.origin)
      await second.getByRole('button', { name: 'Filter, 1 active' }).waitFor()
      assert.equal(await tab(second, 'TODOs').getAttribute('aria-selected'), 'true')
      await openTodoFilters(second)
      assert.equal(await select(second, 'Search in').inputValue(), 'workspace')
      await second.locator('summary').filter({ hasText: /^Saved filters$/ }).click()
      await select(second, 'Saved filter').selectOption('First in this folder')
      assert.equal(await second.getByRole('searchbox', { name: 'Search', exact: true }).inputValue(), 'first')
      await tab(second, 'Notes').click()
      await second.getByRole('region', { name: 'Pinned' }).getByRole('button', { name: 'First' }).waitFor()
      // Opens in the saved default (Raw), not the first visit's toolbar choice.
      await textbox(second, 'Note Markdown').waitFor()
      await second.route(preferencesUrl, route => route.abort())
      await second.reload()
      await second.getByRole('status').filter({ hasText: 'Quartizo can’t save preferences' }).waitFor()
    } finally {
      await second.close()
    }

    await page.route(preferencesUrl, route => route.abort())
    await tab(page, 'Settings').click()
    await settingsSection(page, 'Appearance').click()
    await page.getByRole('switch', { name: 'High contrast' }).check()
    await page.getByRole('status').filter({ hasText: 'Saved in this browser' }).waitFor()
    await page.reload()
    assert.equal(await tab(page, 'Settings').getAttribute('aria-selected'), 'true')
    await settingsSection(page, 'Appearance').click()
    assert.equal(await page.getByRole('switch', { name: 'High contrast' }).isChecked(), true)
    await page.unroute(preferencesUrl)
    await select(page, 'Motion').selectOption('reduced')
    await settingsSection(page, 'Defaults').click()
    await select(page, 'Start on').selectOption('notes')
    await synced({ highContrast: true, motion: 'reduced', startOn: 'notes' })
    await page.reload()
    await textbox(page, 'Note Markdown').waitFor()
    assert.equal(await tab(page, 'Notes').getAttribute('aria-selected'), 'true')
    console.log('PASS personalization migrates old values, persists across browsers, and recovers from unavailable storage')
  } finally {
    await page.close()
    await fixture.stop()
  }
}

async function onboardingRegression(browser) {
  const fixture = await startFixture('0.12.0', ['--empty'])
  const page = await browser.newPage()
  try {
    await page.goto(fixture.origin)
    assert.equal(await tab(page, 'Chat').getAttribute('aria-selected'), 'true')
    await page.getByRole('heading', { name: 'Connect a Workspace', exact: true }).waitFor()
    await button(page, 'Connect a Workspace').click()
    await page.getByRole('form', { name: 'Add a Workspace' }).waitFor()
    await tab(page, 'Tasks').click()
    await button(page, 'Connect a Workspace').click()
    const add = page.getByRole('form', { name: 'Add a Workspace' })
    await add.waitFor()
    assert.equal(await settingsSection(page, 'Workspaces').getAttribute('aria-current'), 'true')
    const checklist = page.getByRole('region', { name: 'Get started' })
    await checklist.waitFor()
    assert.equal(await checklist.getByRole('listitem').count(), 3)
    await textbox(add, 'Folder path').fill(fixture.vault)
    await add.getByRole('status').filter({ hasText: 'Ready to connect.' }).waitFor()
    await button(add, 'Add Workspace').click()
    await page.getByRole('region', { name: 'vault', exact: true }).waitFor()
    await page.getByText('Added vault.', { exact: true }).waitFor()
    assert.equal(await settingsSection(page, 'Workspaces').getAttribute('aria-current'), 'true', 'Adding a Workspace left Workspaces')
    await tab(page, 'Notes').click()
    await select(page, 'Workspace').locator('option:checked').filter({ hasText: /^vault$/ }).waitFor({ state: 'attached' })
    await button(page, 'New note').waitFor()
    console.log('PASS first-run Settings leads with the checked folder form and opens the connected workspace')
  } finally {
    await page.close()
    await fixture.stop()
  }
}


/** A stand-in for KiroCrew's chat API, answered from Node so it survives reloads and records every call. */
class ChatMock {
  constructor() {
    this.calls = []
    this.slots = new Map()
    this.failures = []
    this.runAfterSend = false
    /** The approval-mode picker's traffic, kept apart from `calls` so delivery sequences stay exact. */
    this.modeCalls = []
    this.yolo = false
    this.blockedModes = []
    this.modeFailure = null
    /** Promises that hold a slot read (after it took its snapshot) or a mode save (before it applies). */
    this.holdSlots = null
    this.holdMode = null
    /** The model picker's traffic and what `/api/models` answers (an HTTP status fails it). */
    this.modelCalls = []
    this.models = [
      { name: 'auto', description: 'Picks a model for each task', rateMultiplier: 1 },
      { name: 'swift-1', description: 'Quick answers', rateMultiplier: 0.25 },
      { name: 'deep-2', description: 'Careful work', rateMultiplier: 2 },
    ]
    this.modelFailure = null
  }
  async install(page) {
    await page.route(url => new URL(url).pathname.startsWith('/api/chat'), route => this.handle(route))
    await page.route(url => new URL(url).pathname === '/api/status', route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ yolo: this.yolo, disabled_approval_modes: this.blockedModes }),
    }))
    await page.route(url => new URL(url).pathname === '/api/models', route => typeof this.models === 'number'
      ? route.fulfill({ status: this.models, contentType: 'application/json', body: JSON.stringify({ code: 'mock_failure' }) })
      : route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(this.models) }))
  }
  /** `POST /api/chat/slots/{key}/model`: 409 while the Conversation runs, like the gateway. */
  model(route, key) {
    const json = (status, value) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) })
    const body = route.request().postDataJSON()
    this.modelCalls.push({ key, ...body })
    if (this.modelFailure) return json(this.modelFailure.status, this.modelFailure.body)
    const slot = this.slots.get(key)
    if (!slot) return json(404, { code: 'slot_not_found' })
    if (slot.running) return json(409, { error: 'a turn is in flight', code: 'turn_in_flight' })
    slot.model = body.model
    return json(200, { ok: true, model: body.model })
  }
  /** `GET /api/chat/slots` and `POST /api/chat/mode`, as the picker uses them. */
  async approval(route, url, method) {
    const json = (status, value) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) })
    if (url.pathname === '/api/chat/slots' && method === 'GET') {
      const rows = [...this.slots].map(([key, slot]) => ({
        key, trust: !!slot.trust, trust_reads: !!slot.trust_reads,
        model: slot.model ?? '', served_model: slot.served_model ?? '', model_withheld: slot.model_withheld ?? null,
      }))
      if (this.holdSlots) await this.holdSlots
      return json(200, rows)
    }
    const body = route.request().postDataJSON()
    this.modeCalls.push(body)
    if (this.holdMode) await this.holdMode
    if (this.modeFailure) return json(this.modeFailure.status, { code: this.modeFailure.code })
    const slot = this.slots.get(body.slot)
    if (!slot) return json(404, { code: 'slot_not_found' })
    slot.trust = body.mode === 'trust'
    slot.trust_reads = body.mode === 'trust_reads'
    return json(200, { ok: true, mode: body.mode })
  }
  /** Fail the next `times` requests of this kind with an HTTP status, or abort them when status is 0. */
  fail(kind, status, times = 1, body = '') { this.failures.push({ kind, status, times, body }) }
  clearFailures() { this.failures = [] }
  /**
   * Calls without the hidden `Quartizo turn: <id>` contexts that the Chat tab queues right before each
   * send once the backend opened a turn; `turnsBeforeSends` checks those on their own.
   */
  delivery(from = 0) { return this.calls.slice(from).filter(call => !isTurnContext(call)) }
  kinds(from = 0) { return this.delivery(from).map(call => call.kind) }
  contexts() { return this.of('context').filter(call => !isTurnContext(call)) }
  /** Each send's turn id: the turn context queued for the same Conversation just before it (polls may interleave). */
  turnsBeforeSends() {
    return this.calls.flatMap((call, index) => {
      if (call.kind !== 'send') return []
      let previous = index - 1
      while (previous >= 0 && this.calls[previous].kind === 'check') previous -= 1
      const before = this.calls[previous]
      return [isTurnContext(before) && before.key === call.body.slot ? before.body.content.slice('Quartizo turn: '.length) : null]
    })
  }
  of(kind) { return this.calls.filter(call => call.kind === kind) }
  slot(key) { return this.slots.get(key) }
  get keys() { return [...this.slots.keys()] }
  async handle(route) {
    const request = route.request()
    const url = new URL(request.url())
    const parts = url.pathname.split('/').filter(Boolean)
    const method = request.method()
    if (url.pathname === '/api/chat/mode' || (url.pathname === '/api/chat/slots' && method === 'GET')) return this.approval(route, url, method)
    if (parts[2] === 'slots' && parts[4] === 'model' && method === 'POST') return this.model(route, decodeURIComponent(parts[3]))
    const key = parts[3] ? decodeURIComponent(parts[3]) : undefined
    const kind = parts.length === 2 ? 'send' : parts[3] === undefined ? 'create' : parts[4] === 'context' ? 'context' : 'check'
    const body = method === 'POST' ? request.postDataJSON() : undefined
    this.calls.push({ kind, key: key ?? body?.slot, body, limit: url.searchParams.get('limit') })
    const failure = this.failures.find(item => item.kind === kind && item.times > 0)
    if (failure) {
      failure.times -= 1
      if (failure.status === 0) return route.abort()
      return route.fulfill({ status: failure.status, contentType: 'application/json', body: failure.body || JSON.stringify({ code: 'mock_failure' }) })
    }
    const json = (status, value) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) })
    if (kind === 'create') {
      this.slots.set(body.name, { messages: [], running: this.runAfterSend, stopping: false, pending_approval: false })
      return json(200, { key: body.name })
    }
    const slot = this.slots.get(key)
    if (kind === 'check') {
      if (!slot) return json(404, { code: 'slot_not_found' })
      const limit = Number(url.searchParams.get('limit') ?? 50)
      return json(200, {
        key, messages: slot.messages.slice(-limit), has_more: slot.messages.length > limit,
        running: slot.running, stopping: slot.stopping, pending_approval: slot.pending_approval,
      })
    }
    if (kind === 'context') {
      if (!slot) return json(404, { code: 'slot_not_found' })
      return json(200, { ok: true, queued: 1 })
    }
    // Like the real endpoint, a send to a missing slot recreates it.
    const target = this.slots.get(body.slot) ?? { messages: [], running: false, stopping: false, pending_approval: false }
    this.slots.set(body.slot, target)
    target.messages.push({ role: 'user', content: body.message })
    if (this.runAfterSend) target.running = true
    return json(200, { ok: true })
  }
}

function isTurnContext(call) {
  return call?.kind === 'context' && typeof call.body?.content === 'string' && call.body.content.startsWith('Quartizo turn:')
}

/** Every send was preceded by a turn context naming a turn the real backend opened. */
async function assertTurnsBeforeSends(page, fixture, mock) {
  const turns = mock.turnsBeforeSends()
  assert.ok(turns.length > 0, 'No message was sent')
  const { workspaces } = await (await page.request.get(`${fixture.origin}/apps/quartizo/api/workspaces`)).json()
  for (const [index, turnId] of turns.entries()) {
    assert.match(turnId ?? '', /^[0-9a-f]{32}$/, `Send ${index + 1} had no turn context before it`)
    let known = false
    for (const workspace of workspaces) {
      const response = await page.request.get(`${fixture.origin}/apps/quartizo/api/workspaces/${workspace.id}/turns/${turnId}/changes`)
      known ||= response.ok()
    }
    assert.ok(known, `The backend does not know turn ${turnId}`)
  }
}

const CHAT_VIEWPORT = { width: 1280, height: 900 }
const embed = page => page.locator('[data-testid=chat-embed]:visible')
const startHeading = page => page.getByRole('heading', { name: 'Chat with the Notes agent', exact: true })
const startBox = (page, workspace = 'Browser vault') => textbox(page, `Message the Notes agent in ${workspace}`)
const sendCount = mock => mock.of('send').length
const alertdialog = (page, name) => page.getByRole('alertdialog', { name, exact: true })

/** A disposable backend and page with the chat API mocked. `run` receives helpers for one scenario. */
async function withChat(browser, options, run) {
  const { viewport = CHAT_VIEWPORT, flags = [], colorScheme, paths } = options
  const fixture = await startFixture('0.13.1', flags)
  const page = await browser.newPage({ viewport, ...(colorScheme ? { colorScheme } : {}) })
  const mock = new ChatMock()
  const errors = []
  page.on('pageerror', error => errors.push(String(error)))
  try {
    await mock.install(page)
    if (paths) await page.addInitScript(list => { window.testFilePaths = list }, paths(fixture))
    await page.goto(fixture.origin)
    await run({ page, fixture, mock })
    assert.deepEqual(errors, [])
  } catch (error) {
    await page.screenshot({ path: path.join(artifacts, 'chat-failure.png'), fullPage: true }).catch(() => {})
    throw error
  } finally {
    await page.close()
    await fixture.stop()
  }
}

const conversations = async (fixture, page) => {
  const response = await page.request.get(`${fixture.origin}/apps/quartizo/api/preferences`)
  return (await response.json()).preferences.conversations ?? {}
}

async function chatFlowRegression(browser) {
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    const names = await page.getByRole('tab').allTextContents()
    assert.deepEqual(names.map(name => name.trim()), ['Chat', 'Tasks', 'TODOs', 'Notes', 'Settings'])
    assert.equal(await tab(page, 'Chat').getAttribute('aria-selected'), 'true')
    await startHeading(page).waitFor()
    const box = startBox(page)

    // A suggestion fills the box and sends nothing.
    await button(page, 'What on the board needs my attention next?').click()
    assert.equal(await box.inputValue(), 'What on the board needs my attention next?')
    await delay(300)
    assert.equal(mock.calls.length, 0, 'A suggestion reached KiroCrew')

    // The first message creates one Conversation, then checks it, queues context and sends.
    await box.fill('Summarize my board')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    assert.deepEqual(mock.kinds().slice(0, 4), ['create', 'check', 'context', 'send'])
    const [created] = mock.of('create')
    assert.equal(created.body.agent, 'quartizo-notes')
    assert.equal(created.body.agent_kind, 'template')
    assert.equal(created.body.app_agent_owner, 'quartizo')
    const key = created.body.name
    assert.match(key, /^quartizo-w[0-9a-z]+-[0-9a-z]+-[0-9a-z]{6}$/)
    assert.equal(await embed(page).getAttribute('data-slot'), key)
    assert.equal(await embed(page).getAttribute('data-agent'), 'quartizo-notes')
    const [context] = mock.contexts()
    assert.equal(context.key, key)
    assert.equal(context.body.source, 'quartizo')
    assert.ok(context.body.content.includes(`Folder: ${JSON.stringify(fixture.vault)}`), context.body.content)
    assert.match(context.body.content, /Board columns, in order: /)
    assert.deepEqual(mock.of('send')[0].body, { message: 'Summarize my board', slot: key, agent: 'quartizo-notes' })

    // A second message does not queue the same context again.
    const before = mock.calls.length
    await embed(page).getByRole('textbox', { name: 'Embed message' }).fill('And the TODOs?')
    await button(embed(page), 'Send').click()
    await eventually(() => sendCount(mock) === 2, 'The second message was not sent')
    // Status polls may interleave; the delivery itself is check, send.
    assert.deepEqual(mock.kinds(before).filter((kind, index, all) => !(kind === 'check' && all[index - 1] === 'check')).slice(0, 2), ['check', 'send'])
    assert.equal(mock.contexts().length, 1, 'Context was queued again')
    assert.equal(mock.of('create').length, 1)
    await assertTurnsBeforeSends(page, fixture, mock)

    // The Conversation is remembered across a reload.
    await eventually(async () => (await conversations(fixture, page))[Object.keys(await conversations(fixture, page))[0]]?.key === key, 'The Conversation did not reach preferences')
    await page.reload()
    await embed(page).waitFor()
    assert.equal(await embed(page).getAttribute('data-slot'), key)
    assert.equal(mock.of('create').length, 1, 'Reload created another Conversation')
    assert.equal(await startHeading(page).count(), 0)
    console.log('PASS Chat is the default first tab, suggestions only fill, first send is create/check/context/send, and the Conversation survives reload')
  })
}

async function chatContextFailureRegression(browser) {
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    await startHeading(page).waitFor()
    mock.fail('context', 500)
    await startBox(page).fill('Please keep this text')
    await button(page, 'Send').click()
    const alert = page.getByRole('alert')
    await alert.waitFor()
    assert.deepEqual(mock.kinds().slice(0, 3), ['create', 'check', 'context'])
    assert.equal(sendCount(mock), 0, 'The message was sent without its context')
    assert.equal(await startBox(page).inputValue(), 'Please keep this text')
    assert.equal(await embed(page).count(), 0)
    const mark = mock.calls.length
    await button(alert, 'Retry').click()
    await embed(page).waitFor()
    assert.equal(mock.of('create').length, 1, 'Retry created a second Conversation')
    assert.equal(mock.contexts().length, 2, 'Retry did not queue the context again')
    assert.equal(sendCount(mock), 1)
    // Status polls may interleave; the delivery itself is check, context, send.
    assert.deepEqual(mock.kinds(mark).filter((kind, index, all) => !(kind === 'check' && all[index - 1] === 'check')).slice(0, 3), ['check', 'context', 'send'])
    assert.equal(mock.of('send')[0].body.message, 'Please keep this text')
    await assertTurnsBeforeSends(page, fixture, mock)
    console.log('PASS a failed context blocks the send, keeps the text, and Retry reuses the Conversation and requeues context')
  })

  // The embed's composer: a rejected send keeps its text and says delivery is unconfirmed.
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    await startBox(page).fill('First message')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const input = embed(page).getByRole('textbox', { name: 'Embed message' })
    mock.fail('send', 500)
    await input.fill('Lost reply?')
    await button(embed(page), 'Send').click()
    await embed(page).getByText('delivery unconfirmed', { exact: true }).waitFor()
    assert.equal(await input.inputValue(), 'Lost reply?')
    assert.equal(await page.getByLabel('Unconfirmed message').textContent(), 'Lost reply?')
    await button(page.getByRole('alert'), 'Retry').click()
    await eventually(() => sendCount(mock) === 3, 'Retry did not send the unconfirmed message again')
    assert.equal(mock.of('create').length, 1)
    // The failed send and its retry each opened their own turn.
    await assertTurnsBeforeSends(page, fixture, mock)
    assert.equal(new Set(mock.turnsBeforeSends()).size, 3)
    console.log('PASS an unconfirmed send in the embed keeps its text and can be retried')
  })
}

async function chatNewConversationRegression(browser) {
  await withChat(browser, {}, async ({ page, mock }) => {
    mock.runAfterSend = true
    await startBox(page).fill('Work on it')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const newChat = button(page, 'New chat')
    await eventually(() => newChat.isDisabled(), 'New chat stayed enabled while the agent was running')

    const [key] = mock.keys
    const slot = mock.slot(key)
    slot.running = false
    slot.pending_approval = true
    assert.equal(await newChat.isDisabled(), true)
    await delay(6000)
    assert.equal(await newChat.isDisabled(), true, 'New chat was enabled while an approval was pending')
    slot.pending_approval = false
    await eventually(() => newChat.isEnabled(), 'New chat stayed disabled once the agent was idle')

    // Idle: confirm first, and Cancel changes nothing.
    await newChat.click()
    const dialog = alertdialog(page, 'Start a new Conversation')
    await dialog.waitFor()
    await button(dialog, 'Cancel').click()
    assert.equal(await embed(page).getAttribute('data-slot'), key)
    await newChat.click()
    await button(dialog, 'Start new chat').click()
    await startHeading(page).waitFor()
    assert.equal(await startBox(page).inputValue(), '')
    await startBox(page).fill('A fresh topic')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    assert.equal(mock.of('create').length, 2)
    assert.notEqual(await embed(page).getAttribute('data-slot'), key)

    // When KiroCrew cannot say whether the agent runs, starting a new chat is allowed with a warning.
    mock.runAfterSend = false
    for (const item of mock.slots.values()) item.running = false
    mock.fail('check', 500, Infinity)
    await page.getByRole('status').filter({ hasText: 'can’t check whether the agent is still working' }).first().waitFor({ timeout: 15000 })
    assert.equal(await newChat.isEnabled(), true)
    await newChat.click()
    await dialog.getByText('can’t check whether the agent is still working', { exact: false }).waitFor()
    await button(dialog, 'Start new chat').click()
    await startHeading(page).waitFor()
    console.log('PASS New chat is disabled while running or awaiting approval, confirms when idle, and warns when status fails')
  })
}

async function chatWorkspacesRegression(browser) {
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    await startHeading(page).waitFor()
    await startBox(page).fill('draft A')
    await select(page, 'Workspace').selectOption({ label: 'Other vault' })
    await startBox(page, 'Other vault').waitFor()
    assert.equal(await startBox(page, 'Other vault').inputValue(), '', 'A draft leaked into another Workspace')
    await startBox(page, 'Other vault').fill('draft B')
    await select(page, 'Workspace').selectOption({ label: 'Browser vault' })
    assert.equal(await startBox(page).inputValue(), 'draft A')
    await select(page, 'Workspace').selectOption({ label: 'Other vault' })
    assert.equal(await startBox(page, 'Other vault').inputValue(), 'draft B')

    await button(page, 'Send').click()
    await embed(page).waitFor()
    assert.equal(mock.of('create').length, 1)
    const keyB = await embed(page).getAttribute('data-slot')
    assert.ok(mock.contexts()[0].body.content.includes(JSON.stringify(fixture.vault.replace(/vault$/, 'other'))))

    await select(page, 'Workspace').selectOption({ label: 'Browser vault' })
    assert.equal(await embed(page).count(), 0, 'Another Workspace showed this one’s Conversation')
    assert.equal(await startBox(page).inputValue(), 'draft A')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const keyA = await embed(page).getAttribute('data-slot')
    assert.notEqual(keyA, keyB)
    assert.equal(mock.of('create').length, 2)
    assert.ok(mock.contexts()[1].body.content.includes(JSON.stringify(fixture.vault)))
    await assertTurnsBeforeSends(page, fixture, mock)

    await page.reload()
    await embed(page).waitFor()
    assert.equal(await embed(page).getAttribute('data-slot'), keyA)
    await select(page, 'Workspace').selectOption({ label: 'Other vault' })
    await eventually(async () => await embed(page).getAttribute('data-slot') === keyB, 'The other Workspace lost its Conversation')
    console.log('PASS each Workspace keeps its own Conversation and draft')
  })
}

async function chatMissingConversationRegression(browser) {
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    await startBox(page).fill('Hello')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const [key] = mock.keys
    mock.slots.delete(key)
    await page.getByText('That Conversation was deleted in KiroCrew. Your next message starts a new one.', { exact: true }).waitFor({ timeout: 15000 })
    await startHeading(page).waitFor()
    assert.equal(await embed(page).count(), 0)
    await eventually(async () => Object.values(await conversations(fixture, page)).every(item => item.key === ''), 'The deleted Conversation stayed in preferences')
    await startBox(page).fill('Start over')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    assert.equal(mock.of('create').length, 2)
    assert.notEqual(await embed(page).getAttribute('data-slot'), key)
    console.log('PASS a deleted Conversation gives a fresh start with a notice')
  })
}

async function chatHandOffRegression(browser) {
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    const first = path.join(fixture.vault, 'first.md')
    // From Notes, with an edit that is not on disk yet.
    await tab(page, 'Tasks').click()
    await ready(page)
    await button(page, 'Open note: First').click()
    const editor = textbox(page, 'Note Markdown')
    if (await noteView(page, 'Raw').getAttribute('aria-checked') !== 'true') await noteView(page, 'Raw').click()
    await editor.waitFor()
    let release
    const held = new Promise(resolve => { release = resolve })
    await page.route('**/source', async route => {
      if (route.request().method() === 'PUT') await held
      await route.continue()
    })
    try {
      await editor.fill(`${readFileSync(first, 'utf8')}\nEdited in Notes\n`)
      await button(page, 'Ask in Chat about Browser vault').click()
      assert.equal(await tab(page, 'Chat').getAttribute('aria-selected'), 'true')
      await eventually(() => page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Message the Notes agent in Browser vault'),
        'Ask in Chat did not focus the composer')
      const chip = page.getByRole('button', { name: 'Remove first.md from the next message', exact: true })
      await chip.waitFor()
      await page.getByText('This note has unsaved changes. The agent sees only what is saved on disk.', { exact: true }).waitFor()
      assert.equal(mock.calls.length, 0, 'Ask in Chat sent something')
      release()
      await page.getByText('This note has unsaved changes.', { exact: false }).waitFor({ state: 'hidden' })
    } finally {
      release()
      await page.unroute('**/source')
    }

    // Removing the chip keeps the note out of the message.
    await button(page, 'Remove first.md from the next message').click()
    await button(page, 'Remove first.md from the next message').waitFor({ state: 'hidden' })

    // The chip goes with the next message, and only that one.
    await tab(page, 'Notes').click()
    await button(page, 'Ask in Chat about Browser vault').click()
    await button(page, 'Remove first.md from the next message').waitFor()
    await startBox(page).fill('What is in this note?')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    assert.deepEqual(mock.kinds().slice(0, 5), ['create', 'check', 'context', 'context', 'send'])
    const [, note] = mock.contexts()
    assert.equal(note.body.content, `The person is referring to this note: ${JSON.stringify(first)}`)
    assert.equal(note.body.maxAge, 86400)
    assert.equal(await button(page, 'Remove first.md from the next message').count(), 0, 'The chip stayed after sending')
    const before = mock.contexts().length
    await embed(page).getByRole('textbox', { name: 'Embed message' }).fill('Thanks')
    await button(embed(page), 'Send').click()
    await eventually(() => sendCount(mock) === 2, 'The second message was not sent')
    assert.equal(mock.contexts().length, before, 'Later messages queued the note again')
    await assertTurnsBeforeSends(page, fixture, mock)

    // From Tasks there is no note to hand off.
    await tab(page, 'Tasks').click()
    await boardAction(page, 'Ask in Chat about Browser vault')
    assert.equal(await tab(page, 'Chat').getAttribute('aria-selected'), 'true')
    assert.equal(await page.getByRole('button', { name: /^Remove .* from the next message$/ }).count(), 0)
    console.log('PASS Ask in Chat hands a note to the next message once, warns about unsaved edits, and sends no note from Tasks')
  })
}

/**
 * Plan item 1: a note changed on disk during a turn is listed once the Conversation stops (after the
 * backend's 10 s tail), and undoing it puts the exact bytes back. The second turn writes its note just
 * after the stop, as a late watcher report would arrive.
 */
async function chatTurnUndoRegression(browser) {
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    mock.runAfterSend = true
    const strip = page.getByRole('status').filter({ hasText: /^Changed \d+ notes? · Review$/ })
    const dialog = page.getByRole('dialog', { name: 'Changed notes in Browser vault', exact: true })

    /** One turn: send, wait for a poll to see it run, write the note (before or after the stop), stop. */
    const turn = async ({ send, note, late }) => {
      const file = path.join(fixture.vault, note)
      const original = readFileSync(file)
      const sends = sendCount(mock)
      await send()
      await eventually(() => sendCount(mock) === sends + 1, 'The message was not sent')
      const [turnId] = mock.turnsBeforeSends().slice(-1)
      assert.match(turnId ?? '', /^[0-9a-f]{32}$/, 'No turn was opened before the send')
      const sent = mock.calls.length
      await eventually(() => mock.calls.slice(sent).some(call => call.kind === 'check'), 'No status poll saw the turn running')
      const slot = mock.slot(mock.of('send').at(-1).body.slot)
      const changed = Buffer.concat([original, Buffer.from(`\r\nAgent line for ${note}\r\n`)])
      if (!late) writeFileSync(file, changed)
      slot.messages.push({ role: 'assistant', content: 'Done.', meta: { file_changes: [{ path: file, before: '', after: '' }] } })
      slot.running = false
      const stopped = Date.now()
      if (late) {
        await delay(1000)
        writeFileSync(file, changed)
      }
      await strip.waitFor({ timeout: 45000 })
      // Polling sees the stop within one poll; the changes load only after the 10 s tail.
      assert.ok(Date.now() - stopped >= 9500, `The changes loaded ${Date.now() - stopped} ms after the stop, before the tail`)
      assert.equal(await strip.textContent(), 'Changed 1 note · Review')
      await button(strip, 'Review').click()
      await dialog.waitFor()
      await dialog.getByText(note, { exact: true }).waitFor()
      assert.deepEqual(readFileSync(file), changed)
      await button(dialog, 'Undo this note').click()
      await dialog.getByText('Undone', { exact: true }).waitFor()
      assert.deepEqual(readFileSync(file), original, `${note} was not restored byte for byte`)
      await button(dialog, 'Close').click()
      await dialog.waitFor({ state: 'hidden' })
    }

    await turn({
      note: 'ordinary.md', late: false,
      send: async () => {
        await startBox(page).fill('Tidy ordinary.md')
        await button(page, 'Send').click()
        await embed(page).waitFor()
      },
    })
    await turn({
      note: 'second.md', late: true,
      send: async () => {
        await embed(page).getByRole('textbox', { name: 'Embed message' }).fill('Now tidy second.md')
        await button(embed(page), 'Send').click()
      },
    })
    // The strip goes with the next message.
    await embed(page).getByRole('textbox', { name: 'Embed message' }).fill('Thanks')
    await button(embed(page), 'Send').click()
    await strip.waitFor({ state: 'hidden' })
    console.log('PASS a note changed during a turn, or just after it, is listed after the tail and Undo restores its exact bytes')
  })
}

async function chatNoteLinksRegression(browser) {
  const paths = fixture => [`${fixture.vault}/first.md`, '/tmp/quartizo-outside/note.md', `${fixture.vault}/readme.txt`]
  await withChat(browser, { paths }, async ({ page, fixture }) => {
    await startBox(page).fill('Where is it?')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    await button(page, `Open file ${fixture.vault}/first.md`).click()
    assert.equal(await tab(page, 'Notes').getAttribute('aria-selected'), 'true')
    await page.locator('code[title="first.md"]').waitFor()
    await button(page, 'Back to Chat').click()
    assert.equal(await tab(page, 'Chat').getAttribute('aria-selected'), 'true')
    await embed(page).waitFor()
    assert.equal(await button(page, 'Back to Chat').count(), 0)

    for (const outside of ['/tmp/quartizo-outside/note.md', `${fixture.vault}/readme.txt`]) {
      await button(page, `Open file ${outside}`).click()
      await page.getByText('Quartizo can only open Markdown notes inside a connected Workspace.', { exact: true }).waitFor()
      assert.equal(await tab(page, 'Chat').getAttribute('aria-selected'), 'true')
      await button(page, 'Dismiss message').click()
    }
    console.log('PASS .md links open Notes with Back to Chat, and paths outside a Workspace only show a message')
  })
}

async function chatPermissionRegression(browser) {
  await withChat(browser, {}, async ({ page, mock }) => {
    mock.fail('create', 403, Infinity)
    await startBox(page).fill('Hello')
    await button(page, 'Send').click()
    const alert = page.getByRole('alert')
    await alert.getByText('Open Quartizo on KiroCrew’s Apps page', { exact: false }).waitFor()
    assert.equal(await startBox(page).inputValue(), 'Hello')
    await tab(page, 'Tasks').click()
    await ready(page)
    await tab(page, 'Settings').click()
    await settingsSection(page, 'Defaults').waitFor()
    await tab(page, 'Chat').click()
    mock.clearFailures()
    await button(page.getByRole('alert'), 'Retry').click()
    await embed(page).waitFor()

    // Approval taken away later: the Conversation reports it and the other tabs keep working.
    mock.fail('check', 403, Infinity)
    const permission = page.getByRole('alert').filter({ hasText: 'Open Quartizo on KiroCrew’s Apps page' })
    await permission.waitFor({ timeout: 15000 })
    assert.equal(await embed(page).count(), 0)
    await tab(page, 'Tasks').click()
    await ready(page)
    await tab(page, 'Chat').click()
    mock.clearFailures()
    await button(permission, 'Check again').click()
    await embed(page).waitFor()
    console.log('PASS a missing /api/chat approval shows the permission message while other tabs keep working')
  })
}

async function chatApprovalModeRegression(browser) {
  await withChat(browser, {}, async ({ page, mock }) => {
    await startBox(page).fill('Hello')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const key = mock.keys[0]

    // Who said what: the person's bubble is tinted and bordered, the agent's reply has a rule.
    const look = await page.evaluate(() => {
      const user = getComputedStyle(document.querySelector('[data-testid=stub-user-bubble]'))
      const agent = getComputedStyle(document.querySelector('[data-testid=stub-agent-bubble]'))
      const panel = getComputedStyle(document.querySelector('.qz-chat-embed'))
      return { user: user.backgroundColor, userBorder: user.borderTopWidth, panel: panel.backgroundColor, rule: agent.borderInlineStartWidth }
    })
    assert.notEqual(look.user, look.panel, `The user bubble blends into the panel: ${JSON.stringify(look)}`)
    assert.equal(look.userBorder, '1px')
    assert.equal(look.rule, '3px')
    const controls = embed(page).getByTestId('chat-embed-composer-controls')
    const trigger = name => controls.getByRole('button', { name: `Approval mode: ${name}`, exact: true })
    const menu = page.getByRole('menu', { name: 'Approval mode' })
    const choice = name => menu.getByRole('menuitemradio', { name, exact: true })
    const focused = locator => locator.evaluate(element => element === document.activeElement)
    const composer = embed(page).getByRole('textbox', { name: 'Embed message' })
    await trigger('Normal').waitFor()
    assert.equal(await trigger('Normal').getAttribute('aria-haspopup'), 'menu')

    // The menu escapes the scrolling control slot, opens with focus on the current mode, and arrows move it.
    await trigger('Normal').click()
    await menu.waitFor()
    assert.equal(await choice('Normal').getAttribute('aria-checked'), 'true')
    assert.ok(await focused(choice('Normal')), 'Opening did not focus the current mode')
    // The description is the item's description, not part of its name.
    const describedBy = await choice('Trust').getAttribute('aria-describedby')
    assert.match(await page.locator(`[id="${describedBy}"]`).textContent(), /^In this Conversation/)
    const box = await menu.boundingBox()
    const slot = await controls.boundingBox()
    const viewport = page.viewportSize()
    assert.ok(box && slot && box.height > slot.height, `The menu is clipped by the control slot: ${JSON.stringify({ box, slot })}`)
    assert.ok(box.y >= 0 && box.y + box.height <= viewport.height && (box.y + box.height <= slot.y + 1 || box.y >= slot.y + slot.height - 1),
      `The menu is off screen or over the button: ${JSON.stringify({ box, slot })}`)
    // Nothing paints over it: the topmost element at its centre belongs to the menu.
    assert.ok(await menu.evaluate(element => {
      const rect = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))
    }), 'The menu is covered')
    await page.keyboard.press('ArrowDown')
    assert.ok(await focused(choice('Reads')), 'ArrowDown did not move to Reads')
    assert.equal(await choice('Reads').getAttribute('aria-checked'), 'false', 'Moving picked a mode')
    await page.keyboard.press('End')
    assert.ok(await focused(choice('YOLO')), 'End did not move to YOLO')
    await page.keyboard.press('Home')
    assert.ok(await focused(choice('Normal')), 'Home did not move to Normal')
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'detached' })
    assert.ok(await focused(trigger('Normal')), 'Escape did not return to the button')
    // Tab leaves the menu and closes it.
    await trigger('Normal').click()
    await menu.waitFor()
    await page.keyboard.press('Tab')
    await menu.waitFor({ state: 'detached' })
    assert.equal(mock.modeCalls.length, 0, 'Moving or leaving the menu saved a mode')

    // Trust is set on this Conversation alone, and focus goes back to the composer.
    await trigger('Normal').click()
    await choice('Trust').click()
    await trigger('Trust').waitFor()
    assert.deepEqual(mock.modeCalls.at(-1), { mode: 'trust', slot: key })
    assert.ok(await focused(composer), 'A pick did not return to the composer')

    // A mode changed elsewhere (KiroCrew's own picker, the approval card's Trust) shows when the tab comes back.
    Object.assign(mock.slot(key), { trust: false, trust_reads: true })
    await tab(page, 'Tasks').click()
    await tab(page, 'Chat').click()
    await trigger('Reads').waitFor()
    Object.assign(mock.slot(key), { trust: true, trust_reads: false })
    await tab(page, 'Tasks').click()
    await tab(page, 'Chat').click()
    await trigger('Trust').waitFor()

    // A read that overlaps a save never puts the old mode back: the save is held, a read starts and
    // takes its snapshot (Trust), the save lands (Normal), and only then does the read answer.
    let releaseSave
    let releaseRead
    mock.holdMode = new Promise(resolve => { releaseSave = resolve })
    await trigger('Trust').click()
    await choice('Normal').click()
    await eventually(() => mock.modeCalls.at(-1)?.mode === 'normal', 'The save did not start')
    mock.holdSlots = new Promise(resolve => { releaseRead = resolve })
    await tab(page, 'Tasks').click()
    await tab(page, 'Chat').click()
    mock.holdMode = null
    releaseSave()
    await trigger('Normal').waitFor()
    mock.holdSlots = null
    releaseRead()
    await page.waitForTimeout(300)
    assert.equal(await trigger('Normal').count(), 1, 'A read from before the save put the old mode back')
    assert.equal(mock.slot(key).trust, false)

    // A missing grant is named, and the mode stays, on the button and in KiroCrew.
    await trigger('Normal').click()
    await choice('Trust').click()
    await trigger('Trust').waitFor()
    mock.modeFailure = { status: 403, code: 'session_approval_not_granted' }
    await trigger('Trust').click()
    await choice('Reads').click()
    await page.getByRole('alert').getByText('approve its new permissions', { exact: false }).waitFor()
    await page.keyboard.press('Escape')
    await trigger('Trust').waitFor()
    assert.equal(mock.slot(key).trust, true)
    // A Conversation KiroCrew doesn't let Quartizo change is named too.
    mock.modeFailure = { status: 404, code: 'slot_not_found' }
    await trigger('Trust').click()
    await choice('Reads').click()
    await page.getByRole('alert').getByText('doesn’t let Quartizo change this Conversation', { exact: false }).waitFor()
    await page.keyboard.press('Escape')
    mock.modeFailure = null

    // YOLO is only shown: picking it opens KiroCrew's settings, and while it is on the per-Conversation modes are held.
    await trigger('Trust').click()
    await choice('YOLO').click()
    assert.equal(await page.evaluate(() => window.testNavigation), '/settings/security/approval')
    assert.equal(mock.modeCalls.filter(call => call.mode === 'yolo').length, 0, 'Quartizo asked KiroCrew for YOLO')
    mock.yolo = true
    await trigger('Trust').click()
    await trigger('YOLO').waitFor()
    assert.equal(await choice('Trust').isDisabled(), true)
    await page.getByText('YOLO is on for every Conversation', { exact: false }).waitFor()
    // Picking YOLO while it is on closes the menu like any current mode, and goes nowhere.
    await page.evaluate(() => { window.testNavigation = null })
    await choice('YOLO').click()
    await menu.waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => window.testNavigation), null)

    // A mode the security policy turns off is hidden.
    mock.yolo = false
    mock.blockedModes = ['yolo']
    await trigger('YOLO').click()
    await trigger('Trust').waitFor()
    assert.equal(await choice('Trust').count(), 1, 'The menu did not open')
    assert.equal(await choice('YOLO').count(), 0, 'A policy-blocked mode is offered')
    await page.keyboard.press('Escape')
    console.log('PASS the approval-mode picker sets Normal/Reads/Trust on its Conversation, ignores reads that overlap a save, shows YOLO, and names refusals')
  })
}

async function chatModelPickerRegression(browser) {
  await withChat(browser, {}, async ({ page, mock }) => {
    await startBox(page).fill('Hello')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const key = mock.keys[0]
    const controls = embed(page).getByTestId('chat-embed-composer-controls')
    const trigger = name => controls.getByRole('button', { name: `Model: ${name}`, exact: true })
    const menu = page.getByRole('menu', { name: 'Model' })
    const choice = name => menu.getByRole('menuitemradio', { name, exact: true })
    const description = async name => page.locator(`[id="${await choice(name).getAttribute('aria-describedby')}"]`).textContent()
    const focused = locator => locator.evaluate(element => element === document.activeElement)
    const composer = embed(page).getByRole('textbox', { name: 'Embed message' })

    // It sits beside the approval picker and starts on Auto.
    await trigger('Auto').waitFor()
    await controls.getByRole('button', { name: 'Approval mode: Normal', exact: true }).waitFor()
    assert.equal(await trigger('Auto').getAttribute('aria-haspopup'), 'menu')

    // KiroCrew's list, Auto first with KiroCrew's words, each model with its cost.
    mock.slot(key).served_model = 'swift-1'
    await trigger('Auto').click()
    await menu.waitFor()
    await choice('deep-2').waitFor()
    assert.deepEqual(await menu.getByRole('menuitemradio').evaluateAll(items => items.map(item => item.getAttribute('aria-label'))),
      ['Auto', 'swift-1', 'deep-2'])
    assert.equal(await choice('Auto').getAttribute('aria-checked'), 'true')
    assert.ok(await focused(choice('Auto')), 'Opening did not focus the current model')
    assert.equal(await description('Auto'), 'Picks a model for each task. Now: swift-1')
    assert.equal(await description('swift-1'), 'Quick answers · 0.25× credits')
    await page.keyboard.press('End')
    assert.ok(await focused(choice('deep-2')), 'End did not move to the last model')
    assert.equal(mock.modelCalls.length, 0, 'Moving picked a model')

    // A pick pins it on this Conversation alone and hands focus back to the composer.
    await page.keyboard.press('Enter')
    await trigger('deep-2').waitFor()
    assert.deepEqual(mock.modelCalls.at(-1), { key, model: 'deep-2' })
    assert.ok(await focused(composer), 'A pick did not return to the composer')

    // Back to Auto sends an empty pin.
    await trigger('deep-2').click()
    await choice('Auto').click()
    await trigger('Auto').waitFor()
    assert.deepEqual(mock.modelCalls.at(-1), { key, model: '' })

    // A refusal is named and the menu stays open with the model unchanged.
    mock.modelFailure = { status: 400, body: { error: 'deep-2 is not on your plan' } }
    await trigger('Auto').click()
    await choice('deep-2').click()
    assert.equal(await page.locator('.qz-model .qz-picker-list').getByRole('alert').textContent(), 'KiroCrew can’t use that model: deep-2 is not on your plan')
    assert.equal(await choice('Auto').getAttribute('aria-checked'), 'true')
    mock.modelFailure = null
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'detached' })
    assert.ok(await focused(trigger('Auto')), 'Escape did not return to the button')

    // While the agent replies nothing can be picked.
    mock.slot(key).running = true
    const newChat = button(page, 'New chat')
    await eventually(() => newChat.isDisabled(), 'The running state never reached the Chat tab')
    await trigger('Auto').click()
    await page.locator('.qz-model .qz-picker-list').getByText('You can switch models when the agent finishes this reply.', { exact: true }).waitFor()
    assert.ok(await choice('swift-1').isDisabled(), 'A model could be picked while the agent was replying')
    await page.keyboard.press('Escape')
    await menu.waitFor({ state: 'detached' })
    mock.slot(key).running = false
    await eventually(async () => !(await newChat.isDisabled()), 'The Conversation never stopped running')

    // A model changed elsewhere shows when the tab comes back; one KiroCrew no longer lists stays,
    // and without the list permission the menu says so.
    Object.assign(mock.slot(key), { model: 'retired-0', served_model: '' })
    mock.models = 403
    await tab(page, 'Tasks').click()
    await tab(page, 'Chat').click()
    await trigger('retired-0').click()
    await page.locator('.qz-model .qz-picker-list').getByText(/approve its new permissions to see every model/).waitFor()
    assert.deepEqual(await menu.getByRole('menuitemradio').evaluateAll(items => items.map(item => item.getAttribute('aria-label'))),
      ['Auto', 'retired-0'])
    assert.equal(await choice('retired-0').getAttribute('aria-checked'), 'true')
    await page.keyboard.press('Escape')
    console.log('PASS the model picker lists KiroCrew’s models, pins one on its Conversation, names refusals, and holds while the agent replies')
  })
}

async function chatSkillsRegression(browser) {
  await withChat(browser, {}, async ({ page, fixture, mock }) => {
    const skillsApi = async () => (await (await page.request.get(`${fixture.origin}/apps/quartizo/api/skills`)).json()).skills
    await tab(page, 'Settings').click()
    await settingsSection(page, 'Skills').click()
    const personal = page.getByRole('region', { name: 'Personal skills' })
    await personal.getByText('No personal skills yet. Use New skill to write one.', { exact: true }).waitFor()

    // A personal skill: the short name follows the name until it is edited.
    await button(page, 'New skill').click()
    const editor = page.getByRole('form', { name: 'New skill' })
    await textbox(editor, 'Name').fill('Weekly Review!')
    assert.equal(await textbox(editor, 'Short name').inputValue(), 'weekly-review')
    assert.ok(await button(editor, 'Add skill').isDisabled(), 'A skill without a description could be added')
    await textbox(editor, 'Description').fill('Sum up the week')
    await textbox(editor, 'Trigger words').fill('weekly review, recap')
    await textbox(editor, 'Instructions').fill('1. List the notes changed this week.\n2. Summarise them.')
    await button(editor, 'Add skill').click()
    await editor.waitFor({ state: 'detached' })
    await personal.getByText('Trigger words: weekly review, recap', { exact: true }).waitFor()
    assert.ok(readFileSync(path.join(fixture.data, 'skills', 'weekly-review.md'), 'utf8').includes('name: "Weekly Review!"'))

    // A folder skill is a file in the folder, and turning it off keeps the file.
    await button(page, 'New skill').click()
    await select(editor, 'Where').selectOption({ label: 'Only in Browser vault' })
    await textbox(editor, 'Name').fill('Triage')
    await textbox(editor, 'Description').fill('Sort the inbox note')
    await textbox(editor, 'Instructions').fill('Move each line to a ticket.')
    await button(editor, 'Add skill').click()
    const inVault = page.getByRole('region', { name: 'Skills in Browser vault' })
    await inVault.getByText('Sort the inbox note', { exact: true }).waitFor()
    assert.ok(existsSync(path.join(fixture.vault, '.quartizo', 'skills', 'triage.md')))
    await inVault.getByRole('switch', { name: 'Triage is on' }).click()
    await eventually(async () => (await skillsApi()).find(s => s.slug === 'triage')?.enabled === false, 'Triage was not turned off')

    // Editing keeps the short name and saves the change.
    await button(personal, 'Edit Weekly Review!').click()
    const edit = page.getByRole('form', { name: 'Edit Weekly Review!' })
    assert.equal(await textbox(edit, 'Short name').getAttribute('readonly'), '')
    await textbox(edit, 'Description').fill('Sum up my week')
    await button(edit, 'Save skill').click()
    await personal.getByText('Sum up my week', { exact: true }).waitFor()

    // In Chat, the Skill button lists the skills that are on; a pick shows as a chip and goes with the message.
    await tab(page, 'Chat').click()
    await startHeading(page).waitFor()
    await button(page, 'Skill: none').click()
    const menu = page.getByRole('menu', { name: 'Skill' })
    await menu.getByRole('menuitemradio', { name: 'Weekly Review!', exact: true }).waitFor()
    assert.deepEqual(await menu.getByRole('menuitemradio').evaluateAll(items => items.map(item => item.getAttribute('aria-label'))),
      ['No skill', 'Weekly Review!'])
    await menu.getByRole('menuitemradio', { name: 'Weekly Review!', exact: true }).click()
    await page.locator('.qz-chat-skill').getByText('Weekly Review!', { exact: true }).waitFor()
    assert.ok(await startBox(page).evaluate(element => element === document.activeElement), 'A pick did not return to the message box')
    await startBox(page).fill('How did my week go?')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const contexts = mock.contexts().map(call => call.body.content)
    const folder = contexts.find(text => text.startsWith('Folder: '))
    assert.ok(folder.includes("The person's Quartizo skills"), folder)
    assert.ok(folder.includes(`"weekly-review": "Weekly Review!", "Sum up my week", trigger words: "weekly review", "recap". File: ${JSON.stringify(path.join(fixture.data, 'skills', 'weekly-review.md'))}`), folder)
    assert.ok(!folder.includes('triage'), 'A skill that is off was listed for the agent')
    const picked = contexts.find(text => text.startsWith('The person picked the Quartizo skill'))
    assert.ok(picked?.includes('<quartizo-skill name="weekly-review">\n1. List the notes changed this week.\n2. Summarise them.\n</quartizo-skill>'), picked)
    assert.ok(mock.calls.indexOf(mock.contexts().find(call => call.body.content === picked)) < mock.calls.indexOf(mock.of('send')[0]))
    await page.locator('.qz-chat-skill').waitFor({ state: 'detached' })
    await embed(page).getByTestId('chat-embed-composer-controls').getByRole('button', { name: 'Skill: none', exact: true }).waitFor()

    // Deleting asks first, then removes the file.
    await tab(page, 'Settings').click()
    await button(personal, 'Delete Weekly Review!').click()
    await button(alertdialog(page, 'Delete Weekly Review!'), 'Delete skill').click()
    await personal.getByText('No personal skills yet. Use New skill to write one.', { exact: true }).waitFor()
    assert.ok(!existsSync(path.join(fixture.data, 'skills', 'weekly-review.md')))
    console.log('PASS Settings → Skills adds, edits, turns off and deletes skills; Chat lists them for the agent and attaches a picked one')
  })
}

async function chatApprovalShortPaneRegression(browser) {
  await withChat(browser, { viewport: { width: 320, height: 460 } }, async ({ page }) => {
    await startBox(page).fill('Hello')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    const trigger = embed(page).getByTestId('chat-embed-composer-controls').getByRole('button', { name: /^Approval mode/ })
    await trigger.click()
    const menu = page.getByRole('menu', { name: 'Approval mode' })
    await menu.waitFor()
    // In a short, narrow pane the menu fits inside what can be seen and scrolls instead of being cut
    // off: each corner is on screen and the menu is what is drawn there.
    const corners = await menu.evaluate(element => {
      const popup = element.closest('.qz-picker-list')
      const rect = popup.getBoundingClientRect()
      return [[rect.left + 12, rect.top + 12], [rect.right - 12, rect.top + 12], [rect.left + 12, rect.bottom - 12], [rect.right - 12, rect.bottom - 12]]
        .map(([x, y]) => ({ x, y, at: document.elementFromPoint(x, y)?.className ?? null, seen: x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight && popup.contains(document.elementFromPoint(x, y)) }))
    })
    assert.ok(corners.every(corner => corner.seen), `The menu is cut off: ${JSON.stringify(corners)}`)
    await page.keyboard.press('End')
    assert.ok(await menu.getByRole('menuitemradio', { name: 'YOLO', exact: true }).evaluate(element => {
      const rect = element.getBoundingClientRect()
      return element.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2))
    }), 'The last mode cannot be reached in a short pane')
    console.log('PASS the approval-mode menu fits a short, narrow pane and scrolls to every mode')
  })
}

async function chatSettingsRegression(browser) {
  await withChat(browser, {}, async ({ page }) => {
    await tab(page, 'Settings').click()
    await settingsSection(page, 'Defaults').click()
    const options = await select(page, 'Start on').locator('option').allTextContents()
    assert.ok(options.includes('Chat'), options.join(', '))
    assert.equal(await select(page, 'Start on').inputValue(), 'chat')
    for (const section of ['Workspaces', 'Agents']) {
      await settingsSection(page, section).click()
      assert.equal(await page.getByRole('button', { name: /^Ask / }).count(), 0, `${section} offers an Ask button`)
    }
    console.log('PASS Settings offers Chat in Start on and no Ask button')
  })
}

async function chatChoicesRegression(browser) {
  for (const rejected of ['model', 'approval mode']) {
    await withChat(browser, {}, async ({ page, mock }) => {
      const choose = async (name, value) => {
        await button(page, name).click()
        await page.getByRole('menuitemradio', { name: value, exact: true }).click()
      }
      await choose('Model: Auto', 'deep-2')
      await choose('Approval mode: Normal', 'Reads')
      if (rejected === 'model') mock.modelFailure = { status: 400, body: { error: 'unavailable' } }
      else mock.modeFailure = { status: 403, code: 'session_approval_not_granted' }
      await startBox(page).fill('Review my notes')
      await button(page, 'Send').click()
      await page.getByRole('alert').filter({ hasText: `apply the ${rejected}` }).waitFor()
      assert.equal(mock.modelCalls.length, 1)
      assert.equal(mock.modeCalls.length, 1)
      assert.equal(mock.of('send').length, 0)
      assert.equal(await startBox(page).inputValue(), 'Review my notes')
      mock.modelFailure = mock.modeFailure = null
      if (rejected === 'model') await choose('Approval mode: Reads', 'Normal')
      else await choose('Model: deep-2', 'Auto')
      await button(page, 'Retry').click()
      await embed(page).waitFor()
      assert.equal(mock.keys.length, 1)
      assert.equal(mock.of('send').length, 1)
      assert.equal(mock.slot(mock.keys[0]).model, rejected === 'model' ? 'deep-2' : '')
      assert.equal(mock.slot(mock.keys[0]).trust_reads, rejected !== 'model')
    })
  }
  console.log('PASS rejected first-message settings keep the draft and retry on the same Conversation')
}

async function chatNarrowRegression(browser) {
  await withChat(browser, { viewport: { width: 320, height: 700 } }, async ({ page, mock }) => {
    const fits = async label => {
      const result = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        tabs: [...document.querySelectorAll('[role=tab]')].map(element => {
          const box = element.getBoundingClientRect()
          return { name: element.textContent.trim(), left: box.left, right: box.right }
        }),
      }))
      assert.equal(result.tabs.length, 5)
      assert.ok(result.page <= 0, `${label}: the page scrolls horizontally by ${result.page}px`)
      for (const item of result.tabs) assert.ok(item.left >= 0 && item.right <= 320, `${label}: ${item.name} is cut off`)
    }
    await startHeading(page).waitFor()
    // Exercise a long path even on runners with short temporary directory names.
    await page.locator('.qz-chat-workspace-path').evaluate(node => { node.textContent = '/workspace'.repeat(15) })
    await fits('start screen')
    await startBox(page).fill('Hello')
    await button(page, 'Send').click()
    await embed(page).waitFor()
    await fits('Conversation')
    assert.equal(mock.of('send').length, 1)
    for (const name of ['Tasks', 'TODOs', 'Notes', 'Settings']) {
      await tab(page, name).click()
      await fits(name)
    }
    await settingsSection(page, 'Appearance').click()
    for (const size of ['large', 'largest']) {
      await select(page, 'Interface text size').selectOption(size)
      await tab(page, 'Chat').click()
      for (const width of [320, 390, 768, 960]) {
        await page.setViewportSize({ width, height: 800 })
        assert.ok(await page.locator('.qz-header').evaluate(header => {
          const boxes = [...header.querySelectorAll('.qz-brand, [role=tab], select')].map(node => node.getBoundingClientRect())
          return boxes.every((box, i) => box.left >= 0 && box.right <= innerWidth &&
            boxes.slice(i + 1).every(other => box.right <= other.left || other.right <= box.left ||
              box.bottom <= other.top || other.bottom <= box.top))
        }), `Header controls overlap at ${width}px with ${size} text`)
      }
      await tab(page, 'Settings').click()
    }
    console.log('PASS five tabs fit at 320px without horizontal overflow')
  })
}

async function chatScreenshots(browser, directory) {
  const shots = [
    ['light', { viewport: { width: 1280, height: 800 }, colorScheme: 'light' }],
    ['dark', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }],
    ['phone', { viewport: { width: 375, height: 812 }, colorScheme: 'light' }],
  ]
  for (const [name, options] of shots) {
    await withChat(browser, options, async ({ page, mock }) => {
      // The bare fixture page has no host theme, so give it the colour scheme the host would set.
      await page.addStyleTag({ content: `:root { color-scheme: ${options.colorScheme}; } body { background: Canvas; color: CanvasText; }` })
      await startHeading(page).waitFor()
      await delay(300)
      await page.screenshot({ path: path.join(directory, `chat-start-${name}.png`), fullPage: true })
      await startBox(page).fill('What is on the board?')
      await button(page, 'Send').click()
      await embed(page).waitFor()
      await delay(300)
      await page.screenshot({ path: path.join(directory, `chat-embed-${name}.png`), fullPage: true })
      assert.equal(mock.of('send').length, 1)
    })
  }
  console.log(`PASS chat screenshots written to ${directory}`)
}

let browser
let fixture
let page
let success = false
const errors = []
const consoleErrors = []
try {
  await build({ entryPoints: [path.join(here, 'entry.jsx')], bundle: true, outfile: bundle, format: 'esm',
    nodePaths: [path.join(ui, 'node_modules')], alias: {
      '@kirocrew/app-sdk/ui': path.join(here, 'ui.jsx'), '@kirocrew/app-sdk': path.join(here, 'sdk.jsx'),
    } })
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) })
  fixture = await startFixture()
  page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.on('pageerror', error => errors.push(String(error)))
  page.on('requestfinished', request => { if (/preferences/.test(request.url())) void request.response().then(response => consoleErrors.push(`${request.method()} ${request.url()} ${response?.status()} ${request.postData()?.slice(0, 200) ?? ''}`)) })
  page.on('console', message => { if (['error', 'warning'].includes(message.type())) consoleErrors.push(message.text()) })
  await cancelledPreviewRegression(page, fixture)
  await draftAndRequestRegression(page, fixture)
  await selfDropRegression(page, fixture)
  await exhaustionRegression(page, fixture)
  await migrationRegression(page, fixture)
  await customColumnsRegression(page, fixture)
  await notesRegression(page, fixture)
  await wikilinkRegression(page, fixture)
  await notesFeaturesRegression(page, fixture)
  await noteAppearanceRegression(page, fixture)
  await prerequisiteRegression(browser)
  await personalizationRegression(browser)
  await onboardingRegression(browser)
  await chatFlowRegression(browser)
  await chatContextFailureRegression(browser)
  await chatNewConversationRegression(browser)
  await chatWorkspacesRegression(browser)
  await chatMissingConversationRegression(browser)
  await chatHandOffRegression(browser)
  await chatTurnUndoRegression(browser)
  await chatNoteLinksRegression(browser)
  await chatPermissionRegression(browser)
  await chatApprovalModeRegression(browser)
  await chatApprovalShortPaneRegression(browser)
  await chatModelPickerRegression(browser)
  await chatSkillsRegression(browser)
  await chatSettingsRegression(browser)
  await chatChoicesRegression(browser)
  await chatNarrowRegression(browser)
  if (process.env.QUARTIZO_SCREENSHOT_DIR) await chatScreenshots(browser, process.env.QUARTIZO_SCREENSHOT_DIR)
  assert.deepEqual(errors, [])
  success = true
  console.log('All browser regressions passed with the production bundle and real signed backend.')
} catch (error) {
  if (page && !page.isClosed()) {
    await page.screenshot({ path: path.join(artifacts, 'failure.png'), fullPage: true }).catch(() => {})
    // CI keeps no artifacts, so the page's text is the only record of what was on screen.
    const text = await page.locator('body').innerText({ timeout: 5000 }).catch(() => '(page text unavailable)')
    console.error(`--- page text at failure (${page.url()}) ---\n${text}\n--- end page text ---`)
    const state = await page.evaluate(() => ({
      checked: [...document.querySelectorAll('[role=radio]')].map(item => `${item.textContent}=${item.getAttribute('aria-checked')}`),
      storage: Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)?.slice(0, 600)])),
    })).catch(error => String(error))
    console.error(`--- page errors ---\n${errors.join('\n')}\n--- console ---\n${consoleErrors.slice(-30).join('\n')}\n--- end errors ---`)
    console.error(`--- page state at failure ---\n${JSON.stringify(state, null, 1)}\n--- end page state ---`)
  }
  console.error(`Browser regression failed. Artifacts: ${artifacts}`)
  throw error
} finally {
  if (browser) await browser.close()
  if (fixture) await fixture.stop()
  if (success) rmSync(artifacts, { recursive: true, force: true })
}
