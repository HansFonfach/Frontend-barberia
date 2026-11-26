import React, { useEffect, useState } from "react";
import { Col, Container, Row } from "reactstrap";
import UserHeader from "components/Headers/UserHeader";
import PlanAgendaFonfach from "components/planSaas/PlanAgendaFonfach";
import { getMiPlan } from "api/planSaas";

/** Panel → Empresa → Mi plan: estado del plan y pago con tarjeta. */
const MiPlan = () => {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getMiPlan()
      .then(({ data }) => setDatos(data))
      .catch((e) => setError(e?.response?.data?.message || "No se pudo cargar tu plan"));
  }, []);

  const conRetorno = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("retorno");

  return (
    <>
      <UserHeader />
      <Container className="mt--7" fluid>
        <Row className="justify-content-center">
          <Col xl="10" style={{ padding: "1.5rem 0" }}>
            {error && <div className="alert alert-danger">{error}</div>}
            {!datos && !error && (
              <div className="text-center text-white py-5">
                <div className="spinner-border" role="status" />
              </div>
            )}
            {datos && <PlanAgendaFonfach token={datos.token} planInicial={conRetorno ? null : datos} />}
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default MiPlan;
