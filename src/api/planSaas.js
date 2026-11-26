import { axiosPrivate } from "./axiosPrivate";
import { axiosPublic } from "./axiosPublic";

// Mensualidad de AgendaFonfach con Mercado Pago (backend: planSaasRoutes.js)
export const getMiPlan = () => axiosPrivate.get("/plan-saas/mi-plan");

const ruta = (token, extra = "") => `/plan-saas/link/${encodeURIComponent(token)}${extra}`;
export const getPlanPorLink = (token) => axiosPublic.get(ruta(token));
export const postPagarMes = (token, email) => axiosPublic.post(ruta(token, "/pagar"), { email });
export const postVerificarPago = (token) => axiosPublic.post(ruta(token, "/verificar"));
export const postActivarAutomatico = (token, email) => axiosPublic.post(ruta(token, "/automatico"), { email });
export const postVerificarAutomatico = (token) => axiosPublic.post(ruta(token, "/automatico/verificar"));
export const postCancelarAutomatico = (token) => axiosPublic.post(ruta(token, "/automatico/cancelar"));
