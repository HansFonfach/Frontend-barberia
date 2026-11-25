import React, { useState } from "react";
import { PREFIJO_CELULAR, digitosCelular, valorCelular } from "utils/telefono";
import "./InputTelefono.css";

/**
 * Campo de celular chileno, el mismo en todo el sistema: "+56 9" fijo y la
 * persona escribe solo los 8 números ("1234 5678"). Si pega el número
 * completo o escribe el 9 de más, igual queda bien.
 *
 * onChange recibe { target: { name, value } } (como un input normal), con
 * value = "569XXXXXXXX" cuando está completo o los dígitos escritos si falta.
 *
 * variante: "bs" (formularios del panel y páginas con Bootstrap) o "cx"
 * (páginas de la cancha). `contador` muestra ✓ / 5/8 al final.
 */
const InputTelefono = ({
  value,
  onChange,
  name = "telefono",
  id,
  required,
  disabled,
  autoFocus,
  variante = "bs",
  contador = true,
  color = "#2dce89",
  className = "",
  style,
  bsSize,
  placeholder = "1234 5678",
}) => {
  const [tocado, setTocado] = useState(false);
  const digitos = digitosCelular(value);
  const completo = digitos.length === 8;
  const visible = digitos.length > 4 ? `${digitos.slice(0, 4)} ${digitos.slice(4)}` : digitos;

  const cambiar = (e) => {
    const escritos = e.target.value.replace(/\D/g, "");
    // Pegó el número entero o puso el 9 / el 569 adelante: se rescatan los 8
    const nuevos = escritos.length > 8 ? digitosCelular(escritos) : escritos;
    onChange?.({ target: { name, value: valorCelular(nuevos) } });
  };

  const input = (
    <input
      id={id}
      name={name}
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      maxLength={22}
      placeholder={placeholder}
      value={visible}
      onChange={cambiar}
      onBlur={() => setTocado(true)}
      required={required}
      disabled={disabled}
      autoFocus={autoFocus}
      aria-label="Celular, 8 dígitos después de +56 9"
      aria-invalid={tocado && digitos.length > 0 && !completo ? true : undefined}
      style={{ border: 0, outline: "none", background: "transparent", flex: 1, minWidth: 0, font: "inherit", color: "inherit", padding: 0, letterSpacing: ".02em" }}
    />
  );

  const marca = contador && digitos.length > 0 && (
    <span style={{ fontSize: ".78rem", fontWeight: 700, color: completo ? color : "#8898aa", whiteSpace: "nowrap" }}>{completo ? "✓" : `${digitos.length}/8`}</span>
  );
  const error = tocado && digitos.length > 0 && !completo && (
    <small style={{ display: "block", color: "#f5365c", marginTop: 4, fontSize: ".78rem" }}>Faltan {8 - digitos.length} dígito{8 - digitos.length === 1 ? "" : "s"}</small>
  );

  if (variante === "cx") {
    return (
      <div className={className} style={style}>
        <div className="cx-input tel-cl-cx" style={{ display: "flex", alignItems: "center", gap: 10, opacity: disabled ? 0.6 : 1 }}>
          <span style={{ fontWeight: 600, color: "var(--cx-ink-2, #1e293b)", paddingRight: 10, borderRight: "1px solid var(--cx-line, #e6e9ef)", whiteSpace: "nowrap" }}>{PREFIJO_CELULAR}</span>
          {input}
          {marca}
        </div>
        {error}
      </div>
    );
  }

  const alto = bsSize === "sm" ? "calc(1.5em + 0.5rem + 2px)" : bsSize === "lg" ? "calc(1.5em + 1.75rem + 2px)" : "calc(1.5em + 1.25rem + 2px)";
  return (
    <div className={className} style={style}>
      <div
        className="form-control tel-cl d-flex align-items-center"
        style={{ height: "auto", minHeight: alto, gap: 10, paddingTop: 0, paddingBottom: 0, backgroundColor: disabled ? "#e9ecef" : undefined }}
      >
        <span style={{ fontWeight: 600, color: "inherit", opacity: 0.8, paddingRight: 10, borderRight: "1px solid rgba(136,152,170,.35)", whiteSpace: "nowrap", alignSelf: "stretch", display: "flex", alignItems: "center" }}>
          {PREFIJO_CELULAR}
        </span>
        {input}
        {marca}
      </div>
      {error}
    </div>
  );
};

export default InputTelefono;
