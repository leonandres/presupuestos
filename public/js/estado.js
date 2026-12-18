/* Estado de la aplicación, datos de ejemplo y precios por mes */
function datosEjemplo() {
  const materials = [
    ['Arena',               'm³',           10,   3,  18000],
    ['Cemento',             'bolsa 50 kg',  40,  10,  9500],
    ['Cal',                 'bolsa 25 kg',  20,   5,  6000],
    ['Pintura látex 20 L',  'balde',        4,    2,  85000],
    ['Esmalte sintético 4 L', 'lata',       3,    1,  38000],
    ['Enduido 20 L',        'balde',        3,    1,  42000],
    ['Lija',                'un',           30,  10,    900]
  ].map(([name, unit, stock, minStock, price]) => ({
    id: newId(),
    name,
    unit,
    stock,
    minStock,
    priceHistory: { [CURRENT_MONTH]: price }
  }));

  const idMaterialQueEmpiezaCon = prefijo =>
    materials.find(material => material.name.startsWith(prefijo)).id;

  const tasks = [
    {
      id: newId(),
      name: 'Pintura pared',
      unit: 'm²',
      laborPerUnit: 3000,
      hoursPerUnit: 0.3,
      materials: [
        { materialId: idMaterialQueEmpiezaCon('Pintura látex'), quantityPerUnit: 0.012 },
        { materialId: idMaterialQueEmpiezaCon('Lija'), quantityPerUnit: 0.05 }
      ]
    },
    {
      id: newId(),
      name: 'Pintura látex (cielorraso)',
      unit: 'm²',
      laborPerUnit: 3500,
      hoursPerUnit: 0.4,
      materials: [
        { materialId: idMaterialQueEmpiezaCon('Pintura látex'), quantityPerUnit: 0.014 },
        { materialId: idMaterialQueEmpiezaCon('Enduido'), quantityPerUnit: 0.02 }
      ]
    },
    {
      id: newId(),
      name: 'Pintura puerta',
      unit: 'un',
      laborPerUnit: 25000,
      hoursPerUnit: 3,
      materials: [
        { materialId: idMaterialQueEmpiezaCon('Esmalte'), quantityPerUnit: 0.25 },
        { materialId: idMaterialQueEmpiezaCon('Lija'), quantityPerUnit: 2 }
      ]
    }
  ];

  const budgets = [
    {
      id: newId(),
      name: 'Ejemplo: pintura departamento',
      client: '',
      includeMaterials: true,
      overheadPercent: 0,
      showPrices: true,
      clientSuppliedMaterialIds: [],
      lines: [
        { taskId: tasks[0].id, quantity: 80 },
        { taskId: tasks[2].id, quantity: 4 }
      ]
    }
  ];

  return { materials, tasks, budgets, currentBudgetId: budgets[0].id };
}

let state = { ...datosEjemplo(), month: CURRENT_MONTH, tab: 'materials' };
let saveTimer = null;

/* ---------- precios ---------- */
const buscarMaterial = idMaterial =>
  state.materials.find(material => material.id == idMaterial);

// Precio vigente en un mes: el último cargado hasta ese mes (si no hay, el primero registrado).
function obtenerPrecioVigente(material, mes = state.month) {
  const historial = material.priceHistory || {};
  const meses = Object.keys(historial).sort();
  let precio = null;

  for (const mesRegistrado of meses) {
    if (mesRegistrado <= mes) precio = historial[mesRegistrado];
  }
  if (precio === null && meses.length) precio = historial[meses[0]];

  return precio || 0;
}

// Igual que obtenerPrecioVigente, pero devuelve 0 si el mes es anterior al primer precio cargado.
function obtenerPrecioEnMes(material, mes) {
  const historial = material.priceHistory || {};
  let precio = null;

  for (const mesRegistrado of Object.keys(historial).sort()) {
    if (mesRegistrado <= mes) precio = historial[mesRegistrado];
  }

  return precio || 0;
}

function desplazarMes(mes, desplazamiento) {
  const [anio, numeroMes] = mes.split('-').map(Number);
  const fecha = new Date(anio, numeroMes - 1 + desplazamiento, 1);
  return fecha.getFullYear() + '-' + String(fecha.getMonth() + 1).padStart(2, '0');
}

/* ---------- alias de compatibilidad ---------- */
const sampleData = datosEjemplo;
const findMaterial = buscarMaterial;
const priceOf = obtenerPrecioVigente;
const priceAtMonth = obtenerPrecioEnMes;
const shiftMonth = desplazarMes;