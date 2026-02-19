package com.sistemadevoluntariado.dao;

import java.time.LocalDateTime;
import java.util.List;
import java.util.logging.Level;
import java.util.logging.Logger;

import org.mindrot.jbcrypt.BCrypt;

import com.sistemadevoluntariado.config.PersistenceManager;
import com.sistemadevoluntariado.model.Usuario;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.EntityTransaction;
import jakarta.persistence.TypedQuery;

public class UsuarioDAO {

    private static final Logger logger = Logger.getLogger(UsuarioDAO.class.getName());
    private static final int MAX_INTENTOS_FALLIDOS = 3;
    private final EntityManagerFactory emf = PersistenceManager.getEntityManagerFactory();

    public Usuario validarLogin(String username, String password) {
        EntityManager em = emf.createEntityManager();
        try {
            TypedQuery<Usuario> query = em.createQuery(
                    "SELECT u FROM Usuario u WHERE u.username = :username", Usuario.class);
            query.setParameter("username", username);
            List<Usuario> resultados = query.getResultList();

            if (resultados.isEmpty()) {
                return null;
            }

            Usuario usuario = resultados.get(0);
            if (usuario.getPasswordHash() == null || !isBCryptHash(usuario.getPasswordHash())) {
                return null;
            }

            if (BCrypt.checkpw(password, usuario.getPasswordHash())) {
                resetearIntentosFallidos(username);
                return usuario;
            }
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error en validarLogin", e);
        } finally {
            em.close();
        }
        return null;
    }

    public int verificarBloqueo(String username) {
        EntityManager em = emf.createEntityManager();
        try {
            TypedQuery<Usuario> query = em.createQuery(
                    "SELECT u FROM Usuario u WHERE u.username = :username", Usuario.class);
            query.setParameter("username", username);
            List<Usuario> resultados = query.getResultList();
            if (resultados.isEmpty()) {
                return 0;
            }
            Usuario usuario = resultados.get(0);
            return "BLOQUEADO".equalsIgnoreCase(usuario.getEstado()) ? 15 : 0;
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al verificar bloqueo", e);
            return 0;
        } finally {
            em.close();
        }
    }

    public int registrarIntentoFallido(String username) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            TypedQuery<Usuario> query = em.createQuery(
                    "SELECT u FROM Usuario u WHERE u.username = :username", Usuario.class);
            query.setParameter("username", username);
            List<Usuario> resultados = query.getResultList();
            if (resultados.isEmpty()) {
                tx.rollback();
                return 0;
            }

            Usuario usuario = resultados.get(0);
            em.merge(usuario);
            tx.commit();
            return 1;
        } catch (Exception e) {
            if (tx.isActive()) {
                tx.rollback();
            }
            logger.log(Level.SEVERE, "Error al registrar intento fallido", e);
            return 0;
        } finally {
            em.close();
        }
    }

    public void resetearIntentosFallidos(String username) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            TypedQuery<Usuario> query = em.createQuery(
                    "SELECT u FROM Usuario u WHERE u.username = :username", Usuario.class);
            query.setParameter("username", username);
            List<Usuario> resultados = query.getResultList();
            if (!resultados.isEmpty()) {
                Usuario usuario = resultados.get(0);
                usuario.setEstado("ACTIVO");
                usuario.setActualizadoEn(LocalDateTime.now().toString());
                em.merge(usuario);
            }
            tx.commit();
        } catch (Exception e) {
            if (tx.isActive()) {
                tx.rollback();
            }
            logger.log(Level.SEVERE, "Error al resetear intentos fallidos", e);
        } finally {
            em.close();
        }
    }

    public int obtenerIntentosRestantes(String username) {
        return MAX_INTENTOS_FALLIDOS;
    }

    public Usuario obtenerUsuarioPorId(int idUsuario) {
        EntityManager em = emf.createEntityManager();
        try {
            return em.find(Usuario.class, idUsuario);
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al obtener usuario por ID", e);
            return null;
        } finally {
            em.close();
        }
    }

    public boolean actualizarFotoPerfil(int idUsuario, String fotoPerfil) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            Usuario usuario = em.find(Usuario.class, idUsuario);
            if (usuario == null) {
                tx.rollback();
                return false;
            }
            usuario.setFotoPerfil(fotoPerfil);
            usuario.setActualizadoEn(LocalDateTime.now().toString());
            em.merge(usuario);
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) {
                tx.rollback();
            }
            logger.log(Level.SEVERE, "Error al actualizar foto de perfil", e);
            return false;
        } finally {
            em.close();
        }
    }

    private boolean isBCryptHash(String hash) {
        return hash != null && (hash.startsWith("$2a$") || hash.startsWith("$2b$")
                || hash.startsWith("$2x$") || hash.startsWith("$2y$"));
    }
}
