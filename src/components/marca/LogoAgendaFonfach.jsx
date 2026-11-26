import React from "react";
import logoAgendaFonfach from "assets/img/marca/agendafonfach-logo.png";

/**
 * Logo oficial de AgendaFonfach: "AgendaFonfach" + "Simplifica tus Reservas"
 * (sin el calendario). Se importa desde src/assets para que vaya dentro del build y
 * se vea siempre, sin depender de archivos sueltos en public/.
 *
 * <LogoAgendaFonfach alto={54} />
 */
const PROPORCION = 628 / 160;

const LogoAgendaFonfach = ({ alto = 54, className = "" }) => (
  <img
    src={logoAgendaFonfach}
    width={Math.round(alto * PROPORCION)}
    height={alto}
    alt="AgendaFonfach — Simplifica tus Reservas"
    className={`af-logo-img ${className}`}
    style={{ mixBlendMode: "multiply" }}
    decoding="async"
  />
);

export default LogoAgendaFonfach;
