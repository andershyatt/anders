import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(root, 'Code.gs'), 'utf8')

const ElementType = { PARAGRAPH: 'PARAGRAPH', TABLE: 'TABLE', TEXT: 'TEXT' }

function pad2(n) {
  return String(n).padStart(2, '0')
}

function makeText(initial) {
  const state = { text: String(initial), bold: false, color: '' }
  return {
    getText() {
      return state.text
    },
    isBold() {
      return state.bold
    },
    getForegroundColor() {
      return state.color
    },
    setBold(_start, _end, value) {
      state.bold = !!value
    },
    setForegroundColor(_start, _end, value) {
      state.color = value || ''
    },
    deleteText(start, endInclusive) {
      state.text = state.text.slice(0, start) + state.text.slice(endInclusive + 1)
    },
    insertText(index, value) {
      state.text = state.text.slice(0, index) + value + state.text.slice(index)
    },
  }
}

function makeParagraph(text) {
  const edit = makeText(text)
  const paragraph = {
    getType() {
      return ElementType.PARAGRAPH
    },
    asParagraph() {
      return paragraph
    },
    asText() {
      return edit
    },
    getText() {
      return edit.getText()
    },
    editAsText() {
      return edit
    },
    setSpacingBefore() {
      return paragraph
    },
    setSpacingAfter() {
      return paragraph
    },
    setLineSpacing() {
      return paragraph
    },
    setIndentStart() {
      return paragraph
    },
    setIndentFirstLine() {
      return paragraph
    },
  }
  return paragraph
}

function makeCell(lines) {
  const children = (Array.isArray(lines) ? lines : [lines]).map((line) => makeParagraph(line))
  const cell = {
    getNumChildren() {
      return children.length
    },
    getChild(index) {
      return children[index]
    },
    getText() {
      return children.map((child) => child.getText()).join('\n')
    },
  }
  return cell
}

function makeRow(cells) {
  const rowCells = cells.map((cell) => (cell && cell.getText ? cell : makeCell(cell)))
  return {
    getNumCells() {
      return rowCells.length
    },
    getCell(index) {
      return rowCells[index]
    },
    removeCell(index) {
      rowCells.splice(index, 1)
    },
  }
}

function makeTable(rows) {
  const tableRows = rows.map((row) => makeRow(row))
  const table = {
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
  }
  return table
}

function collectTextNodes(body) {
  const nodes = []
  for (let i = 0; i < body.getNumChildren(); i++) {
    const child = body.getChild(i)
    if (child.getType() === ElementType.PARAGRAPH) {
      nodes.push(child)
      continue
    }
    if (child.getType() !== ElementType.TABLE) continue
    const table = child.asTable()
    for (let r = 0; r < table.getNumRows(); r++) {
      const row = table.getRow(r)
      for (let c = 0; c < row.getNumCells(); c++) {
        const cell = row.getCell(c)
        for (let k = 0; k < cell.getNumChildren(); k++) nodes.push(cell.getChild(k))
      }
    }
  }
  return nodes
}

function makeBody(children) {
  const items = children.slice()
  const body = {
    getNumChildren() {
      return items.length
    },
    getChild(index) {
      return items[index]
    },
    removeChild(child) {
      const index = items.indexOf(child)
      if (index !== -1) items.splice(index, 1)
    },
    getText() {
      return items
        .map((child) => {
          if (child.getType() === ElementType.PARAGRAPH) return child.getText()
          if (child.getType() !== ElementType.TABLE) return ''
          const table = child.asTable()
          const rows = []
          for (let r = 0; r < table.getNumRows(); r++) {
            const row = table.getRow(r)
            const cells = []
            for (let c = 0; c < row.getNumCells(); c++) cells.push(row.getCell(c).getText())
            rows.push(cells.join('\t'))
          }
          return rows.join('\n')
        })
        .join('\n')
    },
    findText(pattern) {
      const re = new RegExp(pattern)
      for (const node of collectTextNodes(body)) {
        const text = node.getText()
        const match = re.exec(text)
        if (!match) continue
        return {
          getElement() {
            return node
          },
          getStartOffset() {
            return match.index
          },
          getEndOffsetInclusive() {
            return match.index + match[0].length - 1
          },
        }
      }
      return null
    },
  }
  return body
}

