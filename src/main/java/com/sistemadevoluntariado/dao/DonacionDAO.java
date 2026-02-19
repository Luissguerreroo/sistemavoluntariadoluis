package com.sistemadevoluntariado.dao;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

import com.sistemadevoluntariado.config.PersistenceManager;
import com.sistemadevoluntariado.model.Donacion;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.EntityTransaction;

public class DonacionDAO {
    private static final Logger logger = Logger.getLogger(DonacionDAO.class.getName());
    private final EntityManagerFactory emf = PersistenceManager.getEntityManagerFactory();

    private static final String SQL_BASE =
        "SELECT d.id_donacion, d.cantidad, d.descripcion, d.id_tipo_donacion, d.id_actividad, " +
        "d.id_usuario_registro, d.registrado_en, " +
        "td.nombre AS tipo_donacion, a.nombre AS nombre_actividad, " +
        "CONCAT(u.nombres,' ',u.apellidos) AS usuario_registro, " +
        "COALESCE(don.nombre, 'Anonimo') AS donante_nombre, " +
        "d.estado, don.tipo AS tipo_donante " +
        "FROM donacion d " +
        "LEFT JOIN tipo_donacion td ON d.id_tipo_donacion = td.id_tipo_donacion " +
        "LEFT JOIN actividades a ON d.id_actividad = a.id_actividad " +
        "LEFT JOIN usuario u ON d.id_usuario_registro = u.id_usuario " +
        "LEFT JOIN donacion_donante dd ON d.id_donacion = dd.id_donacion " +
        "LEFT JOIN donante don ON dd.id_donante = don.id_donante ";

    private Donacion mapear(Object[] row) {
        Donacion d = new Donacion();
        d.setIdDonacion(row[0] != null ? ((Number)row[0]).intValue() : 0);
        d.setCantidad(row[1] != null ? ((Number)row[1]).doubleValue() : 0.0);
        d.setDescripcion((String)row[2]);
        d.setIdTipoDonacion(row[3] != null ? ((Number)row[3]).intValue() : 0);
        d.setIdActividad(row[4] != null ? ((Number)row[4]).intValue() : 0);
        d.setIdUsuarioRegistro(row[5] != null ? ((Number)row[5]).intValue() : 0);
        d.setRegistradoEn(row[6] != null ? row[6].toString() : null);
        d.setTipoDonacion((String)row[7]);
        d.setActividad((String)row[8]);
        d.setUsuarioRegistro((String)row[9]);
        d.setDonanteNombre((String)row[10]);
        d.setEstado((String)row[11]);
        d.setTipoDonante((String)row[12]);
        return d;
    }

    @SuppressWarnings("unchecked")
    public List<Donacion> listar() {
        EntityManager em = emf.createEntityManager();
        try {
            List<Object[]> rows = em.createNativeQuery(SQL_BASE + "ORDER BY d.id_donacion DESC").getResultList();
            List<Donacion> lista = new ArrayList<>();
            for (Object[] row : rows) lista.add(mapear(row));
            logger.info("Se listaron " + lista.size() + " donaciones");
            return lista;
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al listar donaciones", e);
            return List.of();
        } finally { em.close(); }
    }

    public List<Donacion> listarTodos() { return listar(); }

    @SuppressWarnings("unchecked")
    public Donacion obtenerPorId(int id) {
        EntityManager em = emf.createEntityManager();
        try {
            List<Object[]> rows = em.createNativeQuery(SQL_BASE + "WHERE d.id_donacion = ?1")
                .setParameter(1, id).getResultList();
            return rows.isEmpty() ? null : mapear(rows.get(0));
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al obtener donacion por ID", e);
            return null;
        } finally { em.close(); }
    }

    public boolean guardar(Donacion d) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.createNativeQuery("{CALL sp_registrar_donacion_inventario(NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)}")
                .setParameter(1,  d.getCantidad())
                .setParameter(2,  d.getDescripcion())
                .setParameter(3,  d.getIdTipoDonacion())
                .setParameter(4,  d.getIdActividad())
                .setParameter(5,  d.getIdUsuarioRegistro())
                .setParameter(6,  d.isDonacionAnonima() ? 1 : 0)
                .setParameter(7,  d.getTipoDonante())
                .setParameter(8,  d.getNombreDonante())
                .setParameter(9,  d.getCorreoDonante())
                .setParameter(10, d.getTelefonoDonante())
                .setParameter(11, d.getDniDonante())
                .setParameter(12, d.getRucDonante())
                .setParameter(13, d.getIdItem())
                .setParameter(14, d.getCantidadItem())
                .setParameter(15, d.isCrearNuevoItem() ? 1 : 0)
                .setParameter(16, d.getItemNombre())
                .setParameter(17, d.getItemCategoria())
                .executeUpdate();
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al guardar donacion: " + e.getMessage(), e);
            return false;
        } finally { em.close(); }
    }

    public boolean actualizar(Donacion d) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.createNativeQuery("{CALL sp_actualizar_donacion_inventario(?,?,?,?,?,?,?,?,?,?,?,?,?)}")
                .setParameter(1,  d.getIdDonacion())
                .setParameter(2,  d.getCantidad())
                .setParameter(3,  d.getDescripcion())
                .setParameter(4,  d.getIdTipoDonacion())
                .setParameter(5,  d.getIdActividad())
                .setParameter(6,  d.getIdUsuarioRegistro())
                .setParameter(7,  d.isDonacionAnonima() ? 1 : 0)
                .setParameter(8,  d.getTipoDonante())
                .setParameter(9,  d.getNombreDonante())
                .setParameter(10, d.getCorreoDonante())
                .setParameter(11, d.getTelefonoDonante())
                .setParameter(12, d.getDniDonante())
                .setParameter(13, d.getRucDonante())
                .executeUpdate();
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al actualizar donacion: " + e.getMessage(), e);
            return false;
        } finally { em.close(); }
    }

    public boolean anular(int id, int idUsuario, String motivo) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.createNativeQuery("{CALL sp_anular_donacion_inventario(?,?,?)}")
                .setParameter(1, id)
                .setParameter(2, idUsuario)
                .setParameter(3, motivo)
                .executeUpdate();
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al anular donacion", e);
            return false;
        } finally { em.close(); }
    }

    public boolean cambiarEstado(int id, String estado) {
        EntityManager em = emf.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            em.createNativeQuery("UPDATE donacion SET estado = ?1 WHERE id_donacion = ?2")
                .setParameter(1, estado)
                .setParameter(2, id)
                .executeUpdate();
            tx.commit();
            return true;
        } catch (Exception e) {
            if (tx.isActive()) tx.rollback();
            logger.log(Level.SEVERE, "Error al cambiar estado de donacion", e);
            return false;
        } finally { em.close(); }
    }

    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> listarActividadesParaDonacion() {
        EntityManager em = emf.createEntityManager();
        try {
            List<Object[]> rows = em.createNativeQuery(
                    "SELECT id_actividad, nombre FROM actividades ORDER BY fecha_inicio DESC, id_actividad DESC")
                    .getResultList();
            List<Map<String, Object>> actividades = new ArrayList<>();
            for (Object[] row : rows) {
                Map<String, Object> item = new HashMap<>();
                item.put("idActividad", ((Number) row[0]).intValue());
                item.put("nombre", row[1] != null ? row[1].toString() : "");
                actividades.add(item);
            }
            return actividades;
        } catch (Exception e) {
            logger.log(Level.SEVERE, "Error al listar actividades para donaciones", e);
            return List.of();
        } finally {
            em.close();
        }
    }
}
