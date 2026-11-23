import React, { useEffect, useMemo, useState } from "react";
import LandingNegocio from "components/landing/LandingNegocio";
import MiniCancha from "components/canchas/MiniCancha";
import "components/canchas/canchas.css";
import { getInfoCanchaPublica, getDisponibilidadCanchaPublica } from "api/canchas";
import { obtenerTemaEmpresa } from "utils/temaEmpresa";
import { TEMA_CANCHA, capitalizar, fechaLarga, horaFin, resumenHorario } from "utils/canchas";

/**
 * Página pública de un recinto deportivo (rubro "cancha"). Usa el mismo
 * diseño que los demás negocios (LandingNegocio) con los precios de la
 * cancha como "servicios", y agrega una sección propia: qué horas quedan
 * libres y las reglas del recinto.
 */
const LandingCancha = ({ empresa, slug, navigate }) => {
  const [info, setInfo] = useState(null);
  const [proximo, setProximo] = useState(null);

  useEffect(() => {
    getInfoCanchaPublica(slug)
      .then(({ data }) => setInfo(data))
      .catch(() => setInfo(false));
    getDisponibilidadCanchaPublica(slug, undefined, 7)
      .then(({ data }) => setProximo((data.dias || []).find((d) => !d.cerrado && d.horas.some((h) => !h.pasada)) || null))
      .catch(() => setProximo(null));
  }, [slug]);

  // Sin colores propios, verde cancha en vez del azul por defecto
  const theme = obtenerTemaEmpresa(empresa, slug, { temaDeFabrica: TEMA_CANCHA });
  const config = info?.config;
  const urlReserva = `/${slug}/reservar-cancha`;

  const servicios = useMemo(() => {
    if (!config) return [];
    const lista = [
      {
        _id: "completa",
        nombre: "Cancha completa",
        descripcion: `${config.jugadoresCompleta} · los dos arcos para tu grupo.`,
        precio: config.precios.completa,
        duracionMin: 60,
        destacado: "principal",
      },
    ];
    if (config.permiteMedia) {
      lista.push({
        _id: "media",
        nombre: "Media cancha",
        descripcion: `${config.jugadoresMedia} · la otra mitad la puede arrendar otro grupo.`,
        precio: config.precios.media,
        duracionMin: 60,
        destacado: "destacado",
      });
    }
    return lista;
  }, [config]);

  if (info === null) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border" role="status" style={{ color: theme.primary }} />
      </div>
    );
  }

  const ciudad = String(empresa?.ciudad || "").trim();
  const horario = config ? resumenHorario(config.horario) : "";

  const extra = config && (proximo || config.reglas?.length > 0) && (
    <section id="disponibilidad" className="ln-sec ln-sec-alt">
      <div className="ln-wrap">
        {proximo && (
          <>
            <div className="ln-tit">
              <div>
                <div className="ln-eyebrow">Disponibilidad</div>
                <h2 className="ln-h2">{proximo.fecha === info.hoy ? "Hoy en la cancha" : capitalizar(fechaLarga(proximo.fecha))}</h2>
                <p className="ln-mut">Toca una hora para reservarla. Si está reservada, te avisamos si se libera.</p>
              </div>
            </div>
            <div className="cx-today" style={{ "--cx-acc": theme.primary }}>
              {proximo.horas.map((h) => {
                const libre = !h.pasada && (h.completa || h.media);
                const texto = h.pasada ? "Ya pasó" : h.completa ? "Libre" : h.media ? `Queda media (${h.libres.join("")})` : "Reservada · 🔔 Avísame";
                return (
                  <button
                    type="button"
                    key={h.hora}
                    onClick={() => navigate(`${urlReserva}?fecha=${proximo.fecha}&hora=${encodeURIComponent(h.hora)}`)}
                    disabled={h.pasada}
                    className="cx-today-slot"
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                      <b style={{ fontSize: "1.05rem" }}>{h.hora}</b>
                      <small style={{ color: "var(--ln-mut)" }}>a {horaFin(h.hora)}</small>
                    </div>
                    <MiniCancha a={h.libres.includes("A") ? "libre" : "ocupada"} b={h.libres.includes("B") ? "libre" : "ocupada"} ancho={150} etiquetas={false} />
                    <div style={{ marginTop: 10, fontSize: ".8rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 6, color: libre ? theme.primary : "var(--ln-mut)" }}>
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: libre ? theme.primary : "#cbd5e1" }} />
                      {texto}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {config.reglas?.length > 0 && (
          <div className="ln-caja" style={{ marginTop: proximo ? 32 : 0 }}>
            <div className="ln-eyebrow">Antes de venir</div>
            <h3 className="ln-h2" style={{ fontSize: 26 }}>
              Reglas de la cancha
            </h3>
            <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
              {config.reglas.map((r, i) => (
                <li key={r} style={{ display: "flex", gap: 10, padding: "8px 0", borderTop: i ? "1px solid var(--ln-borde)" : 0 }}>
                  <span aria-hidden="true">{i === 0 ? "👟" : "✔️"}</span>
                  <span style={{ fontWeight: i === 0 ? 700 : 500 }}>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );

  return (
    <LandingNegocio
      empresa={empresa}
      slug={slug}
      servicios={servicios}
      profesionales={[]}
      theme={theme}
      navigate={navigate}
      textos={{
        urlReserva,
        reservarNav: "Reservar cancha",
        reservarMio: "Reservar cancha",
        menuServicios: "Precios",
        verServicios: "Ver precios",
        unidad: "opciones",
        horario,
        tituloDestacados: "Arriendo por hora",
        tituloServicios: "Precios por hora",
        introServicios: `Arriendo de cancha${ciudad ? ` en ${ciudad}` : ""}: bloques de 1 hora que parten en punto. Reserva online y te llega la confirmación al correo.`,
        lead: `Arrienda la cancha completa${config?.permiteMedia ? " o media cancha" : ""} por hora${ciudad ? ` en ${ciudad}` : ""}. Ves al tiro qué horas quedan libres y reservas en un minuto, sin llamadas.`,
        tituloPasos: "Reserva la cancha en 3 pasos",
        pasos: [
          ["Elige día y hora", "Ves al instante qué horas y qué mitades quedan libres."],
          ["Completa o media", "Arrienda la cancha entera o solo una mitad, según cuántos son."],
          ["Listo", "Te llega la confirmación al correo, con el link para cancelar."],
        ],
        extra,
      }}
    />
  );
};

export default LandingCancha;
