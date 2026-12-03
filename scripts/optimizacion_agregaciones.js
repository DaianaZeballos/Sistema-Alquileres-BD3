// ============================================================================
// FASE 3 (UNIDAD III): INDEXACIÓN Y AGREGACIONES - SISTEMA DE ALQUILERES
// ============================================================================
// Nota: Posicionarse previamente en la base con: use SistemaAlquileres

// --- 1. OPTIMIZACIÓN CON ÍNDICES ---

// Paso A: Medir rendimiento SIN índice (COLLSCAN - examina todos los documentos)
db.inmuebles.find({ estado: "Disponible" }).explain("executionStats").executionStats

// Paso B: Crear índice compuesto sobre los campos más consultados (estado y tipo)
db.inmuebles.createIndex({ estado: 1, tipo: 1 })

// Paso C: Verificar los índices activos en la colección
db.inmuebles.getIndexes()

// Paso D: Medir rendimiento CON índice (IXSCAN/FETCH - examina solo los coincidentes)
db.inmuebles.find({ estado: "Disponible" }).explain("executionStats").executionStats


// --- 2. AGREGACIONES (AGGREGATION PIPELINE) ---

// Agregación 1: Reporte financiero de contratos vigentes ($match + $group)
// Negocio: Calcula cantidad de contratos activos, recaudación mensual total y promedio.
db.contratos.aggregate([
  { $match: { estado_contrato: "Vigente" } },
  {
    $group: {
      _id: "$estado_contrato",
      cantidad_contratos: { $sum: 1 },
      recaudacion_mensual_total: { $sum: "$condiciones.monto_base" },
      alquiler_promedio: { $avg: "$condiciones.monto_base" }
    }
  }
])

// Agregación 2: Listado de cobro cruzando Contratos con Inquilinos ($lookup)
// Negocio: Resuelve la referencia inquilino_id para mostrar nombre, DNI y monto a cobrar.
db.contratos.aggregate([
  { $match: { estado_contrato: "Vigente" } },
  {
    $lookup: {
      from: "inquilinos",
      localField: "inquilino_id",
      foreignField: "_id",
      as: "datos_inquilino"
    }
  },
  { $unwind: "$datos_inquilino" },
  {
    $project: {
      _id: 0,
      contrato: "$_id",
      inmueble: "$inmueble_id",
      inquilino: "$datos_inquilino.nombre",
      dni: "$datos_inquilino.dni",
      monto_mensual: "$condiciones.monto_base"
    }
  }
])