import React, { useCallback, useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { FiCheckCircle, FiClock, FiCreditCard, FiRefreshCw, FiShield, FiXCircle } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import {
  getPlanPorLink,
  postActivarAutomatico,
  postCancelarAutomatico,
  postPagarMes,
  postVerificarAutomatico,
  postVerificarPago,
} from "api/planSaas";
import "./planAgendaFonfach.css";

/**
 * Plan de AgendaFonfach del negocio: pagar 1 mes con tarjeta (Checkout Pro)
 * o activar el pago automático mensual (suscripción de Mercado Pago).
 * Funciona con el token del link de pago, así sirve igual en el panel
 * ("Mi plan") y en la página pública /pagar-plan/:token.
 */
const WHATSAPP = "https://wa.me/56975297584?text=" + encodeURIComponent("Hola, tengo una consulta sobre el pago de mi plan de AgendaFonfach");
const pesos = (n) => `$${Number(n || 0).toLocaleString("es-CL")}`;
const fecha = (v) =>
  v ? new Date(v).toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Santiago" }) : "—";
const mensajeError = (e) => e?.response?.data?.message || "No pudimos completar la operación. Intenta de nuevo.";
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const estadoPlan = (p) => {
  if (!p) return null;
  if (p.estadoSuscripcion === "suspendido" || p.estadoSuscripcion === "cancelado")
    return { tono: "rojo", texto: "Suspendido", detalle: "Paga tu mensualidad y tu cuenta se reactiva al instante." };
  if (p.estadoSuscripcion === "trial")
    return { tono: "azul", texto: "Prueba gratis", detalle: p.finPrueba ? `Tu prueba termina el ${fecha(p.finPrueba)}.` : "Estás en período de prueba." };
  const vencido = p.proximoPago && new Date(p.proximoPago) < new Date();
  if (vencido) return { tono: "naranjo", texto: "Pago pendiente", detalle: `Tu mensualidad venció el ${fecha(p.proximoPago)}.` };
  return { tono: "verde", texto: "Al día", detalle: p.proximoPago ? `Próximo pago: ${fecha(p.proximoPago)}.` : "Tu plan está activo." };
};

const PlanAgendaFonfach = ({ token, planInicial = null }) => {
  const [plan, setPlan] = useState(planInicial);
  const [cargando, setCargando] = useState(!planInicial);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [aviso, setAviso] = useState(null); // { tono, titulo, texto }
  const [email, setEmail] = useState(planInicial?.pagoAutomatico?.email || planInicial?.correoSugerido || "");
  const revisado = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const { data } = await getPlanPorLink(token);
      setPlan(data);
      setEmail((e) => e || data.pagoAutomatico?.email || data.correoSugerido || "");
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, [token]);

  // Al volver desde Mercado Pago (?retorno=pago | automatico | fallo)
  useEffect(() => {
    if (revisado.current) return;
    revisado.current = true;
    const params = new URLSearchParams(window.location.search);
    const retorno = params.get("retorno");
    const limpiar = () => window.history.replaceState(null, "", window.location.pathname);

    if (!retorno) {
      if (!planInicial) cargar();
      return;
    }
    (async () => {
      if (retorno === "fallo") {
        setAviso({ tono: "rojo", titulo: "El pago no se completó", texto: "No se hizo ningún cargo. Puedes intentarlo de nuevo cuando quieras." });
        await cargar();
      } else if (retorno === "automatico") {
        try {
          const { data } = await postVerificarAutomatico(token);
          setPlan(data.plan);
          const activo = data.plan?.pagoAutomatico?.estado === "activo";
          setAviso(
            activo
              ? { tono: "verde", titulo: "Pago automático activado", texto: "Cada mes se cobrará solo y te llegará el comprobante por correo." }
              : { tono: "naranjo", titulo: "Aún no se activa el pago automático", texto: "Si alcanzaste a autorizarlo, puede tardar unos minutos. Si no, inténtalo de nuevo." },
          );
        } catch (e) {
          setAviso({ tono: "rojo", titulo: "No pudimos revisar el pago automático", texto: mensajeError(e) });
          await cargar();
        }
      } else {
        // Pago de 1 mes: Mercado Pago puede tardar unos segundos en acreditarlo
        setAviso({ tono: "azul", titulo: "Confirmando tu pago…", texto: "Esto toma unos segundos." });
        let resultado = "sin_pago";
        for (let intento = 0; intento < 4; intento++) {
          try {
            const { data } = await postVerificarPago(token);
            setPlan(data.plan);
            resultado = data.resultado;
            if (resultado === "pagado") break;
          } catch (e) {
            resultado = "error";
          }
          await esperar(2500);
        }
        if (resultado === "pagado") {
          setAviso({ tono: "verde", titulo: "¡Pago recibido!", texto: "Tu plan quedó renovado. Te enviamos el comprobante por correo." });
        } else if (resultado === "pendiente") {
          setAviso({ tono: "naranjo", titulo: "Tu pago está en proceso", texto: "Apenas Mercado Pago lo confirme, tu plan se renueva solo." });
        } else {
          setAviso({ tono: "rojo", titulo: "No vemos el pago todavía", texto: "Si pagaste, espera unos minutos y recarga la página. Si el problema sigue, escríbenos." });
        }
      }
      setCargando(false);
      limpiar();
    })();
  }, [cargar, planInicial, token]);

  // "Ya pagué": revisa con Mercado Pago el pago del mes y el pago automático
  // (sirve cuando no vuelve solo al sitio, por ejemplo probando en local)
  const revisar = async () => {
    setOcupado("revisar");
    try {
      const { data } = await postVerificarPago(token);
      let nuevo = data.plan;
      if (data.plan?.pagoAutomatico?.estado === "pendiente") {
        try {
          nuevo = (await postVerificarAutomatico(token)).data.plan;
        } catch (_) {}
      }
      setPlan(nuevo);
      if (data.resultado === "pagado") {
        setAviso({ tono: "verde", titulo: "¡Pago recibido!", texto: "Tu plan quedó renovado. Te enviamos el comprobante por correo." });
      } else if (nuevo?.pagoAutomatico?.estado === "activo") {
        setAviso({ tono: "verde", titulo: "Pago automático activo", texto: "Cada mes se cobrará solo y te llegará el comprobante por correo." });
      } else if (data.resultado === "pendiente") {
        setAviso({ tono: "naranjo", titulo: "Tu pago está en proceso", texto: "Apenas Mercado Pago lo confirme, tu plan se renueva solo." });
      } else {
        setAviso({ tono: "naranjo", titulo: "Todavía no vemos un pago", texto: "Si acabas de pagar, espera unos segundos y vuelve a revisar." });
      }
    } catch (e) {
      setAviso({ tono: "rojo", titulo: "No pudimos revisar tu pago", texto: mensajeError(e) });
    } finally {
      setOcupado("");
    }
  };

  const pagarMes = async () => {
    setOcupado("pagar");
    try {
      // Sin correo: Mercado Pago se lo pide a quien paga (si se manda el de
      // otra cuenta, Mercado Pago rechaza el pago)
      const { data } = await postPagarMes(token);
      window.location.href = data.url;
    } catch (e) {
      Swal.fire("No se pudo iniciar el pago", mensajeError(e), "error");
      setOcupado("");
    }
  };

  const activar = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      Swal.fire("Falta tu correo", "Escribe el correo de tu cuenta de Mercado Pago.", "warning");
      return;
    }
    setOcupado("auto");
    try {
      const { data } = await postActivarAutomatico(token, email.trim());
      window.location.href = data.url;
    } catch (e) {
      Swal.fire("No se pudo activar", mensajeError(e), "error");
      setOcupado("");
    }
  };

  const desactivar = async () => {
    const ok = await Swal.fire({
      icon: "question",
      title: "¿Desactivar el pago automático?",
      text: "Ya no se cobrará solo cada mes. Podrás pagar mes a mes o volver a activarlo cuando quieras.",
      showCancelButton: true,
      confirmButtonText: "Sí, desactivar",
      cancelButtonText: "Volver",
    });
    if (!ok.isConfirmed) return;
    setOcupado("cancelar");
    try {
      const { data } = await postCancelarAutomatico(token);
      setPlan(data.plan);
      Swal.fire({ icon: "success", title: "Pago automático desactivado", timer: 1800, showConfirmButton: false });
    } catch (e) {
      Swal.fire("No se pudo desactivar", mensajeError(e), "error");
    } finally {
      setOcupado("");
    }
  };

  if (cargando && !plan) {
    return (
      <div className="pp pp-cargando">
        <div className="spinner-border" role="status" /> Cargando tu plan…
      </div>
    );
  }
  if (error && !plan) {
    return (
      <div className="pp pp-card pp-error">
        <FiXCircle />
        <h3>{error}</h3>
        <a className="pp-btn pp-btn-wsp" href={WHATSAPP} target="_blank" rel="noreferrer">
          <FaWhatsapp /> Escríbenos por WhatsApp
        </a>
      </div>
    );
  }

  const est = estadoPlan(plan);
  const auto = plan.pagoAutomatico?.estado || "inactivo";
  const sinMonto = !plan.cuotaMensual;
  const disponible = plan.mercadoPagoDisponible && !sinMonto;

  return (
    <div className="pp">
      {aviso && (
        <div className={`pp-aviso pp-${aviso.tono}`} role="status">
          {aviso.tono === "verde" ? <FiCheckCircle /> : aviso.tono === "rojo" ? <FiXCircle /> : <FiClock />}
          <div>
            <b>{aviso.titulo}</b>
            <span>{aviso.texto}</span>
          </div>
        </div>
      )}

      <div className="pp-card pp-resumen">
        <div className="pp-resumen-top">
          <div>
            <span className="pp-eyebrow">Tu plan AgendaFonfach</span>
            <h2>{plan.negocio?.nombre}</h2>
          </div>
          {est && <span className={`pp-pill pp-${est.tono}`}>{est.texto}</span>}
        </div>
        <div className="pp-monto">
          {sinMonto ? (
            <span className="pp-monto-txt">Monto por definir</span>
          ) : (
            <>
              <b>{pesos(plan.cuotaMensual)}</b>
              <span>/ mes</span>
            </>
          )}
        </div>
        {est && <p className="pp-detalle">{est.detalle}</p>}
      </div>

      {!disponible ? (
        <div className="pp-card pp-info">
          <h3>{sinMonto ? "Tu plan aún no tiene un monto asignado" : "El pago con tarjeta estará disponible muy pronto"}</h3>
          <p>Escríbenos por WhatsApp y te ayudamos con tu pago.</p>
          <a className="pp-btn pp-btn-wsp" href={WHATSAPP} target="_blank" rel="noreferrer">
            <FaWhatsapp /> Escríbenos por WhatsApp
          </a>
        </div>
      ) : (
        <div className="pp-opciones">
          <div className="pp-card pp-opcion">
            <span className="pp-opcion-ico">
              <FiCreditCard />
            </span>
            <h3>Pagar este mes</h3>
            <p>Paga 1 mes con tarjeta de crédito, débito o tu saldo de Mercado Pago. Tu plan se renueva al instante.</p>
            <button type="button" className="pp-btn pp-btn-pri" onClick={pagarMes} disabled={!!ocupado}>
              {ocupado === "pagar" ? "Abriendo Mercado Pago…" : `Pagar ${pesos(plan.cuotaMensual)}`}
            </button>
          </div>

          <div className={`pp-card pp-opcion ${auto === "activo" ? "pp-opcion-activa" : ""}`}>
            <span className="pp-opcion-ico pp-ico-azul">
              <FiRefreshCw />
            </span>
            <h3>Pago automático mensual</h3>
            {auto === "activo" ? (
              <>
                <p className="pp-ok">
                  <FiCheckCircle /> Activo. Se cobra solo cada mes a tu cuenta de Mercado Pago
                  {plan.pagoAutomatico?.email ? ` (${plan.pagoAutomatico.email})` : ""}.
                </p>
                <button type="button" className="pp-btn pp-btn-sec" onClick={desactivar} disabled={!!ocupado}>
                  {ocupado === "cancelar" ? "Desactivando…" : "Desactivar pago automático"}
                </button>
              </>
            ) : (
              <>
                <p>
                  {auto === "pendiente"
                    ? "Empezaste a activarlo pero falta autorizarlo en Mercado Pago."
                    : "Olvídate de pagar cada mes: se cobra solo a tu tarjeta y te llega el comprobante por correo."}
                </p>
                {plan.proximoPago && new Date(plan.proximoPago) > new Date() && (
                  <p className="pp-nota">
                    Como ya pagaste este mes, el primer cobro automático será el {fecha(plan.proximoPago)}. Mercado Pago lo mostrará
                    como "prueba gratis" hasta ese día: no se te cobra dos veces.
                  </p>
                )}
                <label className="pp-campo">
                  <span>Correo de tu cuenta de Mercado Pago</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.cl" autoComplete="email" />
                </label>
                <button type="button" className="pp-btn pp-btn-azul" onClick={activar} disabled={!!ocupado}>
                  {ocupado === "auto" ? "Abriendo Mercado Pago…" : auto === "pendiente" ? "Completar activación" : "Activar pago automático"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {disponible && (
        <button type="button" className="pp-revisar" onClick={revisar} disabled={!!ocupado}>
          {ocupado === "revisar" ? "Revisando…" : "¿Ya pagaste? Revisar mi pago"}
        </button>
      )}

      {plan.pagosRecientes?.length > 0 && (
        <div className="pp-card pp-historial">
          <h3>Últimos pagos</h3>
          <ul>
            {plan.pagosRecientes.map((p, i) => (
              <li key={i}>
                <span>{fecha(p.fecha)}</span>
                <b>{pesos(p.monto)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="pp-seguro">
        <FiShield /> Pago seguro con Mercado Pago. AgendaFonfach nunca ve ni guarda los datos de tu tarjeta.
      </p>
    </div>
  );
};

export default PlanAgendaFonfach;
