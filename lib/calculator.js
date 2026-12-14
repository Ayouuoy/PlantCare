const rates = { succulent: 0.05, tropical: 0.15, herb: 0.2 }
const intervals = { succulent: 14, tropical: 3, herb: 2 }

function calculate({ potVolumeL, plantType, temperature, location, rainExpected }) {
  if (location === 'outdoor' && rainExpected === 'yes') {
    return { waterMl: 0, intervalDays: 1, category: 'skip' }
  }

  const steps = Math.max(0, Math.floor((temperature - 20) / 5))
  const baseMl = potVolumeL * rates[plantType] * 1000
  const waterMl = baseMl * (1 + steps * 0.1)

  return {
    waterMl: Math.round(waterMl * 100) / 100,
    intervalDays: intervals[plantType],
    category: steps > 0 ? 'extra' : 'normal'
  }
}

module.exports = calculate
