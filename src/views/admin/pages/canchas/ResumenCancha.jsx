import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Container, Spinner } from "reactstrap";
import Swal from "sweetalert2";
import { ArrowDownRight, ArrowUpRight, CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, Gauge, Link2, Receipt, Wallet } from "lucide-react";
import EncabezadoCancha from "components/canchas/EncabezadoCancha";
import DetalleReservaCancha from "components/canchas/DetalleReservaCancha";
import { useEmpresa } from "context/EmpresaContext";
import { getResumenCancha, getReservaCancha } from "api/canchas";
import { DIAS_CORTOS, ESTADOS_CANCHA, capitalizar, clp, fechaLarga, hoyChile, mensajeError, nombreMes, sumarMeses, whatsappLink, horaFin, partesFecha } from "utils/canchas";

const CLASE_ESTADO = { pendiente: "cx-b-warn", confirmada: "cx-b-ok", completada: "cx-b-mut", no_asistio: "cx-b-dark", cancelada: "cx-b-bad" };
const iniciales = (t = "") => t.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
const corto = (n) => (n >= 1000000 ? `$${(n / 1000000).toFixed(n >= 10000000 ? 0 : 1).replace(".", ",")}M` : n >= 1000 ? `$${Math.round(n / 1000)}k` : clp(n));

