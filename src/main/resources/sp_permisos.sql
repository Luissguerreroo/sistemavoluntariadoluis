-- ============================================================
-- Procedimientos almacenados para gestión de permisos de usuario
-- Requeridos por PermisoDAO.java
-- ============================================================

DELIMITER $$

-- 1. Obtener todos los permisos del sistema
DROP PROCEDURE IF EXISTS sp_obtener_todos_permisos$$
CREATE PROCEDURE sp_obtener_todos_permisos()
BEGIN
    SELECT id_permiso, nombre_permiso, descripcion
    FROM permiso
    ORDER BY id_permiso;
END$$

-- 2. Obtener permisos asignados a un usuario
DROP PROCEDURE IF EXISTS sp_obtener_permisos_usuario$$
CREATE PROCEDURE sp_obtener_permisos_usuario(IN p_id_usuario INT)
BEGIN
    SELECT up.id_permiso, p.nombre_permiso, p.descripcion
    FROM usuario_permiso up
    JOIN permiso p ON up.id_permiso = p.id_permiso
    WHERE up.id_usuario = p_id_usuario
    ORDER BY up.id_permiso;
END$$

-- 3. Verificar si un usuario tiene un permiso por nombre
DROP PROCEDURE IF EXISTS sp_tiene_permiso$$
CREATE PROCEDURE sp_tiene_permiso(
    IN  p_id_usuario     INT,
    IN  p_nombre_permiso VARCHAR(100),
    OUT p_resultado      TINYINT
)
BEGIN
    SELECT COUNT(*) INTO p_resultado
    FROM usuario_permiso up
    JOIN permiso p ON up.id_permiso = p.id_permiso
    WHERE up.id_usuario = p_id_usuario
      AND p.nombre_permiso = p_nombre_permiso;
END$$

-- 4. Guardar (reemplazar) permisos de un usuario desde CSV de IDs
DROP PROCEDURE IF EXISTS sp_guardar_permisos_usuario$$
CREATE PROCEDURE sp_guardar_permisos_usuario(
    IN p_id_usuario   INT,
    IN p_ids_permisos TEXT   -- CSV ejemplo: "1,3,5,9"
)
BEGIN
    DECLARE v_id   INT;
    DECLARE v_pos  INT DEFAULT 1;
    DECLARE v_len  INT;
    DECLARE v_part VARCHAR(20);

    -- Borrar permisos actuales
    DELETE FROM usuario_permiso WHERE id_usuario = p_id_usuario;

    -- Si el CSV está vacío, terminar
    IF p_ids_permisos IS NULL OR p_ids_permisos = '' THEN
        SET v_pos = 0; -- no entrar al loop
    ELSE
        SET v_len = CHAR_LENGTH(p_ids_permisos);

        -- Recorrer CSV e insertar cada id_permiso
        WHILE v_pos <= v_len DO
            SET v_part = SUBSTRING_INDEX(SUBSTRING(p_ids_permisos, v_pos), ',', 1);
            SET v_id   = CAST(TRIM(v_part) AS UNSIGNED);

            IF v_id > 0 THEN
                INSERT IGNORE INTO usuario_permiso (id_usuario, id_permiso)
                VALUES (p_id_usuario, v_id);
            END IF;

            SET v_pos = v_pos + CHAR_LENGTH(v_part) + 1;
        END WHILE;
    END IF;
END$$

-- 5. Eliminar todos los permisos de un usuario
DROP PROCEDURE IF EXISTS sp_eliminar_permisos_usuario$$
CREATE PROCEDURE sp_eliminar_permisos_usuario(IN p_id_usuario INT)
BEGIN
    DELETE FROM usuario_permiso WHERE id_usuario = p_id_usuario;
END$$

DELIMITER ;
