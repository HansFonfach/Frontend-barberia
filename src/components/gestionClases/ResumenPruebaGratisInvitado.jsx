import React, { useEffect, useState } from "react";
import InputTelefono from "components/InputTelefono";
import { FiCalendar, FiCheckCircle, FiClock, FiSearch, FiUser } from "react-icons/fi";
import { useRutValidator } from "hooks/useRutValidador";
import { getUsuarioByRutPublico } from "api/usuarios";

const formatFechaLarga = (fechaISO) =>
  new Date(fechaISO).toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Santiago",
  });

const mayuscula = (t = "") => t.charAt(0).toUpperCase() + t.slice(1);

const formatHora = (fechaISO) =>
  new Date(fechaISO).toLocaleTimeString("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Santiago",
  });

/**
 * Paso final de "Agenda tu clase" (invitado, sin cuenta): resumen de la
 * clase elegida + datos personales, con el buscador por RUT (autofill
 * seguro: solo nombre/apellido; la membresía la decide el back al
 * confirmar). Estilos en clasePruebaInvitado.css (prefijo cp-).
 */
const ResumenPruebaGratisInvitado = ({ slug, claseSeleccionada, sesionSeleccionada, onConfirmar, confirmando, habilitado }) => {
  const { rut, handleRutChange, error: rutError } = useRutValidator();
  const [datos, setDatos] = useState({ nombre: "", apellido: "", telefono: "", email: "" });
  const [buscando, setBuscando] = useState(false);
  const [encontrado, setEncontrado] = useState(false);

  useEffect(() => {
    setEncontrado(false);
    if (rutError || rut.length < 8) return;

    let activo = true;
    const buscar = async () => {
      setBuscando(true);
      try {
        const usuario = await getUsuarioByRutPublico(slug, rut);
        if (!activo || !usuario) return;
        setDatos((prev) => ({
          ...prev,
          nombre: usuario.nombre || prev.nombre,
          apellido: usuario.apellido || prev.apellido,
        }));
        setEncontrado(true);
      } catch (_) {
        // RUT no encontrado: la persona completa sus datos a mano
      } finally {
        if (activo) setBuscando(false);
      }
    };
    buscar();
    return () => {
      activo = false;
    };
  }, [rut, rutError, slug]);

  const datosCompletos =
    datos.nombre.trim() && datos.apellido.trim() && rut && !rutError && datos.telefono.trim().length >= 8 && datos.email.trim();

  const instructor = claseSeleccionada?.instructor
    ? `${claseSeleccionada.instructor.nombre} ${claseSeleccionada.instructor.apellido || ""}`.trim()
    : "";

  return (
    <div className="cp-card cp-resumen">
      <div className="cp-resumen-cab">
        <span className="cp-eyebrow cp-eyebrow-osc">Tu clase</span>
        {sesionSeleccionada && claseSeleccionada ? (
          <>
            <h3>{claseSeleccionada.nombre}</h3>
            <ul className="cp-resumen-datos">
              <li>
                <FiCalendar /> <span>{mayuscula(formatFechaLarga(sesionSeleccionada.fecha))}</span>
              </li>
              <li>
                <FiClock /> {formatHora(sesionSeleccionada.fecha)}
                {claseSeleccionada.duracion ? ` · ${claseSeleccionada.duracion} min` : ""}
              </li>
              {instructor && (
                <li>
                  <FiUser /> {instructor}
                </li>
              )}
            </ul>
          </>
        ) : (
          <p className="cp-resumen-vacio">Elige día, horario y clase para continuar.</p>
        )}
      </div>

      {sesionSeleccionada && (
        <div className="cp-form">
          <h4>
            <b>4</b> Tus datos
          </h4>
          <label className="cp-campo">
            <span>RUT</span>
            <input
              className={rutError ? "cp-invalido" : ""}
              placeholder="Sin puntos ni guión"
              value={rut}
              maxLength={12}
              onChange={handleRutChange}
              autoComplete="off"
            />
          </label>
          {rutError && <small className="cp-error-txt">{rutError}</small>}
          {buscando && (
            <small className="cp-info-txt">
              <FiSearch /> Buscando tus datos…
            </small>
          )}
          {encontrado && !buscando && (
            <small className="cp-ok-txt">
              <FiCheckCircle /> Te encontramos, completamos tu nombre
            </small>
          )}

          <div className="cp-dos">
            <label className="cp-campo">
              <span>Nombre</span>
              <input value={datos.nombre} autoComplete="off" onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} />
            </label>
            <label className="cp-campo">
              <span>Apellido</span>
              <input value={datos.apellido} autoComplete="off" onChange={(e) => setDatos({ ...datos, apellido: e.target.value })} />
            </label>
          </div>

          <div className="cp-campo">
            <span>Celular</span>
            <InputTelefono value={datos.telefono} onChange={(e) => setDatos({ ...datos, telefono: e.target.value })} />
          </div>

          <label className="cp-campo">
            <span>Correo</span>
            <input
              type="email"
              placeholder="tu@correo.cl"
              value={datos.email}
              autoComplete="off"
              onChange={(e) => setDatos({ ...datos, email: e.target.value })}
            />
          </label>
        </div>
      )}

      <button
        type="button"
        className="cp-btn cp-btn-bloque"
        onClick={() => onConfirmar({ ...datos, rut })}
        disabled={!habilitado || !datosCompletos || confirmando}
      >
        {confirmando ? (
          <>
            <span className="spinner-border spinner-border-sm" role="status" /> Agendando…
          </>
        ) : (
          "Reservar mi clase"
        )}
      </button>
      <small className="cp-nota">
        Si tienes membresía activa, se descuenta de tu plan. Si no, es tu clase de prueba gratis y solo se puede usar una vez.
      </small>
    </div>
  );
};

export default ResumenPruebaGratisInvitado;
