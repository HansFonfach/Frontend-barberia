import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { FiArrowLeft, FiCheck, FiClock, FiGift, FiUser } from "react-icons/fi";

import { useEmpresa } from "context/EmpresaContext";
import { getClasesPublicas, getSesionesPublicas, postInscribirClasePublica } from "api/clases";
import ResumenPruebaGratisInvitado from "components/gestionClases/ResumenPruebaGratisInvitado";
import "./clasePruebaInvitado.css";

/**
 * Agenda una clase SIN crear cuenta (gimnasios, ej. FocusTrain): día →
 * horario → clase → tus datos. Mismo diseño de la página del gimnasio
 * (colores del logo: negro y blanco) pero en versión clara.
 *
 * Si el RUT tiene una membresía activa, la reserva descuenta una clase de
 * esa membresía (pide teléfono o correo registrado como verificación). Si
 * no, es la clase de prueba gratis (una vez por persona). Eso lo decide el
 * backend; el formulario es el mismo para ambos casos.
 */
const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const horaChile = (fechaISO) =>
  new Date(fechaISO).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Santiago" });
const diaChile = (fechaISO) => new Date(fechaISO).toLocaleDateString("en-CA", { timeZone: "America/Santiago" });
const hoyChile = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Santiago" });

const PASOS = ["Día", "Horario", "Clase", "Tus datos"];
const textoCupos = (n) => (n === 1 ? "1 cupo" : `${n} cupos`);

