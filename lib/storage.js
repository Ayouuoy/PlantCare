const fs = require('node:fs/promises')
const path = require('node:path')

const folder = path.join(__dirname, '..', 'data')
const file = path.join(folder, 'history.json')
let queue = Promise.resolve()

function enqueue(task) {
  const result = queue.then(task)
  queue = result.catch(() => {})
  return result
}

async function readHistory() {
  try {
    const rows = JSON.parse(await fs.readFile(file, 'utf8'))
    if (!Array.isArray(rows) || rows.some(row => !row?.id || !row.input || !row.result || !row.createdAt)) {
      throw new Error('Invalid history file')
    }
    return rows
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    await fs.mkdir(folder, { recursive: true })
    await fs.writeFile(file, '[]')
    return []
  }
}

function getHistory(limit) {
  return enqueue(async () => {
    const rows = await readHistory()
    return rows.reverse().slice(0, limit)
  })
}

function addRecord(record) {
  return enqueue(async () => {
    const rows = await readHistory()
    rows.push(record)
    await fs.writeFile(file, JSON.stringify(rows, null, 2))
  })
}

function clearHistory() {
  return enqueue(async () => {
    await readHistory()
    await fs.writeFile(file, '[]')
  })
}

module.exports = { getHistory, addRecord, clearHistory }
