import { axiosSuperAdmin } from "./axiosSuperAdmin";

export const loginSuperAdminRequest = (email, password) =>
  axiosSuperAdmin.post("/superadmin/login", { email, password });

export const logoutSuperAdminRequest = () => axiosSuperAdmin.post("/superadmin/logout");

export const getEmpresasRequest = () => axiosSuperAdmin.get("/superadmin/empresas");

export const getEmpresaDetalleRequest = (id) => axiosSuperAdmin.get(`/superadmin/empresas/${id}`);

// Link para que el negocio pague su plan con tarjeta (sin iniciar sesión)
export const getLinkPagoRequest = (id) => axiosSuperAdmin.get(`/superadmin/empresas/${id}/link-pago`);

// Editar negocio: manda solo los campos que cambiaron
export const patchEmpresaRequest = (id, cambios) => axiosSuperAdmin.patch(`/superadmin/empresas/${id}`, cambios);

export const patchEstadoEmpresaRequest = (id, estado) =>
  axiosSuperAdmin.patch(`/superadmin/empresas/${id}/estado`, { estado });

export const patchSuscripcionEmpresaRequest = (id, estadoSuscripcion, motivoSuspension) =>
  axiosSuperAdmin.patch(`/superadmin/empresas/${id}/suscripcion`, {
    estadoSuscripcion,
    motivoSuspension,
  });

export const patchCobroEmpresaRequest = (id, { cuotaMensual, fechaPago }) =>
  axiosSuperAdmin.patch(`/superadmin/empresas/${id}/cobro`, { cuotaMensual, fechaPago });

export const postPagoEmpresaRequest = (id, { monto, notas, enviarCorreo }) =>
  axiosSuperAdmin.post(`/superadmin/empresas/${id}/pago`, { monto, notas, enviarCorreo });

export const postRecordatorioVencimientoRequest = (id) =>
  axiosSuperAdmin.post(`/superadmin/empresas/${id}/recordatorio-vencimiento`);

export const getGananciasRequest = () => axiosSuperAdmin.get("/superadmin/ganancias");
