import React, { useContext, useEffect, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Container,
  Row,
  Col,
  Table,
  Modal,
  ModalBody,
  Form,
  FormGroup,
  Input,
  Badge,
} from "reactstrap";
import UserHeader from "components/Headers/UserHeader.js";
import ServiciosContext from "context/ServiciosContext";
import Swal from "sweetalert2";
import { useParams } from "react-router-dom";
import { listarCategoriasPublico } from "api/categoria";

import { Tag } from "lucide-react"; // 👈 agregar al import existente de lucide-react
import ModalPromocionServicio from "components/servicios/ModalPromocionServicios";
import { getSucursales } from "api/sucursales";

const GestionServicios = () => {
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [form, setForm] = useState({
    _id: null,
    nombre: "",
    precio: "",
    descripcion: "",
    categoriaId: "",
  });

  const [categorias, setCategorias] = useState([]);
  const [modalPromocion, setModalPromocion] = useState({
    abierto: false,
    servicio: null,
  });
  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

  const { slug } = useParams();

  // Módulo "sucursales": dónde se ofrece cada servicio y precio por sucursal
  const [sucursales, setSucursales] = useState([]);
  useEffect(() => {
    getSucursales()
      .then(({ data }) => setSucursales((data.sucursales || []).filter((s) => s.activa)))
      .catch(() => setSucursales([])); // sin el módulo responde 403: no se muestra nada
  }, []);
  const usaSucursales = sucursales.length > 0;

  useEffect(() => {
    const cargarCategorias = async () => {
      const res = await listarCategoriasPublico(slug);
      setCategorias(res);
    };

    if (slug) cargarCategorias();
  }, [slug]);

  const { servicios, crearServicio, deleteServicio, updateServicio } =
    useContext(ServiciosContext);

  const toggle = () => setModal(!modal);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleNuevo = () => {
    setEditando(false);
    setForm({
      _id: null,
      nombre: "",
      precio: "",
      descripcion: "",
      instrucciones: "",
      cuidados: "",
      categoriaId: "",
    });
    setModal(true);
  };

  const handleEditar = (servicio) => {
    setEditando(true);

    setForm({
      _id: servicio._id,
      nombre: servicio.nombre || "",
      precio: servicio.precio || "",
      descripcion: servicio.descripcion || "",
      instrucciones: servicio.instrucciones || "",
      cuidados: servicio.cuidados || "",

      // 👇 ESTE ES EL FIX CLAVE
      categoriaId: servicio.categoria || "",
      destacado: servicio.destacado || "",
      // Sucursales: lista vacía = se ofrece en todas
      sucursales: (servicio.sucursales || []).map(String),
      preciosSucursal: Object.fromEntries(
        (servicio.preciosSucursal || []).map((p) => [String(p.sucursal), String(p.precio)]),
      ),
    });

    setModal(true);
  };

  const handleGuardar = async () => {
    if (!form.nombre.trim()) {
      Swal.fire("Error", "El nombre del servicio es obligatorio", "error");
      return;
    }

    if (!form.precio || parseFloat(form.precio) <= 0) {
      Swal.fire("Error", "El precio debe ser mayor a 0", "error");
      return;
    }

    setGuardando(true);
    try {
      if (editando) {
        await updateServicio(form._id, {
          nombre: form.nombre.trim(),
          precio: parseFloat(form.precio),
          descripcion: form.descripcion.trim(),
          instrucciones: form.instrucciones?.trim() || "",
          cuidados: form.cuidados?.trim() || "",
          categoriaId: form.categoriaId,
          destacado: form.destacado || "",
          ...(usaSucursales && {
            sucursales: form.sucursales || [],
            preciosSucursal: Object.entries(form.preciosSucursal || {})
              .filter(([, precio]) => precio !== "" && precio !== null && precio !== undefined)
              .map(([sucursal, precio]) => ({ sucursal, precio: Number(precio) })),
          }),
        });
      } else {
        await crearServicio(
          form.nombre.trim(),
          parseFloat(form.precio),
          form.descripcion.trim(),
          form.instrucciones?.trim() || "",
          form.cuidados?.trim() || "",
          form.categoriaId, // 👈 FALTABA
        );
      }

      Swal.fire("Listo", "Servicio guardado", "success");
      setModal(false);
    } catch (error) {
      Swal.fire("Error", "No se pudo guardar", "error");
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (servicio) => {
    const confirmar = await Swal.fire({
      title: "¿Eliminar servicio?",
      text: servicio.nombre,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
    });

    if (confirmar.isConfirmed) {
      setEliminandoId(servicio._id);
      try {
        await deleteServicio(servicio._id);
        Swal.fire("Eliminado", "Servicio eliminado", "success");
      } finally {
        setEliminandoId(null);
      }
    }
  };

  const abrirModalPromocion = (servicio) => {
    setModalPromocion({ abierto: true, servicio });
  };

  const cerrarModalPromocion = () => {
    setModalPromocion({ abierto: false, servicio: null });
  };

  const guardarPromocion = async (descuentoData) => {
    try {
      await updateServicio(modalPromocion.servicio._id, {
        descuento: descuentoData,
      });
      Swal.fire("Listo", "Promoción actualizada", "success");
    } catch (error) {
      Swal.fire("Error", "No se pudo guardar la promoción", "error");
    }
  };

  const serviciosFiltrados = servicios.filter(
    (s) =>
      s.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      s.descripcion.toLowerCase().includes(busqueda.toLowerCase()),
  );

  const sinServicios = serviciosFiltrados.length === 0;

  return (
    <>
      <UserHeader />

      <Container className="mt--7" fluid>
        <Row className="justify-content-center">
          <Col xl="10">
            <Card className="shadow">
              <CardHeader>
                <Row>
                  <Col>
                    <h3>Gestión de Servicios</h3>
                    <small className="text-muted">
                      Administra los servicios
                    </small>
                  </Col>

                  <Col className="text-right">
                    <Button color="primary" size="sm" onClick={handleNuevo}>
                      + Nuevo
                    </Button>
                  </Col>
                </Row>
              </CardHeader>

              <CardBody>
                {/* BUSCADOR */}
                <Row className="mb-3">
                  <Col md="6">
                    <Input
                      placeholder="Buscar..."
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                    />
                  </Col>

                  <Col className="text-right d-none d-md-block">
                    <Badge color="primary">
                      {serviciosFiltrados.length} servicios
                    </Badge>
                  </Col>
                </Row>

                {/* ESTADO VACÍO */}
                {sinServicios && (
                  <div className="text-center py-5 text-muted">
                    <i className="ni ni-box-2" style={{ fontSize: 40 }} />
                    <h4 className="mt-3">No hay servicios aún</h4>
                    <p className="mb-3">
                      Crea tu primer servicio para poder asignarlo a las
                      reservas.
                    </p>
                    <Button color="primary" size="sm" onClick={handleNuevo}>
                      + Crear servicio
                    </Button>
                  </div>
                )}

                {/* MOBILE */}
                {!sinServicios && (
                  <div className="d-block d-md-none">
                    {serviciosFiltrados.map((s) => (
                      <Card key={s._id} className="mb-3 shadow-sm">
                        <CardBody>
                          <h5>{s.nombre}</h5>

                          <p className="text-muted small mb-2">
                            {s.descripcion}
                          </p>

                          <Badge color="success" pill>
                            ${s.precio}
                          </Badge>

                          <div className="mt-3 d-flex justify-content-between">
                            <Button
                              size="sm"
                              color="primary"
                              onClick={() => handleEditar(s)}
                            >
                              Editar
                            </Button>

                            <Button
                              size="sm"
                              color="danger"
                              onClick={() => handleEliminar(s)}
                              disabled={eliminandoId === s._id}
                            >
                              {eliminandoId === s._id
                                ? "Eliminando..."
                                : "Eliminar"}
                            </Button>
                            <Button
                              size="sm"
                              color="danger"
                              outline
                              className="mr-2"
                              onClick={() => abrirModalPromocion(s)}
                            >
                              <Tag size={13} className="mr-1" />
                              Promoción
                            </Button>
                          </div>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                )}

                {/* DESKTOP */}
                {!sinServicios && (
                  <div className="d-none d-md-block">
                    <Table responsive>
                      <thead>
                        <tr>
                          <th>Servicio</th>
                          <th>Precio</th>
                          <th className="text-right">Acciones</th>
                        </tr>
                      </thead>

                      <tbody>
                        {serviciosFiltrados.map((s) => (
                          <tr key={s._id}>
                            <td>{s.nombre}</td>
                            <td>
                              {s.descuento?.activo ? (
                                <div>
                                  <span
                                    style={{
                                      textDecoration: "line-through",
                                      color: "#94a3b8",
                                      fontSize: "0.8rem",
                                    }}
                                  >
                                    ${s.precio}
                                  </span>{" "}
                                  <Badge color="danger" pill>
                                    -{s.descuento.porcentaje}%
                                  </Badge>
                                </div>
                              ) : (
                                <span>${s.precio}</span>
                              )}
                            </td>
                            <td className="text-right">
                              <Button
                                size="sm"
                                color="primary"
                                className="mr-2"
                                onClick={() => handleEditar(s)}
                              >
                                Editar
                              </Button>

                              <Button
                                size="sm"
                                color="danger"
                                onClick={() => handleEliminar(s)}
                                disabled={eliminandoId === s._id}
                              >
                                {eliminandoId === s._id
                                  ? "Eliminando..."
                                  : "Eliminar"}
                              </Button>
                              <Button
                                size="sm"
                                color="danger"
                                outline
                                className="mr-2"
                                onClick={() => abrirModalPromocion(s)}
                              >
                                <Tag size={13} className="mr-1" />
                                Promoción
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>
      </Container>

      {/* MODAL */}
      <Modal isOpen={modal} toggle={toggle} centered>
        <ModalBody>
          <Form>
            <FormGroup>
              <label>Nombre</label>
              <Input
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
              />
            </FormGroup>

            <FormGroup>
              <label>Precio</label>
              <Input
                type="number"
                name="precio"
                value={form.precio}
                onChange={handleChange}
              />
            </FormGroup>

            <FormGroup>
              <label>Descripción</label>
              <Input
                type="textarea"
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
              />
            </FormGroup>
            <FormGroup>
              <label>Categoría</label>

              <Input
                type="select"
                name="categoriaId"
                value={form.categoriaId}
                onChange={handleChange}
              >
                <option value="">Seleccione una categoría</option>

                {categorias.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.nombre}
                  </option>
                ))}
              </Input>
            </FormGroup>
            {editando && usaSucursales && (
              <FormGroup>
                <label>Dónde se ofrece</label>
                <div className="custom-control custom-checkbox mb-2">
                  <input
                    type="checkbox"
                    className="custom-control-input"
                    id="serv-todas-suc"
                    checked={!(form.sucursales || []).length}
                    onChange={(e) =>
                      setForm({ ...form, sucursales: e.target.checked ? [] : sucursales.map((s) => s._id) })
                    }
                  />
                  <label className="custom-control-label" htmlFor="serv-todas-suc">
                    En todas las sucursales
                  </label>
                </div>
                {(form.sucursales || []).length > 0 && (
                  <div className="pl-3 mb-2">
                    {sucursales.map((s) => {
                      const marcada = form.sucursales.includes(s._id);
                      return (
                        <div key={s._id} className="custom-control custom-checkbox mb-1">
                          <input
                            type="checkbox"
                            className="custom-control-input"
                            id={`serv-suc-${s._id}`}
                            checked={marcada}
                            onChange={() => {
                              const lista = marcada
                                ? form.sucursales.filter((id) => id !== s._id)
                                : [...form.sucursales, s._id];
                              // Desmarcar todas = vuelve a "en todas"
                              setForm({ ...form, sucursales: lista });
                            }}
                          />
                          <label className="custom-control-label" htmlFor={`serv-suc-${s._id}`}>
                            {s.nombre}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                )}

                <label className="mt-2">Precio por sucursal (opcional)</label>
                {sucursales
                  .filter((s) => !(form.sucursales || []).length || form.sucursales.includes(s._id))
                  .map((s) => (
                    <div key={s._id} className="d-flex align-items-center mb-2" style={{ gap: 10 }}>
                      <span style={{ flex: 1, fontSize: "0.88rem" }}>{s.nombre}</span>
                      <Input
                        type="number"
                        min="0"
                        style={{ maxWidth: 160 }}
                        placeholder={form.precio ? `$${Number(form.precio).toLocaleString("es-CL")}` : "Precio general"}
                        value={form.preciosSucursal?.[s._id] ?? ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            preciosSucursal: { ...(form.preciosSucursal || {}), [s._id]: e.target.value },
                          })
                        }
                      />
                    </div>
                  ))}
                <small className="text-muted">
                  Si dejas un precio vacío, en esa sucursal se cobra el precio general.
                </small>
              </FormGroup>
            )}
            {editando && (
              <FormGroup>
                <label>Destacar en la página pública</label>
                <Input
                  type="select"
                  name="destacado"
                  value={form.destacado || ""}
                  onChange={handleChange}
                >
                  <option value="">No destacar</option>
                  <option value="destacado">Destacado</option>
                  <option value="principal">Muy destacado (★ Recomendado)</option>
                </Input>
                <small className="text-muted">
                  Aparece en el recuadro de servicios destacados al inicio de tu página (su título lo
                  cambias en Configuración → General).
                </small>
              </FormGroup>
            )}
            <FormGroup>
              <label>Instrucciones para el cliente</label>
              <Input
                type="textarea"
                rows="6"
                name="instrucciones"
                value={form.instrucciones || ""}
                onChange={handleChange}
                placeholder={`• Venir sin maquillaje
• No venir con acompañantes
• Llegar 10 minutos antes`}
              />
            </FormGroup>
            <FormGroup>
              <label>Cuidados post servicio</label>
              <Input
                type="textarea"
                rows="6"
                name="cuidados"
                value={form.cuidados || ""}
                onChange={handleChange}
                placeholder={`• No mojar pestañas en 24 hrs`}
              />
            </FormGroup>

            <Button
              block
              color="primary"
              onClick={handleGuardar}
              disabled={guardando}
            >
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </Form>
        </ModalBody>
      </Modal>
      <ModalPromocionServicio
        isOpen={modalPromocion.abierto}
        toggle={cerrarModalPromocion}
        servicio={modalPromocion.servicio}
        onGuardar={guardarPromocion}
      />
    </>
  );
};

export default GestionServicios;
