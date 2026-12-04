import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Spinner } from "reactstrap";
import Swal from "sweetalert2";
import { FiX, FiExternalLink, FiAlertTriangle } from "react-icons/fi";
import InputTelefono from "components/InputTelefono";
import { celularCompleto, formatearCelular } from "utils/telefono";
import { getEmpresaDetalleRequest, patchEmpresaRequest } from "api/superAdmin";
import "./ModalEditarEmpresa.css";

const ZONA = "America/Santiago";
/** Fecha guardada → "YYYY-MM-DD" (día en Chile) para los <input type="date">. */
const aDia = (v) => (v ? new Date(v).toLocaleDateString("en-CA", { timeZone: ZONA }) : "");
const fechaTexto = (v) =>
  v ? new Date(v).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: ZONA }) : "—";
const diaTexto = (dia) => (dia ? fechaTexto(`${dia}T12:00:00-03:00`) : "");
const pesos = (v) => `$${Number(v || 0).toLocaleString("es-CL")}`;

const RUBROS = [
  ["barberia", "Barbería"],
  ["peluqueria", "Peluquería"],
  ["salon_belleza", "Salón de belleza"],
  ["centro_estetica", "Centro de estética"],
  ["spa", "Spa"],
  ["nutricion", "Nutrición"],
  ["kinesiologia", "Kinesiología"],
  ["psicologia", "Psicología"],
  ["medicina_general", "Consulta médica"],
  ["gimnasio", "Gimnasio"],
  ["restaurante", "Restaurante / bar"],
  ["cancha", "Cancha"],
  ["otros", "Otro"],
];

const ESTADOS = [
  { valor: "trial", texto: "Prueba", ayuda: "Usa el sistema gratis hasta la fecha de fin de prueba." },
  { valor: "activo", texto: "Pagado", ayuda: "Cliente con plan pagado. Recibe los avisos de cobro antes de cada próximo pago." },
  { valor: "suspendido", texto: "Suspendido", ayuda: "Se bloquea el acceso al negocio y a su página hasta que lo reactives o registres un pago." },
  { valor: "cancelado", texto: "Cancelado", ayuda: "Dejó el servicio. Acceso bloqueado y sin avisos de cobro." },
];

const MODULOS = [
  ["sucursales", "Sucursales", "Atiende en varias sucursales (el negocio las crea hasta el límite)"],
  ["canchas", "Canchas", "Arriendo de cancha completa o media por hora"],
  ["reservasMesas", "Reservas de mesa", "Restaurantes y bares"],
  ["clasesGrupales", "Clases grupales", "Clases con cupo y membresías"],
  ["entrenamientoPersonal", "Entrenamiento personal", "Bitácora de entrenamiento"],
  ["fichaClinica", "Ficha clínica", "Salud: nutrición, kinesiología…"],
  ["historialControles", "Historial de controles", "Salud"],
  ["planAlimentario", "Plan alimentario", "Nutrición"],
  ["examenesLab", "Exámenes de laboratorio", "Salud"],
];
const OPCIONES = [
  ["asistenteInicio", "Asistente de inicio", "Mostrar el asistente de configuración al entrar al panel"],
  ["moduloProductos", "Venta de productos", "Inventario y ventas de productos"],
  ["permiteSuscripcion", "Suscripciones de clientes", "Planes mensuales para sus clientes"],
  ["directorioVisible", "Visible en el directorio", "Aparece en agendafonfach.cl/negocios"],
];

const formDesde = (e) => ({
  nombre: e.nombre || "",
  rubro: e.rubro || "",
  correo: e.correo || "",
  telefono: e.telefono || "",
  ciudad: e.ciudad || "",
  direccion: e.direccion || "",
  rutEmpresa: e.rutEmpresa === "pendiente" ? "" : e.rutEmpresa || "",
  notasSuperAdmin: e.notasSuperAdmin || "",
  estadoSuscripcion: e.estadoSuscripcion || "trial",
  motivoSuspension: e.motivoSuspension || "",
  finPrueba: aDia(e.trial?.fin),
  cuotaMensual: e.cuotaMensual ?? 0,
  limiteSucursales: e.limiteSucursales ?? 3,
  fechaPago: e.fechaPago ?? "",
  ultimoPago: aDia(e.ultimoPago),
  proximoPago: aDia(e.proximoPago),
  asistenteInicio: !!e.onboarding?.pendiente,
  moduloProductos: !!e.moduloProductos,
  permiteSuscripcion: !!e.permiteSuscripcion,
  directorioVisible: e.directorioVisible !== false,
  modulos: Object.fromEntries(MODULOS.map(([k]) => [k, !!e.modulos?.[k]])),
});

