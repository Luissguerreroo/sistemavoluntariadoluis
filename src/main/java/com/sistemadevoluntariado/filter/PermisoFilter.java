package com.sistemadevoluntariado.filter;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.logging.Logger;

import com.sistemadevoluntariado.dao.PermisoDAO;
import com.sistemadevoluntariado.model.Usuario;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.FilterConfig;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebFilter(urlPatterns = {"/inventario", "/donaciones"})
public class PermisoFilter implements Filter {

    private static final Logger logger = Logger.getLogger(PermisoFilter.class.getName());
    private static final Map<String, String> RUTA_PERMISO = new HashMap<>();

    static {
        RUTA_PERMISO.put("/inventario", "inventario.ver");
        RUTA_PERMISO.put("/donaciones", "donaciones.ver");
    }

    private PermisoDAO permisoDAO;

    @Override
    public void init(FilterConfig filterConfig) throws ServletException {
        this.permisoDAO = new PermisoDAO();
        logger.info("PermisoFilter iniciado para Inventario/Donaciones");
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;
        HttpSession session = req.getSession(false);

        if (session == null || session.getAttribute("usuarioLogeado") == null) {
            res.sendRedirect(req.getContextPath() + "/login");
            return;
        }

        Usuario usuarioLogeado = (Usuario) session.getAttribute("usuarioLogeado");
        String ruta = req.getRequestURI().substring(req.getContextPath().length());
        int q = ruta.indexOf('?');
        if (q > 0) {
            ruta = ruta.substring(0, q);
        }

        String permisoRequerido = RUTA_PERMISO.get(ruta);
        if (permisoRequerido == null) {
            chain.doFilter(request, response);
            return;
        }

        @SuppressWarnings("unchecked")
        List<Integer> permisosEnSession = (List<Integer>) session.getAttribute("permisosUsuario");
        if (permisosEnSession == null || permisosEnSession.isEmpty()) {
            permisosEnSession = permisoDAO.obtenerPermisosDeUsuario(usuarioLogeado.getIdUsuario());
            session.setAttribute("permisosUsuario", permisosEnSession);
        }

        boolean tieneAcceso = permisoDAO.tienePermiso(usuarioLogeado.getIdUsuario(), permisoRequerido);
        if (tieneAcceso) {
            chain.doFilter(request, response);
            return;
        }

        req.getSession().setAttribute("mensajeError", "No tienes permiso para acceder a esa seccion.");
        res.sendRedirect(req.getContextPath() + "/dashboard");
    }

    @Override
    public void destroy() {}
}
