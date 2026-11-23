import { axiosPrivate } from "./axiosPrivate";
import { axiosPublic } from "./axiosPublic";

const BASE = "/canchas";

/* ── Panel ── */
export const getConfiguracionCancha = () => axiosPrivate.get(`${BASE}/configuracion`);
export const putConfiguracionCancha = (data) => axiosPrivate.put(`${BASE}/configuracion`, data);
export const getAgendaCancha = (desde, dias = 7) => axiosPrivate.get(`${BASE}/agenda`, { params: { desde, dias } });
export const getResumenCancha = (mes) => axiosPrivate.get(`${BASE}/resumen`, { params: mes ? { mes } : {} });
export const getReservasCancha = (filtros) => axiosPrivate.get(`${BASE}/reservas`, { params: filtros });
export const getReservaCancha = (id) => axiosPrivate.get(`${BASE}/reservas/${id}`);
export const postReservaCancha = (data) => axiosPrivate.post(`${BASE}/reservas`, data);
export const patchReservaCancha = (id, data) => axiosPrivate.patch(`${BASE}/reservas/${id}`, data);
export const patchEstadoReservaCancha = (id, data) => axiosPrivate.patch(`${BASE}/reservas/${id}/estado`, data);
export const patchPagoReservaCancha = (id, data) => axiosPrivate.patch(`${BASE}/reservas/${id}/pago`, data);

/* ── Página pública ── */
export const getInfoCanchaPublica = (slug) => axiosPublic.get(`${BASE}/publico/${slug}/info`);
export const getDisponibilidadCanchaPublica = (slug, desde, dias = 7) =>
  axiosPublic.get(`${BASE}/publico/${slug}/disponibilidad`, { params: { desde, dias } });
export const postReservaCanchaPublica = (slug, data) => axiosPublic.post(`${BASE}/publico/${slug}`, data);
export const getCancelacionCancha = (token) =>
  axiosPublic.get(`${BASE}/publico/cancelacion/${encodeURIComponent(token)}`);
export const postCancelarCancha = (token, motivo = "") => axiosPublic.post(`${BASE}/publico/cancelar`, { token, motivo });
export const postListaEsperaCancha = (slug, data) => axiosPublic.post(`${BASE}/publico/${slug}/lista-espera`, data);
