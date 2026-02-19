-- Restaurar rol de administrador para geordy
SET NAMES utf8mb4;

INSERT INTO usuario_rol (id_usuario, id_rol_sistema)
VALUES (21, 4)
ON DUPLICATE KEY UPDATE id_rol_sistema = 4;

SELECT u.username, r.nombre_rol
FROM usuario u
JOIN usuario_rol ur ON u.id_usuario = ur.id_usuario
JOIN rol_sistema r ON ur.id_rol_sistema = r.id_rol_sistema;
