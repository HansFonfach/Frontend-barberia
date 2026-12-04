import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Spinner } from "reactstrap";
import { ChevronRight, MapPin, Navigation } from "lucide-react";
import { useEmpresa } from "context/EmpresaContext";
import { getSucursalesPublicas } from "api/sucursales";
import { setSucursalReserva } from "utils/sucursalReserva";
import "./sucursales.css";

const lugarDe = (s) => [s.direccion, s.comuna || s.ciudad].filter(Boolean).join(", ");

/**
 * Primer paso de una reserva cuando el negocio tiene sucursales: el cliente
 * elige dónde atenderse y recién ahí se muestra el flujo de siempre
 * (`children`), que ya trae solo los servicios, días y horas de esa
 * sucursal. Si el negocio no usa sucursales, o tiene una sola, se pasa
 * directo al flujo. Con ?sucursal=<link> la sucursal viene elegida (para
 * compartir un link por ciudad).
 *
 * modo="panel": versión para "Agendar cliente" dentro del panel.
 */
const ConSucursal = ({ children, modo = "publico" }) => {
  const { slug: slugRuta } = useParams();
  const [params] = useSearchParams();
  const empresaCtx = useEmpresa();
  const slug = slugRuta || empresaCtx?.empresa?.slug;
  const color = empresaCtx?.empresa?.colores?.primario || "#5e72e4";

  const [estado, setEstado] = useState({ cargando: true, sucursales: [] });
  const [elegida, setElegida] = useState(null);

  const elegir = (s) => {
    setSucursalReserva(s); // antes de montar el flujo, para que sus llamadas ya la usen
    setElegida(s);
    if (modo === "publico") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    let vigente = true;
    setSucursalReserva(null);
    if (!slug) return undefined;
    getSucursalesPublicas(slug)
      .then(({ data }) => {
        if (!vigente) return;
        const lista = data?.activo ? data.sucursales || [] : [];
        const pedida = params.get("sucursal");
        const preelegida =
          lista.length === 1 ? lista[0] : lista.find((s) => s.slug === pedida || s._id === pedida) || null;
        if (preelegida) setSucursalReserva(preelegida);
        setElegida(preelegida);
        setEstado({ cargando: false, sucursales: lista });
      })
      .catch(() => vigente && setEstado({ cargando: false, sucursales: [] }));
    return () => {
      vigente = false;
      setSucursalReserva(null); // al salir de la reserva no queda ninguna elegida
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const variosLugares = estado.sucursales.length > 1;
  const estilo = useMemo(() => ({ "--sc-color": color }), [color]);

  if (estado.cargando) {
    return (
      <div className="sc-cargando">
        <Spinner color="primary" />
      </div>
    );
  }

  // Sin sucursales (o con una sola): el flujo de siempre
  if (!variosLugares) return children;

  if (!elegida) {
    return (
      <div className={`sc-elegir ${modo === "panel" ? "panel" : ""}`} style={estilo}>
        <div className="sc-elegir-in">
          {modo === "publico" && empresaCtx?.empresa?.nombre && (
            <div className="sc-marca">
              {empresaCtx.empresa.logo && <img src={empresaCtx.empresa.logo} alt="" />}
              <span>{empresaCtx.empresa.nombre}</span>
            </div>
          )}
          <span className="sc-eyebrow">
            <MapPin size={14} /> Paso 1
          </span>
          <h2>{modo === "panel" ? "¿En qué sucursal es la atención?" : "Elige tu sucursal"}</h2>
          <p>Te mostramos los servicios, días y horarios disponibles en la sucursal que elijas.</p>
          <div className="sc-lista">
            {estado.sucursales.map((s) => (
              <button type="button" key={s._id} className="sc-tarjeta" onClick={() => elegir(s)}>
                <span className="sc-ico">
                  <MapPin size={18} />
                </span>
                <span className="sc-txt">
                  <b>{s.nombre}</b>
                  {lugarDe(s) && <small>{lugarDe(s)}</small>}
                  {s.indicaciones && <small className="sc-ind">{s.indicaciones}</small>}
                </span>
                <ChevronRight size={18} className="sc-flecha" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={`sc-barra ${modo === "panel" ? "panel" : ""}`} style={estilo}>
        <span className="sc-barra-txt">
          <MapPin size={15} />
          <span>
            <b>{elegida.nombre}</b>
            {lugarDe(elegida) && <small> · {lugarDe(elegida)}</small>}
          </span>
        </span>
        <span className="sc-barra-acc">
          {elegida.mapaUrl && (
            <a href={elegida.mapaUrl} target="_blank" rel="noopener noreferrer">
              <Navigation size={13} /> Cómo llegar
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setSucursalReserva(null);
              setElegida(null);
            }}
          >
            Cambiar sucursal
          </button>
        </span>
      </div>
      {/* key: al cambiar de sucursal el flujo parte de cero */}
      <React.Fragment key={elegida._id}>{children}</React.Fragment>
    </>
  );
};

export default ConSucursal;
