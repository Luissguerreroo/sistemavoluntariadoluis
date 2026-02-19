package com.sistemadevoluntariado.config;

import java.util.logging.Level;
import java.util.logging.Logger;

import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;

/**
 * Singleton para gestionar el EntityManagerFactory de Hibernate
 */
public class PersistenceManager {
    
    private static final Logger logger = Logger.getLogger(PersistenceManager.class.getName());
    private static final String PERSISTENCE_UNIT = "sistemadevoluntariadoPU";
    private static EntityManagerFactory emf;
    
    private PersistenceManager() {
        // Constructor privado para prevenir instanciación
    }
    
    /**
     * Obtiene la instancia del EntityManagerFactory
     * @return EntityManagerFactory inicializado
     */
    public static synchronized EntityManagerFactory getEntityManagerFactory() {
        if (emf == null || !emf.isOpen()) {
            try {
                logger.info("► Inicializando EntityManagerFactory para: " + PERSISTENCE_UNIT);
                emf = Persistence.createEntityManagerFactory(PERSISTENCE_UNIT);
                logger.info("✓ EntityManagerFactory inicializado correctamente");
            } catch (Exception e) {
                logger.log(Level.SEVERE, "✗ Error al inicializar EntityManagerFactory: " + e.getMessage(), e);
                throw new RuntimeException("No se pudo inicializar Hibernate: " + e.getMessage(), e);
            }
        }
        return emf;
    }
    
    /**
     * Cierra el EntityManagerFactory
     */
    public static void closeEntityManagerFactory() {
        if (emf != null && emf.isOpen()) {
            try {
                emf.close();
                logger.info("✓ EntityManagerFactory cerrado");
            } catch (Exception e) {
                logger.log(Level.WARNING, "⚠ Error al cerrar EntityManagerFactory", e);
            }
        }
    }
}
