import React from "react";
import { useAuth } from "context/AuthContext";
import ResumenCancha from "./ResumenCancha";
import AgendaCancha from "./AgendaCancha";

/** Inicio del panel de un recinto: el dueño ve el resumen del mes; el encargado, la agenda. */
const InicioCancha = () => {
  const { user } = useAuth();
  return user?.esAdmin ? <ResumenCancha /> : <AgendaCancha />;
};

export default InicioCancha;
