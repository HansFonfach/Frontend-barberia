import React from "react";
import { Card, CardBody, Button, Badge } from "reactstrap";

const ReservaCardMobile = ({
  reservas,
  empresa,
  onVer,
  isLoading,
  mostrarProfesional,
}) => {
  const getEstado = (reserva) => {
    if (reserva.estado === "cancelada") return "Cancelada";

    if (reserva.estado === "no_asistio") return "No asistió";

    if (reserva.estado === "completada") return "Completada";

    if (reserva.estado === "reagendada") return "Reagendada";

    if (
      reserva.confirmacionAsistencia?.respondida &&
      reserva.confirmacionAsistencia?.respuesta === "confirma"
    ) {
      return "Confirmada por Cliente";
    }

    const fechaReserva = new Date(reserva.fecha);

    const ahora = new Date();

    if (reserva.estado === "confirmada") return "Confirmada";

    if (fechaReserva < ahora) return "Terminada";

    return "Pendiente";
  };

  const getColorEstado = (reserva) => {
    const estado = getEstado(reserva);

    switch (estado) {
      case "No asistió":
        return "danger";

      case "Cancelada":
        return "dark";

      case "Reagendada":
        return "warning";

      case "Confirmada por Cliente":
        return "success";

      case "Confirmada":
        return "primary";

      case "Terminada":
        return "secondary";

      case "Completada":
        return "success";

      default:
        return "info";
    }
  };

  // Hora de término = hora de inicio + duración del servicio (o 30 min si
  // por algún motivo no viene la duración).
  const horaFinReserva = (reserva) => {
    const duracion =
      Number(reserva.duracion) ||
      Number(reserva.servicioSnapshot?.duracion) ||
      Number(reserva.servicio?.duracion) ||
      30;
    const fin = new Date(new Date(reserva.fecha).getTime() + duracion * 60000);
    return fin.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const iconoCliente = (reserva) => {
    const tieneNota = reserva.cliente?.notasProfesional?.trim();
    const nota = tieneNota ? " 📝" : "";

    if (reserva.suscripcion) return "⭐" + nota;
    if (empresa?.slug === "lumicabeauty") return "🎀" + nota;
    return nota;
  };

  const reservasFiltradas = reservas.filter(
    (reserva) => getEstado(reserva) !== "Reagendada",
  );

  if (isLoading) {
    return (
      <div className="text-center py-5">
        <span className="text-muted">Cargando reservas...</span>
      </div>
    );
  }

  const infoAbono = (reserva) => {
    // Con giftcard, el servicio vale lo que quedó por pagar (puede ser $0)
    const totalServicio = reserva.giftcard?.giftcardId
      ? Number(reserva.servicioSnapshot?.precio ?? 0)
      : reserva.servicioSnapshot?.precio || reserva.servicio?.precio || 0;
    const totalExtras = reserva.totalExtras || 0;
    const totalProductos = reserva.totalProductos || 0;
    const totalGeneral = totalServicio + totalExtras + totalProductos;

    const abonado =
      reserva.abono?.estado === "pagado" ? reserva.abono.monto || 0 : 0;

    const pendiente = totalGeneral - abonado;

    if (reserva.giftcard?.giftcardId && pendiente <= 0) {
      return { texto: "Pagado con giftcard", color: "text-success", icono: "🎁" };
    }
    if (abonado === 0) {
      return { texto: "Sin abono", color: "text-muted", icono: "⏳" };
    }
    if (pendiente <= 0) {
      return { texto: "Pagado completo", color: "text-success", icono: "✅" };
    }
    return {
      texto: `Pendiente: $${pendiente.toLocaleString("es-CL")}`,
      color: "text-warning",
      icono: "💰",
    };
  };

  return (
    <div className="reservas-mobile">
      {reservasFiltradas.map((reserva) => (
        <Card key={reserva._id} className="mb-3 shadow-sm">
          <CardBody className="p-3">
            {/* HEADER */}
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div className="d-flex align-items-center">
                <span
                  className="mr-2"
                  style={{
                    fontSize: "1.2rem",
                  }}
                >
                  {iconoCliente(reserva)}
                </span>

                <strong className="text-dark">
                  {reserva.cliente?.nombre} {reserva.cliente?.apellido}
                </strong>
              </div>

              <Badge color={getColorEstado(reserva)} pill>
                {getEstado(reserva)}
              </Badge>
            </div>

            {/* INFO */}
            {/* INFO */}
            <div className="pl-4 mb-3">
              {/* 👇 NUEVO: solo aparece en la vista "Todo el equipo" (admin) */}
              {mostrarProfesional && (
                <div className="d-flex justify-content-between mb-1">
                  <small className="text-muted">Profesional</small>
                  <small className="font-weight-bold">
                    {reserva.barbero?.nombre} {reserva.barbero?.apellido || ""}
                  </small>
                </div>
              )}

              <div className="d-flex justify-content-between mb-1">
                <small className="text-muted">Servicio</small>
                <small className="font-weight-bold">
                  {reserva.servicio?.nombre}
                </small>
              </div>

              {/* Módulo "sucursales": dónde es la atención */}
              {reserva.sucursalSnapshot?.nombre && (
                <div className="d-flex justify-content-between mb-1">
                  <small className="text-muted">Sucursal</small>
                  <small className="font-weight-bold">{reserva.sucursalSnapshot.nombre}</small>
                </div>
              )}

              <div className="d-flex justify-content-between mb-1">
                <small className="text-muted">Hora</small>
                <small className="font-weight-bold">
                  {new Date(reserva.fecha).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {" – "}
                  {horaFinReserva(reserva)}
                </small>
              </div>

              {reserva.giftcard?.giftcardId && (
                <div className="d-flex justify-content-between mb-1">
                  <small className="text-muted">Giftcard</small>
                  <small className="font-weight-bold" style={{ color: "#db2777" }}>
                    🎁 {reserva.giftcard.codigo} · cubre $
                    {Number(reserva.giftcard.montoAplicado || 0).toLocaleString("es-CL")}
                  </small>
                </div>
              )}

              {/* 👇 NUEVO: estado de abono */}
              <div className="d-flex justify-content-between mb-1">
                <small className="text-muted">Abono</small>
                <small
                  className={`font-weight-bold ${infoAbono(reserva).color}`}
                >
                  {infoAbono(reserva).icono} {infoAbono(reserva).texto}
                </small>
              </div>

              {reserva.suscripcion && (
                <div className="d-flex justify-content-between">
                  <small className="text-muted">Suscripción</small>
                  <Badge color="success" pill>
                    {reserva.suscripcion.posicion}/{reserva.suscripcion.limite}
                  </Badge>
                </div>
              )}
            </div>

            {/* ACTIONS */}
            <div className="d-flex justify-content-end border-top pt-2">
              <Button color="info" size="sm" onClick={() => onVer(reserva)}>
                Ver
              </Button>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
};

export default ReservaCardMobile;
