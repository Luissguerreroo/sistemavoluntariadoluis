package com.sistemadevoluntariado.filter;

import java.io.IOException;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.logging.Logger;

import com.sistemadevoluntariado.dao.PermisoDAO;
import com.sistemadevoluntariado.dao.UsuarioDAO;
import com.sistemadevoluntariado.model.Usuario;
import com.sistemadevoluntariado.util.CookieUtil;
import com.sistemadevoluntariado.util.JwtUtil;

import io.jsonwebtoken.Claims;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.FilterConfig;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public class AuthFilter implements Filter {

    private static final Logger logger = Logger.getLogger(AuthFilter.class.getName());
    private static final Set<String> RUTAS_PRIVADAS_PERMITIDAS = new HashSet<>();

    static {
        RUTAS_PRIVADAS_PERMITIDAS.add("/dashboard");
        RUTAS_PRIVADAS_PERMITIDAS.add("/donaciones");
        RUTAS_PRIVADAS_PERMITIDAS.add("/inventario");
        RUTAS_PRIVADAS_PERMITIDAS.add("/logout");
        RUTAS_PRIVADAS_PERMITIDAS.add("/foto-perfil");
    }

    private final UsuarioDAO usuarioDAO = new UsuarioDAO();
    private final PermisoDAO permisoDAO = new PermisoDAO();

    @Override
    public void init(FilterConfig filterConfig) throws ServletException {
        logger.info("AuthFilter inicializado");
    }

    @Override
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest request = (HttpServletRequest) servletRequest;
        HttpServletResponse response = (HttpServletResponse) servletResponse;

        String path = request.getRequestURI().substring(request.getContextPath().length());

        if (esRutaPublica(path)) {
            chain.doFilter(request, response);
            return;
        }

        if (!esRutaPrivadaPermitida(path)) {
            response.sendRedirect(request.getContextPath() + "/donaciones");
            return;
        }

        String token = CookieUtil.obtenerTokenDeCookie(request);
        if (token == null || token.isEmpty()) {
            response.sendRedirect(request.getContextPath() + "/login");
            return;
        }

        Claims claims = JwtUtil.validarToken(token);
        if (claims == null) {
            CookieUtil.eliminarCookieAuth(response);
            response.sendRedirect(request.getContextPath() + "/login");
            return;
        }

        String nuevoToken = JwtUtil.renovarToken(token);
        if (nuevoToken != null) {
            CookieUtil.agregarCookieAuth(response, nuevoToken);
        }

        HttpSession session = request.getSession();
        int idUsuario = Integer.parseInt(claims.getSubject());

        if (session.getAttribute("usuarioLogeado") == null) {
            Usuario usuario = usuarioDAO.obtenerUsuarioPorId(idUsuario);
            if (usuario != null) {
                session.setAttribute("usuarioLogeado", usuario);
            } else {
                CookieUtil.eliminarCookieAuth(response);
                session.invalidate();
                response.sendRedirect(request.getContextPath() + "/login");
                return;
            }
        }

        if (session.getAttribute("permisosUsuario") == null) {
            List<Integer> permisos = permisoDAO.obtenerPermisosDeUsuario(idUsuario);
            session.setAttribute("permisosUsuario", permisos);
            logger.info("Permisos cargados para usuario " + idUsuario + ": " + permisos);
        }

        chain.doFilter(request, response);
    }

    private boolean esRutaPublica(String path) {
        return path.equals("/login")
                || path.equals("/")
                || path.startsWith("/css/")
                || path.startsWith("/js/")
                || path.startsWith("/img/")
                || path.startsWith("/fonts/")
                || path.equals("/api/session/renew");
    }

    private boolean esRutaPrivadaPermitida(String path) {
        if (RUTAS_PRIVADAS_PERMITIDAS.contains(path)) {
            return true;
        }
        return path.startsWith("/donaciones")
                || path.startsWith("/inventario")
                || path.startsWith("/foto-perfil");
    }

    @Override
    public void destroy() {
        logger.info("AuthFilter destruido");
    }
}
