const fs = require('node:fs/promises')
const path = require('node:path')

const file = process.env.PLANTS_FILE || path.join(__dirname, '../data/plants.json')
let queue = Promise.resolve()

async function readAll() {
  const data = await fs.readFile(file, 'utf8')
  return JSON.parse(data)
}

function change(update) {
  const task = queue.then(async () => {
    const plants = await readAll()
    const result = update(plants)
    await fs.writeFile(file + '.tmp', JSON.stringify(plants, null, 2) + '\n')
    await fs.rename(file + '.tmp', file)
    return result
  })
  queue = task.catch(() => {})
  return task
}

module.exports = { readAll, change }
