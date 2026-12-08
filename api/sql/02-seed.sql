-- Datos iniciales de ejemplo para desarrollo local en Docker

SET NAMES utf8mb4;

INSERT IGNORE INTO cooperativas (id, nombre) VALUES
  (1, 'Tejedoras del Valle'),
  (2, 'Cerámica de la Puna');

-- Usuarios demo de desarrollo local:
--   cooperativa: coop@feriaandina.org / coop1234 (cooperativa_id = 1)
--   comprador:   comprador@feriaandina.org / compra1234
INSERT IGNORE INTO usuarios (id, email, password_hash, rol, cooperativa_id) VALUES
  (
    1,
    'coop@feriaandina.org',
    'scrypt$0558fa94c38849b58866ee5f85465b61$b6ba49d6ebacbf4e76fce2c7cd53b8b3d1329168619fe0937215882ea2eecebc80a6298c16aac1977ced86fa0a003683362b9b3327c4ca07a5381862bb07739a',
    'cooperativa',
    1
  ),
  (
    2,
    'comprador@feriaandina.org',
    'scrypt$30304b12cb2d60908f05b5d48b517149$02becbc32609abc2edbf29f71691b17e8f06e6b9846b97297b9db9cdac5224aade4aa45fd58a7d2c71662e8f829790e5c59031af86d533f814f40a00df947c9a',
    'comprador',
    NULL
  );

INSERT IGNORE INTO productos (id, cooperativa_id, nombre, precio, stock) VALUES
  (1, 1, 'Poncho de lana de llama', 85000, 8),
  (2, 1, 'Camino de mesa en telar criollo', 32000, 15),
  (3, 2, 'Mate de cerámica esmaltada', 14500, 20),
  (4, 2, 'Vasija decorativa andina', 28000, 6);
