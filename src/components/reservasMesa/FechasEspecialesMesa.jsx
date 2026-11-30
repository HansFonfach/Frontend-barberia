import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, CardBody, CardHeader, Col, FormGroup, Input, Label, Row, Spinner } from "reactstrap";
import Swal from "sweetalert2";
import { deleteFechaEspecialMesa, getFechasEspecialesMesa, putFechaEspecialMesa } from "api/reservasMesa";
import { capitalizar, DIAS_SEMANA, fechaLarga, hoyChile, mensajeError } from "utils/reservasMesa";

const diaDe = (fecha) => {
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
};

// Horario para abrir un día puntual: el del primer día de la semana que se abre
const horarioSugerido = (horario = []) => {
  const d = horario.find((h) => h.abierto && h.desde && h.hasta);
  return { desde: d?.desde || "", hasta: d?.hasta || "" };
};

const BadgeEstado = ({ abierto, desde, hasta }) =>
  abierto ? (
    <Badge color="success" pill>
      Abierto {desde} a {hasta}
    </Badge>
  ) : (
    <Badge color="danger" pill>
      Cerrado
    </Badge>
  );

/**
 * Fechas puntuales que cambian el horario semanal SOLO ese día: abrir un día
 * que normalmente está cerrado (ej. los lunes de diciembre) o cerrar uno que
 * normalmente se abre (ej. un feriado). Se guardan al tiro, aparte del resto
 * de la configuración.
 */
