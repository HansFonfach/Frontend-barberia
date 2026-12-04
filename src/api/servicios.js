import { axiosPrivate } from "./axiosPrivate";
import { sucursalIdReserva } from "utils/sucursalReserva";
import { axiosPublic } from "./axiosPublic";

export const getServicios = () => {
  return axiosPrivate.get("/servicios");
};

export const postCreateServicios = (data) => {
  return axiosPrivate.post("/servicios", data);
};

export const postUpdateServicios = (id, data) => {
  return axiosPrivate.put(`/servicios/${id}`, data);
};

export const postDeleteServicios = (id) => {
  return axiosPrivate.delete(`/servicios/${id}`);
};

// Con sucursales, solo los servicios de la sucursal elegida en la reserva
export const getServiciosBarbero = (barberoId) => {
  const sucursal = sucursalIdReserva();
  return axiosPublic.get(`/barberoServicio/barberos/${barberoId}/servicios`, {
    params: sucursal ? { sucursal } : {},
  });
};

export const getServiciosPublicos = (slug, fecha = null) => {
  const sucursal = sucursalIdReserva();
  return axiosPublic.get(`servicios/${slug}/serviciosPublicos`, {
    params: { ...(fecha ? { fecha } : {}), ...(sucursal ? { sucursal } : {}) },
  });
};

export const patchHorasPermitidas = (
  barberoId,
  servicioId,
  horasPermitidas,
) => {
  return axiosPrivate.patch(
    `/barberoServicio/barberos/${barberoId}/servicios/${servicioId}/horas-permitidas`,
    { horasPermitidas },
  );
};

export const patchHorasPermitidasBatch = (barberoId, actualizaciones) => {
  return axiosPrivate.patch(
    `/barberoServicio/barberos/${barberoId}/horas-permitidas`,
    { actualizaciones },
  );
};
