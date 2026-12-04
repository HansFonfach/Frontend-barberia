import { axiosPrivate } from "./axiosPrivate";
import { axiosPublic } from "./axiosPublic";

const BASE = "/sucursales";

/* ── Panel (módulo "sucursales") ── */
export const getSucursales = () => axiosPrivate.get(BASE);
export const postSucursal = (data) => axiosPrivate.post(BASE, data);
export const putSucursal = (id, data) => axiosPrivate.put(`${BASE}/${id}`, data);
export const patchEstadoSucursal = (id, activa) => axiosPrivate.patch(`${BASE}/${id}/estado`, { activa });
export const patchPrincipalSucursal = (id) => axiosPrivate.patch(`${BASE}/${id}/principal`);
export const deleteSucursal = (id) => axiosPrivate.delete(`${BASE}/${id}`);

/* ── Jornadas por fecha ── */
export const getJornadas = (params) => axiosPrivate.get(`${BASE}/jornadas`, { params });
export const postJornada = (data) => axiosPrivate.post(`${BASE}/jornadas`, data);
export const deleteJornada = (id) => axiosPrivate.delete(`${BASE}/jornadas/${id}`);

/* ── Página pública ── */
export const getSucursalesPublicas = (slug) => axiosPublic.get(`${BASE}/publico/${slug}`);
