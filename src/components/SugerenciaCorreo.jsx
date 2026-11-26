import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { sugerirCorreo } from "utils/sugerirCorreo";
import "./SugerenciaCorreo.css";

/**
 * "¿Quisiste decir hans@gmail.com?" debajo de CUALQUIER campo de correo del
 * sistema (type="email", o name/id con "email"/"correo"), sin tocar cada
 * formulario. Se monta una sola vez en index.js.
 *
 * Aparece cuando la persona deja de escribir o sale del campo. "Corregir"
 * cambia el valor como si lo hubiera escrito (dispara el onChange normal del
 * formulario). Para excluir un campo: data-sin-sugerencia.
 */
const esCampoCorreo = (el) =>
  el instanceof HTMLInputElement &&
  !el.disabled &&
  !el.readOnly &&
  !el.hasAttribute("data-sin-sugerencia") &&
  (el.type === "email" || (el.type === "text" && /e-?mail|correo/i.test(`${el.name} ${el.id}`)));

// Cambiar el valor "como si se hubiera escrito": React solo se entera si se
// usa el setter nativo y se dispara el evento input.
const escribirValor = (el, valor) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  setter.call(el, valor);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
};

const ESPERA_MS = 700;

const SugerenciaCorreo = () => {
  const [aviso, setAviso] = useState(null); // { el, sugerencia }
  const [pos, setPos] = useState(null);
  const descartados = useRef(new Set()); // valores que la persona dijo "no"
  const espera = useRef(null);

  const revisar = useCallback((el) => {
    const valor = el.value;
    const sugerencia = sugerirCorreo(valor);
    if (sugerencia && !descartados.current.has(valor)) setAviso({ el, sugerencia });
    else setAviso((a) => (a?.el === el ? null : a));
  }, []);

  // Escuchar todos los campos de correo de la página
  useEffect(() => {
    const alEscribir = (e) => {
      if (!esCampoCorreo(e.target)) return;
      const el = e.target;
      clearTimeout(espera.current);
      setAviso((a) => (a?.el === el && sugerirCorreo(el.value) !== a.sugerencia ? null : a));
      espera.current = setTimeout(() => revisar(el), ESPERA_MS);
    };
    const alSalir = (e) => {
      if (!esCampoCorreo(e.target)) return;
      clearTimeout(espera.current);
      revisar(e.target);
    };
    document.addEventListener("input", alEscribir, true);
    document.addEventListener("focusout", alSalir, true);
    return () => {
      document.removeEventListener("input", alEscribir, true);
      document.removeEventListener("focusout", alSalir, true);
      clearTimeout(espera.current);
    };
  }, [revisar]);

  // Mantenerlo pegado al campo (scroll, modales que se animan, etc.)
  useEffect(() => {
    if (!aviso) return undefined;
    const ubicar = () => {
      const { el } = aviso;
      if (!el.isConnected || el.value.trim() === "" || sugerirCorreo(el.value) !== aviso.sugerencia) {
        setAviso(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        setPos(null);
        return;
      }
      const ancho = Math.min(Math.max(r.width, 260), window.innerWidth - 16);
      const left = Math.min(Math.max(8, r.left), window.innerWidth - ancho - 8);
      const abajo = r.bottom + 56 < window.innerHeight;
      setPos({ left, ancho, top: abajo ? r.bottom + 6 : r.top - 6, abajo });
    };
    ubicar();
    const intervalo = setInterval(ubicar, 250);
    window.addEventListener("scroll", ubicar, true);
    window.addEventListener("resize", ubicar);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener("scroll", ubicar, true);
      window.removeEventListener("resize", ubicar);
    };
  }, [aviso]);

  if (!aviso || !pos) return null;

  const corregir = () => {
    escribirValor(aviso.el, aviso.sugerencia);
    setAviso(null);
  };
  const descartar = () => {
    descartados.current.add(aviso.el.value);
    setAviso(null);
  };
  const arroba = aviso.sugerencia.lastIndexOf("@");
  // mousedown con preventDefault: que el clic no le quite el foco al campo
  const sinRobarFoco = (e) => e.preventDefault();

  return createPortal(
    <div
      className={`sgc ${pos.abajo ? "" : "sgc-arriba"}`}
      style={{ left: pos.left, top: pos.top, width: pos.ancho }}
      role="status"
      aria-live="polite"
    >
      <span className="sgc-txt">
        ¿Quisiste decir <b>{aviso.sugerencia.slice(0, arroba)}@<u>{aviso.sugerencia.slice(arroba + 1)}</u></b>?
      </span>
      <button type="button" className="sgc-si" onMouseDown={sinRobarFoco} onClick={corregir}>
        Corregir
      </button>
      <button type="button" className="sgc-no" onMouseDown={sinRobarFoco} onClick={descartar} aria-label="No, está bien así">
        ×
      </button>
    </div>,
    document.body,
  );
};

export default SugerenciaCorreo;
