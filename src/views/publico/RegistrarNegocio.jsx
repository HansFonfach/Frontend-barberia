import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiArrowRight, FiCheck, FiCheckCircle, FiMail, FiShield, FiStar } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import {
  TbBallFootball,
  TbBrush,
  TbBuildingStore,
  TbMassage,
  TbRazor,
  TbScissors,
  TbSparkles,
  TbToolsKitchen2,
} from "react-icons/tb";
import { celularCompleto } from "utils/telefono";
import InputTelefono from "components/InputTelefono";
import LogoAgendaFonfach from "components/marca/LogoAgendaFonfach";
import { postRegistroEmpresa } from "api/empresa";
import "views/publico/principal.css";
import "./registrarNegocio.css";

/**
 * Registro de un negocio nuevo (prueba gratis de 7 días), con el mismo
 * diseño de la página principal. Manda lo mismo de siempre a
 * POST /empresa/registro-negocio (ver registroPublicoEmpresa.js).
 */
const WHATSAPP_URL = `https://wa.me/56975297584?text=${encodeURIComponent(
  "Hola, estoy interesado en probar la agenda para mi negocio",
)}`;

// Valores = rubros del backend (empresa.model.js)
const RUBROS = [
  { valor: "barberia", texto: "Barbería", icono: TbRazor },
  { valor: "peluqueria", texto: "Peluquería", icono: TbScissors },
  { valor: "salon_belleza", texto: "Salón de belleza o uñas", icono: TbBrush },
  { valor: "centro_estetica", texto: "Centro de estética", icono: TbSparkles },
  { valor: "spa", texto: "Spa y masajes", icono: TbMassage },
  { valor: "restaurante", texto: "Bar o restaurante", icono: TbToolsKitchen2 },
  { valor: "cancha", texto: "Cancha de fútbol", icono: TbBallFootball },
  { valor: "otros", texto: "Otro rubro", icono: TbBuildingStore },
];

const BENEFICIOS = [
  "7 días gratis, sin tarjeta de crédito",
  "Tu página de reservas lista para compartir",
  "Recordatorios automáticos a tus clientes",
  "Sin comisiones por reserva y sin permanencia",
];

const PASOS = [
  ["Te llega un correo", "Con tu acceso al panel y los primeros pasos para tu rubro."],
  ["Configuras tu agenda", "Servicios, precios, horarios y tu equipo. Te toma minutos."],
  ["Compartes tu link", "En Instagram o WhatsApp, y las reservas empiezan a llegar."],
];

