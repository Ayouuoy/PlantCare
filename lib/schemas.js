const plant = {
  nickname: { type: 'string', required: true, min: 2, max: 60 },
  species: { type: 'string', required: true, min: 2, max: 100 },
  location: { type: 'enum', required: true, options: ['indoor', 'outdoor'] },
  potVolumeL: { type: 'number', required: true, min: 0.01, max: 1000 },
  lastWateredAt: { type: 'date', required: true },
  sunlight: { type: 'enum', required: true, options: ['low', 'medium', 'high'] }
}

const filters = {
  q: { type: 'string', max: 100 },
  location: { ...plant.location, required: false, allowEmpty: true },
  sort: { type: 'enum', options: ['nickname', 'species', 'potVolumeL', 'lastWateredAt'], default: 'nickname' },
  order: { type: 'enum', options: ['asc', 'desc'], default: 'asc' },
  page: { type: 'integer', min: 1, max: 100000, default: 1 },
  limit: { type: 'integer', min: 1, max: 100 }
}

const calculator = {
  potVolumeL: plant.potVolumeL,
  temperature: { type: 'number', required: true, min: -50, max: 60 },
  plantType: { type: 'enum', required: true, options: ['succulent', 'tropical', 'herb'] },
  location: plant.location,
  rainExpected: { type: 'enum', required: true, options: ['yes', 'no'] }
}

module.exports = { plant, filters, calculator }
