import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowRight, FiClock, FiMapPin, FiPlus } from "react-icons/fi";
import {
  TbBallFootball,
  TbBarbell,
  TbBuildingStore,
  TbMassage,
  TbNeedle,
  TbRazor,
  TbScissors,
  TbSparkles,
  TbStethoscope,
  TbToolsKitchen2,
  TbBrush,
} from "react-icons/tb";
import { axiosPublic } from "api/axiosPublic";
import { claveCategoria, colorDeMarca, getHorarioDisplay, iniciales, isOpen } from "./NegociosConfianza";

/**
 * "Negocios en AgendaFonfach" de la landing principal: negocios reales
 * (GET /empresa/publicas) con el diseño de la página. El directorio sigue
 * usando EmpresaCard de NegociosConfianza.jsx, que no cambia.
 */

// Rubro → nombre, ícono, color y texto del botón (colores de la marca)
const RUBROS = {
  barberia: { label: "Barbería", icono: TbRazor, color: "#004880" },
  peluqueria: { label: "Peluquería", icono: TbScissors, color: "#00579b" },
  salon_belleza: { label: "Salón de belleza", icono: TbBrush, color: "#c2416b" },
  "salon de belleza": { label: "Salón de belleza", icono: TbBrush, color: "#c2416b" },
  centro_estetica: { label: "Centro de estética", icono: TbSparkles, color: "#9b4dca" },
  estetica: { label: "Centro de estética", icono: TbSparkles, color: "#9b4dca" },
  spa: { label: "Spa", icono: TbMassage, color: "#0f8a7e" },
  masajes: { label: "Masajes", icono: TbMassage, color: "#0f8a7e" },
  tatuajes: { label: "Tatuajes", icono: TbNeedle, color: "#1f2937" },
  nutricion: { label: "Nutrición", icono: TbStethoscope, color: "#3fa535" },
  kinesiologia: { label: "Kinesiología", icono: TbStethoscope, color: "#3fa535" },
  psicologia: { label: "Psicología", icono: TbStethoscope, color: "#3fa535" },
  medicina_general: { label: "Consulta médica", icono: TbStethoscope, color: "#3fa535" },
  consultorio: { label: "Consulta", icono: TbStethoscope, color: "#3fa535" },
  dental: { label: "Clínica dental", icono: TbStethoscope, color: "#3fa535" },
  gimnasio: { label: "Gimnasio", icono: TbBarbell, color: "#e86020", accion: "Ver clases" },
  restaurante: { label: "Restaurante", icono: TbToolsKitchen2, color: "#b45f1d", accion: "Reservar mesa" },
  cancha: { label: "Cancha", icono: TbBallFootball, color: "#2f8f3a", accion: "Reservar cancha" },
  otros: { label: "Negocio", icono: TbBuildingStore, color: "#5d6789" },
};
const RUBRO_DEFAULT = RUBROS.otros;
const rubroDe = (empresa) => RUBROS[claveCategoria(empresa)] || RUBRO_DEFAULT;

const MAXIMO_INICIAL = 6;

