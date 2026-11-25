import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Spinner } from "reactstrap";
import { BellRing, CalendarPlus, Check, ChevronLeft, ChevronRight, Clock, MapPin, MessageCircle, ShieldCheck, Users } from "lucide-react";
import MiniCancha from "components/canchas/MiniCancha";
import InputTelefono from "components/InputTelefono";
import AvisoLiberacion from "components/canchas/AvisoLiberacion";
import "components/canchas/canchas.css";
import { useEmpresa } from "context/EmpresaContext";
import { obtenerTemaEmpresa } from "utils/temaEmpresa";
import { getInfoCanchaPublica, getDisponibilidadCanchaPublica, postReservaCanchaPublica } from "api/canchas";
import {
  TEMA_CANCHA,
  clp,
  partesFecha,
  fechaLarga,
  capitalizar,
  sumarDias,
  horaFin,
  tipoTexto,
  whatsappLink,
  emailValido,
  mensajeError,
  resumenHorario,
  nombreMes,
} from "utils/canchas";

const DIAS_VISTA = 7;
const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

const iniciales = (t = "") =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

const linkCalendario = (empresa, reserva) => {
  const f = reserva.fecha.replace(/-/g, "");
  const fin = horaFin(reserva.hora).replace(":", "");
  const fFin = fin === "0000" ? sumarDias(reserva.fecha, 1).replace(/-/g, "") : f;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Fútbol en ${empresa.nombre}`,
    dates: `${f}T${reserva.hora.replace(":", "")}00/${fFin}T${fin}00`,
    ctz: "America/Santiago",
    details: `${tipoTexto(reserva)} · código ${reserva.codigo}`,
    location: [empresa.direccion, empresa.ciudad].filter(Boolean).join(", "),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

/** Reserva de cancha sin cuenta: día → hora y tipo en un toque → datos. */
const ReservarCancha = () => {
  const { slug } = useParams();
  const { empresa: empresaCtx } = useEmpresa() || {};
  const theme = obtenerTemaEmpresa(empresaCtx, slug, { temaDeFabrica: TEMA_CANCHA });
  const vars = { "--cx-acc": theme.primary, "--cx-acc-600": theme.primaryDark, "--cx-acc-50": theme.primaryLight };

  const [info, setInfo] = useState(null);
  const [errorInfo, setErrorInfo] = useState("");
  const [desde, setDesde] = useState(null);
  const [dias, setDias] = useState([]);
  const [maxFecha, setMaxFecha] = useState(null);
  const [cargandoDias, setCargandoDias] = useState(false);
  const [fecha, setFecha] = useState(null);
  const [sel, setSel] = useState(null); // { hora, tipo, lado }
  const [espera, setEspera] = useState(null); // { hora, tipo }
  const [datos, setDatos] = useState({ nombre: "", telefono: "", email: "", equipo: "", comentarios: "", sitio: "" });
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState(null);
  const formRef = useRef(null);
  // Link del aviso "se liberó la cancha" (?fecha=...&hora=...): abre esa hora
  const [params] = useSearchParams();
  const preseleccion = useRef({ fecha: params.get("fecha"), hora: params.get("hora") });

  useEffect(() => {
    getInfoCanchaPublica(slug)
      .then(({ data }) => {
        setInfo(data);
        const f = preseleccion.current.fecha;
        setDesde(RE_FECHA.test(f || "") && f >= data.hoy ? f : data.hoy);
        document.title = `Reserva tu cancha · ${data.empresa.nombre}`;
      })
      .catch((e) => setErrorInfo(mensajeError(e, "No pudimos cargar la página de reservas")));
  }, [slug]);

  const cargarDias = useCallback(() => {
    if (!desde) return;
    setCargandoDias(true);
    getDisponibilidadCanchaPublica(slug, desde, DIAS_VISTA)
      .then(({ data }) => {
        setDias(data.dias || []);
        setMaxFecha(data.maxFecha);
        const pre = preseleccion.current;
        const diaPre = pre.fecha && data.dias.find((d) => d.fecha === pre.fecha);
        if (diaPre) {
          const h = diaPre.horas.find((x) => x.hora === pre.hora);
          if (h && !h.pasada) {
            if (h.completa) setSel({ hora: h.hora, tipo: "completa" });
            else if (h.media) setSel({ hora: h.hora, tipo: "media", lado: h.libres[0] });
            else setEspera({ hora: h.hora, tipo: "cualquiera" });
          }
          preseleccion.current = {};
          setFecha(diaPre.fecha);
          return;
        }
        setFecha((actual) => {
          if (actual && data.dias.some((d) => d.fecha === actual)) return actual;
          const primero = data.dias.find((d) => !d.cerrado && !d.fueraDeRango && d.horas.some((h) => !h.pasada && (h.completa || h.media)));
          return primero?.fecha || data.dias.find((d) => !d.cerrado && !d.fueraDeRango)?.fecha || null;
        });
      })
      .catch((e) => setError(mensajeError(e)))
      .finally(() => setCargandoDias(false));
  }, [slug, desde]);

  useEffect(cargarDias, [cargarDias]);

  const config = info?.config;
  const empresa = info?.empresa;
  const dia = dias.find((d) => d.fecha === fecha);
  const horaSel = sel && dia?.horas.find((h) => h.hora === sel.hora);

  // Si al recargar la hora elegida ya no cabe, se suelta
  useEffect(() => {
    if (!sel || !dia) return;
    const h = dia.horas.find((x) => x.hora === sel.hora);
    const cabe = h && !h.pasada && (sel.tipo === "completa" ? h.completa : h.media && (!sel.lado || h.libres.includes(sel.lado)));
    if (!cabe) setSel(null);
  }, [dia, sel]);

  const lado = sel?.tipo === "media" ? sel.lado || horaSel?.libres[0] : null;
  const precio = sel ? config?.precios?.[sel.tipo] || 0 : 0;
  const abono = config?.abono?.activo ? Math.round((precio * (config.abono.porcentaje || 0)) / 100) : 0;

  const faltantes = useMemo(() => {
    const f = [];
    if (!sel) f.push("elegir una hora");
    if (datos.nombre.trim().length < 2) f.push("nombre");
    if (datos.telefono.replace(/\D/g, "").length < 8) f.push("teléfono");
    if (!emailValido(datos.email)) f.push("correo");
    if (config?.reglas?.length && !acepta) f.push("aceptar las reglas");
    return f;
  }, [sel, datos, acepta, config]);

  const elegir = (hora, tipo, ladoPref = null) => {
    setEspera(null);
    setError("");
    setSel({ hora, tipo, lado: ladoPref });
  };

  const reservar = async () => {
    if (faltantes.length || enviando) return;
    setEnviando(true);
    setError("");
    try {
      const { data } = await postReservaCanchaPublica(slug, { fecha, hora: sel.hora, tipo: sel.tipo, lado, ...datos, aceptaReglas: acepta });
      setHecho(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(mensajeError(e, "No se pudo reservar, intenta de nuevo"));
      if (e?.response?.status === 409) cargarDias();
    } finally {
      setEnviando(false);
    }
  };

  const campo = (k) => ({ value: datos[k], onChange: (e) => setDatos((d) => ({ ...d, [k]: e.target.value })) });
  const puedeRetroceder = desde && info && desde > info.hoy;
  const puedeAvanzar = desde && maxFecha && sumarDias(desde, DIAS_VISTA) <= maxFecha;

  if (errorInfo) {
    return (
      <div className="cx cx-pub d-flex align-items-center justify-content-center" style={vars}>
        <div className="cx-card cx-card-pad text-center" style={{ maxWidth: 420 }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Reservas no disponibles</h2>
          <p style={{ color: "var(--cx-mut)", margin: "8px 0 0" }}>{errorInfo}</p>
        </div>
      </div>
    );
  }
  if (!info) {
    return (
      <div className="cx cx-pub d-flex align-items-center justify-content-center" style={vars}>
        <Spinner style={{ color: theme.primary }} />
      </div>
    );
  }

  const ubicacion = [empresa.direccion, empresa.ciudad].filter(Boolean).join(", ");
  const barraTop = (
    <header className="cx-top">
      <div className="cx-top-in">
        <Link to={`/${slug}`} className="cx-brand">
          {empresa.logo ? <img className="logo" src={empresa.logo} alt="" /> : <span className="logo">{iniciales(empresa.nombre)}</span>}
          <span>{empresa.nombre}</span>
        </Link>
        <div className="d-flex" style={{ gap: 8 }}>
          {empresa.telefono && (
            <a className="cx-btn cx-btn-sec cx-btn-sm" href={whatsappLink(empresa.telefono, `Hola! Tengo una consulta sobre la cancha.`)} target="_blank" rel="noreferrer">
              <MessageCircle size={15} /> <span className="d-none d-sm-inline">WhatsApp</span>
            </a>
          )}
          <Link to={`/${slug}`} className="cx-btn cx-btn-ghost cx-btn-sm">
            <ChevronLeft size={15} /> <span className="d-none d-sm-inline">Volver</span>
          </Link>
        </div>
      </div>
    </header>
  );

  /* ───────────── Reserva lista ───────────── */
  if (hecho) {
    const r = hecho.reserva;
    const pendiente = r.estado === "pendiente";
    const textoWsp = `Hola! Reservé la cancha en ${empresa.nombre}: ${capitalizar(fechaLarga(r.fecha))} a las ${r.hora}, ${tipoTexto(r).toLowerCase()}. Código ${r.codigo}.`;
    return (
      <div className="cx cx-pub" style={vars}>
        {barraTop}
        <main className="cx-wrap">
          <div className="cx-success">
            <div className="cx-success-ico">{pendiente ? <Clock size={32} /> : <Check size={34} strokeWidth={2.5} />}</div>
            <h1 style={{ fontSize: "clamp(1.6rem,4vw,2.1rem)", fontWeight: 800, letterSpacing: "-.035em" }}>{pendiente ? "Tu hora quedó guardada" : "¡Cancha reservada!"}</h1>
            <p style={{ color: "var(--cx-mut)", margin: "8px 0 0" }}>
              {pendiente ? "Se confirma apenas el recinto reciba el abono." : `Te enviamos la confirmación a ${datos.email || "tu correo"}.`}
            </p>

            <div className="cx-card cx-ticket">
              <div className="cx-ticket-top">
                <div className="d-flex align-items-center justify-content-between" style={{ gap: 12 }}>
                  <div>
                    <div className="cx-eyebrow">Código de reserva</div>
                    <div className="cx-code">{r.codigo}</div>
                  </div>
                  <span className={`cx-badge ${pendiente ? "cx-b-warn" : "cx-b-ok"}`}>{pendiente ? "Por confirmar" : "Confirmada"}</span>
                </div>
                <div className="mt-3">
                  <MiniCancha ancho={520} a={r.lados.includes("A") ? "elegida" : "libre"} b={r.lados.includes("B") ? "elegida" : "libre"} color={theme.primary} />
                </div>
              </div>
              <div className="cx-ticket-cut" />
              <div className="cx-ticket-top">
                <div className="cx-kv"><span>Día</span><b>{capitalizar(fechaLarga(r.fecha))}</b></div>
                <div className="cx-kv"><span>Hora</span><b className="num">{r.hora} – {horaFin(r.hora)}</b></div>
                <div className="cx-kv"><span>Arriendo</span><b>{tipoTexto(r)}</b></div>
                {ubicacion && <div className="cx-kv"><span>Dónde</span><b>{ubicacion}</b></div>}
                <div className="cx-total"><span>Total</span><b>{clp(r.precio)}</b></div>
              </div>
            </div>

            {pendiente && hecho.abono && (
              <div className="cx-note warn text-left mb-3" style={{ whiteSpace: "pre-line" }}>
                <div>
                  <b>Abono de {clp(r.abono?.monto)}</b> ({hecho.abono.porcentaje}%)
                  {hecho.abono.instrucciones ? `\n${hecho.abono.instrucciones}` : ""}
                </div>
              </div>
            )}

            <div className="d-flex flex-wrap justify-content-center" style={{ gap: 10 }}>
              {empresa.telefono && (
                <a className="cx-btn cx-btn-wsp cx-btn-lg" href={whatsappLink(empresa.telefono, textoWsp)} target="_blank" rel="noreferrer">
                  <MessageCircle size={18} /> {pendiente ? "Enviar comprobante" : "Avisar al recinto"}
                </a>
              )}
              <a className="cx-btn cx-btn-sec cx-btn-lg" href={linkCalendario(empresa, r)} target="_blank" rel="noreferrer">
                <CalendarPlus size={18} /> Agregar al calendario
              </a>
            </div>
            <button
              type="button"
              className="cx-btn cx-btn-ghost mt-3"
              onClick={() => {
                setHecho(null);
                setSel(null);
                setAcepta(false);
                cargarDias();
              }}
            >
              Reservar otra hora
            </button>
          </div>
        </main>
      </div>
    );
  }

  /* ───────────── Formulario ───────────── */
  const pDesde = desde ? partesFecha(desde) : null;
  const horario = resumenHorario(config.horario);

  const filaHora = (h) => {
    const pasada = h.pasada;
    const llena = !pasada && !h.completa && !h.media;
    const esSel = sel?.hora === h.hora;
    const esperaAqui = espera?.hora === h.hora;
    const opcionCompleta = h.completa ? (
      <button type="button" className={`cx-opt ${esSel && sel.tipo === "completa" ? "on" : ""}`} onClick={() => elegir(h.hora, "completa")}>
        <span className="cx-opt-txt">
          <b>Cancha completa</b>
          <small>{config.jugadoresCompleta}</small>
        </span>
        <span className="cx-opt-p">{clp(config.precios.completa)}</span>
      </button>
    ) : (
      <button type="button" className="cx-opt wait" onClick={() => setEspera({ hora: h.hora, tipo: "completa" })} disabled={pasada}>
        <BellRing size={16} />
        <span className="cx-opt-txt">
          <b>Completa ocupada</b>
          <small>Avísame si se libera</small>
        </span>
      </button>
    );
    const opcionMedia = (
      <button
        type="button"
        className={`cx-opt ${esSel && sel.tipo === "media" ? "on" : ""}`}
        disabled={!h.media}
        onClick={() => elegir(h.hora, "media", h.libres[0])}
      >
        <span className="cx-opt-txt">
          <b>Media cancha</b>
          <small>{h.libres.length === 1 ? `Queda la mitad ${h.libres[0]}` : config.jugadoresMedia}</small>
        </span>
        <span className="cx-opt-p">{clp(config.precios.media)}</span>
      </button>
    );

    return (
      <div key={h.hora}>
        <div className={`cx-hour ${esSel ? "sel" : ""} ${pasada ? "past" : ""}`}>
          <div className="cx-hour-t">
            <b>{h.hora}</b>
            <span>hasta {horaFin(h.hora)}</span>
          </div>
          {pasada ? (
            <div style={{ color: "var(--cx-mut)", fontSize: ".86rem" }}>Ya no disponible</div>
          ) : llena ? (
            <div className="cx-opts uno">
              <button type="button" className={`cx-opt wait ${esperaAqui ? "on" : ""}`} onClick={() => setEspera({ hora: h.hora, tipo: "cualquiera" })}>
                <BellRing size={16} />
                <span className="cx-opt-txt">
                  <b>Reservada</b>
                  <small>Toca y te avisamos si alguien cancela</small>
                </span>
              </button>
            </div>
          ) : (
            <div className={`cx-opts ${config.permiteMedia ? "" : "uno"}`}>
              {opcionCompleta}
              {config.permiteMedia && opcionMedia}
            </div>
          )}
        </div>
        {esSel && sel.tipo === "media" && h.libres.length === 2 && (
          <div className="d-flex align-items-center justify-content-end mt-2" style={{ gap: 10 }}>
            <small style={{ color: "var(--cx-mut)" }}>¿Qué mitad?</small>
            <div className="cx-seg">
              {["A", "B"].map((l) => (
                <button key={l} type="button" className={lado === l ? "on" : ""} onClick={() => setSel((s) => ({ ...s, lado: l }))}>
                  Mitad {l}
                </button>
              ))}
            </div>
          </div>
        )}
        {esperaAqui && (
          <div className="mt-2">
            <AvisoLiberacion
              key={`${fecha}-${espera.hora}-${espera.tipo}`}
              slug={slug}
              fecha={fecha}
              hora={espera.hora}
              tipoInicial={espera.tipo}
              permiteMedia={config.permiteMedia}
              datos={datos}
              setDatos={setDatos}
              onCerrar={() => setEspera(null)}
              onDisponible={cargarDias}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="cx cx-pub" style={vars}>
      {barraTop}
      <main className="cx-wrap">
        <div className="cx-hero-pub">
          <div>
            <div className="cx-eyebrow" style={{ color: "var(--cx-acc-600)" }}>Reserva online</div>
            <h1 style={{ marginTop: 6 }}>Reserva tu cancha</h1>
            <p>
              {config.superficie} · bloques de 1 hora · sin crear cuenta
            </p>
          </div>
          <div className="cx-facts">
            {horario && (
              <span className="cx-fact">
                <Clock size={14} /> {horario}
              </span>
            )}
            {ubicacion && (
              <span className="cx-fact">
                <MapPin size={14} /> {ubicacion}
              </span>
            )}
            {config.cancelacion?.permitidaWeb && (
              <span className="cx-fact">
                <ShieldCheck size={14} /> Cancela gratis hasta {config.cancelacion.horasMinimo} h antes
              </span>
            )}
          </div>
        </div>

        {config.mensajePublico && <div className="cx-note mb-3">{config.mensajePublico}</div>}

        <div className="cx-layout">
          {/* ── Día y hora ── */}
          <section className="cx-card">
            <div className="cx-card-head">
              <div>
                <div className="cx-card-title">Elige día y hora</div>
                <div className="cx-card-sub">{pDesde ? capitalizar(nombreMes(desde.slice(0, 7))) : ""}</div>
              </div>
              <div className="d-flex" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="cx-btn cx-btn-sec cx-icon-btn"
                  aria-label="Semana anterior"
                  disabled={!puedeRetroceder || cargandoDias}
                  onClick={() => setDesde((d) => (sumarDias(d, -DIAS_VISTA) < info.hoy ? info.hoy : sumarDias(d, -DIAS_VISTA)))}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  className="cx-btn cx-btn-sec cx-icon-btn"
                  aria-label="Semana siguiente"
                  disabled={!puedeAvanzar || cargandoDias}
                  onClick={() => setDesde((d) => sumarDias(d, DIAS_VISTA))}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
            <div className="cx-card-pad">
              <div className="cx-days">
                {dias.map((d) => {
                  const p = partesFecha(d.fecha);
                  const libres = d.horas.filter((h) => !h.pasada && (h.completa || h.media)).length;
                  const off = d.cerrado || d.fueraDeRango;
                  return (
                    <button
                      type="button"
                      key={d.fecha}
                      className={`cx-day ${fecha === d.fecha ? "on" : ""}`}
                      disabled={off}
                      title={d.motivo || undefined}
                      onClick={() => {
                        setFecha(d.fecha);
                        setSel(null);
                        setEspera(null);
                      }}
                    >
                      <small>{d.fecha === info.hoy ? "Hoy" : p.dia}</small>
                      <b>{p.num}</b>
                      {off ? <em>Cerrado</em> : libres ? <span className="pip" title={`${libres} horas libres`} /> : <em>Lleno</em>}
                    </button>
                  );
                })}
              </div>

              <div className="d-flex align-items-center justify-content-between mt-4 mb-3" style={{ gap: 10 }}>
                <div style={{ fontWeight: 700 }}>{dia ? capitalizar(fechaLarga(dia.fecha)) : ""}</div>
                {cargandoDias && <Spinner size="sm" style={{ color: theme.primary }} />}
              </div>

              {dia && !dia.cerrado ? (
                <div className="cx-slots">{dia.horas.map(filaHora)}</div>
              ) : (
                <div className="cx-empty">{dia?.motivo ? `Cerrado: ${dia.motivo}` : "Elige un día disponible."}</div>
              )}
            </div>
          </section>

          {/* ── Resumen y datos ── */}
          <aside className="cx-sticky" ref={formRef}>
            <section className="cx-card">
              <div className="cx-card-head">
                <div className="cx-card-title">Tu reserva</div>
                {sel && <span className="cx-badge cx-b-ok plain">{sel.tipo === "completa" ? "Completa" : `Media ${lado}`}</span>}
              </div>
              <div className="cx-card-pad">
                <div className="cx-sum-court">
                  <MiniCancha
                    ancho={340}
                    oscuro
                    color={theme.primary}
                    a={sel && (sel.tipo === "completa" || lado === "A") ? "elegida" : horaSel && !horaSel.libres.includes("A") ? "ocupada" : "libre"}
                    b={sel && (sel.tipo === "completa" || lado === "B") ? "elegida" : horaSel && !horaSel.libres.includes("B") ? "ocupada" : "libre"}
                  />
                </div>
                <div className="mt-3">
                  <div className="cx-kv"><span>Día</span><b>{fecha ? capitalizar(fechaLarga(fecha)) : "—"}</b></div>
                  <div className="cx-kv"><span>Hora</span><b className="num">{sel ? `${sel.hora} – ${horaFin(sel.hora)}` : "—"}</b></div>
                  <div className="cx-kv">
                    <span>Arriendo</span>
                    <b>{sel ? (sel.tipo === "completa" ? `Cancha completa · ${config.jugadoresCompleta}` : `Media cancha ${lado} · ${config.jugadoresMedia}`) : "—"}</b>
                  </div>
                  <div className="cx-total">
                    <span>Total</span>
                    <b>{sel ? clp(precio) : "—"}</b>
                  </div>
                  {abono > 0 && <div className="cx-note warn mt-2">Para confirmar se pide un abono de <b>&nbsp;{clp(abono)}</b>.</div>}
                </div>

                <div className="mt-4">
                  <div className="cx-grid-2">
                    <label className="cx-field">
                      <span className="cx-label">Nombre</span>
                      <input className="cx-input" autoComplete="name" maxLength={80} placeholder="Quién reserva" {...campo("nombre")} />
                    </label>
                    <label className="cx-field">
                      <span className="cx-label">
                        Equipo <small>(opcional)</small>
                      </span>
                      <input className="cx-input" maxLength={60} placeholder="Los Cracks" {...campo("equipo")} />
                    </label>
                  </div>
                  <label className="cx-field">
                    <span className="cx-label">WhatsApp</span>
                    <InputTelefono variante="cx" name="telefono" color={theme.primary} {...campo("telefono")} />
                  </label>
                  <label className="cx-field">
                    <span className="cx-label">Correo</span>
                    <input className="cx-input" type="email" autoComplete="email" maxLength={120} placeholder="Para enviarte la confirmación" {...campo("email")} />
                  </label>
                  <label className="cx-field">
                    <span className="cx-label">
                      Comentarios <small>(opcional)</small>
                    </span>
                    <textarea className="cx-input" rows={2} maxLength={300} {...campo("comentarios")} />
                  </label>
                  {/* Campo trampa para bots (invisible para las personas) */}
                  <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, opacity: 0 }} {...campo("sitio")} />

                  {config.reglas?.length > 0 && (
                    <div className="cx-note mb-3" style={{ display: "block" }}>
                      <div style={{ fontWeight: 700, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                        <ShieldCheck size={15} /> Reglas del recinto
                      </div>
                      <ul style={{ margin: "0 0 10px", paddingLeft: 18 }}>
                        {config.reglas.map((r) => (
                          <li key={r} style={{ marginBottom: 2 }}>{r}</li>
                        ))}
                      </ul>
                      <label className="cx-check">
                        <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
                        <b>Leí y acepto las reglas</b>
                      </label>
                    </div>
                  )}

                  {error && <div className="cx-note bad mb-3">{error}</div>}
                  <button type="button" className="cx-btn cx-btn-pri cx-btn-lg cx-btn-block" disabled={faltantes.length > 0 || enviando} onClick={reservar}>
                    {enviando ? <Spinner size="sm" /> : <>Confirmar reserva{sel ? ` · ${clp(precio)}` : ""}</>}
                  </button>
                  {faltantes.length > 0 && (
                    <div className="text-center mt-2" style={{ fontSize: ".78rem", color: "var(--cx-mut)" }}>
                      Falta: {faltantes.join(", ")}
                    </div>
                  )}
                </div>
              </div>
            </section>
            <div className="d-flex align-items-center justify-content-center mt-3" style={{ gap: 6, fontSize: ".78rem", color: "var(--cx-mut)" }}>
              <Users size={13} /> Reservas seguras con AgendaFonfach
            </div>
          </aside>
        </div>
      </main>

      {/* Barra fija en el celular cuando ya eligió hora */}
      <div className={`cx-bar ${sel ? "on" : ""}`}>
        <div className="cx-bar-txt">
          <b className="num">
            {sel?.hora} · {sel?.tipo === "completa" ? "Completa" : `Media ${lado || ""}`} · {clp(precio)}
          </b>
          <span>{fecha ? capitalizar(fechaLarga(fecha)) : ""}</span>
        </div>
        <button type="button" className="cx-btn cx-btn-pri" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          Continuar
        </button>
      </div>
    </div>
  );
};

export default ReservarCancha;
