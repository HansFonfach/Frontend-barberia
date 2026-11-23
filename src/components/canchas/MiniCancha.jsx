import React, { useId } from "react";

/**
 * Cancha vista desde arriba con sus dos mitades (A izquierda, B derecha).
 * Cada mitad: "libre", "ocupada" o "elegida". `color` es el acento del
 * negocio para la mitad elegida; `oscuro` la dibuja para fondos oscuros.
 * Con `onLado` las mitades libres se pueden tocar.
 */
const PALETAS = {
  claro: {
    libre: ["#e9f6ee", "#e1f1e7", "#a9d5ba"],
    ocupada: ["#eceef2", "#e3e6eb", "#c5cad3"],
    borde: "#cfe5d7",
  },
  oscuro: {
    libre: ["#1a3327", "#182f24", "rgba(255,255,255,.35)"],
    ocupada: ["#2a3a32", "#26352d", "rgba(255,255,255,.22)"],
    borde: "rgba(255,255,255,.12)",
  },
};

const oscurecer = (hex, p) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - p)));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

const MiniCancha = ({ a = "libre", b = "libre", ancho = 220, onLado, etiquetas = true, color = "#16a34a", oscuro = false }) => {
  const id = useId().replace(/:/g, "");
  const pal = PALETAS[oscuro ? "oscuro" : "claro"];
  const tonos = {
    libre: pal.libre,
    ocupada: pal.ocupada,
    elegida: [color, oscurecer(color, 0.08), "rgba(255,255,255,.9)"],
  };
  const linea = (estado) => tonos[estado][2];
  const relleno = (estado) => `url(#${id}-${estado})`;
  const clic = (lado, estado) => (onLado && estado !== "ocupada" ? () => onLado(lado) : undefined);
  const cursor = (estado) => (onLado && estado !== "ocupada" ? "pointer" : "default");
  const texto = (estado) => (estado === "elegida" ? "#fff" : estado === "ocupada" ? (oscuro ? "rgba(255,255,255,.4)" : "#9aa3b2") : oscuro ? "rgba(255,255,255,.75)" : "#6aa983");

  // Líneas de una mitad (área, arco y semicírculo central)
  const lineas = (lado, estado) => {
    const st = { fill: "none", stroke: linea(estado), strokeWidth: 1.4, pointerEvents: "none" };
    return lado === "A" ? (
      <g {...st}>
        <rect x="6" y="36" width="22" height="52" style={st} />
        <rect x="6" y="50" width="8" height="24" style={st} />
        <path d="M100 46 A16 16 0 0 0 100 78" style={st} />
      </g>
    ) : (
      <g {...st}>
        <rect x="172" y="36" width="22" height="52" style={st} />
        <rect x="186" y="50" width="8" height="24" style={st} />
        <path d="M100 46 A16 16 0 0 1 100 78" style={st} />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 200 124"
      width={ancho}
      role="img"
      aria-label={`Mitad A ${a}, mitad B ${b}`}
      style={{ display: "block", maxWidth: "100%", height: "auto" }}
    >
      <defs>
        {Object.entries(tonos).map(([k, [c1, c2]]) => (
          <pattern key={k} id={`${id}-${k}`} width="24" height="124" patternUnits="userSpaceOnUse">
            <rect width="12" height="124" fill={c1} />
            <rect x="12" width="12" height="124" fill={c2} />
            {k === "ocupada" && <path d="M0 0 L24 24 M-6 18 L6 30" stroke={oscuro ? "rgba(255,255,255,.04)" : "rgba(15,23,42,.035)"} strokeWidth="6" />}
          </pattern>
        ))}
      </defs>
      <rect x="0.5" y="0.5" width="199" height="123" rx="10" fill={oscuro ? "#123d27" : "#fff"} stroke={pal.borde} />
      <rect x="6" y="6" width="94" height="112" fill={relleno(a)} onClick={clic("A", a)} style={{ cursor: cursor(a) }} rx="3" />
      <rect x="100" y="6" width="94" height="112" fill={relleno(b)} onClick={clic("B", b)} style={{ cursor: cursor(b) }} rx="3" />
      {lineas("A", a)}
      {lineas("B", b)}
      <g fill="none" strokeWidth="1.4" pointerEvents="none">
        <rect x="6" y="6" width="188" height="112" rx="3" stroke={oscuro ? "rgba(255,255,255,.5)" : "#b9dcc6"} />
        <line x1="100" y1="6" x2="100" y2="118" stroke={a === "elegida" || b === "elegida" ? "#fff" : oscuro ? "rgba(255,255,255,.5)" : "#b9dcc6"} />
      </g>
      {etiquetas && (
        <g fontFamily="Inter, system-ui, sans-serif" fontWeight="700" fontSize="15" textAnchor="middle" pointerEvents="none">
          <text x="53" y="67" fill={texto(a)}>{a === "ocupada" ? "Ocupada" : "A"}</text>
          <text x="147" y="67" fill={texto(b)}>{b === "ocupada" ? "Ocupada" : "B"}</text>
        </g>
      )}
    </svg>
  );
};

export default MiniCancha;
