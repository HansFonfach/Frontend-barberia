import React, { useCallback, useEffect, useState } from "react";
import { Button, Container, FormGroup, Input, Label, Modal, ModalBody, ModalFooter, ModalHeader, Spinner } from "reactstrap";
import { Copy, MapPin, Navigation, Phone, Plus, Star } from "lucide-react";
import Swal from "sweetalert2";
import UserHeader from "components/Headers/UserHeader";
import { useEmpresa } from "context/EmpresaContext";
import {
  deleteSucursal,
  getSucursales,
  patchEstadoSucursal,
  patchPrincipalSucursal,
  postSucursal,
  putSucursal,
} from "api/sucursales";
import "./sucursalesPanel.css";

const VACIA = { nombre: "", direccion: "", comuna: "", ciudad: "", mapaUrl: "", telefono: "", indicaciones: "" };
const mensaje = (e, porDefecto = "Ocurrió un error, intenta de nuevo") => e?.response?.data?.message || porDefecto;
const fechaHora = (iso) =>
  new Date(iso).toLocaleString("es-CL", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "America/Santiago",
  });

/** Lista de reservas que impiden la acción (para el aviso). */
const listaReservas = (data) =>
  `<ul style="text-align:left;font-size:.9rem;margin:10px 0 0;padding-left:18px">${(data?.reservas || [])
    .map((r) => `<li>${fechaHora(r.fecha)} · ${r.cliente} · ${r.servicio}</li>`)
    .join("")}</ul>${data?.total > (data?.reservas || []).length ? `<small>y ${data.total - data.reservas.length} más…</small>` : ""}`;

/**
 * Sucursales del negocio: las crea, edita, activa/desactiva y elige su
 * principal el mismo negocio, hasta el límite de su plan.
 */
