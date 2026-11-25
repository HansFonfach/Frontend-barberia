import React, { useState } from "react";
import { Spinner } from "reactstrap";
import InputTelefono from "components/InputTelefono";
import { BellRing, Check, X } from "lucide-react";
import { postListaEsperaCancha } from "api/canchas";
import { fechaLarga, emailValido, mensajeError } from "utils/canchas";

const TIPOS = [
  { valor: "cualquiera", texto: "Cualquiera" },
  { valor: "completa", texto: "Solo completa" },
  { valor: "media", texto: "Solo media" },
];

/**
 * "Avísame si se libera": anota a la persona en la lista de espera de una
 * hora reservada. Si alguien cancela le llega un correo (y WhatsApp) con el
 * link para reservarla. Comparte los datos del formulario de reserva.
 */
const AvisoLiberacion = ({ slug, fecha, hora, tipoInicial = "cualquiera", permiteMedia, datos, setDatos, onCerrar, onDisponible }) => {
  const [tipo, setTipo] = useState(permiteMedia ? tipoInicial : "completa");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(null);

  const campo = (k) => ({ value: datos[k], onChange: (e) => setDatos((d) => ({ ...d, [k]: e.target.value })) });
  const valido = datos.nombre.trim().length >= 2 && datos.telefono.replace(/\D/g, "").length >= 8 && emailValido(datos.email);

  const anotar = async () => {
    setEnviando(true);
    setError("");
    try {
      const { data } = await postListaEsperaCancha(slug, { fecha, hora, tipo, nombre: datos.nombre, telefono: datos.telefono, email: datos.email, sitio: datos.sitio });
      setListo(data);
    } catch (e) {
      if (e?.response?.data?.disponible) onDisponible?.();
      setError(mensajeError(e, "No pudimos anotarte, intenta de nuevo"));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="cx-card" style={{ padding: 18, position: "relative", borderColor: "#0b1220", boxShadow: "0 12px 32px -16px rgba(11,18,32,.35)" }}>
      <button type="button" onClick={onCerrar} aria-label="Cerrar" className="cx-btn cx-btn-ghost cx-icon-btn" style={{ position: "absolute", top: 10, right: 10 }}>
        <X size={16} />
      </button>
      <div className="d-flex align-items-center" style={{ gap: 12 }}>
        <span style={{ width: 38, height: 38, borderRadius: 12, background: "#0b1220", color: "#fff", display: "grid", placeItems: "center", flex: "none" }}>
          {listo ? <Check size={18} /> : <BellRing size={18} />}
        </span>
        <div style={{ paddingRight: 36 }}>
          <div style={{ fontWeight: 700 }}>{listo ? "Te avisaremos" : "Avísame si se libera"}</div>
          <div style={{ fontSize: ".82rem", color: "var(--cx-mut)" }}>
            {fechaLarga(fecha)} · {hora} hrs
          </div>
        </div>
      </div>

      {listo ? (
        <p style={{ margin: "14px 0 0", fontSize: ".9rem", color: "var(--cx-ink-2)" }}>
          Quedaste en la lista{listo.posicion > 1 ? ` junto a ${listo.posicion - 1} persona${listo.posicion > 2 ? "s" : ""} más` : ""}. Si alguien cancela te llega un correo y un
          WhatsApp con el link para reservar. Se la queda el primero que reserve.
        </p>
      ) : (
        <div className="mt-3">
          {permiteMedia && (
            <div className="mb-3">
              <div className="cx-label">¿Qué te sirve?</div>
              <div className="cx-seg">
                {TIPOS.map((t) => (
                  <button key={t.valor} type="button" className={tipo === t.valor ? "on" : ""} onClick={() => setTipo(t.valor)}>
                    {t.texto}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="cx-grid-2">
            <label className="cx-field">
              <span className="cx-label">Nombre</span>
              <input className="cx-input" maxLength={80} autoComplete="name" {...campo("nombre")} />
            </label>
            <label className="cx-field">
              <span className="cx-label">WhatsApp</span>
              <InputTelefono variante="cx" name="telefono" {...campo("telefono")} />
            </label>
          </div>
          <label className="cx-field">
            <span className="cx-label">Correo</span>
            <input className="cx-input" type="email" maxLength={120} autoComplete="email" {...campo("email")} />
          </label>
          {error && <div className="cx-note warn mb-3">{error}</div>}
          <button type="button" className="cx-btn cx-btn-block" disabled={!valido || enviando} onClick={anotar} style={{ background: "#0b1220", color: "#fff", height: 44 }}>
            {enviando ? <Spinner size="sm" /> : (
              <>
                <BellRing size={16} /> Avísame si se libera
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default AvisoLiberacion;
