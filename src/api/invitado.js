import { axiosPublic } from "./axiosPublic";
import { sucursalIdReserva } from "utils/sucursalReserva";

export const postReservarHoraInvitado = (slug, payload) => {
  // Módulo "sucursales": la elegida en el primer paso (si hay)
  const sucursal = sucursalIdReserva();
  return axiosPublic.post(`/reserva/invitado/${slug}`, sucursal ? { ...payload, sucursal } : payload);
};

export const postCancelarHoraInvitado = (token) => {
  return axiosPublic.post("/reserva/invitado/cancelar-reserva-invitado", {
    token,
  });
};

export const getInfoReservaInvitado = (token) => {
  return axiosPublic.get(`/reserva/invitado/info-por-token?token=${token}`);
};

export const getDatosSlot = (token) => {
  return axiosPublic.get(`/reserva/invitado/confirmar-slot?token=${token}`);
};

export const postConfirmarSlot = (token) => {
  return axiosPublic.post("/reserva/invitado/confirmar-slot", { token });
};
