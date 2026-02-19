-- Recrear SPs de permisos con collation utf8mb4_spanish_ci
SET NAMES utf8mb4 COLLATE utf8mb4_spanish_ci;

-- ─────────────────────────────────────────────────────────────
-- sp_obtener_todos_permisos
-- ─────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_obtener_todos_permisos;
DELIMITER $$
CREATE PROCEDURE sp_obtener_todos_permisos()
BEGIN
    SELECT id_permiso, nombre_permiso, descripcion
    FROM permiso
    ORDER BY id_permiso;
END$$
DELIMITER ;

-- ─────────────────────────────────────────────────────────────
-- sp_obtener_permisos_usuario
-- ─────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_obtener_permisos_usuario;
DELIMITER $$
CREATE PROCEDURE sp_obtener_permisos_usuario(IN p_id_usuario INT)
BEGIN
    SELECT p.id_permiso, p.nombre_permiso, p.descripcion
    FROM usuario_permiso up
    JOIN permiso p ON up.id_permiso = p.id_permiso
    WHERE up.id_usuario = p_id_usuario
    ORDER BY p.id_permiso;
END$$
DELIMITER ;

-- ─────────────────────────────────────────────────────────────
-- sp_tiene_permiso
-- ─────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_tiene_permiso;
DELIMITER $$
CREATE PROCEDURE sp_tiene_permiso(
    IN  p_id_usuario     INT,
    IN  p_nombre_permiso VARCHAR(100) COLLATE utf8mb4_spanish_ci,
    OUT p_resultado      TINYINT
)
BEGIN
    SELECT COUNT(*) INTO p_resultado
    FROM usuario_permiso up
    JOIN permiso p ON up.id_permiso = p.id_permiso
    WHERE up.id_usuario = p_id_usuario
      AND p.nombre_permiso COLLATE utf8mb4_spanish_ci = p_nombre_permiso;
END$$
DELIMITER ;

-- ─────────────────────────────────────────────────────────────
-- sp_guardar_permisos_usuario  (CSV de IDs, ej: "1,3,7")
-- ─────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_guardar_permisos_usuario;
DELIMITER $$
CREATE PROCEDURE sp_guardar_permisos_usuario(
    IN p_id_usuario   INT,
    IN p_ids_permisos TEXT
)
BEGIN
    -- Borrar todos los permisos actuales del usuario
    DELETE FROM usuario_permiso WHERE id_usuario = p_id_usuario;

    -- Insertar los nuevos si el CSV no está vacío
    IF p_ids_permisos IS NOT NULL AND p_ids_permisos != '' THEN
        SET @sql = CONCAT(
            'INSERT INTO usuario_permiso (id_usuario, id_permiso) ',
            'SELECT ', p_id_usuario, ', id_permiso FROM permiso ',
            'WHERE FIND_IN_SET(id_permiso, ''', p_ids_permisos, ''')'
        );
        PREPARE stmt FROM @sql;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$
DELIMITER ;

-- ─────────────────────────────────────────────────────────────
-- sp_eliminar_permisos_usuario
-- ─────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_eliminar_permisos_usuario;
DELIMITER $$
CREATE PROCEDURE sp_eliminar_permisos_usuario(IN p_id_usuario INT)
BEGIN
    DELETE FROM usuario_permiso WHERE id_usuario = p_id_usuario;
END$$
DELIMITER ;

-- Verificación
CALL sp_obtener_todos_permisos();
CALL sp_obtener_permisos_usuario(21);
CALL sp_tiene_permiso(21, 'usuarios.ver', @r); SELECT @r AS tiene_usuarios_ver;
