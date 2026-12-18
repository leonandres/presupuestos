/* Utilidades: formato de textos, números, monedas e identificadores */

// Limpia caracteres especiales para evitar errores o inyecciones al insertar texto en el HTML
const escaparHtml = texto =>
  String(texto ?? '').replace(/[&<>"']/g, caracter => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[caracter]));

// Convierte un número a formato de pesos argentinos sin decimales (ej: $ 18.000)
const formatearMoneda = monto =>
  (monto || 0).toLocaleString('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  });

// Convierte texto ingresado por el usuario a número decimal válido (acepta coma o punto)
const convertirANumero = valor =>
  parseFloat(String(valor).replace(',', '.')) || 0;

// Redondea un número a un máximo de 2 decimales
const redondearDosDecimales = numero =>
  Math.round(numero * 100) / 100;

// Genera un identificador único corto de 6 caracteres para materiales, tareas o presupuestos
const generarId = () =>
  Math.random().toString(36).slice(2, 8);

// Obtiene el año y mes actual en formato AAAA-MM (ej: 2026-12)
const MES_ACTUAL = new Date().toISOString().slice(0, 7);

// Clave bajo la cual se guardan los datos en el navegador (localStorage)
const CLAVE_ALMACENAMIENTO_LOCAL = 'obra_presupuestos_v1';

/* ---------- Alias de compatibilidad para el resto de los módulos ---------- */
const escapeHtml = escaparHtml;
const formatMoney = formatearMoneda;
const parseNumber = convertirANumero;
const round2 = redondearDosDecimales;
const newId = generarId;
const CURRENT_MONTH = MES_ACTUAL;
const LOCAL_STORAGE_KEY = CLAVE_ALMACENAMIENTO_LOCAL;