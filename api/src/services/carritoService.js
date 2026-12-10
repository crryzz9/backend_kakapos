const Carrito = require('../models/Carrito');
const CarritoProducte = require('../models/CarritoProducte');
const Producte = require('../models/Producte');
const AppError = require('../utils/AppError');

// Carrito del usuario; si aún no tiene, se crea (uno por usuario, índice único en usuariId)
const carritoDe = async (usuariId) =>
  Carrito.findOneAndUpdate(
    { usuariId },
    { $setOnInsert: { usuariId } },
    { upsert: true, new: true },
  );

// Líneas del carrito con el producto (y su categoría) populado, en el formato
// que ya usa el frontend: [{ producte, quantitat }]
const linies = async (carritoId) => {
  const files = await CarritoProducte.find({ carritoId }).populate({
    path: 'producteId',
    populate: { path: 'categoriaId', select: 'nom slug' },
  });
  return files
    .filter((f) => f.producteId) // si el producto se ha borrado, la línea se ignora
    .map((f) => ({ producte: f.producteId, quantitat: f.quantitat }));
};

const getCarrito = async (usuariId) => {
  const carrito = await carritoDe(usuariId);
  return linies(carrito._id);
};

// Añade «quantitat» unidades. Comprueba que el total en el carrito no supere el estoc.
const afegir = async (usuariId, { producteId, quantitat = 1 }) => {
  if (!Number.isInteger(quantitat) || quantitat < 1) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Les dades no són vàlides', [
      { field: 'quantitat', message: 'Ha de ser un enter positiu' },
    ]);
  }

  const producte = await Producte.findById(producteId); // id mal formado → CastError → 400
  if (!producte) throw new AppError(404, 'NOT_FOUND', 'Producte no trobat');

  const carrito = await carritoDe(usuariId);
  const linia = await CarritoProducte.findOne({ carritoId: carrito._id, producteId });
  const jaAlCarret = linia ? linia.quantitat : 0;

  if (producte.estoc === 0) {
    throw new AppError(409, 'SENSE_ESTOC', `${producte.nom} està esgotat`);
  }
  if (jaAlCarret + quantitat > producte.estoc) {
    const missatge = jaAlCarret
      ? `Només queden ${producte.estoc} unitats de ${producte.nom} i ja en tens ${jaAlCarret} al carret`
      : `Només queden ${producte.estoc} unitats de ${producte.nom}`;
    throw new AppError(409, 'ESTOC_INSUFICIENT', missatge, [
      { field: 'quantitat', message: `Màxim ${producte.estoc - jaAlCarret}` },
    ]);
  }

  // shortcut: el estoc se comprueba al añadir, no se reserva; dos peticiones simultáneas
  // podrían pasar los dos. Habrá que volver a comprobarlo (y descontarlo) al crear la comanda.
  await CarritoProducte.updateOne(
    { carritoId: carrito._id, producteId },
    { $inc: { quantitat }, $setOnInsert: { preuUnitat: producte.preu } },
    { upsert: true },
  );
  return linies(carrito._id);
};

// Fija la cantidad de un producto que ya está en el carrito (botones − y +)
const canviarQuantitat = async (usuariId, producteId, quantitat) => {
  if (!Number.isInteger(quantitat) || quantitat < 1) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Les dades no són vàlides', [
      { field: 'quantitat', message: 'Ha de ser un enter positiu (per treure el producte, fes servir DELETE)' },
    ]);
  }

  const producte = await Producte.findById(producteId);
  if (!producte) throw new AppError(404, 'NOT_FOUND', 'Producte no trobat');
  if (quantitat > producte.estoc) {
    throw new AppError(409, 'ESTOC_INSUFICIENT', `Només queden ${producte.estoc} unitats de ${producte.nom}`, [
      { field: 'quantitat', message: `Màxim ${producte.estoc}` },
    ]);
  }

  const carrito = await carritoDe(usuariId);
  const { matchedCount } = await CarritoProducte.updateOne(
    { carritoId: carrito._id, producteId },
    { quantitat },
  );
  if (!matchedCount) throw new AppError(404, 'NOT_FOUND', 'Aquest producte no és al carret');
  return linies(carrito._id);
};

// Quita del carrito todas las unidades de un producto
const treure = async (usuariId, producteId) => {
  const carrito = await carritoDe(usuariId);
  const { deletedCount } = await CarritoProducte.deleteOne({ carritoId: carrito._id, producteId });
  if (!deletedCount) throw new AppError(404, 'NOT_FOUND', 'Aquest producte no és al carret');
  return linies(carrito._id);
};

module.exports = { getCarrito, afegir, canviarQuantitat, treure };
