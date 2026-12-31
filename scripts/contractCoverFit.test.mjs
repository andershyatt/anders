import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

const ElementType = { PARAGRAPH: 'PARAGRAPH', TABLE: 'TABLE', TEXT: 'TEXT' }

function loadApi() {
  const context = {
    Utilities: { formatDate() { return '2027-01-11' } },
    Logger: { log() {} },
    SpreadsheetApp: {},
    DriveApp: {},
    DocumentApp: { ElementType },
    MailApp: {},
    GmailApp: {},
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

const api = loadApi()

function makeText(initial) {
  const state = { text: String(initial), size: 11, font: '', bold: false, color: '' }
  return {
    state,
    getText() {
      return state.text
    },
    setFontFamily(value) {
      state.font = value
      return this
    },
    setFontSize(start, end, size) {
      if (size == null) state.size = start
      else state.size = size
      return this
    },
    setBold(_start, _end, value) {
      state.bold = !!value
      return this
    },
    setForegroundColor(_start, _end, value) {
      state.color = value || ''
      return this
    },
  }
}

function makeParagraph(text, extras = {}) {
  const edit = makeText(text)
  const paragraph = {
    kind: 'paragraph',
    spacingBefore: extras.spacingBefore ?? 0,
    spacingAfter: extras.spacingAfter ?? 0,
    lineSpacing: extras.lineSpacing ?? 1.15,
    indentStart: 0,
    indentFirstLine: 0,
    getType() {
      return ElementType.PARAGRAPH
    },
    asParagraph() {
      return paragraph
    },
    getText() {
      return edit.getText()
    },
    editAsText() {
      return edit
    },
    setSpacingBefore(value) {
      paragraph.spacingBefore = value
      return paragraph
    },
    setSpacingAfter(value) {
      paragraph.spacingAfter = value
      return paragraph
    },
    setLineSpacing(value) {
      paragraph.lineSpacing = value
      return paragraph
    },
    setIndentStart(value) {
      paragraph.indentStart = value
      return paragraph
    },
    setIndentFirstLine(value) {
      paragraph.indentFirstLine = value
      return paragraph
    },
    fontSize() {
      return edit.state.size
    },
  }
  return paragraph
}

function makeCell(lines, padding = 4) {
  const children = (Array.isArray(lines) ? lines : [lines]).map((line) =>
    line && line.getType ? line : makeParagraph(line),
  )
  const cell = {
    paddingTop: padding,
    paddingBottom: padding,
    getNumChildren() {
      return children.length
    },
    getChild(index) {
      return children[index]
    },
    getText() {
      return children.map((child) => child.getText()).join('\n')
    },
    getPaddingTop() {
      return cell.paddingTop
    },
    getPaddingBottom() {
      return cell.paddingBottom
    },
    setPaddingTop(value) {
      cell.paddingTop = value
    },
    setPaddingBottom(value) {
      cell.paddingBottom = value
    },
  }
  return cell
}

function makeTable(rows, padding = 4) {
  const tableRows = rows.map((row) => {
    const cells = row.map((cell) => (cell && cell.getText ? cell : makeCell(cell, padding)))
    return {
      getNumCells() {
        return cells.length
      },
      getCell(index) {
        return cells[index]
      },
    }
  })
  const table = {
    kind: 'table',
    getType() {
      return ElementType.TABLE
    },
    asTable() {
      return table
    },
    getNumRows() {
      return tableRows.length
    },
    getRow(index) {
      return tableRows[index]
    },
    getText() {
      return tableRows
        .map((row) => {
          const cells = []
          for (let c = 0; c < row.getNumCells(); c++) cells.push(row.getCell(c).getText())
          return cells.join('\t')
        })
        .join('\n')
    },
  }
  return table
}

function makeBody(children) {
  const items = children.slice()
  return {
    items,
    getNumChildren() {
      return items.length
    },
    getChild(index) {
      return items[index]
    },
    insertParagraph(index, text) {
      const paragraph = makeParagraph(text)
      items.splice(index, 0, paragraph)
      return paragraph
    },
    removeChild(child) {
      const index = items.indexOf(child)
      if (index !== -1) items.splice(index, 1)
    },
  }
}

function coverBody() {
  const bannerTop = makeParagraph('', { spacingBefore: 0, spacingAfter: 0, lineSpacing: 0.5 })
  const bannerTitle = makeParagraph('ANDERS HYATT MUSIC', { spacingBefore: 4, spacingAfter: 1, lineSpacing: 1 })
  const bannerSub = makeParagraph('Wedding & Event Music  ·  andershyattmusic.com', {
    spacingBefore: 0,
    spacingAfter: 2,
    lineSpacing: 1,
  })
  const bannerBottom = makeParagraph('', { spacingBefore: 0, spacingAfter: 0, lineSpacing: 0.5 })
  const banner = makeTable([[makeCell([bannerTop, bannerTitle, bannerSub, bannerBottom], 0)]])
  const info = makeTable(
    [
      ['Couple', 'Jack Prine & Sally Pine'],
      ['Event', 'Wedding'],
      ['Date', 'Monday, January 11, 2027'],
      ['Venue', 'HollyHedge Estate, New Hope, PA'],
      ['Timing', 'Music 4:00 PM – 10:00 PM  ·  Photo Booth 6:00 PM – 10:00 PM'],
    ],
    4,
  )
  const payment = makeTable(
    [
      ['Payment', 'Amount', 'Due'],
      ['Total', '$5,000', ''],
      ['Retainer', '$2,000', 'Due upon signing, to hold your date'],
      ['Remaining Balance', '$3,000', 'December 11, 2026, 1 month before your wedding'],
    ],
    4,
  )
  const contract = makeTable(
    [['ANDERS HYATT MUSIC\nLive Music  •  DJ  •  Photo Booth', 'CLIENT SERVICE AGREEMENT\nHuntingdon Valley, PA 19006']],
    8,
  )
  const after = makeParagraph('Collectively, all of the above people or businesses entering this Agreement will be referred to as the "Parties."', {
    spacingBefore: 10,
    spacingAfter: 6,
  })
  return makeBody([
    makeParagraph(''),
    banner,
    makeParagraph('Wedding Music Proposal', { spacingBefore: 14, spacingAfter: 2 }),
    makeParagraph('Prepared for Jack Prine & Sally Pine', { spacingAfter: 4 }),
    makeParagraph(''),
    info,
    makeParagraph(''),
    makeParagraph('Your Music & Services', { spacingBefore: 6, spacingAfter: 2 }),
    makeParagraph('{{PROPOSAL_SERVICES}}'),
    makeParagraph(''),
    makeParagraph('Investment & Payment Schedule', { spacingBefore: 6, spacingAfter: 2 }),
    makeParagraph(''),
    payment,
    makeParagraph(''),
    makeParagraph(
      'To lock in your date, review and sign the agreement on the next page, then submit your retainer. Once the contract is signed and the retainer is in, your date is officially yours.',
      { spacingBefore: 4 },
    ),
    makeParagraph(''),
    contract,
    after,
  ])
}

test('proposal services use compact cover spacing and a slightly smaller body size', () => {
  const body = makeBody([makeParagraph('{{PROPOSAL_SERVICES}}')])
  const items = api.contractProposalServices_(
    { templateKey: 'liveDj', packageId: 'trio', photoBooth: true, isWedding: true },
    {},
    { PB_HOURS: '4', PB_START_TIME: '6:00 PM', PB_END_TIME: '10:00 PM' },
  )
  assert.equal(api.contractFillProposalServices_(body, items), items.length)
  const header = body.getChild(0)
  const desc = body.getChild(1)
  const sub = body.getChild(2)
  const subdesc = body.getChild(3)
  assert.equal(header.editAsText().state.size, 12)
  assert.equal(header.spacingBefore, 2)
  assert.equal(desc.editAsText().state.size, 9.5)
  assert.equal(desc.spacingAfter, 1)
  assert.equal(sub.editAsText().state.size, 9.5)
  assert.equal(sub.spacingBefore, 1)
  assert.equal(subdesc.editAsText().state.size, 9.5)
  assert.equal(subdesc.spacingAfter, 1)
})

test('cover tighten shrinks page 1 spacing and leaves the contract letterhead alone', () => {
  const body = coverBody()
  api.contractTightenProposalCover_(body)

  const banner = body.getChild(1).asTable()
  const bannerCell = banner.getRow(0).getCell(0)
  assert.equal(bannerCell.paddingTop, 0)
  assert.equal(bannerCell.paddingBottom, 0)
  assert.equal(bannerCell.getChild(0).lineSpacing, 0.5)
  assert.equal(bannerCell.getChild(1).spacingBefore, 4)
  assert.equal(bannerCell.getChild(1).spacingAfter, 1)
  assert.equal(bannerCell.getChild(3).lineSpacing, 0.5)

  const title = body.items.find((child) => child.getText?.() === 'Wedding Music Proposal')
  const prepared = body.items.find((child) => child.getText?.() === 'Prepared for Jack Prine & Sally Pine')
  const servicesHeading = body.items.find((child) => child.getText?.() === 'Your Music & Services')
  const lock = body.items.find((child) => String(child.getText?.() || '').startsWith('To lock in your date'))
  const spacer = body.getChild(0)
  assert.equal(title.spacingBefore, 12)
  assert.equal(title.spacingAfter, 2)
  assert.equal(title.lineSpacing, 1)
  assert.equal(prepared.spacingAfter, 2)
  assert.equal(servicesHeading.spacingBefore, 3)
  assert.equal(lock.spacingBefore, 2)
  assert.equal(lock.fontSize(), 9.5)
  assert.equal(spacer.fontSize(), 4)

  const info = body.items.find((child) => child.kind === 'table' && child.getText().includes('HollyHedge'))
  assert.equal(info.getRow(0).getCell(0).paddingTop, 2.5)
  const payment = body.items.find((child) => child.kind === 'table' && child.getText().includes('Remaining Balance'))
  assert.equal(payment.getRow(3).getCell(2).paddingBottom, 2.5)

  const contract = body.items.find((child) => child.kind === 'table' && child.getText().includes('CLIENT SERVICE AGREEMENT'))
  assert.equal(contract.getRow(0).getCell(0).paddingTop, 8)
  const after = body.items.find((child) => String(child.getText?.() || '').startsWith('Collectively'))
  assert.equal(after.spacingBefore, 10)
  assert.equal(after.spacingAfter, 6)
})

test('photo booth covers stop tightening at the photo booth agreement letterhead', () => {
  const letterhead = makeTable([['ANDERS HYATT MUSIC', 'PHOTO BOOTH AGREEMENT']], 8)
  const body = makeBody([
    makeParagraph('Photo Booth Proposal', { spacingBefore: 14 }),
    makeParagraph('To lock in your date, review and sign the agreement on the next page, then submit your retainer. Once the contract is signed and the retainer is in, your date is officially yours.'),
    letterhead,
  ])
  api.contractTightenProposalCover_(body)
  assert.equal(letterhead.getRow(0).getCell(0).paddingTop, 8)
  const title = body.getChild(0)
  assert.equal(title.spacingBefore, 12)
  assert.equal(title.spacingAfter, 2)
  assert.equal(title.lineSpacing, 1)
})

test('cover tighten leaves the redesigned 1x1 banner table untouched', () => {
  const top = makeParagraph('', { spacingBefore: 0, spacingAfter: 0, lineSpacing: 0.5 })
  const name = makeParagraph('ANDERS HYATT MUSIC', { spacingBefore: 6, spacingAfter: 2, lineSpacing: 1 })
  const bottom = makeParagraph('', { spacingBefore: 0, spacingAfter: 0, lineSpacing: 0.5 })
  const banner = makeTable([[makeCell([top, name, bottom], 0)]])
  api.contractTightenCoverTable_(banner.asTable())
  const cell = banner.getRow(0).getCell(0)
  assert.equal(cell.paddingTop, 0)
  assert.equal(cell.paddingBottom, 0)
  assert.equal(top.lineSpacing, 0.5)
  assert.equal(bottom.lineSpacing, 0.5)
  assert.equal(name.spacingBefore, 6)
  assert.equal(name.spacingAfter, 2)
  assert.equal(source.includes('if (banner) return;'), true)
})

test('generateContractDraft_ tightens the cover after filling proposal services', () => {
  assert.match(source, /contractFillProposalServices_\(body, plan\.proposalServices \|\| \[\]\);[\s\S]*contractTightenProposalCover_\(body\);/)
})
