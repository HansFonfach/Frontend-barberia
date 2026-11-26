// Sugerencia para correos con el dominio mal escrito:
//   "hans@gmail.con" → "hans@gmail.com", "hans@gmial.com" → "hans@gmail.com"
// Solo mira el dominio (lo que va después de la @). Un error en el nombre
// ("hans.fonfac@...") no se puede detectar: ese correo puede existir.
// Nunca corrige solo: devuelve la sugerencia y la persona decide.

// Dominios conocidos y válidos (si el dominio es uno de estos, no se sugiere nada)
const DOMINIOS = [
  "gmail.com", "googlemail.com",
  "hotmail.com", "hotmail.cl", "hotmail.es", "hotmail.com.ar",
  "outlook.com", "outlook.cl", "outlook.es",
  "live.com", "live.cl", "live.com.ar",
  "yahoo.com", "yahoo.es", "yahoo.cl", "yahoo.com.ar", "ymail.com",
  "icloud.com", "me.com", "mac.com",
  "msn.com", "aol.com", "gmx.com", "mail.com", "email.com",
  "protonmail.com", "proton.me", "zoho.com",
];

// Errores típicos con su corrección (además de los que encuentra la distancia)
const ERRORES = {
  "gmail.cl": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.es": "gmail.com",
  "gmail.com.cl": "gmail.com",
  "hotmail.co": "hotmail.com",
  "outlook.co": "outlook.com",
  "icloud.cl": "icloud.com",
};

// Damerau-Levenshtein (con transposición: "gmial" ↔ "gmail")
const distancia = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
};

/** Devuelve el correo corregido, o null si no hay nada que sugerir. */
export const sugerirCorreo = (valor) => {
  const correo = String(valor ?? "").trim();
  const arroba = correo.lastIndexOf("@");
  if (arroba < 1 || arroba === correo.length - 1) return null;

  const usuario = correo.slice(0, arroba);
  const original = correo.slice(arroba + 1).toLowerCase();
  // "gmail,com" / "gmail..com" / "gmail.com." → se limpian antes de comparar
  const dominio = original.replace(/,/g, ".").replace(/\.{2,}/g, ".").replace(/^\.|\.$/g, "").replace(/\s+/g, "");
  if (dominio.length < 4) return null;

  let mejor = null;
  if (DOMINIOS.includes(dominio)) {
    mejor = dominio;
  } else if (ERRORES[dominio]) {
    mejor = ERRORES[dominio];
  } else {
    let menor = Infinity;
    for (const d of DOMINIOS) {
      const dist = distancia(dominio, d);
      // Dominios largos (gmail, hotmail, outlook…) toleran 2 errores; cortos, 1
      const tope = d.split(".")[0].length >= 5 ? 2 : 1;
      if (dist <= tope && dist < menor) {
        menor = dist;
        mejor = d;
      }
    }
  }

  if (!mejor || mejor === original) return null;
  return `${usuario}@${mejor}`;
};
