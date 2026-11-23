// Constantes y utilidades del módulo de canchas (rubro "cancha").
// Las reglas de verdad viven en el backend (services/canchas/reglas.js);
// acá solo están las etiquetas, colores y atajos de la interfaz.
export { hoyChile, sumarDias, fechaLarga, capitalizar, mensajeError, telLink, whatsappLink } from "utils/reservasMesa";

// Colores de cancha: pasto, líneas blancas y el amarillo de la pelota / tarjeta
export const COLORES_CANCHA = {
  pasto: "#0b7a3e",
  pastoOscuro: "#064e27",
  pastoNoche: "#04331a",
  linea: "#ffffff",
  amarillo: "#ffd23f",
  amarilloOscuro: "#e0b000",
  fondo: "#f2f7f3",
  texto: "#0f2418",
  suave: "#5b6f62",
};

export const ESTADOS_CANCHA = {
  pendiente: { label: "Por confirmar", color: "warning", hex: "#f59e0b" },
  confirmada: { label: "Confirmada", color: "success", hex: "#0b7a3e" },
  completada: { label: "Jugada", color: "secondary", hex: "#64748b" },
  no_asistio: { label: "No llegaron", color: "dark", hex: "#334155" },
  cancelada: { label: "Cancelada", color: "danger", hex: "#dc2626" },
};

export const PAGOS_CANCHA = {
  pendiente: { label: "Sin pagar", hex: "#dc2626" },
  abonado: { label: "Abonado", hex: "#f59e0b" },
  pagado: { label: "Pagado", hex: "#0b7a3e" },
};

// Botones rápidos por estado (transiciones válidas del backend)
export const ACCIONES_CANCHA = {
  pendiente: [{ hacia: "confirmada", label: "Confirmar", color: "success" }],
  confirmada: [
    { hacia: "completada", label: "Jugaron", color: "secondary", soloPasada: true },
    { hacia: "no_asistio", label: "No llegaron", color: "dark", soloPasada: true },
  ],
  no_asistio: [{ hacia: "completada", label: "Sí jugaron", color: "secondary" }],
  completada: [],
  cancelada: [],
};

export const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const DIAS_LARGOS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export const clp = (n) => `$${Math.round(Number(n) || 0).toLocaleString("es-CL")}`;

export const diaDe = (fecha) => {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
};

/** "2026-11-23" → { dia: "Lun", num: 23, mes: "nov" } */
export const partesFecha = (fecha) => {
  const [, m, d] = fecha.split("-").map(Number);
  return { dia: DIAS_CORTOS[diaDe(fecha)], num: d, mes: MESES_CORTOS[m - 1] };
};

/** "2026-11" → "Noviembre 2026" */
export const nombreMes = (mes) => {
  const [a, m] = mes.split("-").map(Number);
  return `${MESES[m - 1].charAt(0).toUpperCase()}${MESES[m - 1].slice(1)} ${a}`;
};

export const sumarMeses = (mes, n) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

/** Lunes de la semana de una fecha. */
export const lunesDe = (fecha) => {
  const d = diaDe(fecha);
  const [y, m, dd] = fecha.split("-").map(Number);
  const f = new Date(Date.UTC(y, m - 1, dd - ((d + 6) % 7), 12));
  return f.toISOString().slice(0, 10);
};

export const tipoTexto = (r) => (r.tipo === "completa" ? "Cancha completa" : `Media cancha ${r.lados?.[0] || ""}`.trim());

/** Fin de la hora: "22:00" → "23:00" */
export const horaFin = (hora) => (hora ? `${String((Number(String(hora).slice(0, 2)) + 1) % 24).padStart(2, "0")}:00` : "");

export const esCelularChile = (tel) => /^(56)?9\d{8}$/.test(String(tel || "").replace(/\D/g, ""));
export const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || "").trim());

// Tema de fábrica de los recintos (verde cancha) cuando el negocio todavía
// no configuró sus colores en Configuración → Colores. Mismo formato que
// TEMA_DEFAULT de utils/temaEmpresa.js.
export const TEMA_CANCHA = {
  primary: "#1f8a4c",
  primaryLight: "#e5f4ea",
  primaryDark: "#166b3a",
  secondary: "#2dce89",
  softBg: "#f4f8f5",
  heroBg: "linear-gradient(150deg, #123d26 0%, #1f8a4c 100%)",
  textDark: "#172b4d",
  textMuted: "#8898aa",
  variant: "dark",
};

/** "Lun a Vie · 19:00 a 23:00" a partir del horario configurado. */
export const resumenHorario = (horario = []) => {
  const activos = horario.filter((h) => h.activo);
  if (!activos.length) return "";
  const mismos = activos.every((h) => h.desde === activos[0].desde && h.hasta === activos[0].hasta);
  const dias = activos.map((h) => h.dia);
  const seguidos = dias.every((d, i) => i === 0 || d === dias[i - 1] + 1);
  const tramo = seguidos && dias.length > 2 ? `${DIAS_CORTOS[dias[0]]} a ${DIAS_CORTOS[dias[dias.length - 1]]}` : dias.map((d) => DIAS_CORTOS[d]).join(", ");
  return mismos ? `${tramo} · ${activos[0].desde} a ${horaFin(activos[0].hasta)}` : tramo;
};
