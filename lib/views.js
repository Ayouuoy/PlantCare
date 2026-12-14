const fs = require('node:fs/promises')
const path = require('node:path')

const student = 'Zhumabay Aikyn'
const labels = { normal: 'Normal watering', extra: 'Extra water', skip: 'Skip watering' }

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function page(title, content, photo = false) {
  return `<!doctype html>
  <html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} | Plant Care</title>
    <link rel="stylesheet" href="/style.css">
    <link rel="icon" href="data:,">
  </head>
  <body class="${photo ? 'calculator' : 'details'}">
    <header>
      <a class="logo" href="/">
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
          <path d="M15 28C15 14 6 18 2 5Q15 3 16 17Q17 4 31 2C30 17 19 16 17 23V28Z"/>
          <path d="M15 28Q12 18 3 18Q3 27 15 28Z"/>
        </svg>Plant Care
      </a>
      <nav>
        ${photo ? '' : '<a href="/">Calculator</a>'}
        ${title === 'History' ? '' : '<a href="/history">History</a>'}
        ${title === 'About' ? '' : '<a href="/about">About</a>'}
      </nav>
    </header>
    <main>${content}</main>
    ${photo ? '<img class="photo" src="/watering.jpg" alt="Watering a potted plant with a white watering can">' : ''}
    <footer>${student} &nbsp; · &nbsp; Student ID ${studentId}</footer>
  </body>
  </html>`
}

async function form(raw = {}, errors = {}) {
  const template = await fs.readFile(path.join(__dirname, '../public/index.html'), 'utf8')
  const fields = {
    potVolumeL: escapeHtml(raw.potVolumeL ?? ''),
    temperature: escapeHtml(raw.temperature ?? ''),
    warning: Object.keys(errors).length ? '<p class="error">400 · Check the marked fields.</p>' : ''
  }

  for (const type of ['succulent', 'tropical', 'herb']) {
    fields[type] = raw.plantType === type ? 'checked' : ''
  }
  for (const place of ['indoor', 'outdoor']) {
    fields[place] = raw.location === place ? 'selected' : ''
  }
  for (const rain of ['yes', 'no']) {
    fields[rain] = raw.rainExpected === rain ? 'selected' : ''
  }
  for (const [key, message] of Object.entries(errors)) {
    const inField = ['potVolumeL', 'temperature'].includes(key) && Number.isFinite(Number(raw[key]))
    const entered = raw[key] && !inField ? ' Entered: ' + escapeHtml(raw[key]) : ''
    fields[key + 'Error'] = `<small class="error">${message}${entered}</small>`
  }

  const html = template.replace(/{{(\w+)}}/g, (_, key) => fields[key] || '')
  return page('Watering calculator', html, true)
}

function resultPage(input, result) {
  const skip = result.category === 'skip'
  return page('Your watering plan', `
    <section class="card">
      <h1>Your watering plan</h1>
      <strong class="badge ${result.category}">${labels[result.category]}</strong>
      <div class="numbers">
        <p><b>${result.waterMl} mL</b>Per watering</p>
        <p><b>${result.intervalDays} ${skip ? 'day' : 'days'}</b>${skip ? 'Until next check' : 'Between waterings'}</p>
      </div>
      ${skip ? '<p>Rain is expected outside. Check again tomorrow.</p>' : ''}
      <dl>
        <dt>Plant type</dt><dd>${input.plantType}</dd>
        <dt>Pot volume</dt><dd>${input.potVolumeL} L</dd>
        <dt>Air temperature</dt><dd>${input.temperature} °C</dd>
        <dt>Location</dt><dd>${input.location}</dd>
        <dt>Rain expected?</dt><dd>${input.rainExpected}</dd>
      </dl>
      <a class="button" href="/">Calculate again</a>
      <a class="more" href="/history">Last 10 calculations</a>
    </section>`, true)
}

function historyPage(rows) {
  const items = rows.map(({ input, result, createdAt }) => `
    <li>
      <div><b>${escapeHtml(input.plantType)} · ${input.potVolumeL} L</b>
      <br>${input.temperature} °C · ${escapeHtml(input.location)} · Rain: ${escapeHtml(input.rainExpected)}
      <br><small>${new Date(createdAt).toUTCString()}</small></div>
      <div><b>${result.waterMl} mL · ${result.intervalDays} ${result.intervalDays === 1 ? "day" : "days"}</b>
      <br><span class="badge ${result.category}">${labels[result.category]}</span></div>
    </li>`).join('')

  return page('History', `<section class="card wide">
    <h1>Last 10 calculations</h1>
    ${rows.length ? '<ol>' + items + '</ol><a href="/api/history.csv">Download all as CSV</a>' : '<p>No calculations yet.</p>'}
  </section>`)
}

function aboutPage() {
  return page('About', `<section class="card wide">
    <h1>About Plant Care</h1>
    <p>Assignment 1 · Variant 22 · Plant Care and Smart Garden</p>
    <table>
      <thead><tr><th>Plant type</th><th>Water per litre</th><th>Interval</th></tr></thead>
      <tbody>
        <tr><td>Succulent</td><td>50 mL</td><td>14 days</td></tr>
        <tr><td>Tropical</td><td>150 mL</td><td>3 days</td></tr>
        <tr><td>Herb</td><td>200 mL</td><td>2 days</td></tr>
      </tbody>
    </table>
    <p>Each full 5 °C above 20 °C adds 10% of the base amount. If rain is expected outdoors, skip watering and check again tomorrow.</p>
  </section>`)
}

module.exports = { page, form, resultPage, historyPage, aboutPage }