const RegistrarNegocio = () => {
  const [form, setForm] = useState({
    nombre: "",
    rubro: "",
    nombreContacto: "",
    atiende: true,
    ciudad: "",
    telefono: "",
    correo: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  // Restaurantes y canchas: el dueño solo administra (no atiende como profesional)
  const preguntaAtiende = form.rubro && !["restaurante", "cancha"].includes(form.rubro);

  useEffect(() => {
    document.title = "Crea tu agenda gratis | AgendaFonfach";
    const id = "af-fuente-jakarta";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.rubro) {
      setError("Elige el tipo de negocio.");
      return;
    }
    if (!celularCompleto(form.telefono)) {
      setError("Escribe los 8 números del celular (después del +56 9).");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await postRegistroEmpresa(form);
      setExito(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err?.response?.data?.message || "Ocurrió un error, intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="af rn">
      <header className="rn-nav">
        <div className="af-contenedor rn-nav-in">
          <Link to="/" aria-label="AgendaFonfach, inicio">
            <LogoAgendaFonfach alto={44} />
          </Link>
          <div className="rn-nav-acc">
            <Link to="/" className="rn-volver">
              <FiArrowLeft /> <span>Volver al inicio</span>
            </Link>
            <a className="af-btn af-btn-wsp af-btn-sm" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp /> <span className="rn-solo-pc">¿Dudas?</span>
            </a>
          </div>
        </div>
      </header>

      <main className="af-contenedor rn-grid">
        {/* ───── Formulario ───── */}
        <section className="rn-form-col">
          {exito ? (
            <div className="rn-card rn-exito">
              <span className="rn-exito-ico">
                <FiMail />
              </span>
              <h1>¡Tu negocio está creado!</h1>
              <p>
                Te enviamos tus datos de acceso a <b>{form.correo}</b>. Revisa tu bandeja de entrada y, si no lo ves en
                unos minutos, la carpeta de spam.
              </p>
              <ol className="rn-exito-pasos">
                {PASOS.slice(1).map(([t, d]) => (
                  <li key={t}>
                    <FiCheckCircle />
                    <span>
                      <b>{t}.</b> {d}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="rn-exito-acc">
                <Link to="/" className="af-btn af-btn-sec">
                  Volver al inicio
                </Link>
                <a className="af-btn af-btn-wsp" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp /> Te ayudamos a configurarla
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="rn-titulo">
                <span className="af-pill rn-pill">
                  <span className="af-pill-punto" /> Prueba gratis 7 días
                </span>
                <h1>Crea tu agenda online en minutos</h1>
                <p>Completa estos datos y empieza a recibir reservas hoy mismo. No pedimos tarjeta.</p>
              </div>

              <form className="rn-card" onSubmit={handleSubmit}>
                <div className="rn-bloque">
                  <h2>
                    <span>1</span> Tu negocio
                  </h2>
                  <label className="rn-campo">
                    <span>Nombre del negocio</span>
                    <input
                      name="nombre"
                      placeholder="Ej: Barbería Elite"
                      value={form.nombre}
                      onChange={handleChange}
                      required
                      maxLength={80}
                    />
                  </label>

                  <div className="rn-campo">
                    <span id="rn-rubro">¿Qué tipo de negocio es?</span>
                    <div className="rn-rubros" role="radiogroup" aria-labelledby="rn-rubro">
                      {RUBROS.map(({ valor, texto, icono: Icono }) => (
                        <button
                          key={valor}
                          type="button"
                          role="radio"
                          aria-checked={form.rubro === valor}
                          className={`rn-rubro ${form.rubro === valor ? "on" : ""}`}
                          onClick={() => setForm({ ...form, rubro: valor })}
                        >
                          <Icono />
                          <span>{texto}</span>
                          {form.rubro === valor && <FiCheck className="rn-rubro-check" />}
                        </button>
                      ))}
                    </div>
                    <small className="rn-ayuda">¿Tu rubro no está? Elige "Otro rubro" y lo adaptamos a tu medida.</small>
                  </div>
                </div>

                <div className="rn-bloque">
                  <h2>
                    <span>2</span> Tus datos
                  </h2>
                  <div className="rn-dos">
                    <label className="rn-campo">
                      <span>Tu nombre</span>
                      <input
                        name="nombreContacto"
                        placeholder="Ej: Juan Pérez"
                        value={form.nombreContacto}
                        onChange={handleChange}
                        required
                        maxLength={80}
                        autoComplete="name"
                      />
                    </label>
                    <label className="rn-campo">
                      <span>Ciudad</span>
                      <input
                        name="ciudad"
                        placeholder="Ej: Ovalle"
                        value={form.ciudad}
                        onChange={handleChange}
                        required
                        maxLength={60}
                        autoComplete="address-level2"
                      />
                    </label>
                  </div>

                  {preguntaAtiende && (
                    <div className="rn-campo">
                      <span>¿Tú también atiendes clientes?</span>
                      <div className="rn-seg">
                        {[
                          [true, "Sí, atiendo"],
                          [false, "No, solo administro"],
                        ].map(([valor, texto]) => (
                          <button
                            key={texto}
                            type="button"
                            className={form.atiende === valor ? "on" : ""}
                            aria-pressed={form.atiende === valor}
                            onClick={() => setForm({ ...form, atiende: valor })}
                          >
                            {texto}
                          </button>
                        ))}
                      </div>
                      <small className="rn-ayuda">
                        Si atiendes, apareces como profesional en tu página y te pueden reservar. Si no, solo administras
                        y agregas a tu equipo después.
                      </small>
                    </div>
                  )}

                  <div className="rn-dos">
                    <div className="rn-campo">
                      <span>Celular (WhatsApp)</span>
                      <InputTelefono name="telefono" value={form.telefono} onChange={handleChange} required />
                    </div>
                    <label className="rn-campo">
                      <span>Correo</span>
                      <input
                        type="email"
                        name="correo"
                        placeholder="contacto@negocio.cl"
                        value={form.correo}
                        onChange={handleChange}
                        required
                        autoComplete="email"
                      />
                    </label>
                  </div>
                  <small className="rn-ayuda rn-ayuda-correo">A este correo te llegan tus datos de acceso.</small>
                </div>

                {error && (
                  <div className="rn-error" role="alert">
                    {error}
                  </div>
                )}

                <button type="submit" className="af-btn af-btn-pri af-btn-lg af-btn-bloque" disabled={loading}>
                  {loading ? "Creando tu negocio…" : (
                    <>
                      Crear mi agenda gratis <FiArrowRight />
                    </>
                  )}
                </button>
                <p className="rn-nota">
                  <FiShield /> Sin tarjeta · Sin permanencia · Cancelas cuando quieras
                </p>
              </form>
            </>
          )}
        </section>

        {/* ───── Por qué / qué sigue ───── */}
        <aside className="rn-lado">
          <div className="rn-lado-card">
            <span className="af-eyebrow">Lo que obtienes</span>
            <h2>Todo listo para recibir reservas 24/7</h2>
            <ul className="rn-beneficios">
              {BENEFICIOS.map((b) => (
                <li key={b}>
                  <FiCheck /> {b}
                </li>
              ))}
            </ul>

            <h3>¿Qué pasa después?</h3>
            <ol className="rn-pasos">
              {PASOS.map(([t, d], i) => (
                <li key={t}>
                  <span className="rn-paso-n">{i + 1}</span>
                  <div>
                    <b>{t}</b>
                    <p>{d}</p>
                  </div>
                </li>
              ))}
            </ol>

            <figure className="rn-cita">
              <div className="af-estrellas" aria-label="5 de 5 estrellas">
                {[0, 1, 2, 3, 4].map((i) => (
                  <FiStar key={i} />
                ))}
              </div>
              <blockquote>
                “Con AgendaFonfach, la mayoría de las reservas se hacen solas y hoy casi no tengo que contestar mensajes.”
              </blockquote>
              <figcaption>Ale Robledo · La Santa Barbería</figcaption>
            </figure>
          </div>
        </aside>
      </main>
    </div>
  );
};

export default RegistrarNegocio;
