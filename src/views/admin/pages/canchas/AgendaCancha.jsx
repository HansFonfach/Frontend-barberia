import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Container, Spinner } from "reactstrap";
import Swal from "sweetalert2";
import { BellRing, ChevronLeft, ChevronRight, Plus, RefreshCw, Repeat } from "lucide-react";
import EncabezadoCancha from "components/canchas/EncabezadoCancha";
import DetalleReservaCancha from "components/canchas/DetalleReservaCancha";
import FormReservaCancha from "components/canchas/FormReservaCancha";
import { useEmpresa } from "context/EmpresaContext";
import { getAgendaCancha } from "api/canchas";
import { PAGOS_CANCHA, clp, hoyChile, lunesDe, mensajeError, partesFecha, sumarDias, horaFin, fechaLarga, whatsappLink } from "utils/canchas";

const CLASE_EVT = { pendiente: "pend", confirmada: "ok", completada: "done", no_asistio: "no" };
const esc = (t) => String(t || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const Evento = ({ r, onClick }) => {
  const pago = PAGOS_CANCHA[r.pago?.estado || "pendiente"];
  return (
    <button type="button" className={`cx-evt ${CLASE_EVT[r.estado] || "ok"}`} onClick={onClick} title={`${r.cliente.nombre} · ${r.cliente.telefono}`}>
      <b>{r.equipo || r.cliente.nombre}</b>
      <span>
        {r.tipo === "completa" ? "Completa" : `Media ${r.lados[0]}`}
        {r.serie?.id ? " · fija" : ""}
      </span>
      <span className="tag" style={{ color: r.estado === "pendiente" ? "#b45309" : pago.hex }}>
        {r.estado === "pendiente" ? "Por confirmar" : r.estado === "no_asistio" ? "No llegaron" : pago.label}
      </span>
    </button>
  );
};

/** Agenda semanal de la cancha: cada hora muestra sus dos mitades (A y B). */
const AgendaCancha = () => {
  const { empresa } = useEmpresa() || {};
  const [params] = useSearchParams();
  const [lunes, setLunes] = useState(() => {
    const f = params.get("fecha");
    return lunesDe(/^\d{4}-\d{2}-\d{2}$/.test(f || "") ? f : hoyChile());
  });
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [detalle, setDetalle] = useState(null);
  const [hueco, setHueco] = useState(null);

  const cargar = useCallback(() => {
    setCargando(true);
    getAgendaCancha(lunes, 7)
      .then(({ data: d }) => {
        setData(d);
        setError("");
      })
      .catch((e) => setError(mensajeError(e)))
      .finally(() => setCargando(false));
  }, [lunes]);

  useEffect(cargar, [cargar]);

  const horas = useMemo(() => {
    const set = new Set();
    (data?.dias || []).forEach((d) => d.horas.forEach((h) => set.add(h.hora)));
    return [...set].sort();
  }, [data]);

  // Días con horario (o con motivo de cierre); si ninguno, la semana entera
  const dias = useMemo(() => {
    const todos = data?.dias || [];
    const conHoras = todos.filter((d) => d.horas.length || d.motivo);
    return conHoras.length ? conHoras : todos;
  }, [data]);

  const resumen = useMemo(() => {
    let reservas = 0;
    let monto = 0;
    let libres = 0;
    let espera = 0;
    (data?.dias || []).forEach((d) =>
      d.horas.forEach((h) => {
        h.reservas.forEach((r) => {
          reservas += 1;
          monto += r.precio || 0;
        });
        if (!h.pasada) libres += h.libres.length / 2;
        espera += h.espera?.length || 0;
      }),
    );
    return { reservas, monto, libres, espera };
  }, [data]);

  const hoy = data?.hoy || hoyChile();
  const pl = partesFecha(lunes);
  const pf = partesFecha(sumarDias(lunes, 6));

  const verEspera = (d, h) =>
    Swal.fire({
      title: `Lista de espera · ${h.hora}`,
      html: `<p style="margin:0 0 10px;color:#64748b">${esc(fechaLarga(d.fecha))}. Si se libera, les llega el aviso automático.</p>${h.espera
        .map(
          (p, i) =>
            `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #eef1f5;text-align:left"><span><b>${i + 1}. ${esc(p.nombre)}</b><br/><small style="color:#64748b">${esc(p.telefono)} · ${p.tipo === "cualquiera" ? "completa o media" : p.tipo === "completa" ? "solo completa" : "solo media"}</small></span><a href="${esc(whatsappLink(p.telefono, `Hola ${p.nombre.split(" ")[0]}! Te escribo de ${empresa?.nombre || "la cancha"} por la hora del ${fechaLarga(d.fecha)} a las ${h.hora}.`))}" target="_blank" rel="noreferrer" style="color:#16a34a;font-weight:700">WhatsApp</a></div>`,
        )
        .join("")}`,
      confirmButtonText: "Cerrar",
      confirmButtonColor: "#0b1220",
    });

  const celda = (d, hora) => {
    const h = d.horas.find((x) => x.hora === hora);
    const esHoy = d.fecha === hoy;
    if (!h) return <div key={d.fecha + hora} className="cx-cal-c off" title={d.motivo || "Cerrado"} />;
    const completa = h.reservas.find((r) => r.tipo === "completa");
    const abrir = (r) => setDetalle({ ...r, fecha: d.fecha, hora });
    const libre = (l) =>
      h.pasada ? (
        <div className="cx-free past" />
      ) : (
        <button type="button" className="cx-free" onClick={() => setHueco({ fecha: d.fecha, hora, libres: h.libres, lado: l })} aria-label={`Agendar ${d.fecha} ${hora} mitad ${l}`}>
          <Plus size={14} />
          {l}
        </button>
      );
    return (
      <div key={d.fecha + hora} className={`cx-cal-c ${esHoy ? "hoy" : ""}`} style={{ opacity: h.pasada ? 0.6 : 1 }}>
        {h.espera?.length > 0 && !h.pasada && (
          <button type="button" className="cx-wait" onClick={() => verEspera(d, h)} title="Personas esperando que se libere">
            <BellRing size={11} /> {h.espera.length}
          </button>
        )}
        <div className="cx-slot">
          {completa ? (
            <div className="cx-half">
              <Evento r={completa} onClick={() => abrir(completa)} />
            </div>
          ) : (
            ["A", "B"].map((l) => {
              const r = h.reservas.find((x) => x.lados.includes(l));
              return (
                <div className="cx-half" key={l}>
                  {r ? <Evento r={r} onClick={() => abrir(r)} /> : libre(l)}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="cx">
      <EncabezadoCancha titulo="Agenda" subtitulo="Toca un espacio libre para agendar. Cada hora tiene dos mitades: A y B.">
        <div className="d-flex align-items-center" style={{ gap: 4 }}>
          <button type="button" className="cx-btn cx-btn-dark cx-icon-btn" onClick={() => setLunes((l) => sumarDias(l, -7))} aria-label="Semana anterior">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="cx-btn cx-btn-dark num" style={{ minWidth: 150 }} onClick={() => setLunes(lunesDe(hoyChile()))} title="Ir a esta semana">
            {pl.num} {pl.mes} – {pf.num} {pf.mes}
          </button>
          <button type="button" className="cx-btn cx-btn-dark cx-icon-btn" onClick={() => setLunes((l) => sumarDias(l, 7))} aria-label="Semana siguiente">
            <ChevronRight size={16} />
          </button>
        </div>
        <button type="button" className="cx-btn cx-btn-dark cx-icon-btn" onClick={cargar} disabled={cargando} aria-label="Actualizar">
          {cargando ? <Spinner size="sm" /> : <RefreshCw size={15} />}
        </button>
      </EncabezadoCancha>

      <Container fluid className="cx-body">
        <div className="cx-kpis mb-3">
          {[
            ["Reservas de la semana", resumen.reservas],
            ["Monto de la semana", clp(resumen.monto)],
            ["Horas libres que quedan", resumen.libres % 1 ? resumen.libres.toFixed(1).replace(".", ",") : resumen.libres],
            ["Personas en espera", resumen.espera],
          ].map(([t, v]) => (
            <div key={t} className="cx-card" style={{ padding: "14px 18px" }}>
              <div className="cx-eyebrow">{t}</div>
              <div className="num" style={{ fontSize: "1.35rem", fontWeight: 700, letterSpacing: "-.02em", marginTop: 4 }}>
                {v}
              </div>
            </div>
          ))}
        </div>

        {error && <div className="cx-note bad mb-3">{error}</div>}

        <div className="cx-card" style={{ overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <div className="cx-cal" style={{ gridTemplateColumns: `64px repeat(${dias.length || 1}, minmax(130px, 1fr))` }}>
              <div className="cx-cal-h" style={{ borderRight: "1px solid var(--cx-line)" }} />
              {dias.map((d) => {
                const p = partesFecha(d.fecha);
                return (
                  <div key={d.fecha} className={`cx-cal-h ${d.fecha === hoy ? "hoy" : ""}`}>
                    <small>{d.fecha === hoy ? "Hoy" : p.dia}</small>
                    <b>{p.num}</b>
                  </div>
                );
              })}
              {horas.map((hora) => (
                <React.Fragment key={hora}>
                  <div className="cx-cal-t" style={{ borderBottom: "1px solid var(--cx-line-2)" }}>
                    {hora}
                    <div style={{ fontWeight: 500, color: "var(--cx-mut-2)", fontSize: ".68rem" }}>{horaFin(hora)}</div>
                  </div>
                  {dias.map((d) => celda(d, hora))}
                </React.Fragment>
              ))}
            </div>
            {!cargando && data && horas.length === 0 && <div className="cx-empty">No hay horario configurado para esta semana.</div>}
          </div>
          <div className="d-flex flex-wrap align-items-center" style={{ gap: 14, padding: "12px 18px", borderTop: "1px solid var(--cx-line-2)", fontSize: ".78rem", color: "var(--cx-mut)" }}>
            {[
              ["#16a34a", "Confirmada"],
              ["#d97706", "Por confirmar"],
              ["#64748b", "Jugada"],
              ["#334155", "No llegaron"],
            ].map(([c, t]) => (
              <span key={t} className="d-inline-flex align-items-center" style={{ gap: 6 }}>
                <i style={{ width: 10, height: 10, borderRadius: 3, background: c, display: "inline-block" }} />
                {t}
              </span>
            ))}
            <span className="d-inline-flex align-items-center" style={{ gap: 6 }}>
              <Repeat size={12} /> fija = reserva semanal
            </span>
            <span className="d-inline-flex align-items-center" style={{ gap: 6 }}>
              <BellRing size={12} /> gente esperando que se libere
            </span>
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
      <FormReservaCancha
        abierto={!!hueco}
        hueco={hueco}
        precios={data?.precios}
        permiteMedia={data?.permiteMedia}
        onCerrar={() => setHueco(null)}
        onCreada={() => {
          setHueco(null);
          cargar();
        }}
      />
    </div>
  );
};

export default AgendaCancha;
