const router = require('express').Router()
const calculator = require('../controllers/calculator.controller')
const validate = require('../middlewares/validate')
const schema = require('../lib/schemas')

router.get('/', calculator.form, validate(schema.calculator), calculator.calculate)

module.exports = router
