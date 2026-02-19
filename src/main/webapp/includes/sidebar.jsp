<%@ page language="java" contentType="text/html; charset=UTF-8"
pageEncoding="UTF-8" %>
<%@ page import="java.util.List, java.util.ArrayList" %>
<%
    @SuppressWarnings("unchecked")
    List<Integer> _permisos = (List<Integer>) session.getAttribute("permisosUsuario");
    if (_permisos == null) _permisos = new ArrayList<>();

    boolean pDonaciones = _permisos.contains(8);
    boolean pInventario = _permisos.contains(9);
    boolean grupoDonaciones = pDonaciones || pInventario;
%>

<link
  rel="stylesheet"
  href="${pageContext.request.contextPath}/css/sidebar.css"
/>
<link
  href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
  rel="stylesheet"
/>

<aside class="sidebar">
  <div class="sidebar-header">
    <img
      src="${pageContext.request.contextPath}/img/logo.png"
      alt="Logo Voluntariado"
      class="logo-img"
    />
  </div>

  <nav class="sidebar-nav">
    <% if (grupoDonaciones) { %>
    <div class="group">
      <button class="accordion">
        <span class="group-text">Donaciones e Inventario</span>
        <svg class="chevron" viewBox="0 0 24 24">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <div class="panel">
        <% if (pDonaciones) { %>
        <a
          href="${pageContext.request.contextPath}/donaciones"
          class="nav-item ${page eq 'donaciones' ? 'active' : ''}"
        >
          <span>Donaciones</span>
        </a>
        <% } %>

        <% if (pInventario) { %>
        <a
          href="${pageContext.request.contextPath}/inventario"
          class="nav-item ${page eq 'inventario' ? 'active' : ''}"
        >
          <span>Inventario</span>
        </a>
        <% } %>
      </div>
    </div>
    <% } %>
  </nav>

  <div class="sidebar-footer">
    <a href="#" class="nav-item logout-item" onclick="logout(event)">
      <span>Cerrar Sesion</span>
    </a>
  </div>
</aside>

<script src="${pageContext.request.contextPath}/js/sidebar.js"></script>
<script src="${pageContext.request.contextPath}/js/session-manager.js"></script>
<script>
  function logout(event) {
    event.preventDefault();
    window.location.href = "${pageContext.request.contextPath}/logout";
  }
</script>
