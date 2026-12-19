const router = require('express').Router()
const plants = require('../controllers/plants.controller')
const validate = require('../middlewares/validate')
const loadItem = require('../middlewares/load-item')
const schema = require('../lib/schemas')

router.get('/', validate(schema.filters), plants.list)
router.get('/new', plants.form)
router.post('/', plants.form, validate(schema.plant), plants.save)
router.get('/:id', loadItem, plants.show)
router.get('/:id/edit', loadItem, plants.form)
router.post('/:id', loadItem, plants.form, validate(schema.plant), plants.save)
router.post('/:id/delete', loadItem, plants.remove)

module.exports = router
