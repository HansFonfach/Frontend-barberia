import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Input, Spinner } from "reactstrap";
import {
  Building2,
  CalendarClock,
  Check,
  ChevronLeft,
  Copy,
  ExternalLink,
  Plus,
  Rocket,
  Scissors,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import InputTelefono from "components/InputTelefono";
import { useEmpresa } from "context/EmpresaContext";
import { useAuth } from "context/AuthContext";
import { getOnboarding, patchOnboarding } from "api/empresa";
import { getBarberosPublico, postCrearBarbero, postAsignarServiciosAlBarbero } from "api/usuarios";
import { getServicios, postCreateServicios } from "api/servicios";
import { postAsignarHorario } from "api/horarios";
import { celularCompleto } from "utils/telefono";
import "./asistente.css";

/* ───────────── Datos por rubro ───────────── */

// Ideas de servicios para partir (solo el nombre: precio y duración los pone el negocio)
const IDEAS_SERVICIOS = {
  barberia: ["Corte de pelo", "Perfilado de barba", "Corte + barba"],
  peluqueria: ["Corte", "Brushing", "Color", "Mechas"],
  salon_belleza: ["Manicure", "Esmaltado permanente", "Pedicure", "Uñas acrílicas"],
  "salon de belleza": ["Manicure", "Esmaltado permanente", "Pedicure", "Uñas acrílicas"],
  centro_estetica: ["Limpieza facial", "Lifting de pestañas", "Diseño de cejas", "Depilación"],
  spa: ["Masaje relajante", "Masaje descontracturante", "Reflexología"],
  nutricion: ["Primera consulta", "Control"],
  kinesiologia: ["Evaluación", "Sesión de kinesiología"],
  psicologia: ["Primera sesión", "Sesión"],
  medicina_general: ["Consulta", "Control"],
};

// Rubros con configuración propia: el asistente los lleva a sus pantallas
const MODULO_POR_TIPO = {
  restaurante: {
    titulo: "Configura tus reservas de mesa",
    pasos: [
      ["Crea tus sectores y su capacidad", "/reservas-mesa-sectores"],
      ["Define horarios y reglas de reserva", "/reservas-mesa-horarios"],
      ["Activa la página de reservas y los avisos", "/reservas-mesa-web"],
    ],
  },
  cancha: {
    titulo: "Configura tu cancha",
    pasos: [["Horario, precios y reglas de arriendo", "/cancha-configuracion"]],
  },
  gimnasio: {
    titulo: "Configura tus clases",
    pasos: [
      ["Crea tus clases y su horario semanal", "/gestion-clases"],
      ["Crea tus planes de membresía", "/planes-membresia"],
    ],
  },
};

const DIAS = [
  [1, "Lun"],
  [2, "Mar"],
  [3, "Mié"],
  [4, "Jue"],
  [5, "Vie"],
  [6, "Sáb"],
  [0, "Dom"],
];
const HORARIO_INICIAL = {
  dias: [1, 2, 3, 4, 5],
  horaInicio: "09:00",
  horaFin: "19:00",
  colacion: false,
  colacionInicio: "14:00",
  colacionFin: "15:00",
  duracionBloque: 30,
};

const mensaje = (e, porDefecto = "Ocurrió un error, intenta de nuevo") => e?.response?.data?.message || porDefecto;
const passwordTemporal = () => `Af${Math.random().toString(36).slice(2, 8)}${Math.floor(10 + Math.random() * 89)}!`;
const filaVacia = (nombre = "") => ({ nombre, precio: "", duracion: "" });
const iniciales = (p) => `${p.nombre?.[0] || ""}${p.apellido?.[0] || ""}`.toUpperCase() || "?";
const toast = (title) =>
  Swal.fire({ toast: true, position: "top-end", icon: "success", title, showConfirmButton: false, timer: 1800 });

/**
 * Asistente de primer ingreso del panel: deja lista la agenda de un negocio
 * nuevo (datos, equipo, servicios y horario) guardando de verdad con los
 * endpoints de siempre. Se puede dejar para después: queda un botón flotante
 * "Completa tu configuración" para retomarlo donde quedó.
 */
const AsistenteInicio = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { empresa, actualizarEmpresa } = useEmpresa() || {};
  const slug = empresa?.slug;

  const [estado, setEstado] = useState(null); // respuesta de GET /empresa/onboarding
  const [abierto, setAbierto] = useState(false);
  const [ocultoPill, setOcultoPill] = useState(false);
  const [paso, setPaso] = useState(0);
  const [guardando, setGuardando] = useState(false);

  // Datos de trabajo
  const [negocio, setNegocio] = useState({ direccion: "", ciudad: "", telefono: "", descripcion: "" });
  const [equipo, setEquipo] = useState([]);
  const [nuevoProf, setNuevoProf] = useState(null);
  const [servicios, setServicios] = useState([]);
  const [filas, setFilas] = useState([filaVacia()]);
  const [asignarA, setAsignarA] = useState([]);
  const [horario, setHorario] = useState(HORARIO_INICIAL);

  const tipo = estado?.tipo || "servicios";
  const PASOS = useMemo(
    () =>
      tipo === "servicios"
        ? [
            { id: "bienvenida", titulo: "Bienvenida", icono: Sparkles },
            { id: "negocio", titulo: "Tu negocio", icono: Building2 },
            { id: "equipo", titulo: "Tu equipo", icono: Users },
            { id: "servicios", titulo: "Servicios", icono: Scissors },
            { id: "horario", titulo: "Horario", icono: CalendarClock },
            { id: "listo", titulo: "¡Listo!", icono: Rocket },
          ]
        : [
            { id: "bienvenida", titulo: "Bienvenida", icono: Sparkles },
            { id: "negocio", titulo: "Tu negocio", icono: Building2 },
            { id: "modulo", titulo: MODULO_POR_TIPO[tipo]?.titulo || "Configuración", icono: CalendarClock },
            { id: "listo", titulo: "¡Listo!", icono: Rocket },
          ],
    [tipo],
  );

  /* ── Carga ── */
  const cargarEquipo = useCallback(async () => {
    if (!slug) return [];
    try {
      const { data } = await getBarberosPublico(slug);
      const lista = Array.isArray(data) ? data : [];
      setEquipo(lista);
      setAsignarA((prev) => (prev.length ? prev.filter((id) => lista.some((p) => p._id === id)) : lista.map((p) => p._id)));
      return lista;
    } catch {
      return [];
    }
  }, [slug]);

  const cargarServicios = useCallback(async () => {
    try {
      const { data } = await getServicios();
      setServicios(Array.isArray(data) ? data : data?.servicios || []);
    } catch {
      setServicios([]);
    }
  }, []);

  useEffect(() => {
    if (!user?.esAdmin || !slug) return;
    getOnboarding()
      .then(({ data }) => {
        setEstado(data);
        if (data.mostrar && !data.omitido) setAbierto(true);
      })
      .catch(() => setEstado(null));
  }, [user?.esAdmin, slug]);

  useEffect(() => {
    if (!abierto) return;
    setNegocio({
      direccion: empresa?.direccion || "",
      ciudad: empresa?.ciudad || "",
      telefono: empresa?.telefono || "",
      descripcion: empresa?.descripcion || "",
    });
    if (tipo === "servicios") {
      cargarEquipo();
      cargarServicios();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  const refrescarEstado = async () => {
    try {
      const { data } = await getOnboarding();
      setEstado(data);
    } catch {
      /* el estado solo sirve para el resumen */
    }
  };

  /* ── Avance ── */
  const r = estado?.resumen || {};
  const hechos =
    tipo === "servicios"
      ? [r.negocio, r.profesionales > 0, r.servicios > 0, r.profesionalesConHorario > 0].filter(Boolean).length
      : [r.negocio].filter(Boolean).length;
  const total = tipo === "servicios" ? 4 : 1;

  const primerPasoPendiente = () => {
    if (tipo !== "servicios") return r.negocio ? 2 : 1;
    if (!r.negocio) return 1;
    if (!r.profesionales) return 2;
    if (!r.servicios) return 3;
    if (!r.profesionalesConHorario) return 4;
    return 5;
  };

  const abrir = async () => {
    setPaso(hechos > 0 ? primerPasoPendiente() : 0);
    setAbierto(true);
    try {
      const { data } = await patchOnboarding("retomar");
      setEstado(data);
    } catch {
      /* no bloquea */
    }
  };

  const dejarParaDespues = async () => {
    setAbierto(false);
    try {
      const { data } = await patchOnboarding("omitir");
      setEstado(data);
    } catch {
      /* no bloquea */
    }
  };

  const terminar = async () => {
    setAbierto(false);
    try {
      const { data } = await patchOnboarding("completar");
      setEstado(data);
    } catch {
      /* no bloquea */
    }
  };

  const siguiente = () => setPaso((p) => Math.min(p + 1, PASOS.length - 1));
  const anterior = () => setPaso((p) => Math.max(p - 1, 0));

  /* ── Guardar cada paso ── */
  const guardarNegocio = async () => {
    if (negocio.telefono && !celularCompleto(negocio.telefono)) {
      Swal.fire("Revisa el celular", "Escribe los 8 números del celular (después del +56 9).", "info");
      return;
    }
    setGuardando(true);
    try {
      await actualizarEmpresa({
        direccion: negocio.direccion.trim(),
        ciudad: negocio.ciudad.trim(),
        telefono: negocio.telefono,
        descripcion: negocio.descripcion.trim(),
      });
      await refrescarEstado();
      siguiente();
    } catch (e) {
      Swal.fire("No se pudo guardar", mensaje(e), "error");
    } finally {
      setGuardando(false);
    }
  };

  const agregarProfesional = async () => {
    const p = nuevoProf;
    if (!p.nombre.trim() || !p.rut.trim() || !p.email.trim()) {
      Swal.fire("Faltan datos", "Nombre, RUT y correo son obligatorios.", "info");
      return;
    }
    setGuardando(true);
    try {
      const password = passwordTemporal();
      await postCrearBarbero({
        nombre: p.nombre.trim(),
        apellido: p.apellido.trim(),
        rut: p.rut.trim(),
        email: p.email.trim().toLowerCase(),
        telefono: p.telefono,
        password,
        confirmaPassword: password,
      });
      setNuevoProf(null);
      await cargarEquipo();
      await refrescarEstado();
      toast("Profesional agregado");
    } catch (e) {
      Swal.fire("No se pudo agregar", mensaje(e), "error");
    } finally {
      setGuardando(false);
    }
  };

  const guardarServicios = async () => {
    const nuevas = filas.filter((f) => f.nombre.trim() || f.precio || f.duracion);
    for (const f of nuevas) {
      if (!f.nombre.trim() || !(Number(f.precio) > 0) || !(Number(f.duracion) >= 5)) {
        Swal.fire("Revisa tus servicios", "Cada servicio necesita nombre, precio mayor a 0 y duración (mínimo 5 minutos).", "info");
        return;
      }
    }
    if (!nuevas.length) {
      if (servicios.length) return siguiente();
      Swal.fire("Agrega tu primer servicio", "Escribe al menos un servicio con su precio y duración.", "info");
      return;
    }
    if (!asignarA.length) {
      Swal.fire("¿Quién lo atiende?", "Marca al menos un profesional que haga estos servicios.", "info");
      return;
    }
    setGuardando(true);
    try {
      for (const f of nuevas) {
        const { data } = await postCreateServicios({ nombre: f.nombre.trim(), precio: Number(f.precio) });
        const servicioId = data?._id || data?.servicio?._id;
        if (!servicioId) continue;
        for (const barberoId of asignarA) {
          await postAsignarServiciosAlBarbero(barberoId, [{ servicioId, duracion: Number(f.duracion), activo: true }]);
        }
      }
      setFilas([filaVacia()]);
      await cargarServicios();
      await refrescarEstado();
      siguiente();
    } catch (e) {
      Swal.fire("No se pudieron guardar los servicios", mensaje(e), "error");
    } finally {
      setGuardando(false);
    }
  };

  const guardarHorario = async () => {
    const h = horario;
    if (!h.dias.length) return Swal.fire("Elige tus días", "Marca al menos un día de atención.", "info");
    if (!h.horaInicio || !h.horaFin || h.horaFin <= h.horaInicio) {
      return Swal.fire("Revisa el horario", "La hora de cierre debe ser después de la de apertura.", "info");
    }
    if (h.colacion && (h.colacionFin <= h.colacionInicio || h.colacionInicio < h.horaInicio || h.colacionFin > h.horaFin)) {
      return Swal.fire("Revisa la colación", "La colación tiene que quedar dentro del horario del día.", "info");
    }
    if (!equipo.length) return Swal.fire("Falta tu equipo", "Agrega al menos un profesional en el paso anterior.", "info");
    setGuardando(true);
    try {
      for (const prof of equipo) {
        for (const dia of h.dias) {
          await postAsignarHorario({
            barbero: prof._id,
            diaSemana: dia,
            horaInicio: h.horaInicio,
            horaFin: h.horaFin,
            colacionInicio: h.colacion ? h.colacionInicio : null,
            colacionFin: h.colacion ? h.colacionFin : null,
            duracionBloque: Number(h.duracionBloque),
          });
        }
      }
      await refrescarEstado();
      siguiente();
    } catch (e) {
      Swal.fire("No se pudo guardar el horario", mensaje(e), "error");
    } finally {
      setGuardando(false);
    }
  };

  const linkPublico = `${window.location.origin}/${slug}`;
  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(linkPublico);
      toast("Link copiado");
    } catch {
      Swal.fire("Tu link", linkPublico, "info");
    }
  };

  const irA = async (ruta) => {
    await dejarParaDespues();
    navigate(`/${slug}/admin${ruta}`);
  };

  if (!user?.esAdmin || !estado?.mostrar) return null;

  // Botón flotante para retomar
  if (!abierto) {
    if (ocultoPill) return null;
    return (
      <div className="ai-pill">
        <button type="button" className="ai-pill-btn" onClick={abrir}>
          <Rocket size={15} />
          <span>Completa tu configuración</span>
          <b>
            {hechos}/{total}
          </b>
        </button>
        <button type="button" className="ai-pill-x" aria-label="Ocultar" onClick={() => setOcultoPill(true)}>
          <X size={13} />
        </button>
      </div>
    );
  }

  const pasoActual = PASOS[paso];
  const ideas = IDEAS_SERVICIOS[estado.rubro] || ["Consulta", "Evaluación", "Control"];

  /* ───────────── Contenido de cada paso ───────────── */
  const contenido = () => {
    switch (pasoActual.id) {
      case "bienvenida":
        return (
          <div className="ai-bienvenida">
            <span className="ai-emoji">👋</span>
            <h2>¡Hola{user?.nombre ? `, ${user.nombre}` : ""}! Dejemos tu agenda lista</h2>
            <p>
              {tipo === "servicios"
                ? "En 4 pasos cortos configuras lo básico para empezar a recibir reservas: tu negocio, tu equipo, tus servicios y tu horario."
                : "Te guiamos con lo básico para que empieces a recibir reservas."}
            </p>
            <ul className="ai-lista-pasos">
              {PASOS.slice(1, -1).map((p) => (
                <li key={p.id}>
                  <p.icono size={16} /> {p.titulo}
                </li>
              ))}
            </ul>
            <small>Toma unos 5 minutos. Todo lo puedes cambiar después desde el menú.</small>
          </div>
        );

      case "negocio":
        return (
          <>
            <h3>Tu negocio</h3>
            <p className="ai-sub">Así te encuentran tus clientes en tu página de reservas.</p>
            <div className="ai-campos">
              <label className="ai-campo ai-full">
                <span>Dirección</span>
                <Input value={negocio.direccion} maxLength={160} placeholder="Calle, número y oficina" onChange={(e) => setNegocio({ ...negocio, direccion: e.target.value })} />
              </label>
              <label className="ai-campo">
                <span>Ciudad</span>
                <Input value={negocio.ciudad} maxLength={60} placeholder="Ej: Ovalle" onChange={(e) => setNegocio({ ...negocio, ciudad: e.target.value })} />
              </label>
              <div className="ai-campo">
                <span>Celular / WhatsApp</span>
                <InputTelefono value={negocio.telefono} onChange={(e) => setNegocio({ ...negocio, telefono: e.target.value })} />
              </div>
              <label className="ai-campo ai-full">
                <span>Descripción corta (opcional)</span>
                <Input
                  type="textarea"
                  rows={2}
                  maxLength={300}
                  value={negocio.descripcion}
                  placeholder="Ej: Barbería clásica en el centro de Ovalle"
                  onChange={(e) => setNegocio({ ...negocio, descripcion: e.target.value })}
                />
              </label>
            </div>
          </>
        );

      case "equipo":
        return (
          <>
            <h3>Tu equipo</h3>
            <p className="ai-sub">Las personas que atienden y a las que tus clientes les pueden reservar.</p>
            {equipo.length > 0 ? (
              <div className="ai-equipo">
                {equipo.map((p) => (
                  <div key={p._id} className="ai-prof">
                    <span className="ai-avatar">{iniciales(p)}</span>
                    <span>
                      {p.nombre} {p.apellido}
                    </span>
                    <Check size={16} className="ai-ok" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="ai-aviso">Aún no hay profesionales que atiendan. Agrega al menos uno para recibir reservas.</div>
            )}

            {nuevoProf ? (
              <div className="ai-nuevo">
                <div className="ai-campos">
                  <label className="ai-campo">
                    <span>Nombre *</span>
                    <Input value={nuevoProf.nombre} onChange={(e) => setNuevoProf({ ...nuevoProf, nombre: e.target.value })} />
                  </label>
                  <label className="ai-campo">
                    <span>Apellido</span>
                    <Input value={nuevoProf.apellido} onChange={(e) => setNuevoProf({ ...nuevoProf, apellido: e.target.value })} />
                  </label>
                  <label className="ai-campo">
                    <span>RUT *</span>
                    <Input value={nuevoProf.rut} placeholder="12345678-9" onChange={(e) => setNuevoProf({ ...nuevoProf, rut: e.target.value })} />
                  </label>
                  <label className="ai-campo">
                    <span>Correo *</span>
                    <Input type="email" value={nuevoProf.email} onChange={(e) => setNuevoProf({ ...nuevoProf, email: e.target.value })} />
                  </label>
                  <div className="ai-campo ai-full">
                    <span>Celular</span>
                    <InputTelefono value={nuevoProf.telefono} onChange={(e) => setNuevoProf({ ...nuevoProf, telefono: e.target.value })} />
                  </div>
                </div>
                <small className="ai-ayuda">Le llegará un correo con sus datos de acceso al panel.</small>
                <div className="ai-nuevo-acc">
                  <Button color="secondary" outline size="sm" className="m-0" onClick={() => setNuevoProf(null)} disabled={guardando}>
                    Cancelar
                  </Button>
                  <Button color="primary" size="sm" className="m-0" onClick={agregarProfesional} disabled={guardando}>
                    {guardando ? <Spinner size="sm" /> : "Agregar"}
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="ai-agregar"
                onClick={() => setNuevoProf({ nombre: "", apellido: "", rut: "", email: "", telefono: "" })}
              >
                <Plus size={16} /> Agregar profesional
              </button>
            )}
          </>
        );

      case "servicios":
        return (
          <>
            <h3>Tus servicios</h3>
            <p className="ai-sub">Lo que tus clientes pueden reservar, con su precio y cuánto dura.</p>
            {servicios.length > 0 && (
              <div className="ai-existentes">
                {servicios.map((s) => (
                  <span key={s._id} className="ai-chip ok">
                    <Check size={12} /> {s.nombre} · ${Number(s.precio || 0).toLocaleString("es-CL")}
                  </span>
                ))}
              </div>
            )}
            <div className="ai-ideas">
              <span>Ideas:</span>
              {ideas.map((n) => (
                <button
                  key={n}
                  type="button"
                  className="ai-chip"
                  onClick={() =>
                    setFilas((fs) => {
                      const vacia = fs.findIndex((f) => !f.nombre.trim());
                      if (vacia >= 0) return fs.map((f, i) => (i === vacia ? { ...f, nombre: n } : f));
                      return [...fs, filaVacia(n)];
                    })
                  }
                >
                  <Plus size={12} /> {n}
                </button>
              ))}
            </div>
            <div className="ai-filas">
              <div className="ai-fila ai-fila-cab">
                <span>Servicio</span>
                <span>Precio</span>
                <span>Duración</span>
                <span />
              </div>
              {filas.map((f, i) => (
                <div key={i} className="ai-fila">
                  <Input placeholder="Nombre del servicio" value={f.nombre} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)))} />
                  <div className="ai-sufijo">
                    <small>$</small>
                    <Input type="number" min="0" placeholder="0" value={f.precio} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, precio: e.target.value } : x)))} />
                  </div>
                  <div className="ai-sufijo der">
                    <Input type="number" min="5" step="5" placeholder="30" value={f.duracion} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, duracion: e.target.value } : x)))} />
                    <small>min</small>
                  </div>
                  <button
                    type="button"
                    className="ai-quitar"
                    aria-label="Quitar"
                    onClick={() => setFilas(filas.length === 1 ? [filaVacia()] : filas.filter((_, j) => j !== i))}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              <button type="button" className="ai-agregar" onClick={() => setFilas([...filas, filaVacia()])}>
                <Plus size={16} /> Otro servicio
              </button>
            </div>
            {equipo.length > 1 && (
              <div className="ai-asignar">
                <span>¿Quién hace estos servicios?</span>
                {equipo.map((p) => (
                  <label key={p._id} className={`ai-check ${asignarA.includes(p._id) ? "on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={asignarA.includes(p._id)}
                      onChange={() => setAsignarA(asignarA.includes(p._id) ? asignarA.filter((x) => x !== p._id) : [...asignarA, p._id])}
                    />
                    {p.nombre}
                  </label>
                ))}
              </div>
            )}
          </>
        );

      case "horario":
        return (
          <>
            <h3>Tu horario de atención</h3>
            <p className="ai-sub">
              {equipo.length > 1
                ? "Se aplica a todo tu equipo. Después puedes ajustar el de cada profesional en Horarios."
                : "Los días y horas en que te pueden reservar."}
            </p>
            {r.profesionalesConHorario > 0 && (
              <div className="ai-aviso">Ya hay horario guardado. Si guardas, se reemplazan los días que marques.</div>
            )}
            <span className="ai-lbl">Días</span>
            <div className="ai-dias">
              {DIAS.map(([n, t]) => (
                <button
                  key={n}
                  type="button"
                  className={`ai-dia ${horario.dias.includes(n) ? "on" : ""}`}
                  onClick={() =>
                    setHorario({ ...horario, dias: horario.dias.includes(n) ? horario.dias.filter((d) => d !== n) : [...horario.dias, n] })
                  }
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="ai-campos">
              <div className="ai-campo">
                <span>Abre</span>
                <Input type="time" value={horario.horaInicio} onChange={(e) => setHorario({ ...horario, horaInicio: e.target.value })} />
              </div>
              <div className="ai-campo">
                <span>Cierra</span>
                <Input type="time" value={horario.horaFin} onChange={(e) => setHorario({ ...horario, horaFin: e.target.value })} />
              </div>
            </div>
            <label className="ai-switch">
              <input type="checkbox" checked={horario.colacion} onChange={(e) => setHorario({ ...horario, colacion: e.target.checked })} />
              <span>Tomo colación</span>
            </label>
            {horario.colacion && (
              <div className="ai-campos">
                <div className="ai-campo">
                  <span>Desde</span>
                  <Input type="time" value={horario.colacionInicio} onChange={(e) => setHorario({ ...horario, colacionInicio: e.target.value })} />
                </div>
                <div className="ai-campo">
                  <span>Hasta</span>
                  <Input type="time" value={horario.colacionFin} onChange={(e) => setHorario({ ...horario, colacionFin: e.target.value })} />
                </div>
              </div>
            )}
            <div className="ai-campo ai-intervalo">
              <span>Ofrecer horas cada</span>
              <Input type="select" value={horario.duracionBloque} onChange={(e) => setHorario({ ...horario, duracionBloque: e.target.value })}>
                {[15, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} minutos
                  </option>
                ))}
              </Input>
              <small className="ai-ayuda">Ej: cada 30 minutos ofrece 9:00, 9:30, 10:00… siempre que el servicio quepa completo.</small>
            </div>
          </>
        );

      case "modulo": {
        const m = MODULO_POR_TIPO[tipo];
        return (
          <>
            <h3>{m?.titulo}</h3>
            <p className="ai-sub">Estos son los pasos para dejar tus reservas funcionando. Cada uno abre su pantalla.</p>
            <div className="ai-guia">
              {(m?.pasos || []).map(([texto, ruta], i) => (
                <button key={ruta} type="button" className="ai-guia-item" onClick={() => irA(ruta)}>
                  <span className="ai-num">{i + 1}</span>
                  <span>{texto}</span>
                  <ExternalLink size={15} />
                </button>
              ))}
            </div>
            <small className="ai-ayuda">Puedes volver a este asistente cuando quieras con el botón "Completa tu configuración".</small>
          </>
        );
      }

      case "listo":
        return (
          <div className="ai-bienvenida">
            <span className="ai-emoji">🎉</span>
            <h2>¡Tu agenda está lista!</h2>
            <p>Comparte tu link en Instagram y WhatsApp para que te empiecen a reservar.</p>
            <div className="ai-link">
              <span>{linkPublico.replace(/^https?:\/\//, "")}</span>
              <button type="button" onClick={copiarLink}>
                <Copy size={14} /> Copiar
              </button>
              <a href={`/${slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} /> Ver
              </a>
            </div>
            <div className="ai-tips">
              <b>Para que se vea aún mejor:</b>
              <button type="button" onClick={() => irA("/configuracion-empresa")}>
                Sube tu logo y elige tus colores <ExternalLink size={13} />
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  /* ───────────── Botones de cada paso ───────────── */
  const acciones = () => {
    const id = pasoActual.id;
    if (id === "bienvenida") {
      return (
        <>
          <button type="button" className="ai-btn-link" onClick={dejarParaDespues}>
            Lo hago después
          </button>
          <Button color="primary" className="m-0 ai-btn" onClick={siguiente}>
            Comenzar
          </Button>
        </>
      );
    }
    if (id === "listo") {
      return (
        <Button color="primary" className="m-0 ai-btn ml-auto" onClick={terminar}>
          Ir a mi panel
        </Button>
      );
    }
    const guardar = {
      negocio: guardarNegocio,
      servicios: guardarServicios,
      horario: guardarHorario,
      equipo: () => (equipo.length ? siguiente() : Swal.fire("Falta tu equipo", "Agrega al menos un profesional.", "info")),
      modulo: siguiente,
    }[id];
    return (
      <>
        <button type="button" className="ai-btn-link" onClick={anterior} disabled={guardando}>
          <ChevronLeft size={16} /> Atrás
        </button>
        <span className="ai-acc-der">
          {id !== "equipo" && id !== "modulo" && (
            <button type="button" className="ai-btn-link" onClick={siguiente} disabled={guardando}>
              Saltar
            </button>
          )}
          <Button color="primary" className="m-0 ai-btn" onClick={guardar} disabled={guardando || (id === "equipo" && !!nuevoProf)}>
            {guardando ? <Spinner size="sm" /> : id === "equipo" || id === "modulo" ? "Continuar" : "Guardar y seguir"}
          </Button>
        </span>
      </>
    );
  };

  return (
    <div className="ai-fondo" role="dialog" aria-modal="true" aria-label="Configuración inicial">
      <div className="ai-modal">
        <aside className="ai-rail">
          <div className="ai-rail-tit">
            <Rocket size={16} /> Configuración inicial
          </div>
          <ol>
            {PASOS.map((p, i) => (
              <li key={p.id} className={i === paso ? "actual" : i < paso ? "hecho" : ""}>
                <span className="ai-rail-ico">{i < paso ? <Check size={13} /> : <p.icono size={13} />}</span>
                {p.titulo}
              </li>
            ))}
          </ol>
        </aside>
        <div className="ai-main">
          <div className="ai-top">
            <div className="ai-progreso" aria-hidden="true">
              <span style={{ width: `${(paso / (PASOS.length - 1)) * 100}%` }} />
            </div>
            <button type="button" className="ai-cerrar" aria-label="Cerrar y hacerlo después" onClick={dejarParaDespues}>
              <X size={18} />
            </button>
          </div>
          <div className="ai-cuerpo">{contenido()}</div>
          <div className="ai-acciones">{acciones()}</div>
        </div>
      </div>
    </div>
  );
};

export default AsistenteInicio;
