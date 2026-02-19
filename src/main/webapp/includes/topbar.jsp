<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ page import="com.sistemadevoluntariado.model.Usuario" %>

<%
    Usuario usuario = (Usuario) (request.getAttribute("usuario") != null ? request.getAttribute("usuario") : session.getAttribute("usuarioLogeado"));
    if (usuario == null) {
        response.sendRedirect(request.getContextPath() + "/login");
        return;
    }
%>

<header class="top-bar">
    <div>
        <h1>SISTEMA DE VOLUNTARIADO</h1>
        <p>Bienvenido,
            <strong><%= usuario.getNombres() %> <%= usuario.getApellidos() %></strong>
        </p>
    </div>

    <div class="top-actions">
        <div class="user-profile" id="openAvatarModal">
            <div class="avatar">
                <% if (usuario.getFotoPerfil() != null && !usuario.getFotoPerfil().isEmpty()) { %>
                    <img src="<%= request.getContextPath() + "/" + usuario.getFotoPerfil() %>?t=<%= System.currentTimeMillis() %>" alt="Foto de perfil" class="avatar-img" onerror="this.onerror=null; this.src='<%= request.getContextPath() %>/img/perfil.png';">
                <% } else { %>
                    <img src="<%= request.getContextPath() %>/img/perfil.png" alt="Foto de perfil" class="avatar-img">
                <% } %>
            </div>
            <div class="info">
                <span class="name"><%= usuario.getNombres() %> <%= usuario.getApellidos() %></span>
                <span class="role">Usuario</span>
            </div>
        </div>
    </div>
</header>

<div class="modal" id="avatarModal">
    <div class="modal-content foto-modal">
        <h2>Actualizar Foto de Perfil</h2>
        <form id="uploadForm" enctype="multipart/form-data">
            <div class="foto-preview" id="previewContainer">
                <img id="previewImg" src="" alt="Vista previa">
                <div class="foto-preview-placeholder" id="previewPlaceholder">
                    <span>Sin foto</span>
                </div>
            </div>

            <input type="file" name="foto" id="fotoInput" accept="image/*" required style="display:none;">

            <button type="button" class="btn-seleccionar-foto" id="btnSeleccionarFoto">
                <span id="nombreArchivo">Seleccionar imagen</span>
            </button>
            <p class="foto-hint">Formatos: JPG, PNG, GIF - Maximo 5 MB</p>

            <div class="modal-buttons">
                <button type="button" id="closeModal">Cancelar</button>
                <button type="submit" class="save" id="btnGuardarFoto">Guardar Foto</button>
            </div>
        </form>
    </div>
</div>

<script src="${pageContext.request.contextPath}/js/topbar.js"></script>
