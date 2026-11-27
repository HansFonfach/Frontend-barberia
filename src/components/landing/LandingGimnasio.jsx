import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiClock,
  FiGift,
  FiInstagram,
  FiMail,
  FiMapPin,
  FiMenu,
  FiPhone,
  FiShield,
  FiUser,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { formatearCelular } from "utils/telefono";
import "./landingGimnasio.css";

/**
 * Página pública de los gimnasios (rubro "gimnasio", ej. FocusTrain).
 * Estilo oscuro y monocromático, como su logo (negro y blanco), con el
 * mismo nivel de las otras páginas nuevas. Recibe los datos ya cargados por
 * Landing.jsx (useLandingData): clases, planes de membresía e instructores.
 * Las acciones son las mismas de antes: clase de prueba gratis sin cuenta,
 * contratar plan, iniciar sesión y WhatsApp.
 */
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0];
const clp = (n) => `$${Number(n || 0).toLocaleString("es-CL")}`;
const iniciales = (t = "") =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

// "Lunes a Viernes 08:30 y 19:30 · Sábado 10:00"
const resumenHorario = (bloques = []) => {
  if (!bloques.length) return "Horario a confirmar";
  const porDia = new Map();
  bloques.forEach((b) => {
    if (!porDia.has(b.diaSemana)) porDia.set(b.diaSemana, new Set());
    porDia.get(b.diaSemana).add(b.horaInicio);
  });
  const dias = [...porDia.keys()].sort((a, b) => ORDEN_SEMANA.indexOf(a) - ORDEN_SEMANA.indexOf(b));
  const horas = dias.map((d) => [...porDia.get(d)].sort());
  const grupos = [];
  for (let i = 0; i < dias.length; ) {
    let j = i;
    while (
      j + 1 < dias.length &&
      ORDEN_SEMANA.indexOf(dias[j + 1]) === ORDEN_SEMANA.indexOf(dias[j]) + 1 &&
      horas[j + 1].join() === horas[i].join()
    )
      j++;
    const h = horas[i];
    const textoHoras = h.length === 1 ? h[0] : `${h.slice(0, -1).join(", ")} y ${h[h.length - 1]}`;
    grupos.push(`${i === j ? DIAS[dias[i]] : `${DIAS[dias[i]]} a ${DIAS[dias[j]]}`} ${textoHoras}`);
    i = j + 1;
  }
  return grupos.join(" · ");
};

