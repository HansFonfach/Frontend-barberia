// Celulares chilenos, igual en todo el sistema:
//  - En pantalla el "+56 9" va fijo y la persona escribe solo los 8 números.
//  - Se guarda como "569XXXXXXXX" (lo mismo que deja el backend en
//    utils/telefono.js), así un número nunca queda distinto en dos lados.
//  - Mientras faltan números, el valor son solo los dígitos escritos (menos
//    de 8): así cualquier validación de "al menos 8 dígitos" lo rechaza.
export const PREFIJO_CELULAR = "+56 9";

/** Los 8 dígitos del celular, venga como venga ("+56 9 1234 5678", "912345678", "56912345678"...). */
export const digitosCelular = (valor) => {
  const d = String(valor ?? "").replace(/\D/g, "");
  if (d.length <= 8) return d;
  if (d.length === 9 && d.startsWith("9")) return d.slice(1);
  if (d.length === 11 && d.startsWith("569")) return d.slice(3);
  if (d.length === 12 && d.startsWith("5699")) return d.slice(4);
  return d.slice(-8);
};

/** Valor a guardar: "569XXXXXXXX" si está completo; si no, los dígitos escritos. */
export const valorCelular = (digitos) => {
  const d = String(digitos ?? "").replace(/\D/g, "").slice(0, 8);
  return d.length === 8 ? `569${d}` : d;
};

export const celularCompleto = (valor) => digitosCelular(valor).length === 8;

/** "56912345678" → "+56 9 1234 5678" (si no está completo, lo deja como viene). */
export const formatearCelular = (valor) => {
  const d = digitosCelular(valor);
  return d.length === 8 ? `${PREFIJO_CELULAR} ${d.slice(0, 4)} ${d.slice(4)}` : String(valor ?? "");
};