const GestionSucursales = () => {
  const { empresa } = useEmpresa() || {};
  const [datos, setDatos] = useState({ sucursales: [], limite: 3, activas: 0 });
  const [cargando, setCargando] = useState(true);
  const [modal, setModal] = useState(null); // { id|null, form }
  const [guardando, setGuardando] = useState(false);

  const aplicar = (data) =>
    setDatos((d) => {
      const sucursales = data.sucursales || d.sucursales;
      return { sucursales, limite: data.limite ?? d.limite, activas: sucursales.filter((s) => s.activa).length };
    });

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const { data } = await getSucursales();
      aplicar(data);
    } catch (e) {
      Swal.fire("No se pudieron cargar las sucursales", mensaje(e), "error");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const llegoAlLimite = datos.activas >= datos.limite;

  const abrirNueva = () => {
    if (llegoAlLimite) {
      Swal.fire(
        "Llegaste al límite de tu plan",
        `Tu plan incluye ${datos.limite} sucursal${datos.limite === 1 ? "" : "es"} activa${datos.limite === 1 ? "" : "s"}. Escríbenos para agregar otra.`,
        "info",
      );
      return;
    }
    setModal({ id: null, form: { ...VACIA } });
  };

  const abrirEditar = (s) =>
    setModal({ id: s._id, form: Object.fromEntries(Object.keys(VACIA).map((k) => [k, s[k] || ""])) });

  const setCampo = (campo, valor) => setModal((m) => ({ ...m, form: { ...m.form, [campo]: valor } }));

  const guardar = async () => {
    if (!modal.form.nombre.trim()) {
      Swal.fire("Falta el nombre", "Ponle un nombre a la sucursal (ej. Viña del Mar).", "info");
      return;
    }
    setGuardando(true);
    try {
      const { data } = modal.id ? await putSucursal(modal.id, modal.form) : await postSucursal(modal.form);
      aplicar(data);
      setModal(null);
    } catch (e) {
      Swal.fire("No se pudo guardar", mensaje(e), "error");
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (s) => {
    if (s.activa) {
      const ok = await Swal.fire({
        title: `¿Desactivar ${s.nombre}?`,
        text: "Ya no aparecerá para reservar. Puedes volver a activarla cuando quieras.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Desactivar",
        cancelButtonText: "Cancelar",
      });
      if (!ok.isConfirmed) return;
    }
    try {
      const { data } = await patchEstadoSucursal(s._id, !s.activa);
      aplicar(data);
    } catch (e) {
      const d = e?.response?.data;
      if (d?.code === "RESERVAS_FUTURAS") {
        Swal.fire({ title: "Tiene reservas por venir", html: `${d.message}${listaReservas(d)}`, icon: "warning" });
      } else {
        Swal.fire("No se pudo cambiar", mensaje(e), "error");
      }
    }
  };

  const hacerPrincipal = async (s) => {
    const ok = await Swal.fire({
      title: `¿Marcar ${s.nombre} como principal?`,
      text: "Los horarios y reservas que no tenían sucursal quedan en la principal actual.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, marcar",
      cancelButtonText: "Cancelar",
    });
    if (!ok.isConfirmed) return;
    try {
      const { data } = await patchPrincipalSucursal(s._id);
      aplicar(data);
    } catch (e) {
      Swal.fire("No se pudo cambiar", mensaje(e), "error");
    }
  };

  const eliminar = async (s) => {
    const ok = await Swal.fire({
      title: `¿Borrar ${s.nombre}?`,
      text: "Solo se puede borrar una sucursal que nunca se usó. Esto no se puede deshacer.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Borrar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#f5365c",
    });
    if (!ok.isConfirmed) return;
    try {
      const { data } = await deleteSucursal(s._id);
      aplicar(data);
    } catch (e) {
      Swal.fire("No se pudo borrar", mensaje(e), "error");
    }
  };

  const linkDe = (s) => `${window.location.origin}/${empresa?.slug || ""}/reservar?sucursal=${s.slug}`;
  const copiarLink = async (s) => {
    try {
      await navigator.clipboard.writeText(linkDe(s));
      Swal.fire({ toast: true, position: "top-end", icon: "success", title: "Link copiado", showConfirmButton: false, timer: 1800 });
    } catch {
      Swal.fire("Copia este link", linkDe(s), "info");
    }
  };

  return (
    <>
      <UserHeader title="Sucursales" />
      <Container className="mt--7 sp" fluid>
        <div className="sp-card sp-cab">
          <div>
            <h3>Tus sucursales</h3>
            <p>
              Tus clientes eligen la sucursal antes de reservar. Después asigna en <b>Asignar horarios</b> o en{" "}
              <b>Jornadas por fecha</b> en qué sucursal atiendes cada día.
            </p>
          </div>
          <div className="sp-cab-acc">
            <span className={`sp-cupo ${llegoAlLimite ? "lleno" : ""}`}>
              {datos.activas} de {datos.limite} activas
            </span>
            <Button color="primary" className="m-0" onClick={abrirNueva}>
              <Plus size={16} /> Nueva sucursal
            </Button>
          </div>
        </div>

        {cargando ? (
          <div className="text-center py-5">
            <Spinner color="primary" />
          </div>
        ) : datos.sucursales.length === 0 ? (
          <div className="sp-card sp-vacio">
            <MapPin size={36} />
            <h4>Aún no tienes sucursales</h4>
            <p>Crea la primera: quedará como tu sucursal principal (donde quedan tus horarios y reservas actuales).</p>
            <Button color="primary" onClick={abrirNueva}>
              <Plus size={16} /> Crear mi primera sucursal
            </Button>
          </div>
        ) : (
          <div className="sp-grid">
            {datos.sucursales.map((s) => {
              const lugar = [s.direccion, s.comuna, s.ciudad].filter(Boolean).join(", ");
              return (
                <div key={s._id} className={`sp-card sp-suc ${s.activa ? "" : "off"}`}>
                  <div className="sp-suc-cab">
                    <h4>{s.nombre}</h4>
                    <div className="sp-badges">
                      {s.principal && (
                        <span className="sp-badge principal">
                          <Star size={11} /> Principal
                        </span>
                      )}
                      {!s.activa && <span className="sp-badge off">Desactivada</span>}
                    </div>
                  </div>
                  <ul className="sp-datos">
                    <li>
                      <MapPin size={14} /> {lugar || <i>Sin dirección</i>}
                    </li>
                    {s.telefono && (
                      <li>
                        <Phone size={14} /> {s.telefono}
                      </li>
                    )}
                    {s.mapaUrl && (
                      <li>
                        <Navigation size={14} />{" "}
                        <a href={s.mapaUrl} target="_blank" rel="noopener noreferrer">
                          Ver en el mapa
                        </a>
                      </li>
                    )}
                  </ul>
                  {s.indicaciones && <p className="sp-ind">{s.indicaciones}</p>}
                  <div className="sp-reservas">
                    {s.reservasFuturas > 0
                      ? `${s.reservasFuturas} reserva${s.reservasFuturas === 1 ? "" : "s"} por venir`
                      : "Sin reservas por venir"}
                  </div>
                  {s.activa && (
                    <button type="button" className="sp-link" onClick={() => copiarLink(s)} title={linkDe(s)}>
                      <Copy size={13} /> Copiar link de reserva de esta sucursal
                    </button>
                  )}
                  <div className="sp-acc">
                    <Button size="sm" color="primary" outline className="m-0" onClick={() => abrirEditar(s)}>
                      Editar
                    </Button>
                    {!s.principal && s.activa && (
                      <Button size="sm" color="secondary" outline className="m-0" onClick={() => hacerPrincipal(s)}>
                        Marcar principal
                      </Button>
                    )}
                    {!s.principal && (
                      <Button size="sm" color={s.activa ? "warning" : "success"} outline className="m-0" onClick={() => cambiarEstado(s)}>
                        {s.activa ? "Desactivar" : "Activar"}
                      </Button>
                    )}
                    {!s.principal && (
                      <Button size="sm" color="danger" outline className="m-0" onClick={() => eliminar(s)}>
                        Borrar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Container>

      <Modal isOpen={!!modal} toggle={() => !guardando && setModal(null)} centered>
        <ModalHeader toggle={() => !guardando && setModal(null)}>{modal?.id ? "Editar sucursal" : "Nueva sucursal"}</ModalHeader>
        {modal && (
          <ModalBody>
            <FormGroup>
              <Label>Nombre *</Label>
              <Input value={modal.form.nombre} maxLength={60} placeholder="Ej: Viña del Mar" onChange={(e) => setCampo("nombre", e.target.value)} />
            </FormGroup>
            <FormGroup>
              <Label>Dirección</Label>
              <Input value={modal.form.direccion} maxLength={160} placeholder="Calle, número, oficina o piso" onChange={(e) => setCampo("direccion", e.target.value)} />
            </FormGroup>
            <div className="sp-dos">
              <FormGroup>
                <Label>Comuna</Label>
                <Input value={modal.form.comuna} maxLength={60} onChange={(e) => setCampo("comuna", e.target.value)} />
              </FormGroup>
              <FormGroup>
                <Label>Ciudad</Label>
                <Input value={modal.form.ciudad} maxLength={60} onChange={(e) => setCampo("ciudad", e.target.value)} />
              </FormGroup>
            </div>
            <FormGroup>
              <Label>Link de Google Maps</Label>
              <Input value={modal.form.mapaUrl} maxLength={500} placeholder="https://maps.app.goo.gl/..." onChange={(e) => setCampo("mapaUrl", e.target.value)} />
            </FormGroup>
            <FormGroup>
              <Label>Teléfono o WhatsApp de la sucursal</Label>
              <Input value={modal.form.telefono} maxLength={25} placeholder="Opcional" onChange={(e) => setCampo("telefono", e.target.value)} />
            </FormGroup>
            <FormGroup className="mb-0">
              <Label>Indicaciones para llegar</Label>
              <Input
                type="textarea"
                rows={2}
                maxLength={400}
                value={modal.form.indicaciones}
                placeholder="Ej: dentro de Clínica X, piso 3. Estacionamiento en el subterráneo."
                onChange={(e) => setCampo("indicaciones", e.target.value)}
              />
            </FormGroup>
          </ModalBody>
        )}
        <ModalFooter>
          <Button color="secondary" outline onClick={() => setModal(null)} disabled={guardando}>
            Cancelar
          </Button>
          <Button color="primary" onClick={guardar} disabled={guardando}>
            {guardando ? <Spinner size="sm" /> : "Guardar"}
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};

export default GestionSucursales;
