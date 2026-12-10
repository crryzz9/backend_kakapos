const express = require('express');
const router = express.Router();
const carritoController = require('../controllers/carritoController');
const autenticar = require('../middleware/auth');

// Cada usuario solo ve y modifica su propio carrito
router.use(autenticar);

router.get('/', carritoController.getCarrito);
router.post('/', carritoController.afegir);
router.put('/:producteId', carritoController.canviarQuantitat);
router.delete('/:producteId', carritoController.treure);

module.exports = router;