const ClasePruebaInvitado = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { empresa } = useEmpresa();

  const [clases, setClases] = useState([]);
  const [sesiones, setSesiones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [diaSeleccionado, setDiaSeleccionado] = useState(null);
  const [horaSeleccionada, setHoraSeleccionada] = useState(null);
  const [sesionSeleccionada, setSesionSeleccionada] = useState(null);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    const id = "lg-fuentes";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  useEffect(() => {
    if (!slug) return;
    const cargar = async () => {
      setCargando(true);
      try {
        const [clasesRes, sesionesRes] = await Promise.all([getClasesPublicas(slug), getSesionesPublicas(slug, {})]);
        setClases(clasesRes?.data?.clases || []);
        setSesiones(sesionesRes?.data?.sesiones || []);
      } catch (error) {
        console.error("Error al cargar clase de prueba:", error);
        setClases([]);
        setSesiones([]);
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [slug]);

  const claseSeleccionada = clases.find((c) => c._id === sesionSeleccionada?.claseId);

  // Días con sesiones (de cualquier clase), en orden
  const diasDisponibles = useMemo(() => {
    const porDia = new Map();
    sesiones
      .slice()
      .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
      .forEach((s) => {
        const iso = diaChile(s.fecha);
        if (!porDia.has(iso)) porDia.set(iso, []);
        porDia.get(iso).push(s);
      });
    return Array.from(porDia.entries()).map(([iso, ses]) => ({
      iso,
      sesiones: ses,
      cupos: ses.reduce((acc, s) => acc + (s.lleno ? 0 : s.cuposDisponibles || 0), 0),
      lleno: ses.every((s) => s.lleno),
    }));
  }, [sesiones]);

  const sesionesDelDia = useMemo(
    () => (diaSeleccionado ? diasDisponibles.find((d) => d.iso === diaSeleccionado)?.sesiones || [] : []),
    [diaSeleccionado, diasDisponibles],
  );

  // Horarios del día con cuántas clases tienen cupo
  const horarios = useMemo(() => {
    const m = new Map();
    sesionesDelDia.forEach((s) => {
      const h = horaChile(s.fecha);
      if (!m.has(h)) m.set(h, []);
      m.get(h).push(s);
    });
    return [...m.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hora, ses]) => ({ hora, total: ses.length, disponibles: ses.filter((s) => !s.lleno).length }));
  }, [sesionesDelDia]);

  const sesionesDelHorario = horaSeleccionada ? sesionesDelDia.filter((s) => horaChile(s.fecha) === horaSeleccionada) : [];
  const opcionesClase = sesionesDelHorario
    .map((s) => ({ sesion: s, clase: clases.find((c) => c._id === s.claseId) }))
    .filter((o) => o.clase);

  const elegirDia = (iso) => {
    setDiaSeleccionado(iso);
    setHoraSeleccionada(null);
    setSesionSeleccionada(null);
  };
  const elegirHora = (hora) => {
    setHoraSeleccionada(hora);
    setSesionSeleccionada(null);
  };

  // En celular el formulario queda abajo: se lleva a la persona hasta él
  const elegirClase = (sesion) => {
    setSesionSeleccionada(sesion);
    if (window.innerWidth < 992) {
      setTimeout(() => document.querySelector(".cp-lado")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    }
  };

  const pasoActual = !diaSeleccionado ? 1 : !horaSeleccionada ? 2 : !sesionSeleccionada ? 3 : 4;

  const handleConfirmar = async (datosInvitado) => {
    if (!sesionSeleccionada) return;
    setConfirmando(true);
    try {
      const res = await postInscribirClasePublica(slug, {
        ...datosInvitado,
        claseId: sesionSeleccionada.claseId,
        fecha: sesionSeleccionada.fecha,
      });
      const usoMembresia = res?.data?.inscripcion?.tipoAcceso === "membresia";
      await Swal.fire({
        title: usoMembresia ? "¡Clase reservada! 🎉" : "¡Tu clase de prueba quedó agendada! 🎉",
        text: usoMembresia
          ? "Se descontó una clase de tu membresía. Te esperamos en el horario que elegiste."
          : "Te esperamos en el horario que elegiste. Te llegará la confirmación a tu correo.",
        icon: "success",
        confirmButtonText: "Genial",
        confirmButtonColor: "#0a0a0b",
      });
      setDiaSeleccionado(null);
      setHoraSeleccionada(null);
      setSesionSeleccionada(null);
    } catch (error) {
      const data = error.response?.data;
      if (data?.code === "CUENTA_EXISTENTE") {
        const r = await Swal.fire({
          title: "Ya tienes una cuenta con nosotros",
          text: data.message,
          icon: "info",
          confirmButtonText: "Iniciar sesión",
          confirmButtonColor: "#0a0a0b",
          showCancelButton: true,
          cancelButtonText: "Cerrar",
        });
        if (r.isConfirmed) navigate(`/${slug}/login`);
      } else if (data?.code === "VERIFICACION_REQUERIDA") {
        Swal.fire(
          "Verifica tu identidad",
          `${data.message} Completa el teléfono o el correo con el que estás registrado en el formulario.`,
          "warning",
        );
      } else if (data?.code === "SIN_MEMBRESIA") {
        Swal.fire("Sin membresía activa", `${data.message}`, "info");
      } else {
        Swal.fire("No se pudo agendar", data?.message || "Ocurrió un problema al agendar tu clase.", "error");
      }
    } finally {
      setConfirmando(false);
    }
  };

  const nombre = empresa?.nombre || "";

  return (
    <div className="cp">
      <header className="cp-top">
        <div className="cp-wrap cp-top-in">
          <button type="button" className="cp-marca" onClick={() => navigate(`/${slug}`)} aria-label={`Volver a ${nombre}`}>
            {empresa?.logo ? <img src={empresa.logo} alt={`Logo de ${nombre}`} /> : <span>{nombre}</span>}
          </button>
          <div className="cp-top-acc">
            <button type="button" className="cp-link" onClick={() => navigate(`/${slug}`)}>
              <FiArrowLeft /> <span>Volver</span>
            </button>
            <button type="button" className="cp-btn-sec cp-btn-sm" onClick={() => navigate(`/${slug}/login`)}>
              Iniciar sesión
            </button>
          </div>
        </div>
      </header>

      <section className="cp-cabecera">
        <div className="cp-wrap">
          <span className="cp-eyebrow">
            <FiGift /> Clase de prueba gratis
          </span>
          <h1>Agenda tu clase</h1>
          <p>
            ¿Primera vez? Tu clase de prueba es gratis. ¿Ya eres socio? Ingresa tu RUT y reservamos con tu membresía.
            No necesitas crear cuenta.
          </p>
        </div>
      </section>

      <main className="cp-wrap cp-main">
        {cargando ? (
          <div className="cp-card cp-cargando">
            <div className="spinner-border" role="status" /> Cargando clases disponibles…
          </div>
        ) : clases.length === 0 || diasDisponibles.length === 0 ? (
          <div className="cp-card cp-vacio">
            <h2>Todavía no hay clases para agendar</h2>
            <p>Vuelve pronto o escríbenos para coordinar tu clase.</p>
            <button type="button" className="cp-btn" onClick={() => navigate(`/${slug}`)}>
              Volver al inicio
            </button>
          </div>
        ) : (
          <div className="cp-grid">
            <div className="cp-card cp-pasos-card">
              <ol className="cp-progreso" aria-label="Pasos">
                {PASOS.map((p, i) => (
                  <li key={p} className={pasoActual > i + 1 ? "hecho" : pasoActual === i + 1 ? "actual" : ""}>
                    <span>{pasoActual > i + 1 ? <FiCheck /> : i + 1}</span>
                    {p}
                  </li>
                ))}
              </ol>

              {/* 1. Día */}
              <div className="cp-paso">
                <h2>
                  <b>1</b> Elige el día
                </h2>
                <div className="cp-dias">
                  {diasDisponibles.map(({ iso, cupos, lleno }) => {
                    const f = new Date(`${iso}T12:00:00`);
                    return (
                      <button
                        key={iso}
                        type="button"
                        className={`cp-dia ${diaSeleccionado === iso ? "on" : ""}`}
                        onClick={() => elegirDia(iso)}
                        disabled={lleno}
                      >
                        <small>{iso === hoyChile() ? "Hoy" : DIAS_CORTOS[f.getDay()]}</small>
                        <b>{f.getDate()}</b>
                        <small>{MESES[f.getMonth()]}</small>
                        <em>{lleno ? "Sin cupo" : cupos > 0 ? textoCupos(cupos) : "Disponible"}</em>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Horario */}
              {diaSeleccionado && (
                <div className="cp-paso">
                  <h2>
                    <b>2</b> Elige el horario
                  </h2>
                  <div className="cp-horas">
                    {horarios.map(({ hora, total, disponibles }) => (
                      <button
                        key={hora}
                        type="button"
                        className={`cp-hora ${horaSeleccionada === hora ? "on" : ""}`}
                        onClick={() => elegirHora(hora)}
                        disabled={!disponibles}
                      >
                        <b>{hora}</b>
                        <small>{!disponibles ? "Sin cupo" : total === 1 ? "1 clase" : `${total} clases`}</small>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Clase */}
              {diaSeleccionado && horaSeleccionada && (
                <div className="cp-paso">
                  <h2>
                    <b>3</b> Elige la clase
                  </h2>
                  <div className="cp-clases">
                    {opcionesClase.map(({ sesion, clase }) => {
                      const elegida = sesionSeleccionada?.claseId === clase._id;
                      const instructor = clase.instructor
                        ? `${clase.instructor.nombre || ""} ${clase.instructor.apellido || ""}`.trim()
                        : "";
                      return (
                        <button
                          key={`${clase._id}-${sesion.fecha}`}
                          type="button"
                          className={`cp-clase ${elegida ? "on" : ""}`}
                          style={{ "--c": clase.color || "#0a0a0b" }}
                          onClick={() => elegirClase(sesion)}
                          disabled={sesion.lleno}
                        >
                          <span className="cp-clase-punto" aria-hidden="true" />
                          <span className="cp-clase-txt">
                            <b>{clase.nombre}</b>
                            <small>
                              {clase.duracion ? (
                                <>
                                  <FiClock /> {clase.duracion} min
                                </>
                              ) : null}
                              {instructor ? (
                                <>
                                  <FiUser /> {instructor}
                                </>
                              ) : null}
                            </small>
                          </span>
                          <span className="cp-clase-cupos">
                            {sesion.lleno ? "Sin cupo" : sesion.cuposDisponibles != null ? textoCupos(sesion.cuposDisponibles) : ""}
                          </span>
                          {elegida && <FiCheck className="cp-clase-check" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <aside className="cp-lado">
              <ResumenPruebaGratisInvitado
                slug={slug}
                claseSeleccionada={claseSeleccionada}
                sesionSeleccionada={sesionSeleccionada}
                onConfirmar={handleConfirmar}
                confirmando={confirmando}
                habilitado={!!sesionSeleccionada}
              />
            </aside>
          </div>
        )}
      </main>

      <footer className="cp-footer">
        <div className="cp-wrap cp-footer-in">
          <span>
            © {new Date().getFullYear()} {nombre}
          </span>
          <a href="https://www.agendafonfach.cl" target="_blank" rel="noopener noreferrer">
            Reservas con AgendaFonfach
          </a>
        </div>
      </footer>
    </div>
  );
};

export default ClasePruebaInvitado;
