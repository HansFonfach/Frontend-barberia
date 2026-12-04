import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Container, CustomInput, Input, Spinner } from "reactstrap";
import { CalendarDays, Coffee, MapPin, Plus, Trash2, X } from "lucide-react";
import Swal from "sweetalert2";
import UserHeader from "components/Headers/UserHeader";
import { useUsuario } from "context/usuariosContext";
import { deleteJornada, getJornadas, getSucursales, postJornada } from "api/sucursales";
import "./sucursalesPanel.css";

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Santiago" });
const fechaLarga = (f) => {
  const [y, m, d] = f.split("-").map(Number);
  const dia = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
  return `${DIAS[dia]} ${d} de ${MESES[m - 1]}`;
};
const mesDe = (f) => {
  const [y, m] = f.split("-").map(Number);
  return `${MESES[m - 1]} ${y}`;
};
const mensaje = (e, porDefecto = "Ocurrió un error, intenta de nuevo") => e?.response?.data?.message || porDefecto;
const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1);

const FORM_INICIAL = {
  fechas: [],
  fecha: "",
  sucursal: "",
  horaInicio: "10:00",
  horaFin: "19:00",
  tomaColacion: false,
  colacionInicio: "14:00",
  colacionFin: "15:00",
  duracionBloque: 30,
  nota: "",
};

/** Lista de reservas que quedarían fuera (para el aviso). */
const htmlAfectadas = (d) =>
  `${d.message}<ul style="text-align:left;font-size:.9rem;margin:10px 0 0;padding-left:18px">${(d.reservas || [])
    .map((r) => `<li>${r.hora} · ${r.cliente} · ${r.servicio}${r.sucursal ? ` (${r.sucursal})` : ""}</li>`)
    .join("")}</ul>`;

/**
 * Jornadas por fecha: abrir días puntuales en una sucursal ("el sábado 10
 * atiendo en Viña de 10:00 a 19:00"). Ese día reemplazan el horario
 * semanal del profesional.
 */
