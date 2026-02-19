<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="com.sistemadevoluntariado.model.Usuario" %>
<%@ page import="com.sistemadevoluntariado.model.Donacion" %>
<%@ page import="java.util.List" %>

<%
    HttpSession ses = request.getSession(false);
    Usuario usuario = (Usuario) (request.getAttribute("usuario") != null
            ? request.getAttribute("usuario")
            : (ses != null ? ses.getAttribute("usuarioLogeado") : null));

    if (usuario == null) {
        response.sendRedirect(request.getContextPath() + "/login");
        return;
    }
 
    List<Donacion> donaciones = (List<Donacion>) request.getAttribute("donaciones");
    if (donaciones == null) {
        donaciones = java.util.Collections.emptyList();
    }

    request.setAttribute("page", "donaciones");
%>

<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Donaciones - Sistema de Voluntariado</title>

    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/sidebar.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/dashboard.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/donaciones.css">

    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>

<jsp:include page="/includes/sidebar.jsp" />

<main class="main-content">
    <jsp:include page="/includes/topbar.jsp" />

    <div class="content-body">
        <div class="donaciones-header">
            <div>
                <h1>Gestion de Donaciones</h1>
                <p>Registra aportes externos: dinero o bienes en especie</p>
            </div>
            <button class="btn btn-primary" onclick="abrirModal()">
                <i class="fa-solid fa-circle-plus"></i> Registrar Donacion
            </button>
            
        </div>

        <% if (request.getAttribute("donacionError") != null) { %>
            <div class="alert-error" style="margin:12px 0 0 0;">
                <%= request.getAttribute("donacionError") %>
            </div>
        <% } %>

        <div class="donaciones-filtros">
            <label for="buscarDonaciones">Buscar</label>
            <input type="text" id="buscarDonaciones" placeholder="Tipo, descripcion, donante, actividad o registrado por">
        </div>

        <div class="donaciones-table">
            <table>
                <thead>
                    <tr>
                        <th>Tipo</th>
                        <th>Cantidad</th>
                        <th>Descripcion</th>
                        <th>Donante</th>
                        <th>Actividad</th>
                        <th>Registrado por</th>
                        <th>Fecha</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody id="tbodyDonaciones">
                <% if (!donaciones.isEmpty()) {
                    for (Donacion d : donaciones) { %>
                    <tr>
                        <td>
                            <span class="tag <%= "DINERO".equals(d.getTipoDonacion()) ? "dinero" : "objeto" %>">
                                <%= "DINERO".equals(d.getTipoDonacion()) ? "DINERO" : "EN ESPECIE" %>
                            </span>
                        </td>
                        <td>
                            <% if ("DINERO".equals(d.getTipoDonacion())) { %>
                                <strong>S/ <%= d.getCantidad() %></strong>
                            <% } else { %>
                                <strong><%= d.getCantidadItem() != null ? d.getCantidadItem() : d.getCantidad() %> <%= d.getItemUnidadMedida() != null ? d.getItemUnidadMedida() : "unidad" %></strong>
                                <div class="item-obs"><%= d.getItemNombre() != null ? d.getItemNombre() : "Item no especificado" %></div>
                            <% } %>
                        </td>
                        <td><%= d.getDescripcion() %></td>
                        <td>
                            <%= d.getDonanteNombre() != null ? d.getDonanteNombre() : "ANONIMO" %>
                            <% if (d.getDniDonante() != null && !d.getDniDonante().isEmpty()) { %>
                                <div class="badge-dni" style="margin-top:4px;"><%= d.getDniDonante() %></div>
                            <% } %>
                            <% if (d.getRucDonante() != null && !d.getRucDonante().isEmpty()) { %>
                                <div style="color:#6b7280; font-size:12px; margin-top:4px;">RUC: <%= d.getRucDonante() %></div>
                            <% } %>
                        </td>
                        <td><%= d.getActividad() %></td>
                        <td><%= d.getUsuarioRegistro() %></td>
                        <td><%= d.getRegistradoEn() %></td>
                        <td>
                            <%
                                String estadoRaw = d.getEstado();
                                String estadoDisplay;
                                if (estadoRaw == null || estadoRaw.trim().isEmpty()) {
                                    estadoDisplay = "PENDIENTE";
                                } else if ("ACTIVO".equalsIgnoreCase(estadoRaw)) {
                                    // compatibilidad con datos antiguos: tratar ACTIVO como CONFIRMADO
                                    estadoDisplay = "CONFIRMADO";
                                } else {
                                    estadoDisplay = estadoRaw.toUpperCase();
                                }
                                String badgeClass = "warning"; // pendiente por defecto
                                if ("CONFIRMADO".equalsIgnoreCase(estadoDisplay)) badgeClass = "success";
                                if ("ANULADO".equalsIgnoreCase(estadoDisplay) || "RECHAZADO".equalsIgnoreCase(estadoDisplay)) badgeClass = "error";
                            %>
                            <span class="badge <%= badgeClass %>"><%= estadoDisplay %></span>
                        </td>
                        <td class="acciones-cell">
                            <!-- Botón Editar -->
                            <button class="btn-icon edit" onclick="editarDonacion(<%= d.getIdDonacion() %>)" title="Editar">
                                <i class="fas fa-edit"></i>
                            </button>

                            <%-- Eliminado: eliminación directa no permitida para donaciones. Use la acción de estado (Anular) cuando corresponda. --%>

                            <!-- Estado: PENDIENTE -->
                        <% if ("PENDIENTE".equalsIgnoreCase(d.getEstado())) { %>
                            <button class="btn-icon enable" onclick="cambiarEstadoDonacion(<%= d.getIdDonacion() %>, 'CONFIRMADO')" title="Confirmar">
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="btn-icon reject" onclick="cambiarEstadoDonacion(<%= d.getIdDonacion() %>, 'RECHAZADO')" title="Rechazar">
                                <i class="fas fa-times"></i>
                            </button>
                            <button class="btn-icon cancel" onclick="cambiarEstadoDonacion(<%= d.getIdDonacion() %>, 'ANULADO')" title="Anular">
                                <i class="fas fa-ban"></i>
                            </button>
                        <% } %>

                        <!-- Estado: CONFIRMADO -->
                        <% if ("CONFIRMADO".equalsIgnoreCase(d.getEstado())) { %>
                            <button class="btn-icon cancel" onclick="cambiarEstadoDonacion(<%= d.getIdDonacion() %>, 'ANULADO')" title="Anular">
                                <i class="fas fa-ban"></i>
                            </button>
                        <% } %>

                        </td>
                    </tr>
                <% }} else { %>
                    <tr>
                        <td colspan="8" class="no-data">No hay donaciones registradas</td>
                    </tr>
                <% } %>
                </tbody>
            </table>
        </div>
        <div id="donacionesPaginacion" class="table-pagination" style="display:none;">
            <button type="button" class="btn btn-secondary btn-sm" id="btnPaginaAnterior">Anterior</button>
            <span id="textoPaginacionDonaciones"></span>
            <button type="button" class="btn btn-secondary btn-sm" id="btnPaginaSiguiente">Siguiente</button>
        </div>
    </div>
