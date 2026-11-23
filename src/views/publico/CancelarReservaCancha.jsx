import React, { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Spinner } from "reactstrap";
import { CalendarX2, Check, MessageCircle } from "lucide-react";
import MiniCancha from "components/canchas/MiniCancha";
import "components/canchas/canchas.css";
import { getCancelacionCancha, postCancelarCancha } from "api/canchas";
import { capitalizar, fechaLarga, horaFin, tipoTexto, mensajeError, whatsappLink } from "utils/canchas";

/** Link "cancelar" del correo de la reserva de cancha. */
const CancelarReservaCancha = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [cancelada, setCancelada] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("El link no es válido.");
      return;
    }
    getCancelacionCancha(token)
      .then(({ data }) => setInfo(data))
      .catch((e) => setError(mensajeError(e, "El link no es válido o la reserva ya no existe")));
  }, [token]);

  const cancelar = async () => {
    setEnviando(true);
    try {
      await postCancelarCancha(token, motivo);
      setCancelada(true);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setEnviando(false);
    }
  };

  const r = info?.reserva;
  return (
    <div className="cx cx-pub d-flex align-items-center justify-content-center" style={{ padding: "40px 16px" }}>
      <div style={{ width: "100%", maxWidth: 460 }}>
        {info && (
          <div className="text-center mb-3" style={{ fontWeight: 700 }}>
            {info.empresa.nombre}
          </div>
        )}
        <div className="cx-card">
          <div className="cx-card-pad text-center">
            {!info && !error && <Spinner size="sm" />}
            {(info || error) && (
              <div className="cx-success-ico" style={cancelada || !error ? undefined : { background: "var(--cx-bad-50)", color: "var(--cx-bad)" }}>
                {cancelada ? <Check size={30} /> : <CalendarX2 size={30} />}
              </div>
            )}
            {error && !cancelada && (
              <>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 700 }}>No se pudo cancelar</h2>
                <p style={{ color: "var(--cx-mut)", margin: "8px 0 0" }}>{error}</p>
              </>
            )}
            {info && (
              <>
                <h2 style={{ fontSize: "1.35rem", fontWeight: 700 }}>
                  {cancelada ? "Reserva cancelada" : r.estado === "cancelada" ? "Esta reserva ya estaba cancelada" : "¿Cancelar tu reserva?"}
                </h2>
                <p style={{ color: "var(--cx-mut)", margin: "6px 0 18px", fontSize: ".92rem" }}>
                  {cancelada ? "Liberamos la cancha y te enviamos la confirmación por correo." : `A nombre de ${r.nombre} · código ${r.codigo}`}
                </p>
                <div className="text-left" style={{ background: "#fafbfc", border: "1px solid var(--cx-line-2)", borderRadius: 14, padding: 14 }}>
                  <MiniCancha ancho={400} a={r.lados?.includes("A") ? "elegida" : "libre"} b={r.lados?.includes("B") ? "elegida" : "libre"} />
                  <div className="mt-3">
                    <div className="cx-kv"><span>Día</span><b>{capitalizar(fechaLarga(r.fecha))}</b></div>
                    <div className="cx-kv"><span>Hora</span><b className="num">{r.hora}–{horaFin(r.hora)}</b></div>
                    <div className="cx-kv"><span>Arriendo</span><b>{tipoTexto(r)}</b></div>
                  </div>
                </div>
                {!cancelada && info.puedeCancelar && (
                  <div className="mt-3 text-left">
                    <textarea className="cx-input" rows={2} maxLength={200} placeholder="¿Por qué cancelas? (opcional)" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
                    <button type="button" className="cx-btn cx-btn-lg cx-btn-block mt-3" style={{ background: "var(--cx-bad)", color: "#fff" }} disabled={enviando} onClick={cancelar}>
                      {enviando ? <Spinner size="sm" /> : "Sí, cancelar la reserva"}
                    </button>
                  </div>
                )}
                {!cancelada && !info.puedeCancelar && r.estado !== "cancelada" && (
                  <div className="mt-3">
                    <div className="cx-note warn text-left mb-3">{info.mensaje}</div>
                    {info.empresa.telefono && (
                      <a className="cx-btn cx-btn-wsp cx-btn-block" href={whatsappLink(info.empresa.telefono, `Hola! Necesito cancelar mi reserva ${r.codigo} del ${fechaLarga(r.fecha)} a las ${r.hora}.`)} target="_blank" rel="noreferrer">
                        <MessageCircle size={16} /> Escribir por WhatsApp
                      </a>
                    )}
                  </div>
                )}
                <Link to={`/${slug}/reservar-cancha`} className="cx-btn cx-btn-ghost mt-3">
                  Reservar otra hora
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CancelarReservaCancha;
