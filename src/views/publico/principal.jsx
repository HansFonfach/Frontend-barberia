import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiBarChart2,
  FiBell,
  FiCheck,
  FiChevronDown,
  FiClock,
  FiDollarSign,
  FiGift,
  FiHeadphones,
  FiInstagram,
  FiLink,
  FiMenu,
  FiMessageCircle,
  FiMoon,
  FiPercent,
  FiRefreshCw,
  FiRepeat,
  FiShield,
  FiSliders,
  FiSmartphone,
  FiStar,
  FiTag,
  FiUserCheck,
  FiUsers,
  FiX,
  FiXCircle,
  FiZap,
  FiMapPin,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import {
  TbBallFootball,
  TbBarbell,
  TbBrush,
  TbMassage,
  TbNeedle,
  TbRazor,
  TbScissors,
  TbSparkles,
  TbStethoscope,
  TbToolsKitchen2,
} from "react-icons/tb";
import LogoAgendaFonfach from "components/marca/LogoAgendaFonfach";
import NegociosLanding from "./NegociosLanding";
import { SITIO, useSeo } from "utils/seo";
import "./principal.css";

/* =====================================================
   Datos de la página
===================================================== */
const WHATSAPP_NUMBER = "56975297584";
const wa = (mensaje) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;
const WHATSAPP_URL = wa("Hola, estoy interesado en probar la agenda para mi negocio");
const WHATSAPP_URL_PLAN_NEGOCIO = wa(
  "Hola, tengo un negocio con 6 o más profesionales (o varias sucursales) y quiero cotizar el Plan Negocio",
);
const WHATSAPP_URL_A_MEDIDA = wa("Hola, mi negocio es de otro rubro y quiero una agenda a la medida");
const REGISTRO = "/registro-negocio";

const RUBROS = [
  { nombre: "Barberías", icono: TbRazor },
  { nombre: "Peluquerías", icono: TbScissors },
  { nombre: "Centros de estética", icono: TbSparkles },
  { nombre: "Salones de uñas", icono: TbBrush },
  { nombre: "Spa y masajes", icono: TbMassage },
  { nombre: "Estudios de tatuaje", icono: TbNeedle },
  { nombre: "Consultas y salud", icono: TbStethoscope },
  { nombre: "Gimnasios y clases", icono: TbBarbell },
  { nombre: "Restaurantes y bares", icono: TbToolsKitchen2 },
  { nombre: "Canchas", icono: TbBallFootball },
];

const ANTES = [
  "Respondes “¿tienes hora?” hasta tarde en la noche",
  "Te cancelan a última hora y el espacio queda vacío",
  "Clientes que olvidan su hora y no llegan",
  "La agenda vive en un cuaderno o en las notas del celular",
  "No sabes cuánto ganaste este mes ni quién vuelve",
];
const DESPUES = [
  "Tus clientes reservan solos, a cualquier hora, desde tu link",
  "La lista de espera avisa al siguiente cuando alguien cancela",
  "Recordatorios automáticos antes de cada hora",
  "La agenda de todo tu equipo en un solo panel",
  "Ingresos, cancelaciones y clientes frecuentes al día",
];

const PASOS = [
  {
    n: "01",
    titulo: "Crea tu negocio",
    texto: "Carga tus servicios, precios, profesionales y horarios. Te toma minutos y no necesitas saber de tecnología.",
    etiqueta: "Listo en minutos",
  },
  {
    n: "02",
    titulo: "Comparte tu link",
    texto: "Recibes tu página de reservas propia. Ponla en tu Instagram, en tu WhatsApp o en Google.",
    etiqueta: "agendafonfach.cl/tu-negocio",
  },
  {
    n: "03",
    titulo: "Las reservas llegan solas",
    texto: "Tus clientes eligen servicio, profesional y hora. Les llegan la confirmación y el recordatorio. Tú solo atiendes.",
    etiqueta: "24/7, sin contestar mensajes",
  },
];

const EXTRAS = [
  { icono: FiRefreshCw, titulo: "Lista de espera automática", texto: "Si alguien cancela, avisamos al siguiente interesado." },
  { icono: FiStar, titulo: "Puntos y canjes", texto: "Tus clientes suman en cada visita y canjean premios que tú eliges." },
  { icono: FiRepeat, titulo: "Aviso para volver", texto: "Detectamos cuándo le toca volver a cada cliente y se lo recordamos." },
  { icono: FiDollarSign, titulo: "Abono al reservar", texto: "Pide un abono para asegurar la hora. Tú decides si es obligatorio." },
  { icono: FiGift, titulo: "Giftcards", texto: "Vende giftcards de un servicio o de un monto, listas para regalar." },
  { icono: FiUsers, titulo: "Suscripciones y membresías", texto: "Planes mensuales para tus clientes más fieles." },
  { icono: FiTag, titulo: "Códigos de descuento", texto: "Crea promociones y campañas con códigos propios." },
  { icono: FiSliders, titulo: "Tus reglas", texto: "Define con cuánta anticipación se reserva y hasta cuándo se puede cancelar." },
  { icono: FiMoon, titulo: "Horarios y vacaciones", texto: "Bloquea ratos, agrega horas extra y marca vacaciones o feriados." },
  { icono: FiUserCheck, titulo: "Con o sin cuenta", texto: "Reserva rápida como invitado, o con cuenta para sumar beneficios." },
];