const Interruptor = ({ activo, onChange, titulo, detalle }) => (
  <label className={`sae-switch ${activo ? "on" : ""}`}>
    <input type="checkbox" checked={activo} onChange={(ev) => onChange(ev.target.checked)} />
    <span className="sae-switch-pista" aria-hidden="true" />
    <span className="sae-switch-txt">
      <b>{titulo}</b>
      {detalle && <small>{detalle}</small>}
    </span>
  </label>
);

const Campo = ({ etiqueta, ayuda, children, ancho }) => (
  <label className={`sae-campo ${ancho ? "sae-ancho" : ""}`}>
    <span className="sae-etiqueta">{etiqueta}</span>
    {children}
    {ayuda && <small className="sae-ayuda">{ayuda}</small>}
  </label>
);

const ModalEditarEmpresa = ({ empresaId, onClose, onGuardado }) => {
  const [ficha, setFicha] = useState(null);
  const [inicial, setInicial] = useState(null);
  const [f, setF] = useState(null);
  const [pestana, setPestana] = useState("plan");
  const [guardando, setGuardando] = useState(false);
  const cerrarRef = useRef(onClose);
  cerrarRef.current = onClose;

  useEffect(() => {
    let vivo = true;
    getEmpresaDetalleRequest(empresaId)
      .then(({ data }) => {
        if (!vivo) return;
        const base = formDesde(data.empresa);
        setFicha(data.empresa);
        setInicial(base);
        setF(base);
      })
      .catch((error) => {
        Swal.fire("Error", error.response?.data?.message || "No se pudo cargar el negocio", "error");
        cerrarRef.current();
      });
    return () => {
      vivo = false;
    };
  }, [empresaId]);

  const set = (campo) => (valor) => setF((x) => ({ ...x, [campo]: valor }));
  const setEv = (campo) => (ev) => set(campo)(ev.target.value);

  // Solo se manda lo que cambió
  const cambios = useMemo(() => {
    if (!f || !inicial) return {};
    const c = {};
    Object.keys(f).forEach((k) => {
      if (k === "modulos") {
        const m = {};
        Object.keys(f.modulos).forEach((mk) => {
          if (f.modulos[mk] !== inicial.modulos[mk]) m[mk] = f.modulos[mk];
        });
        if (Object.keys(m).length) c.modulos = m;
      } else if (f[k] !== inicial[k]) c[k] = f[k];
    });
    if (c.finPrueba === "") delete c.finPrueba;
    return c;
  }, [f, inicial]);
  const hayCambios = Object.keys(cambios).length > 0;

  if (!f) {
    return (
      <Modal isOpen toggle={onClose} centered size="lg" modalClassName="sae">
        <div className="sae-cargando">
          <Spinner color="primary" /> Cargando negocio…
        </div>
      </Modal>
    );
  }

  const pasoAPagado = inicial.estadoSuscripcion !== "activo" && f.estadoSuscripcion === "activo";
  const bloqueado = ["suspendido", "cancelado"].includes(f.estadoSuscripcion);
  const telefonoMalo = cambios.telefono !== undefined && f.telefono && !celularCompleto(f.telefono);
  const faltaProximo = pasoAPagado && !f.proximoPago;
  const cambiaProximo = cambios.proximoPago !== undefined;

  const pasarAPagado = () =>
    setF((x) => ({ ...x, estadoSuscripcion: "activo", cuotaMensual: x.cuotaMensual || 0 }));

  const guardar = async () => {
    if (telefonoMalo) {
      setPestana("datos");
      Swal.fire("Celular incompleto", "Escribe los 8 números después del +56 9 o deja el campo vacío.", "warning");
      return;
    }
    if (faltaProximo) {
      const seguir = await Swal.fire({
        icon: "question",
        title: "¿Sin fecha de próximo pago?",
        text: "Sin esa fecha no se le mandan avisos de cobro automáticos. Puedes ponerla ahora o después.",
        showCancelButton: true,
        confirmButtonText: "Guardar igual",
        cancelButtonText: "Poner la fecha",
      });
      if (!seguir.isConfirmed) return;
    }
    setGuardando(true);
    try {
      const { data } = await patchEmpresaRequest(empresaId, cambios);
      let detalle = "";
      if (data.cobro?.accion === "creado" || data.cobro?.accion === "movido") {
        detalle = `Cobro programado para el ${fechaTexto(data.cobro.fecha)}: le llegarán los avisos automáticos (5, 2 y 1 día antes y el mismo día).`;
      } else if (data.cobro?.accion === "cancelados") {
        detalle = "Sin próximo pago: se anularon sus cobros pendientes (no recibirá avisos).";
      } else if (data.cobro?.accion === "error") {
        detalle = "Los datos se guardaron, pero no se pudo programar el cobro automático.";
      }
      onGuardado?.();
      onClose();
      Swal.fire({ icon: data.cobro?.accion === "error" ? "warning" : "success", title: "Negocio actualizado", text: detalle || undefined, timer: detalle ? undefined : 1800, showConfirmButton: !!detalle });
    } catch (error) {
      Swal.fire("No se pudo guardar", error.response?.data?.message || "Intenta de nuevo", "error");
    } finally {
      setGuardando(false);
    }
  };

  const estadoActual = ESTADOS.find((e) => e.valor === f.estadoSuscripcion);

  return (
    <Modal isOpen toggle={onClose} centered size="lg" modalClassName="sae" backdrop="static">
      <div className="sae-cab">
        <div className="sae-cab-txt">
          <span className="sae-eyebrow">Editar negocio</span>
          <h3>{ficha.nombre}</h3>
          <a href={`/${ficha.slug}`} target="_blank" rel="noreferrer">
            /{ficha.slug} <FiExternalLink size={12} />
          </a>
        </div>
        <button type="button" className="sae-cerrar" onClick={onClose} aria-label="Cerrar">
          <FiX size={18} />
        </button>
      </div>

      <div className="sae-tabs" role="tablist">
        {[
          ["plan", "Plan y cobro"],
          ["datos", "Datos"],
          ["modulos", "Módulos"],
        ].map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={pestana === k} className={pestana === k ? "on" : ""} onClick={() => setPestana(k)}>
            {t}
          </button>
        ))}
      </div>

      <div className="sae-cuerpo">
        {pestana === "plan" && (
          <>
            {inicial.estadoSuscripcion === "trial" && f.estadoSuscripcion === "trial" && (
              <div className="sae-aviso">
                <div>
                  <b>Está en período de prueba</b>
                  <span>Termina el {fechaTexto(ficha.trial?.fin)}. ¿Ya te pagó?</span>
                </div>
                <button type="button" className="sae-btn sae-btn-pri" onClick={pasarAPagado}>
                  Pasar a plan pagado
                </button>
              </div>
            )}

            <span className="sae-etiqueta">Estado del plan</span>
            <div className="sae-seg">
              {ESTADOS.map((e) => (
                <button key={e.valor} type="button" className={`${f.estadoSuscripcion === e.valor ? "on" : ""} sae-seg-${e.valor}`} onClick={() => set("estadoSuscripcion")(e.valor)}>
                  {e.texto}
                </button>
              ))}
            </div>
            <p className="sae-ayuda sae-mb">{estadoActual?.ayuda}</p>
            {ficha.pagoAutomatico?.estado && ficha.pagoAutomatico.estado !== "inactivo" && (
              <div className={`sae-nota ${ficha.pagoAutomatico.estado === "activo" ? "" : "sae-nota-ambar"}`} style={{ marginTop: 0, marginBottom: 18 }}>
                Pago automático con Mercado Pago: <b>{ficha.pagoAutomatico.estado}</b>
                {ficha.pagoAutomatico.email ? ` · ${ficha.pagoAutomatico.email}` : ""}
              </div>
            )}

            <div className="sae-grid">
              {f.estadoSuscripcion === "trial" && (
                <Campo etiqueta="Fin de la prueba" ayuda="Puedes alargarla; los avisos de fin de prueba se vuelven a mandar.">
                  <input className="sae-input" type="date" value={f.finPrueba} onChange={setEv("finPrueba")} />
                </Campo>
              )}
              {bloqueado && (
                <Campo etiqueta="Motivo (solo lo ves tú)">
                  <input className="sae-input" value={f.motivoSuspension} maxLength={200} onChange={setEv("motivoSuspension")} placeholder="Ej: no pagó noviembre" />
                </Campo>
              )}
              <Campo etiqueta="Cuota mensual">
                <div className="sae-pesos">
                  <span>$</span>
                  <input className="sae-input" type="number" min={0} step={1000} value={f.cuotaMensual} onChange={setEv("cuotaMensual")} />
                </div>
              </Campo>
              <Campo etiqueta="Día de pago del mes" ayuda="Se usa para calcular el siguiente cobro al marcar un pago.">
                <input className="sae-input" type="number" min={1} max={31} value={f.fechaPago} onChange={setEv("fechaPago")} placeholder="Ej: 30" />
              </Campo>
              <Campo etiqueta="Último pago" ayuda="Solo la fecha. Para registrar un pago con monto usa “Marcar pago”.">
                <input className="sae-input" type="date" value={f.ultimoPago} onChange={setEv("ultimoPago")} />
              </Campo>
              <Campo etiqueta="Próximo pago">
                <input className={`sae-input ${faltaProximo ? "sae-input-alerta" : ""}`} type="date" value={f.proximoPago} onChange={setEv("proximoPago")} />
              </Campo>
            </div>

            {cambiaProximo && (
              <div className="sae-nota">
                {f.proximoPago
                  ? `Al guardar se programa el cobro del ${diaTexto(f.proximoPago)}: avisos por correo 5, 2 y 1 día antes y el mismo día, y WhatsApp ese día. Si no paga, se suspende sola 3 días después.`
                  : "Al guardar sin próximo pago se anulan sus cobros pendientes: no recibirá avisos ni se suspenderá sola."}
              </div>
            )}
            {faltaProximo && (
              <div className="sae-nota sae-nota-ambar">
                <FiAlertTriangle /> Ponle la fecha del próximo pago para que reciba los avisos de cobro.
              </div>
            )}

            <div className="sae-dos">
              <div className="sae-bloque">
                <span className="sae-etiqueta">Cobros pendientes</span>
                {ficha.cobrosAbiertos?.length ? (
                  <ul className="sae-lista">
                    {ficha.cobrosAbiertos.map((c) => (
                      <li key={c._id}>
                        <span>{fechaTexto(c.fechaVencimiento)}</span>
                        <b>{pesos(c.monto)}</b>
                        <em className={c.estado === "atrasado" ? "rojo" : ""}>{c.estado}</em>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="sae-vacio">Ninguno</p>
                )}
              </div>
              <div className="sae-bloque">
                <span className="sae-etiqueta">Pagos recibidos</span>
                {ficha.historialPagos?.length ? (
                  <ul className="sae-lista">
                    {ficha.historialPagos.map((p) => (
                      <li key={p._id || p.fecha}>
                        <span>{fechaTexto(p.fecha)}</span>
                        <b>{pesos(p.monto)}</b>
                        {p.notas && <em title={p.notas}>{p.notas}</em>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="sae-vacio">Todavía no hay pagos registrados</p>
                )}
              </div>
            </div>
          </>
        )}

        {pestana === "datos" && (
          <>
            <div className="sae-grid">
              <Campo etiqueta="Nombre del negocio">
                <input className="sae-input" value={f.nombre} maxLength={80} onChange={setEv("nombre")} />
              </Campo>
              <Campo etiqueta="Rubro" ayuda="Cambiar el rubro no prende ni apaga módulos: revisa la pestaña Módulos.">
                <select className="sae-input" value={f.rubro} onChange={setEv("rubro")}>
                  {!RUBROS.some(([v]) => v === f.rubro) && <option value={f.rubro}>{f.rubro}</option>}
                  {RUBROS.map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo etiqueta="Correo del negocio" ayuda="Aquí llegan los avisos de cobro y de pago acreditado.">
                <input className="sae-input" type="email" value={f.correo} maxLength={120} onChange={setEv("correo")} />
              </Campo>
              <Campo etiqueta="Celular del negocio" ayuda="Recibe el recordatorio de pago por WhatsApp.">
                <InputTelefono value={f.telefono} onChange={(ev) => set("telefono")(ev.target.value)} />
              </Campo>
              <Campo etiqueta="Ciudad">
                <input className="sae-input" value={f.ciudad} maxLength={60} onChange={setEv("ciudad")} placeholder="Ej: Ovalle" />
              </Campo>
              <Campo etiqueta="RUT empresa">
                <input className="sae-input" value={f.rutEmpresa} maxLength={20} onChange={setEv("rutEmpresa")} placeholder="Ej: 76.123.456-7" />
              </Campo>
              <Campo etiqueta="Dirección" ancho>
                <input className="sae-input" value={f.direccion} maxLength={160} onChange={setEv("direccion")} />
              </Campo>
              <Campo etiqueta="Notas internas" ayuda="Solo las ves tú: acuerdos, descuentos, cómo paga, etc." ancho>
                <textarea className="sae-input" rows={3} maxLength={1000} value={f.notasSuperAdmin} onChange={setEv("notasSuperAdmin")} />
              </Campo>
            </div>

            <div className="sae-resumen">
              <div>
                <span>Registrado</span>
                <b>{fechaTexto(ficha.creadoEn)}</b>
              </div>
              <div>
                <span>Profesionales</span>
                <b>{ficha.totales?.profesionales ?? 0}</b>
              </div>
              <div>
                <span>Clientes</span>
                <b>{ficha.totales?.clientes ?? 0}</b>
              </div>
            </div>

            <div className="sae-bloque">
              <span className="sae-etiqueta">Administradores (correo de acceso)</span>
              {ficha.admins?.length ? (
                <ul className="sae-lista sae-admins">
                  {ficha.admins.map((a) => (
                    <li key={a._id}>
                      <b>{[a.nombre, a.apellido].filter(Boolean).join(" ")}</b>
                      <span>{a.email}</span>
                      {a.telefono && <span>{formatearCelular(a.telefono)}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="sae-vacio">Sin administrador</p>
              )}
            </div>
          </>
        )}

        {pestana === "modulos" && (
          <>
            <span className="sae-etiqueta">Módulos</span>
            <div className="sae-switches">
              {MODULOS.map(([k, t, d]) => (
                <Interruptor key={k} titulo={t} detalle={d} activo={f.modulos[k]} onChange={(v) => setF((x) => ({ ...x, modulos: { ...x.modulos, [k]: v } }))} />
              ))}
            </div>
            {f.modulos.sucursales && (
              <div className="sae-mt">
                <Campo etiqueta="Sucursales activas que puede tener" ayuda="Lo que incluye su plan. Para una más, súbelo acá.">
                  <input
                    className="sae-input"
                    type="number"
                    min={1}
                    max={50}
                    value={f.limiteSucursales}
                    onChange={(e) => setF((x) => ({ ...x, limiteSucursales: e.target.value === "" ? "" : Number(e.target.value) }))}
                  />
                </Campo>
              </div>
            )}
            <span className="sae-etiqueta sae-mt">Opciones</span>
            <div className="sae-switches">
              {OPCIONES.map(([k, t, d]) => (
                <Interruptor key={k} titulo={t} detalle={d} activo={f[k]} onChange={set(k)} />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="sae-pie">
        <span className="sae-pie-txt">{hayCambios ? `${Object.keys(cambios).length} cambio${Object.keys(cambios).length === 1 ? "" : "s"} sin guardar` : "Sin cambios"}</span>
        <button type="button" className="sae-btn" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="sae-btn sae-btn-pri" disabled={!hayCambios || guardando} onClick={guardar}>
          {guardando ? <Spinner size="sm" /> : "Guardar cambios"}
        </button>
      </div>
    </Modal>
  );
};

export default ModalEditarEmpresa;
