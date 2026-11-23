import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Container, Spinner } from "reactstrap";
import { ChevronLeft, ChevronRight, Repeat, Search } from "lucide-react";
import EncabezadoCancha from "components/canchas/EncabezadoCancha";
import DetalleReservaCancha from "components/canchas/DetalleReservaCancha";
import { useEmpresa } from "context/EmpresaContext";
import { getReservasCancha } from "api/canchas";
import { ESTADOS_CANCHA, PAGOS_CANCHA, clp, hoyChile, mensajeError, nombreMes, sumarMeses, partesFecha } from "utils/canchas";

const CLASE_ESTADO = { pendiente: "cx-b-warn", confirmada: "cx-b-ok", completada: "cx-b-mut", no_asistio: "cx-b-dark", cancelada: "cx-b-bad" };
const CLASE_PAGO = { pendiente: "cx-b-bad", abonado: "cx-b-warn", pagado: "cx-b-ok" };
const FILTROS = [
  ["", "Todas"],
  ["confirmada", "Confirmadas"],
  ["pendiente", "Por confirmar"],
  ["completada", "Jugadas"],
  ["cancelada", "Canceladas"],
];
const finDeMes = (mes) => {
  const [a, m] = mes.split("-").map(Number);
  return `${mes}-${String(new Date(a, m, 0).getDate()).padStart(2, "0")}`;
};

/** Todas las reservas de un mes, con búsqueda y filtro por estado. */
const ReservasCancha = () => {
  const { empresa } = useEmpresa() || {};
  const [mes, setMes] = useState(() => hoyChile().slice(0, 7));
  const [estado, setEstado] = useState("");
  const [q, setQ] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [reservas, setReservas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [detalle, setDetalle] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setBusqueda(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  const cargar = useCallback(() => {
    setCargando(true);
    getReservasCancha({ desde: `${mes}-01`, hasta: finDeMes(mes), ...(estado ? { estado } : {}), ...(busqueda ? { q: busqueda } : {}), limite: 500 })
      .then(({ data }) => {
        setReservas([...data.reservas].sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)));
        setError("");
      })
      .catch((e) => setError(mensajeError(e)))
      .finally(() => setCargando(false));
  }, [mes, estado, busqueda]);

  useEffect(cargar, [cargar]);

  const totales = useMemo(() => {
    const validas = reservas.filter((r) => ["confirmada", "completada"].includes(r.estado));
    const monto = validas.reduce((s, r) => s + r.precio, 0);
    const cobrado = validas.reduce((s, r) => s + Math.min(r.pago?.montoPagado || 0, r.precio), 0);
    return { cantidad: validas.length, monto, cobrado, porCobrar: monto - cobrado };
  }, [reservas]);

  return (
    <div className="cx">
      <EncabezadoCancha titulo="Reservas" subtitulo="Historial del mes. Busca por nombre, equipo, teléfono o código.">
        <div className="d-flex align-items-center" style={{ gap: 4 }}>
          <button type="button" className="cx-btn cx-btn-dark cx-icon-btn" onClick={() => setMes((m) => sumarMeses(m, -1))} aria-label="Mes anterior">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="cx-btn cx-btn-dark" style={{ minWidth: 150 }} onClick={() => setMes(hoyChile().slice(0, 7))}>
            {nombreMes(mes)}
          </button>
          <button type="button" className="cx-btn cx-btn-dark cx-icon-btn" onClick={() => setMes((m) => sumarMeses(m, 1))} aria-label="Mes siguiente">
            <ChevronRight size={16} />
          </button>
        </div>
      </EncabezadoCancha>

      <Container fluid className="cx-body">
        <div className="cx-kpis mb-3">
          {[
            ["Arriendos", totales.cantidad],
            ["Total", clp(totales.monto)],
            ["Cobrado", clp(totales.cobrado)],
            ["Por cobrar", clp(totales.porCobrar)],
          ].map(([t, v]) => (
            <div key={t} className="cx-card" style={{ padding: "14px 18px" }}>
              <div className="cx-eyebrow">{t}</div>
              <div className="num" style={{ fontSize: "1.35rem", fontWeight: 700, letterSpacing: "-.02em", marginTop: 4, color: t === "Por cobrar" && totales.porCobrar ? "#b91c1c" : undefined }}>
                {v}
              </div>
            </div>
          ))}
        </div>

        <div className="cx-card">
          <div className="d-flex flex-wrap align-items-center justify-content-between" style={{ gap: 12, padding: 16, borderBottom: "1px solid var(--cx-line-2)" }}>
            <div className="cx-seg" style={{ overflowX: "auto", maxWidth: "100%" }}>
              {FILTROS.map(([v, t]) => (
                <button key={v} type="button" className={estado === v ? "on" : ""} onClick={() => setEstado(v)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="position-relative" style={{ flex: "1 1 240px", maxWidth: 320 }}>
              <Search size={15} style={{ position: "absolute", left: 12, top: 14, color: "var(--cx-mut-2)" }} />
              <input className="cx-input" placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} style={{ paddingLeft: 36 }} />
            </div>
          </div>
          {error && <div className="cx-note bad m-3">{error}</div>}
          <div style={{ overflowX: "auto" }}>
            <table className="cx-table" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Arriendo</th>
                  <th style={{ textAlign: "right" }}>Valor</th>
                  <th>Pago</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {reservas.map((r) => {
                  const p = partesFecha(r.fecha);
                  const pago = r.pago?.estado || "pendiente";
                  return (
                    <tr key={r._id} onClick={() => setDetalle(r)}>
                      <td>
                        <div className="d-flex align-items-center" style={{ gap: 12 }}>
                          <div style={{ width: 40, textAlign: "center", lineHeight: 1.1 }}>
                            <div style={{ fontSize: ".66rem", color: "var(--cx-mut)", textTransform: "uppercase", fontWeight: 600 }}>{p.dia}</div>
                            <div style={{ fontSize: "1.05rem", fontWeight: 700 }} className="num">{p.num}</div>
                          </div>
                          <b className="num">{r.hora}</b>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.equipo || r.cliente.nombre}</div>
                        <div style={{ fontSize: ".78rem", color: "var(--cx-mut)" }}>
                          {r.equipo ? `${r.cliente.nombre} · ` : ""}
                          {r.cliente.telefono}
                        </div>
                      </td>
                      <td>
                        {r.tipo === "completa" ? "Completa" : `Media ${r.lados[0]}`}
                        {r.serie?.id && (
                          <div style={{ fontSize: ".74rem", color: "var(--cx-mut)" }} className="d-flex align-items-center">
                            <Repeat size={11} className="mr-1" /> Fija {r.serie.numero}/{r.serie.total}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: "right", fontWeight: 600 }} className="num">{clp(r.precio)}</td>
                      <td>
                        <span className={`cx-badge ${CLASE_PAGO[pago]}`}>{PAGOS_CANCHA[pago].label}</span>
                      </td>
                      <td>
                        <span className={`cx-badge ${CLASE_ESTADO[r.estado]}`}>{ESTADOS_CANCHA[r.estado].label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {cargando && (
              <div className="cx-empty">
                <Spinner size="sm" />
              </div>
            )}
            {!cargando && reservas.length === 0 && <div className="cx-empty">No hay reservas con esos filtros.</div>}
          </div>
        </div>
      </Container>

      <DetalleReservaCancha
        abierto={!!detalle}
        reserva={detalle}
        nombreRecinto={empresa?.nombre}
        onCerrar={() => setDetalle(null)}
        onCambio={(r) => {
          setDetalle(r);
          cargar();
        }}
      />
    </div>
  );
};

export default ReservasCancha;
