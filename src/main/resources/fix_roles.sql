-- Fix roles del sistema
SET NAMES utf8mb4;

DELETE FROM usuario_rol;
DELETE FROM rol_sistema;

INSERT INTO rol_sistema (id_rol_sistema, nombre_rol, descripcion) VALUES
  (1, 'Líder de Equipo',             'Líder de equipo con acceso al sistema'),
  (2, 'Encargado de Logística',      'Encargado de logística con acceso al sistema'),
  (3, 'Coordinador de Proyecto',     'Coordinador de proyecto con acceso al sistema'),
  (4, 'Administrador del Sistema',   'Administrador con acceso completo al sistema');

SELECT id_rol_sistema, nombre_rol FROM rol_sistema;
