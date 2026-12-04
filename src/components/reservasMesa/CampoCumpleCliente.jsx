import React from "react";
import { Input } from "reactstrap";

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const MAX_DIAS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * Cumpleaños del cliente (solo día y mes, sin año) para el saludo automático.
 * value: { dia: "", mes: "" } · onChange(nuevoValor)
 */
const CampoCumpleCliente = ({ value, onChange, texto, ayuda, id = "cumple-cliente" }) => {
  const dia = value?.dia ?? "";
  const mes = value?.mes ?? "";
  const maxDia = mes ? MAX_DIAS[Number(mes) - 1] : 31;
  return (
    <div className="mt-2 mb-1">
      <label htmlFor={`${id}-dia`} className="small font-weight-bold mb-1 d-block">
        {texto || "¿Cuándo es tu cumpleaños? (opcional)"}
      </label>
      <div className="d-flex" style={{ gap: 8, maxWidth: 320 }}>
        <Input
          id={`${id}-dia`}
          type="select"
          bsSize="sm"
          value={dia}
          onChange={(e) => onChange({ dia: e.target.value, mes })}
          style={{ maxWidth: 90 }}
        >
          <option value="">Día</option>
          {Array.from({ length: maxDia }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Input>
        <Input
          type="select"
          bsSize="sm"
          aria-label="Mes del cumpleaños"
          value={mes}
          onChange={(e) => {
            const nuevoMes = e.target.value;
            const tope = nuevoMes ? MAX_DIAS[Number(nuevoMes) - 1] : 31;
            onChange({ dia: Number(dia) > tope ? "" : dia, mes: nuevoMes });
          }}
        >
          <option value="">Mes</option>
          {MESES.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </Input>
      </div>
      {ayuda && <small className="text-muted d-block mt-1">{ayuda}</small>}
    </div>
  );
};

/** Lo que viaja al back: { dia, mes } números, o undefined si está incompleto. */
export const cumpleParaEnviar = (v) => (v?.dia && v?.mes ? { dia: Number(v.dia), mes: Number(v.mes) } : undefined);

export default CampoCumpleCliente;