const RAZONES = [
  { icono: FiPercent, titulo: "0% de comisión", texto: "Pagas un plan mensual fijo. Cada reserva y cada peso son tuyos." },
  { icono: FiSmartphone, titulo: "Sin apps que descargar", texto: "Tus clientes reservan desde el navegador del celular o el computador." },
  { icono: FiHeadphones, titulo: "Soporte por WhatsApp", texto: "Hablas directo con una persona, no con un bot ni un formulario." },
  { icono: FiMapPin, titulo: "Hecho en Chile", texto: "Pensado para negocios chilenos: pesos, WhatsApp y celulares +56 9." },
  { icono: FiShield, titulo: "Sin permanencia", texto: "Pruébalo 7 días gratis y quédate solo si te sirve." },
  { icono: FiZap, titulo: "A la medida de tu rubro", texto: "¿Tu negocio es distinto? Configuramos la agenda según cómo trabajas tú." },
];

const TESTIMONIO = {
  negocio: "La Santa Barbería",
  autor: "Ale Robledo",
  cita:
    "Antes me llegaban decenas de WhatsApp y llamadas todos los días. Perdía mucho tiempo respondiendo y agendando a mano, incluso en la noche. Con AgendaFonfach, la mayoría de las reservas se hacen solas y hoy casi no tengo que contestar mensajes.",
};

const PLANES = [
  {
    nombre: "Plan Solo",
    subtitulo: "1 profesional",
    precio: "29.990",
    destacado: false,
    cta: "Comenzar prueba gratis",
    href: REGISTRO,
    incluye: [
      "Reservas ilimitadas",
      "Sistema de puntos y canjes",
      "Lista de espera automática",
      "Recordatorios inteligentes de reposición",
      "Notificaciones por email",
      "Panel de administración completo",
      "Reserva como invitado o registrado",
      "Sin comisiones por reserva",
    ],
  },
  {
    nombre: "Plan Equipo",
    subtitulo: "1 a 3 profesionales",
    precio: "44.990",
    destacado: true,
    badge: "Más elegido",
    cta: "Comenzar prueba gratis",
    href: REGISTRO,
    incluye: [
      "Todo lo del Plan Solo",
      "Hasta 3 profesionales",
      "Notificaciones por WhatsApp (cliente y profesional)",
      "Suscripciones y membresías para tus clientes",
      "Recordatorios por WhatsApp + email",
    ],
  },
  {
    nombre: "Plan Negocio",
    subtitulo: "3+ profesionales",
    precio: null,
    destacado: false,
    cta: "Conversemos por WhatsApp",
    externo: WHATSAPP_URL_PLAN_NEGOCIO,
    incluye: [
      "Todo lo del Plan Equipo",
      "Profesionales ilimitados",
      "WhatsApp sin límite de conversaciones",
      "Múltiples sucursales",
      "Estadísticas avanzadas",
      "Soporte prioritario",
    ],
  },
];

const planesConPrecio = PLANES.filter((p) => p.precio);
const planesSinPrecio = PLANES.filter((p) => !p.precio);

