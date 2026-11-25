import React, { useEffect, useState } from "react";
import { Modal, Spinner } from "reactstrap";
import Swal from "sweetalert2";
import { X } from "lucide-react";
import MiniCancha from "components/canchas/MiniCancha";
import InputTelefono from "components/InputTelefono";
import "components/canchas/canchas.css";
import { postReservaCancha } from "api/canchas";
import { capitalizar, clp, fechaLarga, horaFin, mensajeError } from "utils/canchas";

/**
 * Agendar desde el panel (llamada, WhatsApp, presencial). Permite la
 * "reserva fija": la misma hora cada semana durante N semanas.
 * `hueco` = { fecha, hora, libres: ["A","B"], lado } de la agenda.
 */
const FormReservaCancha = ({ abierto, hueco, precios, permiteMedia = true, onCerrar, onCreada }) => {
  const [f, setF] = useState({});
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!abierto || !hueco) return;
    const soloMedia = hueco.libres.length < 2;
    setF({
      tipo: soloMedia ? "media" : "completa",
      lado: hueco.lado && hueco.libres.includes(hueco.lado) ? hueco.lado : hueco.libres[0],
      nombre: "",
      telefono: "",
      email: "",
      equipo: "",
      comentarios: "",
      precio: soloMedia ? precios?.media : precios?.completa,
      pagado: false,
      semanas: 1,
      notificarCliente: true,
    });
  }, [abierto, hueco, precios]);

  if (!hueco) return null;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const completaPosible = hueco.libres.length === 2;
  const elegirTipo = (tipo, lado) =>
    setF((x) => ({ ...x, tipo, lado: lado || x.lado || hueco.libres[0], precio: tipo === "completa" ? precios?.completa : precios?.media }));

  const guardar = async () => {
    setEnviando(true);
    try {
      const { data } = await postReservaCancha({
        fecha: hueco.fecha,
        hora: hueco.hora,
        tipo: f.tipo,
        lado: f.tipo === "media" ? f.lado : null,
        nombre: f.nombre,
        telefono: f.telefono,
        email: f.email,
        equipo: f.equipo,
        comentarios: f.comentarios,
        precio: Number(f.precio),
        pagado: f.pagado,
        semanas: Number(f.semanas) || 1,
        notificarCliente: f.notificarCliente,
      });
      if (data.omitidas?.length) {
        await Swal.fire({
          icon: "info",
          title: `Reserva fija: ${data.creadas.length} de ${data.creadas.length + data.omitidas.length} semanas`,
          html: `No se pudieron agendar:<br/>${data.omitidas.map((o) => `${fechaLarga(o.fecha)}: ${o.motivo}`).join("<br/>")}`,
        });
      }
      onCreada?.(data);
    } catch (e) {
      Swal.fire({ icon: "error", title: "No se pudo agendar", text: mensajeError(e) });
    } finally {
      setEnviando(false);
    }
  };

  const valido = f.nombre?.trim().length >= 2 && String(f.telefono || "").replace(/\D/g, "").length >= 8;
  const estadoLado = (l) => (!hueco.libres.includes(l) ? "ocupada" : f.tipo === "completa" || f.lado === l ? "elegida" : "libre");

  return (
    <Modal isOpen={abierto} toggle={onCerrar} centered size="lg" modalClassName="cx cx-modal">
      <div className="cx-card-head" style={{ padding: "20px 24px" }}>
        <div>
          <div className="cx-eyebrow">Nueva reserva</div>
          <div style={{ fontSize: "1.15rem", fontWeight: 700, marginTop: 4 }}>
            {capitalizar(fechaLarga(hueco.fecha))} · <span className="num">{hueco.hora}–{horaFin(hueco.hora)}</span>
          </div>
        </div>
        <button type="button" className="cx-btn cx-btn-ghost cx-icon-btn" onClick={onCerrar} aria-label="Cerrar">
          <X size={18} />
        </button>
      </div>
      <div className="row no-gutters">
        <div className="col-md-5" style={{ padding: 24, background: "#fafbfc", borderRight: "1px solid var(--cx-line-2)" }}>
          <MiniCancha ancho={300} a={estadoLado("A")} b={estadoLado("B")} onLado={permiteMedia ? (l) => elegirTipo("media", l) : undefined} />
          <div className="cx-seg mt-3 w-100">
            <button type="button" className={`flex-fill ${f.tipo === "completa" ? "on" : ""}`} disabled={!completaPosible} onClick={() => elegirTipo("completa")}>
              Completa
            </button>
            {permiteMedia && (
              <button type="button" className={`flex-fill ${f.tipo === "media" ? "on" : ""}`} onClick={() => elegirTipo("media")}>
                Media {f.tipo === "media" ? f.lado : ""}
              </button>
            )}
          </div>
          <label className="cx-field mt-3">
            <span className="cx-label">Precio</span>
            <input className="cx-input num" type="number" min={0} value={f.precio ?? ""} onChange={set("precio")} />
            <small style={{ color: "var(--cx-mut)", fontSize: ".75rem" }}>Precio normal: {clp(f.tipo === "completa" ? precios?.completa : precios?.media)}</small>
          </label>
          <label className="cx-field">
            <span className="cx-label">Repetir</span>
            <select className="cx-input" value={f.semanas} onChange={set("semanas")}>
              <option value={1}>Solo esta vez</option>
              {[4, 8, 12, 16].map((n) => (
                <option key={n} value={n}>
                  Reserva fija: {n} semanas
                </option>
              ))}
            </select>
          </label>
          <label className="cx-check">
            <input type="checkbox" checked={!!f.pagado} onChange={set("pagado")} /> Ya está pagada
          </label>
        </div>
        <div className="col-md-7" style={{ padding: 24 }}>
          <div className="cx-grid-2">
            <label className="cx-field">
              <span className="cx-label">Nombre</span>
              <input className="cx-input" value={f.nombre || ""} maxLength={80} onChange={set("nombre")} autoFocus />
            </label>
            <label className="cx-field">
              <span className="cx-label">Teléfono</span>
              <InputTelefono variante="cx" name="telefono" value={f.telefono || ""} onChange={set("telefono")} />
            </label>
            <label className="cx-field">
              <span className="cx-label">
                Equipo <small>(opcional)</small>
              </span>
              <input className="cx-input" value={f.equipo || ""} maxLength={60} onChange={set("equipo")} />
            </label>
            <label className="cx-field">
              <span className="cx-label">
                Correo <small>(opcional)</small>
              </span>
              <input className="cx-input" type="email" value={f.email || ""} maxLength={120} onChange={set("email")} />
            </label>
          </div>
          <label className="cx-field">
            <span className="cx-label">
              Comentarios <small>(opcional)</small>
            </span>
            <textarea className="cx-input" rows={3} maxLength={300} value={f.comentarios || ""} onChange={set("comentarios")} />
          </label>
          {f.email && (
            <label className="cx-check">
              <input type="checkbox" checked={!!f.notificarCliente} onChange={set("notificarCliente")} /> Enviarle la confirmación por correo
            </label>
          )}
        </div>
      </div>
      <div className="d-flex justify-content-end" style={{ gap: 8, padding: "16px 24px", borderTop: "1px solid var(--cx-line-2)" }}>
        <button type="button" className="cx-btn cx-btn-sec" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="button" className="cx-btn cx-btn-pri" disabled={!valido || enviando} onClick={guardar}>
          {enviando ? <Spinner size="sm" /> : Number(f.semanas) > 1 ? `Agendar ${f.semanas} semanas` : `Agendar · ${clp(f.precio)}`}
        </button>
      </div>
    </Modal>
  );
};

export default FormReservaCancha;
