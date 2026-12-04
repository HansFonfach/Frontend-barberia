// Sucursal elegida en el flujo de reserva que está abierto (módulo "sucursales").
//
// La elige el cliente (o el profesional en "Agendar cliente") en el primer
// paso, y las llamadas de la API la agregan solas (horas disponibles,
// servicios y la reserva), así no hay que tocar cada paso del flujo.
// Se limpia al salir de la página de reserva.
let actual = null;

export const setSucursalReserva = (sucursal) => {
  actual = sucursal || null;
};

export const getSucursalReserva = () => actual;

export const sucursalIdReserva = () => actual?._id || null;
