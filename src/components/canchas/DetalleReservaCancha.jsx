import React, { useEffect, useState } from "react";
import { Modal, Spinner } from "reactstrap";
import Swal from "sweetalert2";
import { Check, MessageCircle, Phone, Repeat, X } from "lucide-react";
import MiniCancha from "components/canchas/MiniCancha";
import "components/canchas/canchas.css";
import { patchEstadoReservaCancha, patchPagoReservaCancha } from "api/canchas";
import { ACCIONES_CANCHA, ESTADOS_CANCHA, PAGOS_CANCHA, capitalizar, clp, fechaLarga, horaFin, mensajeError, telLink, tipoTexto, whatsappLink } from "utils/canchas";

const CLASE_ESTADO = { pendiente: "cx-b-warn", confirmada: "cx-b-ok", completada: "cx-b-mut", no_asistio: "cx-b-dark", cancelada: "cx-b-bad" };
const CLASE_PAGO = { pendiente: "cx-b-bad", abonado: "cx-b-warn", pagado: "cx-b-ok" };

/** Panel lateral con el detalle de una reserva y sus acciones (estado, pago, cancelar). */
const DetalleReservaCancha = ({ reserva, abierto, onCerrar, onCambio, nombreRecinto = "" }) => {
  const [ocupado, setOcupado] = useState(false);
  const [montoAbono, setMontoAbono] = useState("");
  useEffect(() => setMontoAbono(""), [reserva?._id]);
  if (!reserva) return null;

  const r = reserva;
  const yaEmpezo = new Date(r.inicio || `${r.fecha}T${r.hora}:00-03:00`) <= new Date();
  const pagado = r.pago?.montoPagado || 0;
  const debe = Math.max(0, (r.precio || 0) - pagado);
  const activa = r.estado !== "cancelada";
  const primerNombre = (r.cliente?.nombre || "").split(" ")[0];

  const ejecutar = async (fn, okMsg) => {
    setOcupado(true);
    try {
      const { data } = await fn();
      onCambio?.(data.reserva);
      if (okMsg) Swal.fire({ icon: "success", title: okMsg, timer: 1200, showConfirmButton: false });
    } catch (e) {
      Swal.fire({ icon: "error", title: "No se pudo", text: mensajeError(e) });
    } finally {
      setOcupado(false);
    }
  };

  const cambiarEstado = (hacia) => ejecutar(() => patchEstadoReservaCancha(r._id, { estado: hacia }), ESTADOS_CANCHA[hacia]?.label);

  const cancelar = async () => {
    const enSerie = !!r.serie?.id;
    const { value, isConfirmed } = await Swal.fire({
      title: "Cancelar reserva",
      html: `${capitalizar(fechaLarga(r.fecha))} · ${r.hora}<br/><b>${r.equipo || r.cliente.nombre}</b><br/><small style="color:#64748b">Se avisa al cliente y a quienes esperan esta hora.</small>`,
      input: "text",
      inputPlaceholder: "Motivo (opcional, se le envía al cliente)",
      showCancelButton: true,
      confirmButtonText: "Cancelar reserva",
      cancelButtonText: "Volver",
      confirmButtonColor: "#dc2626",
      ...(enSerie
        ? { footer: `<label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" id="cancelar-serie"/> Cancelar también las siguientes de esta reserva fija</label>` }
        : {}),
      preConfirm: (motivo) => ({ motivo, serie: enSerie && document.getElementById("cancelar-serie")?.checked }),
    });
    if (!isConfirmed) return;
    ejecutar(() => patchEstadoReservaCancha(r._id, { estado: "cancelada", motivo: value.motivo, todaLaSerie: value.serie }), "Reserva cancelada");
  };

  const registrarPago = (estado) =>
    ejecutar(
      () => patchPagoReservaCancha(r._id, { estado, ...(estado === "abonado" ? { monto: Number(montoAbono) || r.abono?.monto || Math.round(r.precio / 2) } : {}) }),
      estado === "pagado" ? "Pago registrado" : estado === "abonado" ? "Abono registrado" : "Pago reiniciado",
    );

  const textoAviso = `Hola ${primerNombre}! Te escribo de ${nombreRecinto} por tu reserva del ${fechaLarga(r.fecha)} a las ${r.hora} (${tipoTexto(r).toLowerCase()}).`;
  const textoCobro = `Hola ${primerNombre}! Te escribo de ${nombreRecinto} por la cancha del ${fechaLarga(r.fecha)} a las ${r.hora}. Quedó un saldo de ${clp(debe)}.`;
  const acciones = (ACCIONES_CANCHA[r.estado] || []).filter((a) => !a.soloPasada || yaEmpezo);

  return (
    <Modal isOpen={abierto} toggle={onCerrar} modalClassName="cx cx-drawer" backdropClassName="cx-backdrop" fade>
      <div className="d-flex flex-column" style={{ minHeight: "100%" }}>
        <div className="cx-dr-head">
          <button type="button" className="cx-btn cx-btn-ghost cx-icon-btn cx-close" onClick={onCerrar} aria-label="Cerrar">
            <X size={18} />
          </button>
          <div className="d-flex align-items-center flex-wrap" style={{ gap: 6 }}>
            <span className={`cx-badge ${CLASE_ESTADO[r.estado]}`}>{ESTADOS_CANCHA[r.estado]?.label}</span>
            {r.serie?.id && (
              <span className="cx-badge cx-b-mut plain">
                <Repeat size={11} /> Fija {r.serie.numero}/{r.serie.total}
              </span>
            )}
            <span className="cx-badge cx-b-mut plain">{r.origen === "web" ? "Web" : "Panel"}</span>
          </div>
          <h3 style={{ fontSize: "1.3rem", fontWeight: 700, marginTop: 10, paddingRight: 40 }}>{r.equipo || r.cliente?.nombre}</h3>
          <div style={{ color: "var(--cx-mut)", fontSize: ".88rem", marginTop: 2 }}>
            {capitalizar(fechaLarga(r.fecha))} · <span className="num">{r.hora}–{horaFin(r.hora)}</span>
          </div>
        </div>

        <div className="cx-dr-sec">
          <MiniCancha ancho={392} a={r.lados?.includes("A") ? "elegida" : "libre"} b={r.lados?.includes("B") ? "elegida" : "libre"} />
          <div className="d-flex justify-content-between mt-2" style={{ fontSize: ".82rem", color: "var(--cx-mut)" }}>
            <span>{tipoTexto(r)}</span>
            <span className="num">Código {r.codigo}</span>
          </div>
        </div>

        <div className="cx-dr-sec">
          <div className="cx-eyebrow mb-2">Contacto</div>
          <div className="cx-kv"><span>Nombre</span><b>{r.cliente?.nombre}</b></div>
          <div className="cx-kv"><span>Teléfono</span><b className="num">{r.cliente?.telefono}</b></div>
          {r.cliente?.email && <div className="cx-kv"><span>Correo</span><b className="text-truncate" style={{ maxWidth: 230 }}>{r.cliente.email}</b></div>}
          {r.comentarios && <div className="cx-note mt-2">{r.comentarios}</div>}
          <div className="d-flex mt-3" style={{ gap: 8 }}>
            <a className="cx-btn cx-btn-wsp cx-btn-sm" href={whatsappLink(r.cliente?.telefono, textoAviso)} target="_blank" rel="noreferrer">
              <MessageCircle size={14} /> WhatsApp
            </a>
            <a className="cx-btn cx-btn-sec cx-btn-sm" href={telLink(r.cliente?.telefono)}>
              <Phone size={14} /> Llamar
            </a>
          </div>
        </div>

        <div className="cx-dr-sec">
          <div className="d-flex justify-content-between align-items-start">
            <div>
              <div className="cx-eyebrow mb-1">Pago</div>
              <div style={{ fontSize: "1.6rem", fontWeight: 700, letterSpacing: "-.03em" }} className="num">{clp(r.precio)}</div>
            </div>
            <span className={`cx-badge ${CLASE_PAGO[r.pago?.estado || "pendiente"]}`}>{PAGOS_CANCHA[r.pago?.estado || "pendiente"].label}</span>
          </div>
          <div className="cx-meter">
            <div style={{ width: `${r.precio ? Math.min(100, (pagado / r.precio) * 100) : 0}%` }} />
          </div>
          <div className="d-flex justify-content-between mt-1 num" style={{ fontSize: ".8rem", color: "var(--cx-mut)" }}>
            <span>Pagado {clp(pagado)}</span>
            <span>{debe ? `Debe ${clp(debe)}` : "Sin saldo"}</span>
          </div>
          {r.abono?.requerido && r.pago?.estado === "pendiente" && (
            <div className="cx-note warn mt-3">Esperando abono de {clp(r.abono.monto)}. Al registrarlo, la reserva se confirma sola.</div>
          )}
          {activa && (
            <div className="mt-3">
              {r.pago?.estado !== "pagado" && (
                <button type="button" className="cx-btn cx-btn-pri cx-btn-block" disabled={ocupado} onClick={() => registrarPago("pagado")}>
                  <Check size={16} /> Marcar como pagada
                </button>
              )}
              {r.pago?.estado === "pendiente" && (
                <div className="d-flex mt-2" style={{ gap: 8 }}>
                  <input
                    className="cx-input"
                    type="number"
                    min={1}
                    style={{ height: 40 }}
                    placeholder={`Abono (${clp(r.abono?.monto || Math.round(r.precio / 2))})`}
                    value={montoAbono}
                    onChange={(e) => setMontoAbono(e.target.value)}
                  />
                  <button type="button" className="cx-btn cx-btn-sec" disabled={ocupado} onClick={() => registrarPago("abonado")}>
                    Registrar abono
                  </button>
                </div>
              )}
              <div className="d-flex justify-content-between mt-2" style={{ gap: 8 }}>
                {debe > 0 && yaEmpezo ? (
                  <a className="cx-btn cx-btn-ghost cx-btn-sm" href={whatsappLink(r.cliente?.telefono, textoCobro)} target="_blank" rel="noreferrer">
                    Cobrar por WhatsApp
                  </a>
                ) : (
                  <span />
                )}
                {r.pago?.estado !== "pendiente" && (
                  <button type="button" className="cx-btn cx-btn-ghost cx-btn-sm" disabled={ocupado} onClick={() => registrarPago("pendiente")}>
                    Deshacer pago
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {(acciones.length > 0 || ["pendiente", "confirmada"].includes(r.estado)) && (
          <div className="cx-dr-foot">
            {acciones.map((a) => (
              <button key={a.hacia} type="button" className={`cx-btn ${a.hacia === "confirmada" ? "cx-btn-pri" : "cx-btn-sec"}`} disabled={ocupado} onClick={() => cambiarEstado(a.hacia)}>
                {a.label}
              </button>
            ))}
            {["pendiente", "confirmada"].includes(r.estado) && (
              <button type="button" className="cx-btn cx-btn-danger ml-auto" disabled={ocupado} onClick={cancelar}>
                Cancelar reserva
              </button>
            )}
            {ocupado && <Spinner size="sm" className="align-self-center" />}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default DetalleReservaCancha;