function signatureTable({ columns, clientLabel, client2Label }) {
  const header = ['ARTIST SIGNATURE', columns === 3 ? 'CLIENT 1 SIGNATURE' : 'CLIENT SIGNATURE']
  const labels = [
    ['Artist', '{{ARTIST_NAME}}'],
    [clientLabel, '{{CLIENT_FULL_NAME}}'],
  ]
  if (columns === 3) {
    header.push('CLIENT 2 SIGNATURE')
    labels.push([client2Label || 'Client 2', '{{CLIENT_2_FULL_NAME}}'])
  }
  return makeTable([header, labels])
}

function clientInfoParagraph() {
  return makeParagraph('{{CLIENT_FULL_NAME}}\n{{CLIENT_2_FULL_NAME}}\n{{CLIENT_EMAIL}}')
}

function contractBody(options) {
  return makeBody([clientInfoParagraph(), signatureTable(options)])
}

function tableSnapshot(body) {
  for (let i = 0; i < body.getNumChildren(); i++) {
    const child = body.getChild(i)
    if (child.getType() !== ElementType.TABLE) continue
    const table = child.asTable()
    const header = []
    const labels = []
    const headerRow = table.getRow(0)
    const labelRow = table.getRow(1)
    for (let c = 0; c < headerRow.getNumCells(); c++) header.push(headerRow.getCell(c).getText())
    for (let c = 0; c < labelRow.getNumCells(); c++) labels.push(labelRow.getCell(c).getText())
    return { cols: headerRow.getNumCells(), header, labels }
  }
  return null
}

function makeFolder(name, children = {}) {
  const folder = {
    name,
    children,
    getName() {
      return name
    },
    getUrl() {
      return 'https://drive.google.com/drive/folders/' + encodeURIComponent(name)
    },
    isTrashed() {
      return false
    },
    getFoldersByName(want) {
      const found = children[want] ? [children[want]] : []
      let i = 0
      return {
        hasNext() {
          return i < found.length
        },
        next() {
          return found[i++]
        },
      }
    },
    getFolders() {
      const found = Object.values(children)
      let i = 0
      return {
        hasNext() {
          return i < found.length
        },
        next() {
          return found[i++]
        },
      }
    },
    createFolder(childName) {
      const created = makeFolder(childName)
      children[childName] = created
      return created
    },
  }
  return folder
}

function loadApi({ body } = {}) {
  const docs = new Map()
  const contractFolder = makeFolder('Contract')
  const bookingFolder = makeFolder('2027-06-12 – Jordan Hale & Sam Ortiz Wedding', { Contract: contractFolder })
  const bookings = makeFolder('Bookings', {
    '2027-06-12 – Jordan Hale & Sam Ortiz Wedding': bookingFolder,
    '2027-06-12 – Jordan Hale Party': makeFolder('2027-06-12 – Jordan Hale Party', {
      Contract: makeFolder('Contract'),
    }),
  })

  const context = {
    Utilities: {
      formatDate(date, _tz, pattern) {
        if (pattern === 'yyyy-MM-dd') {
          return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate())
        }
        if (pattern === 'EEEE, MMMM d, yyyy') {
          const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
          const months = [
            'January',
            'February',
            'March',
            'April',
            'May',
            'June',
            'July',
            'August',
            'September',
            'October',
            'November',
            'December',
          ]
          return weekdays[date.getUTCDay()] + ', ' + months[date.getUTCMonth()] + ' ' + date.getUTCDate() + ', ' + date.getUTCFullYear()
        }
        return '2027-06-12'
      },
    },
    Logger: { log() {} },
    SpreadsheetApp: {},
    MailApp: {},
    GmailApp: {},
    DocumentApp: {
      ElementType,
      openById(id) {
        const docBody = docs.get(id)
        return {
          getBody() {
            return docBody
          },
          getHeader() {
            return null
          },
          getFooter() {
            return null
          },
          getUrl() {
            return 'https://docs.google.com/document/d/' + id + '/edit'
          },
          saveAndClose() {},
        }
      },
    },
    DriveApp: {
      getFolderById() {
        return bookings
      },
      getFileById() {
        return {
          makeCopy() {
            const id = 'doc-' + (docs.size + 1)
            docs.set(id, body)
            return {
              getId() {
                return id
              },
            }
          },
        }
      },
    },
  }
  vm.createContext(context)
  vm.runInContext(source, context)
  return context
}

