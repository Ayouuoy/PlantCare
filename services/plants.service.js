const { randomUUID } = require('node:crypto')
const repository = require('../models/plants.repository')

async function find(id) {
  const plants = await repository.readAll()
  return plants.find(plant => plant.id === id)
}

async function list({ q, location, sort, order, page, limit }) {
  let plants = await repository.readAll()
  if (q) {
    const term = q.toLowerCase()
    plants = plants.filter(p => [p.nickname, p.species, p.location, p.sunlight]
      .some(text => text.toLowerCase().includes(term)))
  }
  if (location) plants = plants.filter(p => p.location === location)

  plants.sort((a, b) => {
    if (sort === 'potVolumeL') return a[sort] - b[sort]
    return a[sort].localeCompare(b[sort], 'en', { sensitivity: 'base' })
  })
  if (order === 'desc') plants.reverse()

  const total = plants.length
  if (limit) {
    const start = (page - 1) * limit
    plants = plants.slice(start, start + limit)
  }
  return { plants, total }
}

function save(values, id) {
  return repository.change(plants => {
    const duplicate = plants.some(p =>
      p.id !== id && p.nickname.toLowerCase() === values.nickname.toLowerCase())
    if (duplicate) {
      const err = new Error('This nickname is already taken. Choose another one.')
      err.name = 'DuplicateNickname'
      throw err
    }

    const now = new Date().toISOString()
    if (id) {
      const plant = plants.find(p => p.id === id)
      if (!plant) return null
      Object.assign(plant, values, { updatedAt: now })
      return plant
    }

    const plant = { id: randomUUID(), ...values, createdAt: now, updatedAt: now }
    plants.push(plant)
    return plant
  })
}

function remove(id) {
  return repository.change(plants => {
    const index = plants.findIndex(p => p.id === id)
    if (index < 0) return false
    plants.splice(index, 1)
    return true
  })
}

module.exports = { find, list, save, remove }