const JornadasProfesional = () => {
  const { barberos = [] } = useUsuario() || {};
  const [barbero, setBarbero] = useState("");
  const [sucursales, setSucursales] = useState([]);
  const [jornadas, setJornadas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState(FORM_INICIAL);

  useEffect(() => {
    if (!barbero && barberos.length) setBarbero(barberos[0]._id);
  }, [barberos, barbero]);

  useEffect(() => {
    getSucursales()
      .then(({ data }) => {
        const activas = (data.sucursales || []).filter((s) => s.activa);
        setSucursales(activas);
        setForm((f) => (f.sucursal || !activas.length ? f : { ...f, sucursal: activas[0]._id }));
      })
      .catch(() => setSucursales([]));
  }, []);

  const cargar = useCallback(async () => {
    if (!barbero) return;
    setCargando(true);
    try {
      const { data } = await getJornadas({ barbero, desde: hoy() });
      setJornadas(data.jornadas || []);
    } catch (e) {
      Swal.fire("No se pudieron cargar las jornadas", mensaje(e), "error");
    } finally {
      setCargando(false);
    }
  }, [barbero]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const agregarFecha = () => {
    if (!form.fecha) return;
    if (form.fecha < hoy()) {
      Swal.fire("Esa fecha ya pasó", "Elige una fecha de hoy en adelante.", "info");
      return;
    }
    setForm((f) => ({ ...f, fechas: [...new Set([...f.fechas, f.fecha])].sort(), fecha: "" }));
  };

  const guardar = async () => {
    const fechas = [...new Set([...form.fechas, ...(form.fecha ? [form.fecha] : [])])].sort();
    if (!fechas.length) return Swal.fire("Falta la fecha", "Elige al menos un día.", "info");
    if (!form.sucursal) return Swal.fire("Falta la sucursal", "Elige en qué sucursal atiendes esos días.", "info");
    if (!form.horaInicio || !form.horaFin || form.horaFin <= form.horaInicio) {
      return Swal.fire("Revisa el horario", "La hora de término debe ser después de la de inicio.", "info");
    }

    setGuardando(true);
    const listas = [];
    try {
      for (const fecha of fechas) {
        try {
          await postJornada({
            barbero,
            fecha,
            sucursal: form.sucursal,
            horaInicio: form.horaInicio,
            horaFin: form.horaFin,
            colacionInicio: form.tomaColacion ? form.colacionInicio : null,
            colacionFin: form.tomaColacion ? form.colacionFin : null,
            duracionBloque: Number(form.duracionBloque) || 30,
            nota: form.nota,
          });
          listas.push(fecha);
        } catch (e) {
          const d = e?.response?.data;
          await Swal.fire({
            title: `No se guardó el ${fechaLarga(fecha)}`,
            html: d?.code === "RESERVAS_AFECTADAS" ? htmlAfectadas(d) : mensaje(e),
            icon: "warning",
          });
        }
      }
      if (listas.length) {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: listas.length === 1 ? "Jornada guardada" : `${listas.length} jornadas guardadas`,
          showConfirmButton: false,
          timer: 2000,
        });
        setForm((f) => ({ ...f, fechas: f.fechas.filter((x) => !listas.includes(x)), fecha: "", nota: "" }));
      }
      await cargar();
    } finally {
      setGuardando(false);
    }
  };

  const quitar = async (j) => {
    const ok = await Swal.fire({
      title: `¿Quitar la jornada del ${fechaLarga(j.fecha)}?`,
      text: "Ese día vuelve a tu horario semanal normal.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Quitar",
      cancelButtonText: "Cancelar",
    });
    if (!ok.isConfirmed) return;
    try {
      await deleteJornada(j._id);
      await cargar();
    } catch (e) {
      const d = e?.response?.data;
      Swal.fire({
        title: "No se pudo quitar",
        html: d?.code === "RESERVAS_AFECTADAS" ? htmlAfectadas(d) : mensaje(e),
        icon: "warning",
      });
    }
  };

  const porMes = useMemo(() => {
    const grupos = [];
    for (const j of jornadas) {
      const mes = mesDe(j.fecha);
      const g = grupos.find((x) => x.mes === mes);
      if (g) g.items.push(j);
      else grupos.push({ mes, items: [j] });
    }
    return grupos;
  }, [jornadas]);

  return (
    <>
      <UserHeader title="Jornadas por fecha" />
      <Container className="mt--7 sp" fluid>
        <div className="sp-card sp-cab">
          <div>
            <h3>Jornadas por fecha</h3>
            <p>
              Abre días puntuales en una sucursal (ej. "el sábado 10 atiendo en Viña de 10:00 a 19:00"). Ese día
              reemplaza tu horario semanal; los demás días siguen igual.
            </p>
          </div>
          {barberos.length > 1 && (
            <Input type="select" className="sp-sel-prof" value={barbero} onChange={(e) => setBarbero(e.target.value)}>
              {barberos.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.nombre} {b.apellido}
                </option>
              ))}
            </Input>
          )}
        </div>

        {!sucursales.length ? (
          <div className="sp-card sp-vacio">
            <MapPin size={36} />
            <h4>Primero crea tus sucursales</h4>
            <p>Las jornadas se abren en una sucursal. Créalas en el menú Sucursales.</p>
          </div>
        ) : (
          <div className="sp-jor">
            <div className="sp-card sp-form">
              <h4>
                <Plus size={16} /> Nueva jornada
              </h4>

              <label className="sp-lbl">Días</label>
              <div className="sp-fila">
                <Input type="date" min={hoy()} value={form.fecha} onChange={(e) => set("fecha", e.target.value)} />
                <Button type="button" color="secondary" outline className="m-0" onClick={agregarFecha} disabled={!form.fecha}>
                  Agregar
                </Button>
              </div>
              {form.fechas.length > 0 && (
                <div className="sp-chips">
                  {form.fechas.map((f) => (
                    <span key={f} className="sp-chip">
                      {capital(fechaLarga(f))}
                      <button type="button" aria-label="Quitar fecha" onClick={() => set("fechas", form.fechas.filter((x) => x !== f))}>
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <small className="sp-ayuda">Puedes agregar varios días con el mismo horario (ej. 10 y 11 de enero).</small>

              <label className="sp-lbl">Sucursal</label>
              <Input type="select" value={form.sucursal} onChange={(e) => set("sucursal", e.target.value)}>
                {sucursales.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.nombre}
                  </option>
                ))}
              </Input>

              <label className="sp-lbl">Horario de atención</label>
              <div className="sp-rango">
                <Input type="time" value={form.horaInicio} onChange={(e) => set("horaInicio", e.target.value)} />
                <span>a</span>
                <Input type="time" value={form.horaFin} onChange={(e) => set("horaFin", e.target.value)} />
              </div>

              <div className="sp-col-tit">
                <span className="sp-lbl m-0">
                  <Coffee size={13} /> Colación
                </span>
                <CustomInput
                  type="switch"
                  id="jor-colacion"
                  label={form.tomaColacion ? "Toma colación" : "Sin colación"}
                  checked={form.tomaColacion}
                  onChange={(e) => set("tomaColacion", e.target.checked)}
                />
              </div>
              {form.tomaColacion && (
                <div className="sp-rango">
                  <Input type="time" value={form.colacionInicio} onChange={(e) => set("colacionInicio", e.target.value)} />
                  <span>a</span>
                  <Input type="time" value={form.colacionFin} onChange={(e) => set("colacionFin", e.target.value)} />
                </div>
              )}

              <label className="sp-lbl">Ofrecer horas cada</label>
              <Input type="select" value={form.duracionBloque} onChange={(e) => set("duracionBloque", e.target.value)}>
                {[15, 30, 45, 60, 90, 120].map((m) => (
                  <option key={m} value={m}>
                    {m} minutos
                  </option>
                ))}
              </Input>

              <label className="sp-lbl">Nota (opcional, solo para ti)</label>
              <Input value={form.nota} maxLength={120} placeholder="Ej: operativo en clínica" onChange={(e) => set("nota", e.target.value)} />

              <Button color="primary" block className="mt-3" onClick={guardar} disabled={guardando || !barbero}>
                {guardando ? <Spinner size="sm" /> : "Guardar jornada"}
              </Button>
            </div>

            <div className="sp-card sp-lista-jor">
              <h4>
                <CalendarDays size={16} /> Próximas jornadas
              </h4>
              {cargando ? (
                <div className="text-center py-4">
                  <Spinner size="sm" />
                </div>
              ) : !jornadas.length ? (
                <p className="sp-ayuda">No tienes jornadas por fecha. Todos los días siguen tu horario semanal.</p>
              ) : (
                porMes.map((g) => (
                  <div key={g.mes} className="sp-mes">
                    <div className="sp-mes-tit">{capital(g.mes)}</div>
                    {g.items.map((j) => (
                      <div key={j._id} className="sp-jor-fila">
                        <div>
                          <b>{capital(fechaLarga(j.fecha))}</b>
                          <div className="sp-jor-det">
                            <span className={`sp-badge ${j.sucursal?.activa === false ? "off" : "suc"}`}>
                              <MapPin size={11} /> {j.sucursal?.nombre || "Sucursal"}
                            </span>
                            <span>
                              {j.horaInicio} a {j.horaFin}
                            </span>
                            {j.colacionInicio && (
                              <span>
                                · colación {j.colacionInicio} a {j.colacionFin}
                              </span>
                            )}
                            {j.nota && <span className="sp-nota">· {j.nota}</span>}
                          </div>
                        </div>
                        <button type="button" className="sp-borrar" aria-label="Quitar jornada" onClick={() => quitar(j)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Container>
    </>
  );
};

export default JornadasProfesional;
