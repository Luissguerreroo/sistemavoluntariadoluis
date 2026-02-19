package com.sistemadevoluntariado.dao;

import com.sistemadevoluntariado.config.PersistenceManager;
import com.sistemadevoluntariado.model.InventarioItem;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.EntityTransaction;
import jakarta.persistence.TypedQuery;
import java.util.List;
import java.util.logging.Level;
import java.util.logging.Logger;

public class InventarioDAO {
    private static final Logger logger = Logger.getLogger(InventarioDAO.class.getName());
    private final EntityManagerFactory emf = PersistenceManager.getEntityManagerFactory();

    public List<InventarioItem> listar() {
        EntityManager em = emf.createEntityManager();
        try {
            return em.createQuery("SELECT i FROM InventarioItem i ORDER BY i.idItem DESC", InventarioItem.class).getResultList();
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al listar inventario", e);
            return List.of();
        } finally {
            em.close();
        }
    }

    public List<InventarioItem> filtrar(String q, String categoria, String estado, boolean stockBajo) {
        EntityManager em = emf.createEntityManager();
        try {
            StringBuilder jpql = new StringBuilder("SELECT i FROM InventarioItem i WHERE 1=1");
            if (q != null && !q.isEmpty()) jpql.append(" AND (LOWER(i.nombre) LIKE :q OR LOWER(i.categoria) LIKE :q)");
            if (categoria != null && !categoria.isEmpty()) jpql.append(" AND i.categoria = :categoria");
            if (estado != null && !estado.isEmpty()) jpql.append(" AND i.estado = :estado");
            if (stockBajo) jpql.append(" AND i.stockActual <= i.stockMinimo");
            jpql.append(" ORDER BY i.idItem DESC");
            TypedQuery<InventarioItem> query = em.createQuery(jpql.toString(), InventarioItem.class);
            if (q != null && !q.isEmpty()) query.setParameter("q", "%" + q.toLowerCase() + "%");
            if (categoria != null && !categoria.isEmpty()) query.setParameter("categoria", categoria);
            if (estado != null && !estado.isEmpty()) query.setParameter("estado", estado);
            return query.getResultList();
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al filtrar inventario", e);
            return List.of();
        } finally {
            em.close();
        }
    }

    public InventarioItem obtenerPorId(int id) {
        EntityManager em = emf.createEntityManager();
        try {
            return em.find(InventarioItem.class, id);
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al obtener item inventario", e);
            return null;
        } finally {
            em.close();
        }
    }

    public boolean registrar(InventarioItem item) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.persist(item);
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al registrar item inventario", e);
            return false;
        } finally {
            em.close();
        }
    }

    public boolean actualizar(InventarioItem item) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.merge(item);
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al actualizar item inventario", e);
            return false;
        } finally {
            em.close();
        }
    }

    public boolean registrarMovimiento(int idItem, String tipo, String motivo, double cantidad, String observacion, int idUsuario) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.createNativeQuery("{CALL sp_registrar_movimiento_inventario(?,?,?,?,?,?)}")
                .setParameter(1, idItem)
                .setParameter(2, tipo)
                .setParameter(3, motivo)
                .setParameter(4, cantidad)
                .setParameter(5, observacion)
                .setParameter(6, idUsuario)
                .executeUpdate();
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al registrar movimiento inventario", e);
            return false;
        } finally {
            em.close();
        }
    }

    public boolean cambiarEstado(int idItem, String estado) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.createQuery("UPDATE InventarioItem i SET i.estado = :estado WHERE i.idItem = :id")
                .setParameter("estado", estado != null ? estado : "INACTIVO")
                .setParameter("id", idItem)
                .executeUpdate();
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al cambiar estado inventario", e);
            return false;
        } finally {
            em.close();
        }
    }

    public int contarStockBajo() {
        EntityManager em = emf.createEntityManager();
        try {
            Long count = em.createQuery(
                "SELECT COUNT(i) FROM InventarioItem i WHERE i.stockActual <= i.stockMinimo AND i.estado = 'ACTIVO'",
                Long.class).getSingleResult();
            return count.intValue();
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al contar stock bajo", e);
            return 0;
        } finally {
            em.close();
        }
    }
}
