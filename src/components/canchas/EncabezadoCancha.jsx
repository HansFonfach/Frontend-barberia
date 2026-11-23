import React from "react";
import { Container } from "reactstrap";
import { useEmpresa } from "context/EmpresaContext";
import "components/canchas/canchas.css";

/** Fondo de la página de cancelación (mismo tono que el encabezado del panel). */
export const FONDO_CANCHA = "radial-gradient(900px 400px at 80% -10%, rgba(22,163,74,.35), transparent 70%), linear-gradient(180deg, #0a1410 0%, #0c1b15 100%)";

/**
 * Encabezado de las pantallas del panel de la cancha: oscuro (la barra
 * superior del panel es de letras blancas), con una grilla suave de fondo.
 * Deja el espacio que usa .cx-body para montar el contenido encima.
 */
const EncabezadoCancha = ({ titulo, subtitulo, children }) => {
  const { empresa } = useEmpresa() || {};
  return (
    <div className="cx">
      <div className="cx-head">
        <Container fluid>
          <div className="cx-head-in">
            <div style={{ minWidth: 0 }}>
              <div className="cx-head-kicker">
                <span className="dot" />
                {empresa?.nombre || "Cancha"}
              </div>
              <h1>{titulo}</h1>
              {subtitulo && <p>{subtitulo}</p>}
            </div>
            {children && (
              <div className="d-flex flex-wrap" style={{ gap: 8 }}>
                {children}
              </div>
            )}
          </div>
        </Container>
      </div>
    </div>
  );
};

export default EncabezadoCancha;
