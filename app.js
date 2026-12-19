const express = require('express')
const path = require('node:path')
const app = express()

app.set('view engine', 'ejs')
app.set('views', path.join(__dirname, 'views'))
app.locals.student = 'Zhumabay Aikyn'

app.use(express.urlencoded({ extended: false }))
app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))
app.use(require('./middlewares/logger'))
app.use('/', require('./routes/pages.routes'))
app.use('/plants', require('./routes/plants.routes'))
app.use('/api', require('./routes/api.routes'))
app.use('/calculator', require('./routes/calculator.routes'))
app.use(require('./middlewares/not-found'))
app.use(require('./middlewares/error-handler'))

module.exports = app
