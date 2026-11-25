import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Container, Spinner } from "reactstrap";
import Swal from "sweetalert2";
import { Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
import EncabezadoCancha from "components/canchas/EncabezadoCancha";
import MiniCancha from "components/canchas/MiniCancha";
import InputTelefono from "components/InputTelefono";
import { getConfiguracionCancha, putConfiguracionCancha } from "api/canchas";
import { DIAS_LARGOS, clp, fechaLarga, horaFin, hoyChile, mensajeError } from "utils/canchas";

const HORAS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`);

const Seccion = ({ titulo, ayuda, children, accion }) => (
  <section className="cx-card mb-4">
    <div className="cx-card-head">
      <div>
        <div className="cx-card-title">{titulo}</div>
        {ayuda && <div className="cx-card-sub">{ayuda}</div>}
      </div>
      {accion}
    </div>
    <div className="cx-card-pad">{children}</div>
  </section>
);

const Interruptor = ({ checked, onChange, titulo, detalle }) => (
  <label className="cx-switch">
    <span className="cx-switch-txt">
      <b>{titulo}</b>
      {detalle && <span>{detalle}</span>}
    </span>
    <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    <i />
  </label>
);

const Campo = ({ label, children, ayuda, style }) => (
  <label className="cx-field" style={style}>
    <span className="cx-label">{label}</span>
    {children}
    {ayuda && <small style={{ display: "block", marginTop: 4, fontSize: ".75rem", color: "var(--cx-mut)" }}>{ayuda}</small>}
  </label>
);

/** Ajustes del módulo de canchas (solo admin). */
const ConfiguracionCancha = () => {
  const { slug } = useParams();
  const [c, setC] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [cerrado, setCerrado] = useState({ fecha: "", motivo: "" });
  const [regla, setRegla] = useState("");
  const [tel, setTel] = useState("");

  useEffect(() => {
    getConfiguracionCancha()
      .then(({ data }) => setC(data.config))
      .catch((e) => Swal.fire({ icon: "error", title: mensajeError(e) }));
  }, []);

  const guardar = async () => {
    setGuardando(true);
    try {
      const { data } = await putConfiguracionCancha(c);
      setC(data.config);
      Swal.fire({ icon: "success", title: "Cambios guardados", timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: "error", title: "No se pudo guardar", text: mensajeError(e) });
    } finally {
      setGuardando(false);
    }
  };

  const botonGuardar = (
    <button type="button" className="cx-btn cx-btn-pri" disabled={guardando || !c} onClick={guardar}>
      {guardando ? <Spinner size="sm" /> : "Guardar cambios"}
    </button>
  );

  if (!c) {
    return (
      <div className="cx">
        <EncabezadoCancha titulo="Ajustes" />
        <Container fluid className="cx-body">
          <div className="cx-card cx-empty">
            <Spinner size="sm" />
          </div>
        </Container>
      </div>
    );
  }

  const set = (k, v) => setC((x) => ({ ...x, [k]: v }));
  const setSub = (k, sub, v) => setC((x) => ({ ...x, [k]: { ...(x[k] || {}), [sub]: v } }));
  const setDia = (dia, campo, v) => setC((x) => ({ ...x, horario: x.horario.map((h) => (h.dia === dia ? { ...h, [campo]: v } : h)) }));
  const link = `${window.location.origin}/${slug}/reservar-cancha`;

  return (
    <div className="cx">
      <EncabezadoCancha titulo="Ajustes de la cancha" subtitulo="Horario, precios, reglas y cómo se reserva por la web.">
        {botonGuardar}
      </EncabezadoCancha>
      <Container fluid className="cx-body">
        <div className="row">
          <div className="col-xl-7">
            <Seccion titulo="La cancha" ayuda="Lo que ve el cliente al reservar.">
              <div className="cx-grid-2">
                <Campo label="Nombre">
                  <input className="cx-input" value={c.nombreCancha} maxLength={60} onChange={(e) => set("nombreCancha", e.target.value)} />
                </Campo>
                <Campo label="Superficie">
                  <input className="cx-input" value={c.superficie} maxLength={60} onChange={(e) => set("superficie", e.target.value)} placeholder="Pasto sintético" />
                </Campo>
                <Campo label="Jugadores, cancha completa">
                  <input className="cx-input" value={c.jugadoresCompleta} maxLength={30} onChange={(e) => set("jugadoresCompleta", e.target.value)} />
                </Campo>
                <Campo label="Jugadores, media cancha">
                  <input className="cx-input" value={c.jugadoresMedia} maxLength={30} disabled={!c.permiteMedia} onChange={(e) => set("jugadoresMedia", e.target.value)} />
                </Campo>
              </div>
              <Interruptor checked={c.permiteMedia} onChange={(v) => set("permiteMedia", v)} titulo="Arrendar media cancha" detalle="Dos grupos pueden jugar a la misma hora, cada uno en una mitad." />
            </Seccion>

            <Seccion titulo="Horario" ayuda="Bloques de 1 hora en punto. «Última hora» es la última que se puede reservar.">
              {[1, 2, 3, 4, 5, 6, 0].map((dia, i) => {
                const h = c.horario.find((x) => x.dia === dia) || { dia, activo: false, desde: "19:00", hasta: "22:00" };
                const bloques = h.activo ? Math.max(0, Number(h.hasta.slice(0, 2)) - Number(h.desde.slice(0, 2)) + 1) : 0;
                return (
                  <div key={dia} className="d-flex align-items-center flex-wrap" style={{ gap: 12, padding: "10px 0", borderTop: i ? "1px solid var(--cx-line-2)" : 0 }}>
                    <label className="cx-switch" style={{ padding: 0, width: 150, justifyContent: "flex-start", gap: 12 }}>
                      <input type="checkbox" checked={!!h.activo} onChange={(e) => setDia(dia, "activo", e.target.checked)} />
                      <i />
                      <span className="cx-switch-txt">
                        <b>{DIAS_LARGOS[dia]}</b>
                      </span>
                    </label>
                    {h.activo ? (
                      <>
                        <select className="cx-input num" style={{ width: 100, height: 38 }} value={h.desde} onChange={(e) => setDia(dia, "desde", e.target.value)} aria-label="Primera hora">
                          {HORAS.map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                        <span style={{ color: "var(--cx-mut)", fontSize: ".85rem" }}>a</span>
                        <select className="cx-input num" style={{ width: 100, height: 38 }} value={h.hasta} onChange={(e) => setDia(dia, "hasta", e.target.value)} aria-label="Última hora">
                          {HORAS.filter((x) => x >= h.desde).map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                        <span className="cx-badge cx-b-mut plain">
                          {bloques} bloques · cierra {horaFin(h.hasta)}
                        </span>
                      </>
                    ) : (
                      <span style={{ color: "var(--cx-mut-2)", fontSize: ".85rem" }}>Cerrado</span>
                    )}
                  </div>
                );
              })}
            </Seccion>

            <Seccion titulo="Días cerrados" ayuda="Feriados, mantención o eventos: ese día no se puede reservar.">
              <div className="d-flex flex-wrap mb-3" style={{ gap: 8 }}>
                <input className="cx-input" type="date" min={hoyChile()} style={{ maxWidth: 180 }} value={cerrado.fecha} onChange={(e) => setCerrado((x) => ({ ...x, fecha: e.target.value }))} />
                <input className="cx-input" placeholder="Motivo (opcional)" maxLength={120} style={{ flex: "1 1 200px" }} value={cerrado.motivo} onChange={(e) => setCerrado((x) => ({ ...x, motivo: e.target.value }))} />
                <button
                  type="button"
                  className="cx-btn cx-btn-sec"
                  style={{ height: 44 }}
                  disabled={!cerrado.fecha}
                  onClick={() => {
                    set("diasCerrados", [...(c.diasCerrados || []).filter((d) => d.fecha !== cerrado.fecha), cerrado].sort((a, b) => a.fecha.localeCompare(b.fecha)));
                    setCerrado({ fecha: "", motivo: "" });
                  }}
                >
                  <Plus size={15} /> Agregar
                </button>
              </div>
              {(c.diasCerrados || []).length === 0 && <div style={{ color: "var(--cx-mut-2)", fontSize: ".85rem" }}>No hay días cerrados.</div>}
              {(c.diasCerrados || []).map((d) => (
                <div key={d.fecha} className="d-flex align-items-center justify-content-between" style={{ padding: "8px 0", borderTop: "1px solid var(--cx-line-2)" }}>
                  <span style={{ fontSize: ".9rem" }}>
                    <b style={{ fontWeight: 600 }}>{fechaLarga(d.fecha)}</b> {d.motivo && <span style={{ color: "var(--cx-mut)" }}>· {d.motivo}</span>}
                  </span>
                  <button type="button" className="cx-btn cx-btn-ghost cx-icon-btn" onClick={() => set("diasCerrados", c.diasCerrados.filter((x) => x.fecha !== d.fecha))} aria-label="Quitar">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </Seccion>

            <Seccion titulo="Reglas del recinto" ayuda="El cliente las acepta al reservar. La primera se destaca.">
              {(c.reglas || []).map((r, i) => (
                <div key={i} className="d-flex align-items-center mb-2" style={{ gap: 8 }}>
                  <span className="cx-avatar" style={{ width: 26, height: 26, fontSize: ".7rem" }}>{i + 1}</span>
                  <input className="cx-input" value={r} maxLength={200} onChange={(e) => set("reglas", c.reglas.map((x, j) => (j === i ? e.target.value : x)))} />
                  <button type="button" className="cx-btn cx-btn-ghost cx-icon-btn" onClick={() => set("reglas", c.reglas.filter((_, j) => j !== i))} aria-label="Quitar regla">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              <div className="d-flex mt-2" style={{ gap: 8 }}>
                <input className="cx-input" placeholder="Agregar una regla" maxLength={200} value={regla} onChange={(e) => setRegla(e.target.value)} />
                <button
                  type="button"
                  className="cx-btn cx-btn-sec"
                  style={{ height: 44 }}
                  disabled={!regla.trim()}
                  onClick={() => {
                    set("reglas", [...(c.reglas || []), regla.trim()]);
                    setRegla("");
                  }}
                >
                  <Plus size={15} />
                </button>
              </div>
            </Seccion>
          </div>

          <div className="col-xl-5">
            <Seccion titulo="Link para reservar" ayuda="Compártelo en Instagram, WhatsApp o Google.">
              <div className="d-flex" style={{ gap: 8 }}>
                <input className="cx-input" readOnly value={link} onFocus={(e) => e.target.select()} style={{ color: "var(--cx-mut)" }} />
                <button
                  type="button"
                  className="cx-btn cx-btn-sec cx-icon-btn"
                  style={{ height: 44, width: 44 }}
                  onClick={() => {
                    navigator.clipboard?.writeText(link);
                    Swal.fire({ icon: "success", title: "Copiado", timer: 900, showConfirmButton: false });
                  }}
                  aria-label="Copiar"
                >
                  <Copy size={16} />
                </button>
                <a className="cx-btn cx-btn-sec cx-icon-btn" style={{ height: 44, width: 44 }} href={link} target="_blank" rel="noreferrer" aria-label="Abrir">
                  <ExternalLink size={16} />
                </a>
              </div>
            </Seccion>

            <Seccion titulo="Precios por hora">
              <div className="d-flex align-items-center" style={{ gap: 16 }}>
                <div style={{ width: 120, flex: "none" }}>
                  <MiniCancha a="elegida" b="elegida" ancho={120} etiquetas={false} />
                </div>
                <Campo label="Cancha completa" ayuda={clp(c.precios.completa)} style={{ flex: 1 }}>
                  <input className="cx-input num" type="number" min={0} step={1000} value={c.precios.completa} onChange={(e) => setSub("precios", "completa", e.target.value)} />
                </Campo>
              </div>
              {c.permiteMedia && (
                <div className="d-flex align-items-center mt-2" style={{ gap: 16 }}>
                  <div style={{ width: 120, flex: "none" }}>
                    <MiniCancha a="elegida" b="libre" ancho={120} etiquetas={false} />
                  </div>
                  <Campo label="Media cancha" ayuda={clp(c.precios.media)} style={{ flex: 1 }}>
                    <input className="cx-input num" type="number" min={0} step={1000} value={c.precios.media} onChange={(e) => setSub("precios", "media", e.target.value)} />
                  </Campo>
                </div>
              )}
            </Seccion>

            <Seccion titulo="Abono" ayuda="Opcional. Con abono, la reserva web queda «por confirmar» hasta que lo registres.">
              <Interruptor checked={c.abono?.activo} onChange={(v) => setSub("abono", "activo", v)} titulo="Pedir abono al reservar por la web" />
              {c.abono?.activo && (
                <div className="mt-2">
                  <Campo
                    label="Porcentaje"
                    ayuda={`Completa: ${clp((c.precios.completa * (c.abono.porcentaje || 0)) / 100)}${c.permiteMedia ? ` · Media: ${clp((c.precios.media * (c.abono.porcentaje || 0)) / 100)}` : ""}`}
                  >
                    <input className="cx-input num" type="number" min={1} max={100} value={c.abono.porcentaje} onChange={(e) => setSub("abono", "porcentaje", e.target.value)} />
                  </Campo>
                  <Campo label="Cómo pagar (datos de transferencia)">
                    <textarea
                      className="cx-input"
                      rows={4}
                      maxLength={600}
                      value={c.abono.instrucciones || ""}
                      onChange={(e) => setSub("abono", "instrucciones", e.target.value)}
                      placeholder={"Banco, tipo de cuenta, número, RUT, correo.\nEnvía el comprobante por WhatsApp."}
                    />
                  </Campo>
                </div>
              )}
            </Seccion>

            <Seccion titulo="Reservas por la web">
              <Interruptor checked={c.confirmacionAutomatica} onChange={(v) => set("confirmacionAutomatica", v)} titulo="Confirmar automáticamente" detalle="Si no pides abono, la reserva queda confirmada al instante." />
              <Interruptor checked={c.cancelacion.permitidaWeb} onChange={(v) => setSub("cancelacion", "permitidaWeb", v)} titulo="El cliente puede cancelar" detalle="Con el link que le llega al correo." />
              <div className="cx-grid-2 mt-3">
                <Campo label="Reservar hasta (días antes)">
                  <input className="cx-input num" type="number" min={1} max={120} value={c.anticipacion.diasMaximo} onChange={(e) => setSub("anticipacion", "diasMaximo", e.target.value)} />
                </Campo>
                <Campo label="Anticipación mínima">
                  <select className="cx-input" value={c.anticipacion.minutosMinimo} onChange={(e) => setSub("anticipacion", "minutosMinimo", e.target.value)}>
                    {[0, 30, 60, 120, 180, 360, 720, 1440].map((m) => (
                      <option key={m} value={m}>
                        {m === 0 ? "Sin mínimo" : m < 60 ? `${m} minutos` : `${m / 60} hora${m > 60 ? "s" : ""}`}
                      </option>
                    ))}
                  </select>
                </Campo>
                {c.cancelacion.permitidaWeb && (
                  <Campo label="Cancelar hasta (horas antes)">
                    <input className="cx-input num" type="number" min={0} max={168} value={c.cancelacion.horasMinimo} onChange={(e) => setSub("cancelacion", "horasMinimo", e.target.value)} />
                  </Campo>
                )}
                <Campo label="Máx. reservas próximas por teléfono">
                  <input className="cx-input num" type="number" min={1} max={20} value={c.maxReservasPorTelefono} onChange={(e) => set("maxReservasPorTelefono", e.target.value)} />
                </Campo>
              </div>
              <Campo label="Mensaje en la página de reservas (opcional)">
                <textarea className="cx-input" rows={2} maxLength={500} value={c.mensajePublico || ""} onChange={(e) => set("mensajePublico", e.target.value)} placeholder="Ej: Estacionamiento gratis. Camarines disponibles." />
              </Campo>
            </Seccion>

            <Seccion titulo="Avisos automáticos" ayuda="Por correo y WhatsApp.">
              <Interruptor checked={c.recordatorio.activo} onChange={(v) => setSub("recordatorio", "activo", v)} titulo="Recordar al cliente antes del partido" />
              {c.recordatorio.activo && (
                <Campo label="Horas antes">
                  <input className="cx-input num" type="number" min={1} max={48} style={{ maxWidth: 140 }} value={c.recordatorio.horasAntes} onChange={(e) => setSub("recordatorio", "horasAntes", e.target.value)} />
                </Campo>
              )}
              <div className="cx-label mt-3">WhatsApp que reciben cada reserva nueva</div>
              {(c.telefonosAviso || []).map((t) => (
                <div key={t} className="d-flex align-items-center justify-content-between" style={{ padding: "6px 0", borderTop: "1px solid var(--cx-line-2)" }}>
                  <span className="num" style={{ fontSize: ".9rem" }}>{t}</span>
                  <button type="button" className="cx-btn cx-btn-ghost cx-icon-btn" onClick={() => set("telefonosAviso", c.telefonosAviso.filter((x) => x !== t))} aria-label="Quitar">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              {(c.telefonosAviso || []).length < 5 && (
                <div className="d-flex mt-2" style={{ gap: 8 }}>
                  <InputTelefono variante="cx" name="telefonoAviso" style={{ flex: 1 }} contador={false} value={tel} onChange={(e) => setTel(e.target.value)} />
                  <button
                    type="button"
                    className="cx-btn cx-btn-sec"
                    style={{ height: 44 }}
                    disabled={tel.replace(/\D/g, "").length < 8}
                    onClick={() => {
                      set("telefonosAviso", [...new Set([...(c.telefonosAviso || []), tel.trim()])]);
                      setTel("");
                    }}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              )}
            </Seccion>
          </div>
        </div>
        <div className="d-flex justify-content-end mb-4">{botonGuardar}</div>
      </Container>
    </div>
  );
};

export default ConfiguracionCancha;
