-- ============================================================
-- Script: Asignar rol Administrador con acceso total al sistema
-- Usuario objetivo: geordy (id_usuario = 21)
-- ============================================================

USE sistema_voluntariado;

-- 1. Asignar rol Administrador (id_rol_sistema = 4) a geordy
--    Si ya tiene un rol, lo reemplaza
DELETE FROM usuario_rol WHERE id_usuario = 21;
INSERT INTO usuario_rol (id_usuario, id_rol_sistema, asignado_en)
VALUES (21, 4, NOW());

-- 2. Asignar todos los permisos del sistema a geordy
--    (11 permisos que cubren todos los módulos del sidebar)
DELETE FROM usuario_permiso WHERE id_usuario = 21;
INSERT INTO usuario_permiso (id_usuario, id_permiso)
SELECT 21, id_permiso FROM permiso;

-- 3. Verificación
SELECT 'ROL ASIGNADO:' AS info;
SELECT u.username, rs.nombre_rol, rs.descripcion
FROM usuario u
JOIN usuario_rol ur ON u.id_usuario = ur.id_usuario
JOIN rol_sistema rs ON ur.id_rol_sistema = rs.id_rol_sistema
WHERE u.id_usuario = 21;

SELECT 'PERMISOS ASIGNADOS:' AS info;
SELECT p.id_permiso, p.nombre_permiso, p.descripcion
FROM usuario_permiso up
JOIN permiso p ON up.id_permiso = p.id_permiso
WHERE up.id_usuario = 21
ORDER BY p.id_permiso;