const LandingGimnasio = ({ empresa, slug, clases = [], planes = [], profesionales = [] }) => {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [diaActivo, setDiaActivo] = useState(() => new Date().getDay());

  const telefono = (empresa?.telefono || "").replace(/\D/g, "");
  const instagram = empresa?.redes?.instagram || "";
  const prueba = () => navigate(`/${slug}/clase-de-prueba`);
  const login = () => navigate(`/${slug}/login`);
  const irA = (id) => {
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const whatsapp = (texto) =>
    telefono && window.open(`https://wa.me/${telefono}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`, "_blank");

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
    const alScroll = () => setScrolled(window.scrollY > 20);
    alScroll();
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, []);

  // Horario de la semana: cada bloque de cada clase, ordenado por hora
  const semana = useMemo(() => {
    const m = new Map(ORDEN_SEMANA.map((d) => [d, []]));
    clases.forEach((c) =>
      (c.horarioSemanal || []).forEach((b) => m.get(b.diaSemana)?.push({ hora: b.horaInicio, clase: c })),
    );
    m.forEach((lista) => lista.sort((a, b) => String(a.hora).localeCompare(String(b.hora))));
    return m;
  }, [clases]);
  const diasConClases = ORDEN_SEMANA.filter((d) => semana.get(d).length);
  const diaMovil = diasConClases.includes(diaActivo) ? diaActivo : diasConClases[0];

  const stats = [
    clases.length > 0 && { valor: clases.length, label: clases.length === 1 ? "Clase" : "Clases" },
    profesionales.length > 0 && { valor: profesionales.length, label: profesionales.length === 1 ? "Instructor" : "Instructores" },
    planes.length > 0 && { valor: planes.length, label: planes.length === 1 ? "Plan" : "Planes" },
  ].filter(Boolean);

  const nav = [
    clases.length > 0 && ["clases", "Clases"],
    diasConClases.length > 0 && ["horario", "Horario"],
    planes.length > 0 && ["planes", "Planes"],
    profesionales.length > 0 && ["equipo", "Equipo"],
    ["contacto", "Contacto"],
  ].filter(Boolean);

  const palabraFondo = (empresa?.nombre || "TRAIN").split(/\s+/)[0].toUpperCase();
  const mapa = empresa?.direccion
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${empresa.direccion} ${empresa.ciudad || ""}`)}`
    : null;

  return (
    <div className="lg">
      {/* ───── Navegación ───── */}
      <header className={`lg-nav ${scrolled || menu ? "lg-nav-solida" : ""}`}>
        <div className="lg-wrap lg-nav-in">
          <button type="button" className="lg-marca" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            {empresa.logo ? <img src={empresa.logo} alt={`Logo de ${empresa.nombre}`} /> : <span>{empresa.nombre}</span>}
          </button>
          <nav className="lg-links" aria-label="Secciones">
            {nav.map(([id, t]) => (
              <button key={id} type="button" onClick={() => irA(id)}>
                {t}
              </button>
            ))}
          </nav>
          <div className="lg-nav-acc">
            <button type="button" className="lg-link" onClick={login}>
              Iniciar sesión
            </button>
            <button type="button" className="lg-btn lg-btn-sm" onClick={prueba}>
              Clase gratis
            </button>
            <button type="button" className="lg-menu" aria-label={menu ? "Cerrar menú" : "Abrir menú"} onClick={() => setMenu((v) => !v)}>
              {menu ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>
        {menu && (
          <div className="lg-movil">
            {nav.map(([id, t]) => (
              <button key={id} type="button" onClick={() => irA(id)}>
                {t}
              </button>
            ))}
            <button type="button" onClick={login}>
              Iniciar sesión
            </button>
          </div>
        )}
      </header>

      {/* ───── Portada ───── */}
      <section className="lg-hero">
        <div className="lg-hero-fondo" aria-hidden="true">
          <span className="lg-hero-palabra">{palabraFondo}</span>
        </div>
        <div className="lg-wrap lg-hero-in">
          <div className="lg-hero-txt">
            <span className="lg-eyebrow">
              <span className="lg-punto" /> {["Gimnasio", empresa.ciudad].filter(Boolean).join(" · ")}
            </span>
            <h1>
              Entrena con <em>foco.</em>
              <br />
              Supera tus límites.
            </h1>
            <p className="lg-lead">
              {empresa.descripcion || "Clases grupales, instructores certificados y el plan que se ajusta a ti. Tu primera clase es gratis."}
            </p>
            <div className="lg-ctas">
              <button type="button" className="lg-btn lg-btn-lg" onClick={prueba}>
                <FiGift /> Agenda tu clase de prueba gratis
              </button>
              {diasConClases.length > 0 && (
                <button type="button" className="lg-btn-sec lg-btn-lg" onClick={() => irA("horario")}>
                  <FiCalendar /> Ver horarios
                </button>
              )}
            </div>
            <p className="lg-nota">Sin tarjeta y sin registro previo: eliges tu clase y listo.</p>
            {stats.length > 0 && (
              <div className="lg-stats">
                {stats.map((s) => (
                  <div key={s.label}>
                    <b>{s.valor}</b>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="lg-hero-visual" aria-hidden="true">
            <div className="lg-hero-logo">
              {empresa.logo ? <img src={empresa.logo} alt="" /> : <span>{iniciales(empresa.nombre)}</span>}
            </div>
            <div className="lg-hero-card lg-hero-card-1">
              <FiGift />
              <span>
                <b>Primera clase gratis</b>
                <small>Agenda en segundos</small>
              </span>
            </div>
            {clases[0] && (
              <div className="lg-hero-card lg-hero-card-2">
                <FiClock />
                <span>
                  <b>{clases[0].nombre}</b>
                  <small>{clases[0].duracion ? `${clases[0].duracion} min` : "Clase grupal"}</small>
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ───── Por qué ───── */}
      <section className="lg-beneficios">
        <div className="lg-wrap lg-beneficios-in">
          {[
            [FiGift, "Clase de prueba gratis", "Agéndala sin crear cuenta ni entregar datos de pago."],
            [FiShield, "Instructores certificados", "Cada clase está guiada por profesionales del área."],
            [FiUsers, "Cupos limitados", "Horarios claros y reserva confirmada al instante."],
          ].map(([Icono, t, d]) => (
            <div key={t} className="lg-beneficio">
              <span className="lg-ico">
                <Icono />
              </span>
              <div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ───── Clases ───── */}
      {clases.length > 0 && (
        <section id="clases" className="lg-sec lg-claro">
          <div className="lg-wrap">
            <div className="lg-tit">
              <span className="lg-eyebrow lg-eyebrow-osc">Clases</span>
              <h2>Encuentra tu entrenamiento</h2>
              <p>Elige la clase que más te acomode y agenda tu prueba gratis.</p>
            </div>
            <div className="lg-clases">
              {clases.map((c) => (
                <article key={c._id} className="lg-clase" style={{ "--c": c.color || "#111" }}>
                  <div className="lg-clase-top">
                    <h3>{c.nombre}</h3>
                    {c.duracion ? <span className="lg-chip">{c.duracion} min</span> : null}
                  </div>
                  {c.descripcion && <p className="lg-clase-desc">{c.descripcion}</p>}
                  <ul className="lg-clase-datos">
                    <li>
                      <FiCalendar /> <span>{resumenHorario(c.horarioSemanal)}</span>
                    </li>
                    {c.instructor && (
                      <li>
                        <FiUser /> <span>{`${c.instructor.nombre || ""} ${c.instructor.apellido || ""}`.trim()}</span>
                      </li>
                    )}
                  </ul>
                  <div className="lg-clase-pie">
                    <span className="lg-clase-precio">
                      {c.precioPaseDiario ? (
                        <>
                          {clp(c.precioPaseDiario)} <small>pase diario</small>
                        </>
                      ) : (
                        <small>Incluida en los planes</small>
                      )}
                    </span>
                    <button type="button" className="lg-flecha" onClick={prueba} aria-label={`Agendar prueba de ${c.nombre}`}>
                      <FiArrowRight />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───── Horario de la semana ───── */}
      {diasConClases.length > 0 && (
        <section id="horario" className="lg-sec lg-claro lg-sec-pegada">
          <div className="lg-wrap">
            <div className="lg-horario-cab">
              <div className="lg-tit">
                <span className="lg-eyebrow lg-eyebrow-osc">Horario</span>
                <h2>Tu semana de entrenamiento</h2>
              </div>
              <div className="lg-dias" role="tablist" aria-label="Día de la semana">
                {diasConClases.map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={diaMovil === d}
                    className={diaMovil === d ? "on" : ""}
                    onClick={() => setDiaActivo(d)}
                  >
                    <span>{DIAS_CORTOS[d]}</span>
                    {d === new Date().getDay() && <small>Hoy</small>}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg-agenda" role="tabpanel">
              <div className="lg-agenda-cab">
                <h3>{DIAS[diaMovil]}</h3>
                <span>
                  {semana.get(diaMovil).length} {semana.get(diaMovil).length === 1 ? "clase" : "clases"}
                </span>
              </div>
              <ul>
                {semana.get(diaMovil).map(({ hora, clase }, i) => {
                  const instructor = clase.instructor ? `${clase.instructor.nombre || ""} ${clase.instructor.apellido || ""}`.trim() : "";
                  return (
                    <li key={`${clase._id}-${hora}-${i}`} className="lg-fila" style={{ "--c": clase.color || "#111" }}>
                      <span className="lg-fila-hora">{hora}</span>
                      <span className="lg-fila-punto" aria-hidden="true" />
                      <span className="lg-fila-txt">
                        <b>{clase.nombre}</b>
                        <small>{[clase.duracion ? `${clase.duracion} min` : "", instructor].filter(Boolean).join(" · ") || "Clase grupal"}</small>
                      </span>
                      <button type="button" className="lg-fila-btn" onClick={prueba}>
                        <span>Clase gratis</span> <FiArrowRight />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ───── Planes ───── */}
      {planes.length > 0 && (
        <section id="planes" className="lg-sec">
          <div className="lg-wrap">
            <div className="lg-tit">
              <span className="lg-eyebrow">Planes</span>
              <h2>Elige tu plan</h2>
              <p>Contrata aquí mismo o escríbenos por WhatsApp si prefieres coordinarlo.</p>
            </div>
            <div className="lg-planes">
              {planes.map((p) => (
                <div key={p._id || p.nombre} className="lg-plan">
                  <h3>{p.nombre}</h3>
                  <div className="lg-plan-precio">
                    <b>{clp(p.precio)}</b>
                    <span>/ {p.duracionDias === 30 ? "mes" : `${p.duracionDias} días`}</span>
                  </div>
                  {p.descripcion && <p className="lg-plan-desc">{p.descripcion}</p>}
                  <ul>
                    {p.clasesIncluidas ? (
                      <li>
                        <FiCheck /> <b>{p.clasesIncluidas}</b>&nbsp;{p.tipoCiclo === "mensual" ? "clases al mes" : "clases en total"}
                      </li>
                    ) : null}
                    {p.duracionDias ? (
                      <li>
                        <FiCheck /> Válido por {p.duracionDias} días desde la activación
                      </li>
                    ) : null}
                  </ul>
                  <button type="button" className="lg-btn lg-btn-bloque" onClick={() => navigate(`/${slug}/contratar-plan?plan=${p._id}`)}>
                    Contratar plan
                  </button>
                  {telefono && (
                    <button
                      type="button"
                      className="lg-link lg-plan-wsp"
                      onClick={() => whatsapp(`Hola! Quiero suscribirme al ${p.nombre} (${clp(p.precio)}) en ${empresa.nombre}.`)}
                    >
                      <FaWhatsapp /> Consultar por WhatsApp
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ───── Equipo ───── */}
      {profesionales.length > 0 && (
        <section id="equipo" className="lg-sec lg-claro">
          <div className="lg-wrap">
            <div className="lg-tit">
              <span className="lg-eyebrow lg-eyebrow-osc">Equipo</span>
              <h2>Quién te entrena</h2>
            </div>
            <div className="lg-equipo">
              {profesionales.map((p) => {
                const foto = p.perfilProfesional?.fotoPerfil?.url;
                const esp = p.perfilProfesional?.especialidades || [];
                const anios = p.perfilProfesional?.aniosExperiencia;
                const nombre = `${p.nombre || ""} ${p.apellido || ""}`.trim();
                return (
                  <div key={p._id} className="lg-pro">
                    <div className="lg-pro-foto">{foto ? <img src={foto} alt={nombre} loading="lazy" /> : <span>{iniciales(nombre)}</span>}</div>
                    <div className="lg-pro-txt">
                      <h3>{nombre}</h3>
                      {anios ? <small>{anios} {anios === 1 ? "año" : "años"} de experiencia</small> : null}
                      {esp.length > 0 && (
                        <div className="lg-tags">
                          {esp.slice(0, 3).map((e) => (
                            <span key={e}>{e}</span>
                          ))}
                        </div>
                      )}
                      {p.descripcion && <p>{p.descripcion}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ───── Llamado final ───── */}
      <section className="lg-cta">
        <div className="lg-wrap lg-cta-in">
          <div>
            <h2>Tu primera clase va por nuestra cuenta</h2>
            <p>Agenda hoy tu clase de prueba gratis, sin compromiso.</p>
          </div>
          <button type="button" className="lg-btn lg-btn-lg" onClick={prueba}>
            Agendar clase gratis <FiArrowRight />
          </button>
        </div>
      </section>

      {/* ───── Contacto ───── */}
      <section id="contacto" className="lg-sec">
        <div className="lg-wrap lg-contacto">
          <div>
            <span className="lg-eyebrow">Contacto</span>
            <h2>Te esperamos</h2>
            <p className="lg-mut">¿Tienes dudas? Escríbenos y te respondemos.</p>
            <div className="lg-contacto-acc">
              {telefono && (
                <button type="button" className="lg-btn lg-btn-wsp" onClick={() => whatsapp("Hola! Quiero información sobre las clases.")}>
                  <FaWhatsapp /> WhatsApp
                </button>
              )}
              {instagram && (
                <a className="lg-btn-sec" href={instagram} target="_blank" rel="noopener noreferrer">
                  <FiInstagram /> Instagram
                </a>
              )}
            </div>
          </div>
          <ul className="lg-datos">
            {empresa.direccion && (
              <li>
                <span className="lg-ico">
                  <FiMapPin />
                </span>
                <div>
                  <small>Dirección</small>
                  <b>{empresa.direccion}</b>
                  {mapa && (
                    <a href={mapa} target="_blank" rel="noopener noreferrer">
                      Cómo llegar →
                    </a>
                  )}
                </div>
              </li>
            )}
            {empresa.horarios && (
              <li>
                <span className="lg-ico">
                  <FiClock />
                </span>
                <div>
                  <small>Horario de atención</small>
                  <b>{empresa.horarios}</b>
                </div>
              </li>
            )}
            {empresa.telefono && (
              <li>
                <span className="lg-ico">
                  <FiPhone />
                </span>
                <div>
                  <small>Teléfono</small>
                  <b>{formatearCelular(empresa.telefono)}</b>
                </div>
              </li>
            )}
            {empresa.correo && (
              <li>
                <span className="lg-ico">
                  <FiMail />
                </span>
                <div>
                  <small>Correo</small>
                  <b>{empresa.correo}</b>
                </div>
              </li>
            )}
          </ul>
        </div>
      </section>

      <footer className="lg-footer">
        <div className="lg-wrap lg-footer-in">
          <span>
            © {new Date().getFullYear()} {empresa.nombre}
          </span>
          <a href="https://www.agendafonfach.cl" target="_blank" rel="noopener noreferrer">
            Reservas con AgendaFonfach
          </a>
        </div>
      </footer>

      {telefono && (
        <button type="button" className="lg-wsp-flotante" aria-label="Escríbenos por WhatsApp" onClick={() => whatsapp("Hola! Quiero información sobre las clases.")}>
          <FaWhatsapp />
        </button>
      )}
    </div>
  );
};

export default LandingGimnasio;