const FAQS = [
  {
    p: "¿Qué es AgendaFonfach?",
    r: "Es una agenda online y sistema de reservas para negocios que trabajan con horas. Tu negocio tiene su propia página, donde tus clientes ven servicios, precios y horarios disponibles y reservan solos, las 24 horas, sin llamadas ni mensajes.",
  },
  {
    p: "¿Para qué tipo de negocios sirve?",
    r: "Para barberías, peluquerías, salones de belleza, salones de uñas, centros de estética, spas, masajes, estudios de tatuajes, consultas, clínicas dentales, gimnasios, restaurantes y canchas: cualquier negocio que agende horas, clases, mesas o canchas. Y si tu rubro no aparece, lo creamos a la medida de tu negocio.",
  },
  {
    p: "¿Cuánto cuesta la agenda online?",
    r: `${planesConPrecio.map((p) => `${p.nombre}: $${p.precio} al mes (${p.subtitulo})`).join(". ")}.${
      planesSinPrecio.length ? ` ${planesSinPrecio.map((p) => p.nombre).join(" y ")}: precio a convenir.` : ""
    } Todos sin comisiones por reserva.`,
  },
  {
    p: "¿Cobran comisión por cada reserva?",
    r: "No. Pagas un plan mensual fijo y todas las reservas son tuyas, sin comisiones.",
  },
  {
    p: "¿Mis clientes reciben recordatorios de su hora?",
    r: "Sí. Todos los planes incluyen notificaciones por email y, desde el Plan Equipo, avisos y recordatorios por WhatsApp para el cliente y el profesional.",
  },
  {
    p: "¿Mis clientes tienen que descargar una aplicación?",
    r: "No. Reservan desde el navegador del celular o del computador, como invitados o creando su cuenta.",
  },
  {
    p: "¿Puedo probarlo gratis?",
    r: "Sí, tienes 7 días gratis para probar la agenda con tu negocio. Si tienes dudas, escríbenos por WhatsApp.",
  },
  {
    p: "¿En qué ciudades funciona?",
    r: "En todo Chile. Puedes ver los negocios que ya reciben reservas online, ordenados por ciudad y rubro, en el directorio de",
    link: { to: "/negocios", texto: "negocios por ciudad" },
  },
];

const DESCRIPCION_SEO =
  "Sistema de reservas y agenda online para barberías, peluquerías, centros de estética, salones de uñas y cualquier negocio que trabaje con horas en Chile. Reservas 24/7, recordatorios por WhatsApp y sin comisiones.";

/* =====================================================
   Utilidades
===================================================== */
// Fuente de la landing (solo se carga en esta página)
const useFuenteLanding = () => {
  useEffect(() => {
    const id = "af-fuente-jakarta";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);
  }, []);
};

