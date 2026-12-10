const carritoService = require('../services/carritoService');

// Todas las rutas son protegidas: el middleware autenticar ya ha puesto req.usuari

// GET /api/carrito
const getCarrito = async (req, res, next) => {
  try {
    const linies = await carritoService.getCarrito(req.usuari.id);
    res.status(200).json({ success: true, data: linies });
  } catch (error) {
    next(error);
  }
};

// POST /api/carrito  { producteId, quantitat? }
const afegir = async (req, res, next) => {
  try {
    const linies = await carritoService.afegir(req.usuari.id, req.body ?? {});
    res.status(200).json({ success: true, data: linies });
  } catch (error) {
    next(error);
  }
};

// PUT /api/carrito/:producteId  { quantitat }
const canviarQuantitat = async (req, res, next) => {
  try {
    const linies = await carritoService.canviarQuantitat(req.usuari.id, req.params.producteId, req.body?.quantitat);
    res.status(200).json({ success: true, data: linies });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/carrito/:producteId
const treure = async (req, res, next) => {
  try {
    const linies = await carritoService.treure(req.usuari.id, req.params.producteId);
    res.status(200).json({ success: true, data: linies });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCarrito, afegir, canviarQuantitat, treure };