const FechasEspecialesMesa = ({ horario }) => {
  const sugerido = useMemo(() => horarioSugerido(horario), [horario]);
  const [datos, setDatos] = useState({ fechas: [], feriados: [] });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({ fecha: "", abierto: true, desde: "", hasta: "", motivo: "" });

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const { data } = await getFechasEspecialesMesa();
      setDatos(data);
    } catch (e) {
      Swal.fire("No se pudieron cargar las fechas especiales", mensajeError(e), "error");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Precarga el horario sugerido mientras el admin no haya escrito uno
  useEffect(() => {
    setForm((f) => (f.desde || f.hasta ? f : { ...f, ...sugerido }));
  }, [sugerido]);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const guardar = async (fecha, cuerpo) => {
    setGuardando(true);
    try {
      const { data } = await putFechaEspecialMesa(fecha, cuerpo);
      setDatos({ fechas: data.fechas, feriados: data.feriados });
      if (!cuerpo.abierto && data.reservasEseDia > 0) {
        Swal.fire(
          "Día cerrado",
          `Ojo: el ${fechaLarga(fecha)} ya hay ${data.reservasEseDia} reserva${data.reservasEseDia === 1 ? "" : "s"} tomada${
            data.reservasEseDia === 1 ? "" : "s"
          }. No se cancelan solas: revísalas en la agenda de ese día.`,
          "warning",
        );
      } else {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: `${capitalizar(fechaLarga(fecha))}: ${cuerpo.abierto ? "abierto" : "cerrado"}`,
          showConfirmButton: false,
          timer: 2200,
        });
      }
      return true;
    } catch (e) {
      Swal.fire("No se pudo guardar", mensajeError(e), "error");
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const quitar = async (fecha) => {
    setGuardando(true);
    try {
      const { data } = await deleteFechaEspecialMesa(fecha);
      setDatos(data);
    } catch (e) {
      Swal.fire("No se pudo quitar", mensajeError(e), "error");
    } finally {
      setGuardando(false);
    }
  };

  const enviarFormulario = async () => {
    if (!form.fecha) {
      Swal.fire("Falta la fecha", "Elige el día que quieres abrir o cerrar.", "info");
      return;
    }
    if (form.abierto && (!form.desde || !form.hasta)) {
      Swal.fire("Falta el horario", "Indica la primera y la última hora de llegada de ese día.", "info");
      return;
    }
    const ok = await guardar(form.fecha, {
      abierto: form.abierto,
      desde: form.abierto ? form.desde : null,
      hasta: form.abierto ? form.hasta : null,
      motivo: form.motivo,
    });
    // Se mantiene el horario para cargar varias fechas seguidas (ej. 14, 21 y 28)
    if (ok) setForm((f) => ({ ...f, fecha: "", motivo: "" }));
  };

  const textoNormal = (d) =>
    d.especial
      ? "fecha especial"
      : d.cerradoPorFeriado
        ? "los feriados quedan cerrados"
        : d.abiertoNormal
          ? "horario normal"
          : `los ${DIAS_SEMANA[diaDe(d.fecha)].toLowerCase()} no se abre`;

  // Para abrir un feriado: el horario normal de ese día de la semana o, si
  // ese día no se abre, el sugerido
  const horarioParaAbrir = (d) =>
    d.desdeNormal && d.hastaNormal ? { desde: d.desdeNormal, hasta: d.hastaNormal } : sugerido;

  return (
    <Card className="shadow-sm mb-4">
      <CardHeader className="py-3">
        <h4 className="mb-0">Fechas especiales</h4>
        <small className="text-muted">
          Abre un día que normalmente está cerrado (ej. un lunes de diciembre) o cierra uno que normalmente se abre
          (ej. un feriado). Solo cambia ese día; el horario semanal sigue igual.
        </small>
      </CardHeader>
      <CardBody>
        <Row className="align-items-end">
          <Col md="3" sm="6">
            <FormGroup>
              <Label>Fecha</Label>
              <Input type="date" min={hoyChile()} value={form.fecha} onChange={(e) => set("fecha", e.target.value)} />
            </FormGroup>
          </Col>
          <Col md="3" sm="6">
            <FormGroup>
              <Label>Ese día</Label>
              <div className="btn-group w-100" role="group">
                <Button
                  type="button"
                  color={form.abierto ? "success" : "secondary"}
                  outline={!form.abierto}
                  className="m-0"
                  onClick={() => set("abierto", true)}
                >
                  Abrir
                </Button>
                <Button
                  type="button"
                  color={!form.abierto ? "danger" : "secondary"}
                  outline={form.abierto}
                  className="m-0"
                  onClick={() => set("abierto", false)}
                >
                  Cerrar
                </Button>
              </div>
            </FormGroup>
          </Col>
          {form.abierto && (
            <>
              <Col md="2" xs="6">
                <FormGroup>
                  <Label>Primera llegada</Label>
                  <Input type="time" step="900" value={form.desde} onChange={(e) => set("desde", e.target.value)} />
                </FormGroup>
              </Col>
              <Col md="2" xs="6">
                <FormGroup>
                  <Label>Última llegada</Label>
                  <Input type="time" step="900" value={form.hasta} onChange={(e) => set("hasta", e.target.value)} />
                </FormGroup>
              </Col>
            </>
          )}
          <Col md={form.abierto ? "2" : "6"} sm="12">
            <FormGroup>
              <Label>Motivo (opcional)</Label>
              <Input
                maxLength={120}
                placeholder="Ej: Diciembre"
                value={form.motivo}
                onChange={(e) => set("motivo", e.target.value)}
              />
            </FormGroup>
          </Col>
        </Row>
        <Button type="button" color="primary" size="sm" className="m-0" disabled={guardando} onClick={enviarFormulario}>
          {guardando ? <Spinner size="sm" /> : "Guardar fecha"}
        </Button>

        {cargando ? (
          <div className="text-center py-4">
            <Spinner size="sm" />
          </div>
        ) : (
          <>
            <h5 className="mt-4 mb-2">Próximas fechas especiales</h5>
            {datos.fechas.length === 0 ? (
              <p className="text-muted small mb-0">No hay fechas especiales. Todos los días siguen el horario semanal.</p>
            ) : (
              datos.fechas.map((f) => (
                <div
                  key={f.fecha}
                  className="d-flex flex-wrap align-items-center justify-content-between border-bottom py-2"
                  style={{ gap: 8 }}
                >
                  <div>
                    <strong>{capitalizar(fechaLarga(f.fecha))}</strong>{" "}
                    <BadgeEstado abierto={f.abierto} desde={f.desde} hasta={f.hasta} />
                    {f.motivo && <span className="text-muted small ml-2">{f.motivo}</span>}
                    {!f.abierto && f.reservas > 0 && (
                      <div className="small text-warning">
                        Hay {f.reservas} reserva{f.reservas === 1 ? "" : "s"} tomada{f.reservas === 1 ? "" : "s"} ese día:
                        revísalas en la agenda.
                      </div>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    outline
                    color="secondary"
                    className="m-0"
                    disabled={guardando}
                    onClick={() => quitar(f.fecha)}
                  >
                    {f.esFeriado && f.abierto ? "Volver a cerrarlo (feriado)" : "Volver al horario normal"}
                  </Button>
                </div>
              ))
            )}

            <h5 className="mt-4 mb-2">Feriados que vienen</h5>
            {datos.feriados.length === 0 ? (
              <p className="text-muted small mb-0">No hay feriados cargados para los próximos meses.</p>
            ) : (
              datos.feriados.map((d) => (
                <div
                  key={d.fecha}
                  className="d-flex flex-wrap align-items-center justify-content-between border-bottom py-2"
                  style={{ gap: 8 }}
                >
                  <div>
                    <strong>{capitalizar(fechaLarga(d.fecha))}</strong>
                    <span className="text-muted small ml-2">{d.nombre}</span>
                    <div className="small mt-1">
                      <BadgeEstado abierto={d.abierto} desde={d.desde} hasta={d.hasta} />
                      <span className="text-muted ml-2">({textoNormal(d)})</span>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap" style={{ gap: 6 }}>
                    {d.especial ? (
                      <Button
                        type="button"
                        size="sm"
                        outline
                        color="secondary"
                        className="m-0"
                        disabled={guardando}
                        onClick={() => quitar(d.fecha)}
                      >
                        {d.esFeriado && d.especial.abierto ? "Volver a cerrarlo" : "Volver al horario normal"}
                      </Button>
                    ) : d.abierto ? (
                      <Button
                        type="button"
                        size="sm"
                        outline
                        color="danger"
                        className="m-0"
                        disabled={guardando}
                        onClick={() => guardar(d.fecha, { abierto: false, motivo: d.nombre })}
                      >
                        Cerrar este día
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        outline
                        color="success"
                        className="m-0"
                        disabled={guardando || !horarioParaAbrir(d).desde}
                        title={!horarioParaAbrir(d).desde ? "Primero define el horario de algún día de la semana" : undefined}
                        onClick={() => guardar(d.fecha, { abierto: true, ...horarioParaAbrir(d), motivo: d.nombre })}
                      >
                        Abrir este día ({horarioParaAbrir(d).desde} a {horarioParaAbrir(d).hasta})
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
};

export default FechasEspecialesMesa;
