import { axiosPrivate } from "./axiosPrivate";
import { sucursalIdReserva } from "utils/sucursalReserva";
import { axiosPublic } from "./axiosPublic";

// Token de la sesión (si hay). Esta ruta es pública, pero si el cliente
// inició sesión el back necesita saber quién es (ej. sus días extra de
// calendario por suscripción). Antes dependía solo de la cookie, que en
// iPhone (Safari) no viaja entre agendafonfach.cl y el servidor, y esos
// clientes quedaban viendo solo los días normales.
const tokenSesion = () => {
  try {
    return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
  } catch {
    return "";
  }
};

// opciones.sucursalId: sucursal a consultar (módulo "sucursales"). Si no
// viene, se usa la elegida en el flujo de reserva abierto (si hay).
export const getHorasDisponibles = async (barberoId, fecha, servicioId, opciones = {}) => {
  try {
    const token = tokenSesion();
    const sucursalId = opciones.sucursalId || sucursalIdReserva();
    const res = await axiosPublic.get(
      `/horarios/barbero/${barberoId}/horas-disponibles`,
      {
        params: {
          fecha,
          servicioId,
          ...(sucursalId ? { sucursalId } : {}),
        },
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      },
    );

    return res.data;
  } catch (error) {
    throw error;
  }
};

export const getHorarioBasePorDia = async (barberoId, fecha) => {
  try {
    const res = await axiosPrivate.get(
      `/horarios/barbero/${barberoId}/horarioBase?fecha=${fecha}`,
    );
    return res.data;
  } catch (error) {
    throw error;
  }
};

// NUEVA FUNCIÓN UNIFICADA - REEMPLAZA A cancelarHora y revertirHora
export const postToggleHora = async (
  barbero,
  fecha,
  horaInicio,
  motivo = "",
) => {
  try {
    const res = await axiosPrivate.post("/excepcionHorario/toggle", {
      barbero,
      fecha,
      horaInicio,
      motivo,
    });
    return res.data;
  } catch (error) {
    throw error;
  }
};

// ESTAS YA NO SE USAN - LAS DEJAMOS POR COMPATIBILIDAD PERO DEBERÍAS ELIMINARLAS
export const postCancelarHoraDiaria = async (
  barberoId,
  fecha,
  horaInicio,
  motivo,
) => {
  try {
    // Llama a toggle en su lugar
    const res = await axiosPrivate.post("/excepcionHorario/toggle", {
      barbero: barberoId,
      fecha,
      horaInicio,
      motivo: motivo || "Cancelación manual",
    });
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const postRevertirHoraPorDia = async (
  barberoId,
  fecha,
  horaInicio,
  motivo,
) => {
  try {
    // Llama a toggle en su lugar
    const res = await axiosPrivate.post("/excepcionHorario/toggle", {
      barbero: barberoId,
      fecha,
      horaInicio,
      motivo: motivo || "Reactivación",
    });
    return res.data;
  } catch (error) {
    throw error;
  }
};
// FIN DE FUNCIONES OBSOLETAS

export const postAgregarHoraExtraDiaria = async (
  barberoId,
  fecha,
  horaInicio,
  horaFin,
  serviciosPermitidos = [], // ✅
  preciosEspeciales = [], // ✅ opcional: [{ servicio, precio }]
) => {
  try {
    const res = await axiosPrivate.post(
      `/excepcionHorario/agregar-hora-extra`,
      {
        barbero: barberoId,
        fecha,
        horaInicio,
        horaFin,
        serviciosPermitidos, // ✅
        preciosEspeciales, // ✅
      },
    );
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const postActualizarHoraExtraDiaria = async (
  barberoId,
  fecha,
  horaInicio,
  horaFin,
  serviciosPermitidos,
  preciosEspeciales,
) => {
  try {
    const res = await axiosPrivate.post(
      `/excepcionHorario/actualizar-hora-extra`,
      {
        barbero: barberoId,
        fecha,
        horaInicio,
        horaFin,
        serviciosPermitidos,
        preciosEspeciales,
      },
    );
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const postCancelarHoraExtraDiaria = async (
  barberoId,
  fecha,
  horaInicio,
) => {
  try {
    const res = await axiosPrivate.post(
      `/excepcionHorario/eliminar-hora-extra`, // ← CAMBIA EL ENDPOINT
      {
        barbero: barberoId,
        fecha,
        horaInicio,
      },
    );
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const getObtenerExcepcionesPorDia = async (barberoId, fecha) => {
  try {
    const res = await axiosPrivate.get(
      `/excepcionHorario/${barberoId}?fecha=${fecha}`,
    );
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const postAsignarHorario = async (horario) => {
  const res = await axiosPrivate.post("/horarios", {
    barbero: horario.barbero,
    diaSemana: horario.diaSemana,
    horaInicio: horario.horaInicio,
    horaFin: horario.horaFin,
    colacionInicio: horario.colacionInicio,
    colacionFin: horario.colacionFin,
    duracionBloque: horario.duracionBloque,
    horasAncla: horario.horasAncla, // 👈 agregar esto
  });
  return res.data;
};

export const getHorariosByBarbero = async (barberoId) => {
  try {
    const res = await axiosPrivate.get(`/horarios/barbero/${barberoId}`);
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const deleteHorarioDia = async (barberoId, diaSemana) => {
  return axiosPrivate.delete(`/horarios/barbero/${barberoId}/dia/${diaSemana}`);
};

export const postCrearVacaciones = async (data) => {
  const res = await axiosPrivate.post("/horarios/vacaciones", data);
  return res.data;
};

export const deleteVacaciones = async (id) => {
  const res = await axiosPrivate.delete("/horarios/vacaciones", {
    data: { id },
  });

  return res.data;
};

export const getVacaciones = async (barberoId) => {
  const res = await axiosPrivate.get(`/horarios/vacaciones/${barberoId}`);
  return res.data;
};

export const getHorasProfesionalDia = async (barberoId, fecha) => {
  const res = await axiosPrivate.get(`/horarios/admin/${barberoId}/horas`, {
    params: { fecha },
  });
  return res.data;
};

export const getFeriadosConEstado = async (barberoId) => {
  try {
    const res = await axiosPrivate.get(
      `/excepcionHorario/feriado/${barberoId}`,
    );
    return res.data;
  } catch (error) {
    throw error;
  }
};

export const postToggleTrabajoFeriado = async (barbero, fecha) => {
  try {
    const res = await axiosPrivate.post(`/excepcionHorario/feriado/toggle`, {
      barbero,
      fecha,
    });
    return res.data;
  } catch (error) {
    throw error;
  }
};

// ── Panel "Feriados" del equipo (admin): detalle por profesional ────────

export const postConfigurarTrabajoFeriado = async (
  barberoId,
  fecha,
  { horaInicio, horaFin, serviciosPermitidos, preciosEspeciales } = {},
) => {
  const res = await axiosPrivate.post(`/excepcionHorario/feriado/configurar`, {
    barberoId,
    fecha,
    horaInicio,
    horaFin,
    serviciosPermitidos,
    preciosEspeciales,
  });
  return res.data;
};

export const postQuitarTrabajoFeriado = async (barberoId, fecha) => {
  const res = await axiosPrivate.post(`/excepcionHorario/feriado/quitar`, {
    barberoId,
    fecha,
  });
  return res.data;
};