</main>

<div id="modalDonacion" class="modal-overlay">
    <div class="modal-container">
        <div class="modal-card">
            <div class="modal-header-enhanced">
                <div>
                    <h2 id="tituloModal">Registrar Donacion</h2>
                    <p>Ingresa la informacion de la donacion</p>
                </div>
                <button class="modal-close-btn" onclick="cerrarModal()">x</button>
            </div>

            <form id="formDonacion" action="${pageContext.request.contextPath}/donaciones" method="POST">
                <input type="hidden" id="idDonacion" name="idDonacion">
                <input type="hidden" id="accionDonacion" name="accion" value="registrar">
                <input type="hidden" id="motivoEdicion" name="motivoEdicion">

                <div class="form-grid">
                    <div class="form-group">
                        <label>Tipo de Donacion *</label>
                        <select id="tipoDonacion" name="tipoDonacion" class="form-input" required onchange="onTipoDonacionChange()">
                            <option value="">Seleccione</option>
                            <option value="1">Dinero</option>
                            <option value="2">En especie (item para inventario)</option>
                        </select>
                    </div>

                    <div class="form-group">
                        <label id="labelCantidad">Cantidad *</label>
                        <input type="number" id="cantidad" name="cantidad" class="form-input" min="0.01" step="0.01" required>
                    </div>

                    <div class="form-group full-width">
                        <label>Descripcion *</label>
                        <textarea id="descripcion" name="descripcion" class="form-textarea" required></textarea>
                    </div>

                    <section class="form-group full-width donation-mode-box">
                        <div class="inventory-section-title">
                            <i class="fa-solid fa-user"></i>
                            <span>Donante</span>
                        </div>
                        <div class="form-grid">
                            <div class="form-group full-width">
                                <label>
                                    <input type="checkbox" id="donacionAnonima" name="donacionAnonima" value="1">
                                    Donacion anonima
                                </label>
                            </div>
                        </div>
                        <div id="donanteFields" class="form-grid">
                            <div class="form-group">
                                <label>Tipo de donante *</label>
                                <select id="tipoDonante" name="tipoDonante" class="form-input">
                                    <option value="PERSONA">Persona</option>
                                    <option value="EMPRESA">Empresa</option>
                                    <option value="GRUPO">Grupo</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label id="labelIdent">DNI</label>
                                <input type="text" id="dniDonante" name="dniDonante" class="form-input" maxlength="20" placeholder="Requerido para Persona">
                            </div>
                            <div class="form-group">
                                <label id="labelNombreDonante">Nombre del donante *</label>
                                <input type="text" id="nombreDonante" name="nombreDonante" class="form-input" maxlength="150" placeholder="Nombre o razón social">
                                <div id="identLookupStatus" style="font-size:12px;color:#6b7280;margin-top:6px;"></div>
                            </div>
                            <div class="form-group">
                                <label>Correo</label>
                                <input type="email" id="correoDonante" name="correoDonante" class="form-input" maxlength="100">
                            </div>
                            <div class="form-group">
                                <label>Telefono</label>
                                <input type="text" id="telefonoDonante" name="telefonoDonante" class="form-input" maxlength="30">
                            </div>

                        </div>
                    </section>

                    <section id="seccionEspecie" class="form-group full-width donation-mode-box" style="display:none;">
                        <div class="inventory-section-title">
                            <i class="fa-solid fa-boxes-stacked"></i>
                            <span>Impacto en Inventario</span>
                        </div>
                        <p class="inventory-help">
                            Toda donacion en especie genera una entrada de stock en inventario.
                        </p>
                        <div class="form-grid">
                            <div class="form-group full-width">
                                <label>Item de inventario existente *</label>
                                <select id="idItem" name="idItem" class="form-input">
                                    <option value="">Seleccione item existente</option>
                                </select>
                                <div id="noItemsNotice" class="alert-info" style="display:none; margin-top:8px;">No hay ítems en el catálogo. Crea el ítem desde <a href="inventario">Inventario</a> antes de registrar donaciones en especie.</div>
                            </div>
                        </div>
                    </section>

                    <div class="form-group full-width">
                        <label>Actividad *</label>
                        <select id="actividad" name="actividad" class="form-input" required>
                            <option value="">Seleccione actividad</option>
                        </select>
                    </div>
                </div>

                <div class="modal-actions">
                    <button type="button" class="btn btn-secondary" onclick="cerrarModal()">Cancelar</button>
                    <button type="submit" id="btnGuardarDonacion" class="btn btn-primary">Registrar donacion</button>
                </div>
            </form>
        </div>
    </div>
</div>

<script src="${pageContext.request.contextPath}/js/donaciones.js?v=20260214-4"></script>
</body>
</html>