const Delta = ({ actual, anterior }) => {
  if (!anterior) return <span>Sin datos del mes anterior</span>;
  const pct = Math.round(((actual - anterior) / anterior) * 100);
  const sube = pct >= 0;
  return (
    <>
      <span className={`cx-delta ${sube ? "up" : "down"}`}>
        {sube ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
        {Math.abs(pct)}%
      </span>
      <span>vs mes anterior</span>
    </>
  );
};

const Kpi = ({ icono, titulo, valor, children, tono }) => (
  <div className="cx-card cx-kpi">
    <div className="cx-kpi-top">
      <span className="cx-eyebrow">{titulo}</span>
      <span className="cx-kpi-ico" style={tono}>{icono}</span>
    </div>
    <div className="cx-kpi-val">{valor}</div>
    <div className="cx-kpi-foot">{children}</div>
  </div>
);

/** Gráfico de área de los últimos meses (SVG, sin librerías). */
const GraficoMeses = ({ meses, mesActual }) => {
  const [hover, setHover] = useState(null);
  const W = 640;
  const H = 220;
  const pad = { l: 8, r: 8, t: 20, b: 30 };
  const max = Math.max(1, ...meses.map((m) => m.ingresos)) * 1.15;
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, meses.length - 1);
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const pts = meses.map((m, i) => [x(i), y(m.ingresos)]);
  // Curva suave (Catmull-Rom → Bézier)
  const curva = pts.reduce((acc, p, i, a) => {
    if (i === 0) return `M${p[0]},${p[1]}`;
    const p0 = a[i - 2] || a[i - 1];
    const p1 = a[i - 1];
    const p3 = a[i + 1] || p;
    const c1 = [p1[0] + (p[0] - p0[0]) / 6, p1[1] + (p[1] - p0[1]) / 6];
    const c2 = [p[0] - (p3[0] - p1[0]) / 6, p[1] - (p3[1] - p1[1]) / 6];
    return `${acc} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p[0]},${p[1]}`;
  }, "");
  const area = `${curva} L${x(meses.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const h = hover ?? meses.findIndex((m) => m.mes === mesActual);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} onMouseLeave={() => setHover(null)}>
      <defs>
        <linearGradient id="cx-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16a34a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1={pad.l} x2={W - pad.r} y1={y(max * f) } y2={y(max * f)} stroke="#eef1f5" strokeDasharray="3 4" />
      ))}
      <path d={area} fill="url(#cx-area)" />
      <path d={curva} fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" />
      {meses.map((m, i) => (
        <g key={m.mes}>
          <rect x={x(i) - (W / meses.length) / 2} y={0} width={W / meses.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
          <text x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === meses.length - 1 ? "end" : "middle"} fontSize="12" fill={i === h ? "#0b1220" : "#94a3b8"} fontWeight={i === h ? 700 : 500} style={{ textTransform: "capitalize" }}>
            {nombreMes(m.mes).slice(0, 3)}
          </text>
        </g>
      ))}
      {h >= 0 && meses[h] && (
        <g pointerEvents="none">
          <line x1={pts[h][0]} x2={pts[h][0]} y1={pts[h][1]} y2={H - pad.b} stroke="#16a34a" strokeOpacity=".35" />
          <circle cx={pts[h][0]} cy={pts[h][1]} r="6" fill="#fff" stroke="#16a34a" strokeWidth="3" />
          <g transform={`translate(${Math.min(Math.max(pts[h][0], 70), W - 70)}, ${Math.max(pts[h][1] - 18, 14)})`}>
            <rect x="-62" y="-22" width="124" height="28" rx="8" fill="#0b1220" />
            <text x="0" y="-4" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
              {clp(meses[h].ingresos)} · {meses[h].arriendos} arr.
            </text>
          </g>
        </g>
      )}
    </svg>
  );
};

/** Mapa de calor: arriendos por día de la semana y hora. */
const MapaCalor = ({ calor, horas, dias }) => {
  const max = Math.max(1, ...calor.map((c) => c.cantidad));
  const valor = (d, h) => calor.find((c) => c.dia === d && c.hora === h)?.cantidad || 0;
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "separate", borderSpacing: 6, width: "100%", minWidth: 340 }}>
        <thead>
          <tr>
            <th />
            {horas.map((h) => (
              <th key={h} style={{ fontSize: ".72rem", fontWeight: 600, color: "var(--cx-mut)", textAlign: "center" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dias.map((d) => (
            <tr key={d}>
              <td style={{ fontSize: ".75rem", fontWeight: 600, color: "var(--cx-mut)", width: 36 }}>{DIAS_CORTOS[d]}</td>
              {horas.map((h) => {
                const v = valor(d, h);
                const a = v / max;
                return (
                  <td key={h} title={`${DIAS_CORTOS[d]} ${h}: ${v} arriendos`}>
                    <div
                      style={{
                        height: 34,
                        borderRadius: 8,
                        background: v ? `rgba(22,163,74,${0.12 + a * 0.78})` : "#f3f5f8",
                        color: a > 0.55 ? "#fff" : "#14532d",
                        display: "grid",
                        placeItems: "center",
                        fontSize: ".78rem",
                        fontWeight: 700,
                      }}
                    >
                      {v || ""}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const ResumenCancha = () => {
  const { slug } = useParams();
  const { empresa } = useEmpresa() || {};
  const [mes, setMes] = useState(() => hoyChile().slice(0, 7));
  const [d, setD] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [detalle, setDetalle] = useState(null);

  const cargar = useCallback(() => {
    setCargando(true);
    getResumenCancha(mes)
      .then(({ data }) => {
        setD(data);
        setError("");
      })
      .catch((e) => setError(mensajeError(e)))
      .finally(() => setCargando(false));
  }, [mes]);

  useEffect(cargar, [cargar]);

  const abrir = async (id) => {
    try {
      const { data } = await getReservaCancha(id);
      setDetalle(data.reserva);
    } catch (e) {
      Swal.fire({ icon: "error", title: mensajeError(e) });
    }
  };

  const linkPublico = `${window.location.origin}/${slug}/reservar-cancha`;
  const copiar = () => {
    navigator.clipboard?.writeText(linkPublico);
    Swal.fire({ icon: "success", title: "Link copiado", text: "Compártelo en Instagram o WhatsApp", timer: 1600, showConfirmButton: false });
  };

  const a = d?.actual;
  const horas = useMemo(() => [...new Set([...(a?.porHora || []).map((h) => h.hora), ...(a?.calor || []).map((c) => c.hora)])].sort(), [a]);
  const diasCalor = useMemo(() => {
    const conDatos = new Set((a?.calor || []).map((c) => c.dia));
    return [1, 2, 3, 4, 5, 6, 0].filter((x) => (x >= 1 && x <= 5) || conDatos.has(x));
  }, [a]);
  const top = a?.calor?.length ? [...a.calor].sort((x, y) => y.cantidad - x.cantidad)[0] : null;

  return (
    <div className="cx">
      <EncabezadoCancha titulo="Resumen" subtitulo={`${nombreMes(mes)} · arriendos, ganancias y lo que falta cobrar`}>
        <div className="d-flex align-items-center" style={{ gap: 4 }}>
          <button type="button" className="cx-btn cx-btn-dark cx-icon-btn" onClick={() => setMes((m) => sumarMeses(m, -1))} aria-label="Mes anterior">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="cx-btn cx-btn-dark" style={{ minWidth: 150 }} onClick={() => setMes(hoyChile().slice(0, 7))} title="Volver al mes actual">
            {cargando ? <Spinner size="sm" /> : nombreMes(mes)}
          </button>
          <button type="button" className="cx-btn cx-btn-dark cx-icon-btn" onClick={() => setMes((m) => sumarMeses(m, 1))} aria-label="Mes siguiente">
            <ChevronRight size={16} />
          </button>
        </div>
        <button type="button" className="cx-btn cx-btn-dark" onClick={copiar}>
          <Link2 size={15} /> Link de reservas
        </button>
        <Link to={`/${slug}/admin/cancha-agenda`} className="cx-btn cx-btn-pri">
          <CalendarDays size={15} /> Ver agenda
        </Link>
      </EncabezadoCancha>

      <Container fluid className="cx-body">
        {error && <div className="cx-note bad mb-3">{error}</div>}
        {!a && !error && (
          <div className="cx-card cx-empty">
            <Spinner size="sm" />
          </div>
        )}

        {a && (
          <>
            <div className="cx-kpis mb-4">
              <Kpi icono={<CalendarCheck size={17} />} titulo="Arriendos" valor={<span className="num">{a.arriendos}</span>}>
                <Delta actual={a.arriendos} anterior={d.anterior.arriendos} />
              </Kpi>
              <Kpi icono={<Wallet size={17} />} titulo="Ganancia del mes" valor={clp(a.ingresos)}>
                <Delta actual={a.ingresos} anterior={d.anterior.ingresos} />
              </Kpi>
              <Kpi
                icono={<Receipt size={17} />}
                titulo="Por cobrar"
                valor={clp(a.porCobrar)}
                tono={a.porCobrar ? { background: "var(--cx-bad-50)", color: "#b91c1c" } : undefined}
              >
                <span>
                  Cobrado <b style={{ color: "var(--cx-ink)" }}>{clp(a.cobrado)}</b>
                </span>
              </Kpi>
              <Kpi icono={<Gauge size={17} />} titulo="Ocupación" valor={`${a.ocupacion}%`} tono={{ background: "#eff6ff", color: "#1d4ed8" }}>
                <div style={{ width: "100%" }}>
                  <div className="cx-meter" style={{ marginTop: 0 }}>
                    <div style={{ width: `${Math.min(100, a.ocupacion)}%`, background: "#2563eb" }} />
                  </div>
                  <div style={{ marginTop: 6 }}>
                    {a.mitadesVendidas / 2} de {a.capacidad / 2} horas vendidas
                  </div>
                </div>
              </Kpi>
            </div>

            <div className="row">
              <div className="col-xl-8 mb-4">
                <div className="cx-card h-100">
                  <div className="cx-card-head">
                    <div>
                      <div className="cx-card-title">Ganancia por mes</div>
                      <div className="cx-card-sub">Últimos 6 meses · arriendos jugados y confirmados</div>
                    </div>
                    <div className="text-right">
                      <div style={{ fontSize: "1.25rem", fontWeight: 700, letterSpacing: "-.02em" }} className="num">
                        {clp(d.porMes.reduce((s, m) => s + m.ingresos, 0))}
                      </div>
                      <div className="cx-card-sub">en 6 meses</div>
                    </div>
                  </div>
                  <div style={{ padding: "8px 16px 12px" }}>
                    <GraficoMeses meses={d.porMes} mesActual={mes} />
                  </div>
                  <div className="d-flex flex-wrap" style={{ gap: 8, padding: "0 20px 18px" }}>
                    <span className="cx-badge cx-b-ok plain">{a.completas} completas</span>
                    <span className="cx-badge cx-b-ok plain">{a.medias} medias</span>
                    {a.pendientes > 0 && <span className="cx-badge cx-b-warn">{a.pendientes} por confirmar</span>}
                    {a.canceladas > 0 && <span className="cx-badge cx-b-mut">{a.canceladas} canceladas</span>}
                    {a.noAsistio > 0 && <span className="cx-badge cx-b-bad">{a.noAsistio} no llegaron</span>}
                  </div>
                </div>
              </div>
              <div className="col-xl-4 mb-4">
                <div className="cx-card h-100">
                  <div className="cx-card-head">
                    <div>
                      <div className="cx-card-title">Próximos partidos</div>
                      <div className="cx-card-sub">Lo que viene en la cancha</div>
                    </div>
                  </div>
                  {d.proximas.length === 0 && <div className="cx-empty">No hay reservas próximas.</div>}
                  {d.proximas.map((r) => {
                    const p = partesFecha(r.fecha);
                    return (
                      <button type="button" key={r._id} className="cx-row" onClick={() => abrir(r._id)}>
                        <div className="cx-time">
                          <b>{r.hora}</b>
                          <span>{r.fecha === d.hoy ? "Hoy" : `${p.dia} ${p.num}`}</span>
                        </div>
                        <div className="cx-row-main">
                          <b>{r.equipo || r.cliente.nombre}</b>
                          <span>
                            {r.tipo === "completa" ? "Completa" : `Media ${r.lados[0]}`} · {clp(r.precio)}
                          </span>
                        </div>
                        <span className={`cx-badge ${CLASE_ESTADO[r.estado]}`}>{ESTADOS_CANCHA[r.estado].label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="row">
              <div className="col-xl-7 mb-4">
                <div className="cx-card h-100">
                  <div className="cx-card-head">
                    <div>
                      <div className="cx-card-title">¿Cuándo se arrienda más?</div>
                      <div className="cx-card-sub">
                        {top ? `El ${DIAS_CORTOS[top.dia].toLowerCase()} a las ${top.hora} es el horario estrella` : "Aún sin arriendos este mes"}
                      </div>
                    </div>
                  </div>
                  <div style={{ padding: "12px 14px 16px" }}>
                    {horas.length ? <MapaCalor calor={a.calor || []} horas={horas} dias={diasCalor} /> : <div className="cx-empty">Sin datos todavía.</div>}
                  </div>
                </div>
              </div>
              <div className="col-xl-5 mb-4">
                <div className="cx-card h-100">
                  <div className="cx-card-head">
                    <div>
                      <div className="cx-card-title">Clientes frecuentes</div>
                      <div className="cx-card-sub">Los que más arriendan este mes</div>
                    </div>
                  </div>
                  {a.clientesFrecuentes.length === 0 && <div className="cx-empty">Sin datos todavía.</div>}
                  {a.clientesFrecuentes.map((c, i) => {
                    const maxC = a.clientesFrecuentes[0].arriendos || 1;
                    return (
                      <div key={`${c.nombre}-${i}`} className="cx-row">
                        <span className="cx-avatar" style={i === 0 ? { background: "#0b1220", color: "#fff" } : undefined}>
                          {iniciales(c.nombre)}
                        </span>
                        <div className="cx-row-main">
                          <b>{c.nombre}</b>
                          <div className="cx-meter" style={{ marginTop: 6, height: 4 }}>
                            <div style={{ width: `${(c.arriendos / maxC) * 100}%` }} />
                          </div>
                        </div>
                        <div className="text-right" style={{ minWidth: 76 }}>
                          <b className="num" style={{ fontSize: ".9rem" }}>{c.arriendos} arr.</b>
                          <div style={{ fontSize: ".75rem", color: "var(--cx-mut)" }} className="num">
                            {corto(c.total)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {d.deudas.length > 0 && (
              <div className="cx-card mb-4">
                <div className="cx-card-head">
                  <div>
                    <div className="cx-card-title">Partidos jugados sin pagar</div>
                    <div className="cx-card-sub">Toca para registrar el pago, o cobra por WhatsApp</div>
                  </div>
                  <span className="cx-badge cx-b-bad">{clp(d.deudas.reduce((s, x) => s + x.debe, 0))}</span>
                </div>
                {d.deudas.map((x) => (
                  <div key={x._id} className="cx-row">
                    <button type="button" className="border-0 bg-transparent p-0 text-left cx-row-main" onClick={() => abrir(x._id)}>
                      <b>{x.nombre}</b>
                      <span>
                        {capitalizar(fechaLarga(x.fecha))} · {x.hora}–{horaFin(x.hora)}
                      </span>
                    </button>
                    <b className="num" style={{ color: "#b91c1c" }}>{clp(x.debe)}</b>
                    <a
                      className="cx-btn cx-btn-sec cx-btn-sm"
                      href={whatsappLink(x.telefono, `Hola! Te escribo de ${empresa?.nombre || "la cancha"} por el partido del ${fechaLarga(x.fecha)} a las ${x.hora}. Quedó pendiente ${clp(x.debe)}.`)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Cobrar
                    </a>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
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

export default ResumenCancha;
