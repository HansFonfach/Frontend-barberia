import React, { useEffect } from "react";
import { useParams } from "react-router-dom";
import LogoAgendaFonfach from "components/marca/LogoAgendaFonfach";
import PlanAgendaFonfach from "components/planSaas/PlanAgendaFonfach";

/**
 * Página pública /pagar-plan/:token — el negocio paga su mensualidad de
 * AgendaFonfach sin iniciar sesión (sirve aunque esté suspendido). El link
 * llega en los correos de cobro o se lo manda Hans por WhatsApp.
 */
const PagarPlan = () => {
  const { token } = useParams();

  useEffect(() => {
    document.title = "Pagar mi plan | AgendaFonfach";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: "#f5f7fc", padding: "28px 16px 48px" }}>
      <div style={{ maxWidth: 820, margin: "0 auto 24px", display: "flex", justifyContent: "center" }}>
        <LogoAgendaFonfach alto={44} />
      </div>
      <PlanAgendaFonfach token={token} />
    </div>
  );
};

export default PagarPlan;