test('wedding helper rewrites a 2-column CLIENT SIGNATURE table', () => {
  const api = loadApi()
  const body = contractBody({ columns: 2, clientLabel: 'Client' })
  const changed = api.contractWeddingSignature_(body, 'Jordan Hale or Sam Ortiz')
  const table = tableSnapshot(body)

  assert.equal(changed, 1)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT SIGNATURE'])
  assert.equal(table.labels[1], 'Either client may sign\nJordan Hale or Sam Ortiz')
  assert.equal(body.getChild(0).getText(), '{{CLIENT_FULL_NAME}}\n{{CLIENT_2_FULL_NAME}}\n{{CLIENT_EMAIL}}')
})

test('wedding helper still converts a legacy 3-column CLIENT 1 / CLIENT 2 table', () => {
  const api = loadApi()
  const body = contractBody({ columns: 3, clientLabel: 'Client 1' })
  const changed = api.contractWeddingSignature_(body, 'Jordan Hale or Sam Ortiz')
  const table = tableSnapshot(body)

  assert.equal(changed, 1)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT SIGNATURE'])
  assert.equal(table.labels[1], 'Either client may sign\nJordan Hale or Sam Ortiz')
  assert.equal(table.header.includes('CLIENT 2 SIGNATURE'), false)
})

test('wedding helper does not rewrite Either client may sign or nearby Client text', () => {
  const api = loadApi()
  const body = makeBody([
    makeTable([
      ['ARTIST SIGNATURE', 'CLIENT SIGNATURE'],
      [
        ['Artist', '{{ARTIST_NAME}}'],
        ['Either client may sign', 'Client Email', '{{CLIENT_FULL_NAME}}'],
      ],
    ]),
  ])

  api.contractWeddingSignature_(body, 'Jordan Hale or Sam Ortiz')
  const table = tableSnapshot(body)
  assert.equal(table.labels[1], 'Either client may sign\nClient Email\nJordan Hale or Sam Ortiz')

  api.contractWeddingSignature_(body, 'Jordan Hale or Sam Ortiz')
  assert.equal(tableSnapshot(body).labels[1], 'Either client may sign\nClient Email\nJordan Hale or Sam Ortiz')
})

test('single-signer helper removes CLIENT 2 from a 2-column template client block', () => {
  const api = loadApi()
  const body = contractBody({ columns: 2, clientLabel: 'Client' })
  const removed = api.contractRemoveClient2_(body)
  const table = tableSnapshot(body)

  assert.equal(removed, 0)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT SIGNATURE'])
  assert.equal(table.labels[1], 'Client\n{{CLIENT_FULL_NAME}}')
  assert.equal(body.getChild(0).getText(), '{{CLIENT_FULL_NAME}}\n{{CLIENT_EMAIL}}')
})

test('single-signer helper still drops the CLIENT 2 column on a legacy 3-column table', () => {
  const api = loadApi()
  const body = contractBody({ columns: 3, clientLabel: 'Client 1' })
  const removed = api.contractRemoveClient2_(body)
  const table = tableSnapshot(body)

  assert.equal(removed, 1)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT 1 SIGNATURE'])
  assert.equal(table.labels[1], 'Client 1\n{{CLIENT_FULL_NAME}}')
  assert.equal(body.getChild(0).getText(), '{{CLIENT_FULL_NAME}}\n{{CLIENT_EMAIL}}')
})