const Tarjeta = ({ empresa, indice = 0 }) => {
  const rubro = rubroDe(empresa);
  const Icono = rubro.icono;
  const color = colorDeMarca(empresa) || rubro.color;
  const abierto = isOpen(empresa.horarios);
  const horario = getHorarioDisplay(empresa.horarios);
  const lugar = empresa.ciudad || empresa.direccion;

  return (
    <Link to={`/${empresa.slug}`} className="af-neg-card af-neg-entra" style={{ "--neg-color": color, "--i": indice }}>
      <div className="af-neg-top">
        {empresa.logo ? (
          <img className="af-neg-logo" src={empresa.logo} alt={`Logo de ${empresa.nombre}`} loading="lazy" />
        ) : (
          <span className="af-neg-logo af-neg-iniciales">{iniciales(empresa.nombre)}</span>
        )}
        {abierto !== null && (
          <span className={`af-neg-estado ${abierto ? "abierto" : ""}`}>
            <i /> {abierto ? "Abierto ahora" : "Cerrado"}
          </span>
        )}
      </div>

      <div className="af-neg-cuerpo">
        <span className="af-neg-rubro">
          <Icono /> {rubro.label}
        </span>
        <h3>{empresa.nombre}</h3>
        {empresa.descripcion && <p className="af-neg-desc">{empresa.descripcion}</p>}
        {(horario || lugar) && (
          <ul className="af-neg-datos">
            {lugar && (
              <li>
                <FiMapPin aria-hidden="true" /> <span>{lugar}</span>
              </li>
            )}
            {horario && (
              <li>
                <FiClock aria-hidden="true" /> <span>{horario}</span>
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="af-neg-pie">
        <span>{rubro.accion || "Reservar hora"}</span>
        <span className="af-neg-flecha" aria-hidden="true">
          <FiArrowRight />
        </span>
      </div>
    </Link>
  );
};

const Esqueleto = () => (
  <div className="af-neg-card af-neg-esqueleto" aria-hidden="true">
    <div className="af-neg-top">
      <span className="af-neg-logo af-neg-brillo" />
    </div>
    <div className="af-neg-cuerpo">
      <span className="af-neg-brillo" style={{ width: "35%", height: 12 }} />
      <span className="af-neg-brillo" style={{ width: "75%", height: 20, marginTop: 12 }} />
      <span className="af-neg-brillo" style={{ width: "90%", height: 12, marginTop: 14 }} />
      <span className="af-neg-brillo" style={{ width: "60%", height: 12, marginTop: 8 }} />
    </div>
  </div>
);

const NegociosLanding = () => {
  const [empresas, setEmpresas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState("todos");
  const [verTodos, setVerTodos] = useState(false);

  useEffect(() => {
    axiosPublic
      .get("/empresa/publicas")
      .then((res) => setEmpresas(Array.isArray(res.data) ? res.data : []))
      .catch(console.error)
      .finally(() => setCargando(false));
  }, []);

  // Solo los rubros que de verdad hay, agrupados por nombre
  const filtros = useMemo(() => {
    const m = new Map();
    for (const e of empresas) {
      const r = rubroDe(e);
      const previo = m.get(r.label);
      m.set(r.label, { ...r, cantidad: (previo?.cantidad || 0) + 1 });
    }
    return [...m.values()].sort((a, b) => b.cantidad - a.cantidad);
  }, [empresas]);

  const filtradas = filtro === "todos" ? empresas : empresas.filter((e) => rubroDe(e).label === filtro);
  const visibles = verTodos ? filtradas : filtradas.slice(0, MAXIMO_INICIAL);
  const ocultas = filtradas.length - visibles.length;

  const ciudades = useMemo(
    () => new Set(empresas.map((e) => String(e.ciudad || "").trim().toLowerCase()).filter(Boolean)).size,
    [empresas],
  );

  const elegir = (valor) => {
    setFiltro(valor);
    setVerTodos(false);
  };

  return (
    <section id="negocios" className="af-seccion af-neg">
      <div className="af-contenedor">
        <div className="af-neg-cab" data-aparecer>
          <div>
            <span className="af-eyebrow">Negocios en AgendaFonfach</span>
            <h2>Negocios reales que ya reciben reservas online</h2>
            <p>Entra a cualquiera, mira cómo se ve su página y reserva tu hora en menos de un minuto.</p>
          </div>
          {!cargando && empresas.length > 0 && (
            <div className="af-neg-cifras">
              <div>
                <b>{empresas.length}</b>
                <span>{empresas.length === 1 ? "negocio" : "negocios"}</span>
              </div>
              <div>
                <b>{filtros.length}</b>
                <span>{filtros.length === 1 ? "rubro" : "rubros"}</span>
              </div>
              {ciudades > 0 && (
                <div>
                  <b>{ciudades}</b>
                  <span>{ciudades === 1 ? "ciudad" : "ciudades"}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {filtros.length > 1 && (
          <div className="af-neg-filtros" role="tablist" aria-label="Filtrar por rubro">
            <button type="button" role="tab" aria-selected={filtro === "todos"} className={filtro === "todos" ? "on" : ""} onClick={() => elegir("todos")}>
              Todos <small>{empresas.length}</small>
            </button>
            {filtros.map(({ label, icono: Icono, cantidad }) => (
              <button key={label} type="button" role="tab" aria-selected={filtro === label} className={filtro === label ? "on" : ""} onClick={() => elegir(label)}>
                <Icono /> {label} <small>{cantidad}</small>
              </button>
            ))}
          </div>
        )}

        <div className="af-neg-grilla">
          {cargando && [0, 1, 2].map((i) => <Esqueleto key={i} />)}
          {!cargando && visibles.map((e, i) => <Tarjeta key={e._id} empresa={e} indice={i} />)}
          {!cargando && (
            <Link to="/registro-negocio" className="af-neg-card af-neg-tuyo af-neg-entra" style={{ "--i": visibles.length }}>
              <span className="af-neg-tuyo-ico">
                <FiPlus />
              </span>
              <h3>¿Tu negocio aquí?</h3>
              <p>Crea tu página de reservas en minutos y aparece junto a estos negocios. 7 días gratis.</p>
              <span className="af-btn af-btn-pri af-btn-sm">
                Crear mi página gratis <FiArrowRight />
              </span>
            </Link>
          )}
        </div>

        {!cargando && empresas.length > 0 && (
          <div className="af-neg-acciones">
            {ocultas > 0 && (
              <button type="button" className="af-btn af-btn-sec" onClick={() => setVerTodos(true)}>
                Ver {ocultas} {ocultas === 1 ? "negocio más" : "negocios más"}
              </button>
            )}
            <Link to="/negocios" className="af-neg-link">
              Explorar negocios por ciudad <FiArrowRight />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default NegociosLanding;
