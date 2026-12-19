const router = require('express').Router()
const plants = require('../controllers/plants.controller')
const calculator = require('../controllers/calculator.controller')
const validate = require('../middlewares/validate')
const loadItem = require('../middlewares/load-item')
const schema = require('../lib/schemas')

router.get('/plants', validate(schema.filters), plants.list)
router.get('/plants/:id', loadItem, plants.show)
router.get('/calculate', validate(schema.calculator), calculator.calculate)

module.exports = router