test('exact Client replacement leaves Client 1 and other Client lines unchanged', () => {
  const api = loadApi()
  const cell = makeCell(['Client 1', 'Client Email', 'Client'])
  assert.equal(api.contractReplaceInCell_(cell, 'Client', 'Either client may sign', true), true)
  assert.equal(cell.getText(), 'Client 1\nClient Email\nEither client may sign')
})

function draftInput(overrides) {
  return {
    packageId: 'ben',
    coupleNames: 'Jordan Hale & Sam Ortiz',
    email: 'jordan@example.com',
    eventDate: '2027-06-12',
    lookup: false,
    photoBooth: true,
    bookingFolderName: '2027-06-12 – Jordan Hale & Sam Ortiz Wedding',
    ...overrides,
  }
}

test('generateContractDraft_ updates a 2-column wedding template', () => {
  const body = contractBody({ columns: 2, clientLabel: 'Client' })
  const api = loadApi({ body })
  const result = api.generateContractDraft_(
    draftInput({
      eventType: 'Wedding',
      clientFullName: 'Jordan Hale',
      client2FullName: 'Sam Ortiz',
    }),
  )
  const table = tableSnapshot(body)

  assert.equal(result.ok, true)
  assert.equal(result.weddingSignature, true)
  assert.equal(result.client2Removed, false)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT SIGNATURE'])
  assert.equal(table.labels[1], 'Either client may sign\nJordan Hale or Sam Ortiz')
  assert.equal(body.getChild(0).getText().includes('Sam Ortiz'), true)
  assert.equal(body.getChild(0).getText().includes('{{CLIENT_2_FULL_NAME}}'), false)
})

test('generateContractDraft_ updates a legacy 3-column wedding template', () => {
  const body = contractBody({ columns: 3, clientLabel: 'Client 1' })
  const api = loadApi({ body })
  const result = api.generateContractDraft_(
    draftInput({
      eventType: 'Wedding',
      clientFullName: 'Jordan Hale',
      client2FullName: 'Sam Ortiz',
    }),
  )
  const table = tableSnapshot(body)

  assert.equal(result.weddingSignature, true)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT SIGNATURE'])
  assert.equal(table.labels[1], 'Either client may sign\nJordan Hale or Sam Ortiz')
})

test('generateContractDraft_ keeps a 2-column single-signer party template and drops Client 2', () => {
  const body = contractBody({ columns: 2, clientLabel: 'Client' })
  const api = loadApi({ body })
  const result = api.generateContractDraft_(
    draftInput({
      eventType: 'Party',
      coupleNames: 'Jordan Hale',
      clientFullName: 'Jordan Hale',
      bookingFolderName: '2027-06-12 – Jordan Hale Party',
    }),
  )
  const table = tableSnapshot(body)

  assert.equal(result.weddingSignature, false)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT SIGNATURE'])
  assert.equal(table.labels[1], 'Client\nJordan Hale')
  assert.equal(body.getChild(0).getText(), 'Jordan Hale\njordan@example.com')
})

test('generateContractDraft_ still drops Client 2 on a legacy 3-column single-signer party template', () => {
  const body = contractBody({ columns: 3, clientLabel: 'Client 1' })
  const api = loadApi({ body })
  const result = api.generateContractDraft_(
    draftInput({
      eventType: 'Party',
      coupleNames: 'Jordan Hale',
      clientFullName: 'Jordan Hale',
      bookingFolderName: '2027-06-12 – Jordan Hale Party',
    }),
  )
  const table = tableSnapshot(body)

  assert.equal(result.client2Removed, true)
  assert.equal(table.cols, 2)
  assert.deepEqual(table.header, ['ARTIST SIGNATURE', 'CLIENT 1 SIGNATURE'])
  assert.equal(table.labels[1], 'Client 1\nJordan Hale')
  assert.equal(body.getChild(0).getText(), 'Jordan Hale\njordan@example.com')
})