// Aparición suave de las secciones al hacer scroll
const useAparecer = () => {
  useEffect(() => {
    const raiz = document.querySelector(".af");
    if (!raiz) return undefined;
    const elementos = raiz.querySelectorAll("[data-aparecer]");
    if (!("IntersectionObserver" in window)) {
      elementos.forEach((el) => el.classList.add("af-visto"));
      return undefined;
    }
    raiz.classList.add("af-js");
    const observador = new IntersectionObserver(
      (entradas) =>
        entradas.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("af-visto");
            observador.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    elementos.forEach((el) => observador.observe(el));
    return () => observador.disconnect();
  }, []);
};

const Encabezado = ({ eyebrow, titulo, texto, claro }) => (
  <div className={`af-enc ${claro ? "af-enc-claro" : ""}`} data-aparecer>
    {eyebrow && <span className="af-eyebrow">{eyebrow}</span>}
    <h2>{titulo}</h2>
    {texto && <p>{texto}</p>}
  </div>
);

/* =====================================================
   Maqueta del producto (hero)
===================================================== */
const HORAS = ["10:00", "11:00", "12:30", "15:00", "16:30", "18:00"];

const MaquetaHero = () => {
  const [hora, setHora] = useState(4);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => setHora((h) => (h + 1) % HORAS.length), 2600);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="af-maqueta" aria-hidden="true">
      {/* Panel del negocio */}
      <div className="af-panel">
        <div className="af-panel-barra">
          <span />
          <span />
          <span />
          <em>Agenda de hoy</em>
        </div>
        <div className="af-panel-cuerpo">
          <div className="af-panel-kpis">
            <div>
              <small>Reservas hoy</small>
              <b>12</b>
            </div>
            <div>
              <small>Por confirmar</small>
              <b>2</b>
            </div>
            <div>
              <small>Confirmadas</small>
              <b>10</b>
            </div>
          </div>
          <ul className="af-panel-lista">
            {[
              ["09:30", "Matías R.", "Corte clásico", "azul"],
              ["10:30", "Fernanda S.", "Manicure gel", "naranjo"],
              ["11:30", "Diego P.", "Corte + barba", "verde"],
              ["13:00", "Camila T.", "Limpieza facial", "azul"],
            ].map(([h, n, s, c]) => (
              <li key={h} className={`af-c-${c}`}>
                <span className="af-panel-hora">{h}</span>
                <span className="af-panel-txt">
                  <b>{n}</b>
                  <small>{s}</small>
                </span>
                <FiCheck />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Celular con la página de reservas */}
      <div className="af-cel">
        <div className="af-cel-notch" />
        <div className="af-cel-pantalla">
          <div className="af-cel-negocio">
            <span className="af-cel-logo">LS</span>
            <div>
              <b>La Santa Barbería</b>
              <small>Elige tu hora</small>
            </div>
          </div>
          <div className="af-cel-servicio">
            <span>Corte + barba</span>
            <small>45 min</small>
          </div>
          <div className="af-cel-dias">
            {[
              ["Lun", 8],
              ["Mar", 9],
              ["Mié", 10],
              ["Jue", 11],
            ].map(([d, n], i) => (
              <span key={d} className={i === 2 ? "on" : ""}>
                <small>{d}</small>
                {n}
              </span>
            ))}
          </div>
          <div className="af-cel-horas">
            {HORAS.map((h, i) => (
              <span key={h} className={i === hora ? "on" : ""}>
                {h}
              </span>
            ))}
          </div>
          <div className="af-cel-boton">
            Reservar {HORAS[hora]} <FiArrowRight />
          </div>
        </div>
      </div>

      {/* Avisos flotantes */}
      <div className="af-toast af-toast-1">
        <span className="af-toast-ico af-toast-wsp">
          <FaWhatsapp />
        </span>
        <span>
          <b>Recordatorio enviado</b>
          <small>Mañana 16:30 · Diego P.</small>
        </span>
      </div>
      <div className="af-toast af-toast-2">
        <span className="af-toast-ico">
          <FiBell />
        </span>
        <span>
          <b>Nueva reserva</b>
          <small>Corte + barba · reservada a las 23:41</small>
        </span>
      </div>
    </div>
  );
};

/* =====================================================
   Mini ilustraciones de las funciones principales
===================================================== */
const IluPagina = () => (
  <div className="af-ilu af-ilu-pagina" aria-hidden="true">
    <div className="af-ilu-url">
      <FiLink /> agendafonfach.cl/<b>tu-negocio</b>
    </div>
    <div className="af-ilu-mini">
      <div className="af-ilu-mini-hero">
        <span className="af-ilu-mini-logo" />
        <span className="af-ilu-linea" style={{ width: "46%" }} />
        <span className="af-ilu-linea af-ilu-linea-tenue" style={{ width: "30%" }} />
        <span className="af-ilu-mini-cta">Reservar hora</span>
      </div>
      <div className="af-ilu-mini-servicios">
        {[
          ["Corte de pelo", "30 min"],
          ["Corte + barba", "45 min"],
          ["Perfilado de cejas", "15 min"],
        ].map(([s, t]) => (
          <div key={s}>
            <span>{s}</span>
            <small>{t}</small>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const IluWhatsapp = () => (
  <div className="af-ilu af-ilu-chat" aria-hidden="true">
    <div className="af-burbuja">
      <b>AgendaFonfach</b>
      ¡Hola Diego! Te recordamos tu hora de <strong>mañana a las 16:30</strong> en La Santa Barbería. ¡Te esperamos!
      <small>16:30 ✓✓</small>
    </div>
    <div className="af-burbuja af-burbuja-tu">
      ¡Perfecto, ahí estaré! 🙌<small>16:32</small>
    </div>
  </div>
);

const IluEquipo = () => (
  <div className="af-ilu af-ilu-equipo" aria-hidden="true">
    {[
      ["Ale", [1, 3, 4], "azul"],
      ["Nico", [0, 2, 5], "naranjo"],
      ["Vale", [1, 2, 4], "verde"],
    ].map(([n, ocupadas, c]) => (
      <div key={n} className="af-ilu-col">
        <span className={`af-ilu-avatar af-c-${c}`}>{n[0]}</span>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`af-ilu-bloque ${ocupadas.includes(i) ? `on af-c-${c}` : ""}`} />
        ))}
      </div>
    ))}
  </div>
);

const IluEstadisticas = () => (
  <div className="af-ilu af-ilu-stats" aria-hidden="true">
    <div className="af-ilu-barras">
      {[38, 52, 46, 64, 58, 76, 88].map((h, i) => (
        <span key={i} style={{ height: `${h}%` }} className={i === 6 ? "on" : ""} />
      ))}
    </div>
    <div className="af-ilu-stats-txt">
      <span>
        <small>Ingresos del mes</small>
        <b>Al día</b>
      </span>
      <span>
        <small>Clientes frecuentes</small>
        <b>Top 10</b>
      </span>
    </div>
  </div>
);

/* =====================================================
   PÁGINA
===================================================== */
const LandingPage = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  useFuenteLanding();
  useAparecer();

  useEffect(() => {
    const alScroll = () => setScrolled(window.scrollY > 20);
    alScroll();
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuAbierto ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuAbierto]);

  // ───── SEO de la página principal ─────
  useSeo({
    titulo: "AgendaFonfach | Agenda online y reservas para barberías y salones en Chile",
    descripcion: DESCRIPCION_SEO,
    canonical: `${SITIO}/`,
    imagen: `${SITIO}/agendafonfach-logo.png`,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${SITIO}/#organizacion`,
          name: "AgendaFonfach",
          url: `${SITIO}/`,
          logo: `${SITIO}/agendafonfach-logo.png`,
          sameAs: ["https://www.instagram.com/hans.fonfach"],
        },
        {
          "@type": "WebSite",
          "@id": `${SITIO}/#sitio`,
          name: "AgendaFonfach",
          url: `${SITIO}/`,
          inLanguage: "es-CL",
          publisher: { "@id": `${SITIO}/#organizacion` },
        },
        {
          "@type": "SoftwareApplication",
          name: "AgendaFonfach",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: `${SITIO}/`,
          description: DESCRIPCION_SEO,
          offers: planesConPrecio.map((p) => ({
            "@type": "Offer",
            name: p.nombre,
            price: p.precio.replace(/\./g, ""),
            priceCurrency: "CLP",
          })),
        },
        {
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.p,
            acceptedAnswer: {
              "@type": "Answer",
              text: f.link ? `${f.r} ${f.link.texto}: ${SITIO}${f.link.to}` : f.r,
            },
          })),
        },
      ],
    },
  });

  const cerrarMenu = () => setMenuAbierto(false);
  const enlacesNav = [
    ["#como-funciona", "Cómo funciona"],
    ["#funcionalidades", "Funciones"],
    ["#por-que", "Por qué elegirnos"],
    ["#planes", "Planes"],
    ["#preguntas-frecuentes", "Preguntas"],
  ];

  return (
    <div className="af">
      {/* ───────────── Navegación ───────────── */}
      <header className={`af-nav af-nav-solida ${scrolled || menuAbierto ? "af-nav-sombra" : ""}`}>
        <div className="af-contenedor af-nav-in">
          <Link to="/" className="af-nav-marca" aria-label="AgendaFonfach, inicio" onClick={cerrarMenu}>
            <LogoAgendaFonfach alto={48} />
          </Link>
          <nav className="af-nav-links" aria-label="Secciones">
            {enlacesNav.map(([href, txt]) => (
              <a key={href} href={href}>
                {txt}
              </a>
            ))}
          </nav>
          <div className="af-nav-acc">
            <a className="af-nav-wsp" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
              <FaWhatsapp />
              <span>Hablar con ventas</span>
            </a>
            <Link to={REGISTRO} className="af-btn af-btn-pri af-btn-sm">
              Prueba gratis
            </Link>
            <button
              type="button"
              className="af-nav-menu"
              aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={menuAbierto}
              onClick={() => setMenuAbierto((v) => !v)}
            >
              {menuAbierto ? <FiX /> : <FiMenu />}
            </button>
          </div>
        </div>
        {menuAbierto && (
          <div className="af-nav-movil">
            {enlacesNav.map(([href, txt]) => (
              <a key={href} href={href} onClick={cerrarMenu}>
                {txt}
              </a>
            ))}
            <Link to={REGISTRO} className="af-btn af-btn-pri af-btn-bloque" onClick={cerrarMenu}>
              Comenzar prueba gratis <FiArrowRight />
            </Link>
            <a className="af-btn af-btn-wsp af-btn-bloque" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp /> Escríbenos por WhatsApp
            </a>
          </div>
        )}
      </header>

      <main>
        {/* ───────────── Hero ───────────── */}
        <section className="af-hero">
          <div className="af-hero-fondo" aria-hidden="true" />
          <div className="af-contenedor af-hero-in">
            <div className="af-hero-txt">
              <span className="af-pill">
                <span className="af-pill-punto" /> Agenda online para cualquier negocio con hora agendada
              </span>
              <h1>
                Tu agenda llena, <span className="af-resalte">sin contestar un solo WhatsApp.</span>
              </h1>
              <p className="af-hero-lead">
                AgendaFonfach es el sistema de reservas para barberías, peluquerías, centros de estética, salones de
                uñas y cualquier negocio que trabaje con horas. Tus clientes reservan solos las 24 horas, reciben
                recordatorios automáticos y vuelven más seguido. ¿Tu rubro es distinto? Lo creamos a tu medida.
              </p>
              <div className="af-hero-ctas">
                <Link to={REGISTRO} className="af-btn af-btn-pri af-btn-lg">
                  Prueba 7 días gratis <FiArrowRight />
                </Link>
                <a className="af-btn af-btn-vidrio af-btn-lg" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp /> Hablar por WhatsApp
                </a>
              </div>
              <ul className="af-hero-checks">
                <li>
                  <FiCheck /> Sin tarjeta de crédito
                </li>
                <li>
                  <FiCheck /> 0% comisión por reserva
                </li>
                <li>
                  <FiCheck /> Sin permanencia
                </li>
              </ul>
            </div>
            <MaquetaHero />
          </div>

          {/* Rubros */}
          <div className="af-contenedor af-rubros" data-aparecer>
            <p>Para cualquier negocio que viva de su agenda</p>
            <div className="af-rubros-cinta">
              <div className="af-rubros-pista">
                {[...RUBROS, ...RUBROS].map(({ nombre, icono: Icono }, i) => (
                  <span key={`${nombre}-${i}`} className="af-rubro" aria-hidden={i >= RUBROS.length ? true : undefined}>
                    <Icono /> {nombre}
                  </span>
                ))}
              </div>
            </div>
            <a className="af-rubro-medida" href={WHATSAPP_URL_A_MEDIDA} target="_blank" rel="noopener noreferrer">
              <FiSliders /> ¿No ves tu rubro? <b>Lo creamos a la medida de tu negocio</b> <FiArrowRight />
            </a>
          </div>
        </section>

        {/* ───────────── Antes / después ───────────── */}
        <section className="af-seccion">
          <div className="af-contenedor">
            <Encabezado
              eyebrow="El problema"
              titulo="Tu talento está en atender, no en contestar mensajes"
              texto="Cada hora que pasas coordinando por WhatsApp es una hora que no estás atendiendo ni descansando. Así cambia tu día."
            />
            <div className="af-compara">
              <div className="af-compara-card af-compara-antes" data-aparecer>
                <h3>
                  <FiXCircle /> Sin agenda online
                </h3>
                <ul>
                  {ANTES.map((t) => (
                    <li key={t}>
                      <FiX /> {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="af-compara-card af-compara-despues" data-aparecer>
                <h3 className="af-compara-logo">
                  <span>Con</span> <LogoAgendaFonfach alto={36} />
                </h3>
                <ul>
                  {DESPUES.map((t) => (
                    <li key={t}>
                      <FiCheck /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ───────────── Cómo funciona ───────────── */}
        <section id="como-funciona" className="af-seccion af-seccion-suave">
          <div className="af-contenedor">
            <Encabezado
              eyebrow="Cómo funciona"
              titulo="De cero a recibir reservas, hoy mismo"
              texto="Sin instalaciones, sin capacitaciones eternas y sin contratos. Tres pasos y tu negocio ya está online."
            />
            <ol className="af-pasos">
              {PASOS.map((p) => (
                <li key={p.n} className="af-paso" data-aparecer>
                  <span className="af-paso-n">{p.n}</span>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                  <span className="af-paso-etiqueta">{p.etiqueta}</span>
                </li>
              ))}
            </ol>
            <div className="af-centro" data-aparecer>
              <Link to={REGISTRO} className="af-btn af-btn-pri af-btn-lg">
                Crear mi agenda gratis <FiArrowRight />
              </Link>
              <small className="af-nota">7 días gratis · No pedimos tarjeta</small>
            </div>
          </div>
        </section>

        {/* ───────────── Funcionalidades ───────────── */}
        <section id="funcionalidades" className="af-seccion">
          <div className="af-contenedor">
            <Encabezado
              eyebrow="Funcionalidades"
              titulo="Todo lo que tu negocio necesita, en un solo lugar"
              texto="Desde la primera reserva hasta que tu cliente vuelve: AgendaFonfach se encarga del trabajo repetitivo."
            />
            <div className="af-bento">
              <article className="af-bento-card af-bento-ancha" data-aparecer>
                <div className="af-bento-txt">
                  <span className="af-bento-ico">
                    <FiLink />
                  </span>
                  <h3>Tu propia página de reservas</h3>
                  <p>
                    Servicios, precios, profesionales y horarios disponibles en una página con tu logo y tus colores.
                    Compártela en Instagram, WhatsApp o Google y empieza a recibir reservas.
                  </p>
                </div>
                <IluPagina />
              </article>
              <article className="af-bento-card" data-aparecer>
                <div className="af-bento-txt">
                  <span className="af-bento-ico af-ico-verde">
                    <FiMessageCircle />
                  </span>
                  <h3>Recordatorios automáticos</h3>
                  <p>Confirmación y recordatorio por correo y WhatsApp. Menos olvidos, menos horas perdidas.</p>
                </div>
                <IluWhatsapp />
              </article>
              <article className="af-bento-card" data-aparecer>
                <div className="af-bento-txt">
                  <span className="af-bento-ico af-ico-naranjo">
                    <FiUsers />
                  </span>
                  <h3>La agenda de todo tu equipo</h3>
                  <p>Cada profesional con sus servicios y horarios. Tú ves todo desde un panel.</p>
                </div>
                <IluEquipo />
              </article>
              <article className="af-bento-card af-bento-ancha af-bento-invertida" data-aparecer>
                <div className="af-bento-txt">
                  <span className="af-bento-ico af-ico-morado">
                    <FiBarChart2 />
                  </span>
                  <h3>Estadísticas para decidir mejor</h3>
                  <p>
                    Ingresos del mes, servicios más pedidos, horas que más se cancelan y los clientes que más
                    reservan. Datos reales de tu negocio, sin planillas.
                  </p>
                </div>
                <IluEstadisticas />
              </article>
            </div>

            <div className="af-extras">
              {EXTRAS.map(({ icono: Icono, titulo, texto }) => (
                <div key={titulo} className="af-extra" data-aparecer>
                  <span className="af-extra-ico">
                    <Icono />
                  </span>
                  <div>
                    <h4>{titulo}</h4>
                    <p>{texto}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ───────────── A la medida ───────────── */}
        <section className="af-medida-seccion">
          <div className="af-contenedor">
            <div className="af-medida" data-aparecer>
              <div className="af-medida-txt">
                <span className="af-eyebrow">Para cualquier tipo de negocio</span>
                <h2>¿Tu rubro no aparece? Lo creamos a la medida.</h2>
                <p>
                  AgendaFonfach sirve para cualquier negocio que trabaje con horas, turnos, clases, mesas o
                  canchas. Si tu rubro es distinto, adaptamos la agenda a tu forma de trabajar: tus servicios, tus
                  tiempos y tus reglas.
                </p>
                <ul className="af-medida-lista">
                  <li>
                    <FiCheck /> Servicios, duraciones y precios a tu manera
                  </li>
                  <li>
                    <FiCheck /> Reglas de reserva, abonos y cancelación propias
                  </li>
                  <li>
                    <FiCheck /> Te ayudamos a configurarlo por WhatsApp
                  </li>
                </ul>
                <div className="af-hero-ctas">
                  <a className="af-btn af-btn-pri af-btn-lg" href={WHATSAPP_URL_A_MEDIDA} target="_blank" rel="noopener noreferrer">
                    <FaWhatsapp /> Cuéntanos de tu negocio
                  </a>
                  <Link to={REGISTRO} className="af-btn af-btn-sec af-btn-lg">
                    Crear mi agenda gratis <FiArrowRight />
                  </Link>
                </div>
              </div>
              <div className="af-medida-rubros" aria-hidden="true">
                {RUBROS.slice(0, 8).map(({ nombre, icono: Icono }) => (
                  <span key={nombre}>
                    <Icono /> {nombre}
                  </span>
                ))}
                <span className="af-medida-tuyo">
                  <FiSliders /> Tu rubro
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ───────────── Por qué elegirnos + testimonio ───────────── */}
        <section id="por-que" className="af-seccion af-seccion-oscura">
          <div className="af-oscura-brillo" aria-hidden="true" />
          <div className="af-contenedor">
            <Encabezado
              claro
              eyebrow="Por qué AgendaFonfach"
              titulo="Un software serio, con trato cercano"
              texto="Tecnología profesional para que tu negocio se vea y funcione como los grandes, con el apoyo de una persona real."
            />
            <div className="af-razones">
              {RAZONES.map(({ icono: Icono, titulo, texto }) => (
                <div key={titulo} className="af-razon" data-aparecer>
                  <span className="af-razon-ico">
                    <Icono />
                  </span>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </div>
              ))}
            </div>

            <figure className="af-testimonio" data-aparecer>
              <div className="af-estrellas" aria-label="5 de 5 estrellas">
                {[0, 1, 2, 3, 4].map((i) => (
                  <FiStar key={i} />
                ))}
              </div>
              <blockquote>“{TESTIMONIO.cita}”</blockquote>
              <figcaption>
                <span className="af-testimonio-avatar">
                  {TESTIMONIO.autor
                    .split(" ")
                    .map((p) => p[0])
                    .join("")}
                </span>
                <span>
                  <b>{TESTIMONIO.autor}</b>
                  <small>{TESTIMONIO.negocio}</small>
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* ───────────── Negocios reales ───────────── */}
        <NegociosLanding />

        {/* ───────────── Planes ───────────── */}
        <section id="planes" className="af-seccion af-seccion-suave">
          <div className="af-contenedor">
            <Encabezado
              eyebrow="Planes · Precio de lanzamiento"
              titulo="Un precio fijo, sin comisiones ni sorpresas"
              texto="Todos los planes parten con 7 días gratis. Sin tarjeta y sin permanencia: si no te convence, no pagas nada."
            />
            <div className="af-planes">
              {PLANES.map((p) => (
                <div key={p.nombre} className={`af-plan ${p.destacado ? "af-plan-destacado" : ""}`} data-aparecer>
                  {p.badge && (
                    <span className="af-plan-badge">
                      <FiStar /> {p.badge}
                    </span>
                  )}
                  <h3>{p.nombre}</h3>
                  <p className="af-plan-sub">{p.subtitulo}</p>
                  <div className="af-plan-precio">
                    {p.precio ? (
                      <>
                        <span className="af-plan-moneda">$</span>
                        <span className="af-plan-monto">{p.precio}</span>
                        <span className="af-plan-periodo">/mes</span>
                      </>
                    ) : (
                      <span className="af-plan-monto af-plan-monto-txt">A tu medida</span>
                    )}
                  </div>
                  {p.externo ? (
                    <a className={`af-btn af-btn-bloque ${p.destacado ? "af-btn-pri" : "af-btn-sec"}`} href={p.externo} target="_blank" rel="noopener noreferrer">
                      {p.cta} <FiArrowRight />
                    </a>
                  ) : (
                    <Link to={p.href} className={`af-btn af-btn-bloque ${p.destacado ? "af-btn-pri" : "af-btn-sec"}`}>
                      {p.cta} <FiArrowRight />
                    </Link>
                  )}
                  <ul className="af-plan-lista">
                    {p.incluye.map((item) => (
                      <li key={item}>
                        <FiCheck /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="af-planes-nota" data-aparecer>
              <FiShield /> Sin permanencia · 7 días gratis · Soporte por WhatsApp incluido en todos los planes
            </p>
          </div>
        </section>

        {/* ───────────── Preguntas frecuentes ───────────── */}
        <section id="preguntas-frecuentes" className="af-seccion">
          <div className="af-contenedor af-faq-grid">
            <div className="af-faq-lado" data-aparecer>
              <span className="af-eyebrow">Preguntas frecuentes</span>
              <h2>¿Tienes dudas? Te respondemos.</h2>
              <p>Si no encuentras lo que buscas, escríbenos y te ayudamos a configurar tu agenda.</p>
              <a className="af-btn af-btn-wsp" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <FaWhatsapp /> Preguntar por WhatsApp
              </a>
            </div>
            <div className="af-faq-lista" data-aparecer>
              {FAQS.map((f, i) => (
                <details key={f.p} className="af-faq" open={i === 0}>
                  <summary>
                    {f.p}
                    <FiChevronDown aria-hidden="true" />
                  </summary>
                  <p>
                    {f.r}
                    {f.link && (
                      <>
                        {" "}
                        <Link to={f.link.to}>{f.link.texto}</Link>.
                      </>
                    )}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ───────────── CTA final ───────────── */}
        <section className="af-cta-final">
          <div className="af-contenedor">
            <div className="af-cta-caja" data-aparecer>
              <div className="af-cta-deco" aria-hidden="true">
                <LogoAgendaFonfach alto={56} />
              </div>
              <h2>Tu próxima reserva puede llegar esta noche, mientras duermes.</h2>
              <p>Crea tu agenda en minutos y pruébala gratis durante 7 días. Sin tarjeta, sin permanencia.</p>
              <div className="af-hero-ctas af-cta-botones">
                <Link to={REGISTRO} className="af-btn af-btn-pri af-btn-lg">
                  Comenzar prueba gratis <FiArrowRight />
                </Link>
                <a className="af-btn af-btn-vidrio af-btn-lg" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp /> Prefiero que me expliquen
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ───────────── Footer ───────────── */}
      <footer className="af-footer">
        <div className="af-contenedor af-footer-in">
          <div className="af-footer-marca">
            <LogoAgendaFonfach alto={46} />
            <p>Agenda online y sistema de reservas para negocios que trabajan con horas, en todo Chile.</p>
            <div className="af-footer-redes">
              <a href="https://instagram.com/hans.fonfach" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <FiInstagram />
              </a>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                <FaWhatsapp />
              </a>
            </div>
          </div>
          <div className="af-footer-col">
            <h4>Producto</h4>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#planes">Planes y precios</a>
            <a href="#preguntas-frecuentes">Preguntas frecuentes</a>
          </div>
          <div className="af-footer-col">
            <h4>Negocios</h4>
            <Link to={REGISTRO}>Registrar mi negocio</Link>
            <Link to="/negocios">Negocios por ciudad</Link>
            <a href="#negocios">Reservar en un negocio</a>
          </div>
          <div className="af-footer-col">
            <h4>Contacto</h4>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a href="https://instagram.com/hans.fonfach" target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          </div>
        </div>
        <div className="af-contenedor af-footer-base">
          <span>© {new Date().getFullYear()} AgendaFonfach · Creado por Hans Fonfach en Chile.</span>
          <span>
            <FiClock /> Reservas 24/7 para tu negocio
          </span>
        </div>
      </footer>

      {/* WhatsApp flotante */}
      <a className="af-wsp-flotante" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
        <FaWhatsapp />
      </a>
    </div>
  );
};

export default LandingPage;
