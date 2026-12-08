-- Datos demo para el frontend (RF2–RF5).
-- Se ejecuta automáticamente después de 02-seed.sql cuando el volumen de MySQL está vacío.
-- Para aplicarlo: docker compose down -v && docker compose up -d --wait
--
-- Todos los pedidos pertenecen al comprador demo (id = 2) y a la cooperativa 1,
-- de modo que los paneles de pedidos y ventas tengan contenido realista.

SET NAMES utf8mb4;

INSERT IGNORE INTO productos (id, cooperativa_id, nombre, precio, stock, imagen_url) VALUES
  (1001, 1, 'Ruana de lana de oveja', 98000, 6, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Ruana.JPG/960px-Ruana.JPG'),
  (1002, 1, 'Faja tejida con guardas andinas', 12500, 24, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/Headband_%28Mexico%29%2C_probably_19th_century_%28CH_18612789%29.jpg/960px-Headband_%28Mexico%29%2C_probably_19th_century_%28CH_18612789%29.jpg'),
  (1003, 1, 'Gorro de lana con pompón', 9500, 30, 'https://upload.wikimedia.org/wikipedia/commons/7/75/Knitted_hat_from_Bolivia.jpg'),
  (1004, 1, 'Manta de viaje de lana', 120000, 4, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Blanket_%28AM_2007.16.1-2%29.jpg/960px-Blanket_%28AM_2007.16.1-2%29.jpg'),
  (1005, 1, 'Alforja de telar', 45000, 10, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Double_Saddle_Bag_%28Khorjin%29_MET_DP700900.jpg/960px-Double_Saddle_Bag_%28Khorjin%29_MET_DP700900.jpg'),
  (1006, 1, 'Chal de lana de alpaca', 76000, 0, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Embroidery_on_a_cashmere_shawl_01.jpg/960px-Embroidery_on_a_cashmere_shawl_01.jpg'),
  (1007, 1, 'Bolsa de mano bordada', 22000, 3, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Bag_Face_For_A_Chuspa_%28Peru%29%2C_late_19th_century_%28CH_18420069%29.jpg/960px-Bag_Face_For_A_Chuspa_%28Peru%29%2C_late_19th_century_%28CH_18420069%29.jpg'),
  (1008, 1, 'Cinturón trenzado', 18000, 12, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Belt-clothing.jpg/960px-Belt-clothing.jpg'),
  (1009, 1, 'Tapiz decorativo andino', 64000, 5, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/Peruvian_tapestry_with_human_motif._Wellcome_M0003053.jpg/960px-Peruvian_tapestry_with_human_motif._Wellcome_M0003053.jpg'),
  (1010, 1, 'Servilletas de algodón (x4)', 15500, 20, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/85/Napkin_MET_53453.jpg/960px-Napkin_MET_53453.jpg'),
  (1011, 2, 'Taza de cerámica rústica', 8900, 25, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Carl_Buergerniss%2C_Stoneware_Mug%2C_c._1939%2C_NGA_17298.jpg/960px-Carl_Buergerniss%2C_Stoneware_Mug%2C_c._1939%2C_NGA_17298.jpg'),
  (1012, 2, 'Plato playo esmaltado', 11200, 18, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Plate%2C_Turkey%2C_1700s_AD%2C_glazed_ceramic_-_Dallas_Museum_of_Art_-_DSC04939.jpg/960px-Plate%2C_Turkey%2C_1700s_AD%2C_glazed_ceramic_-_Dallas_Museum_of_Art_-_DSC04939.jpg'),
  (1013, 2, 'Jarra de cerámica con asa', 19800, 9, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Frisian_jug_in_ceramic_from_grave_in_Birka.jpg/960px-Frisian_jug_in_ceramic_from_grave_in_Birka.jpg'),
  (1014, 2, 'Maceta de barro cocido', 13400, 14, 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Terraccotta_Flower_Pot.jpg/960px-Terraccotta_Flower_Pot.jpg'),
  (1015, 2, 'Cuencos apilables (x2)', 24600, 5, 'https://upload.wikimedia.org/wikipedia/commons/4/4e/2004_MujiWanoSyokki-BowlDonburi_Masahiro-Mori.jpg'),
  (1016, 2, 'Porta sahumerios andino', 7800, 22, 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Incense_Holder.jpg');

-- Pedidos repartidos en septiembre–diciembre de 2026 para el panel de ventas.
-- Estados: 9 entregados, 4 preparados y 1 recibido.
INSERT IGNORE INTO pedidos (id, cooperativa_id, comprador_id, estado, creado_en) VALUES
  (1001, 1, 2, 'entregado', '2026-09-03 12:00:00'),
  (1002, 1, 2, 'entregado', '2026-09-11 12:30:00'),
  (1003, 1, 2, 'entregado', '2026-09-24 13:15:00'),
  (1004, 1, 2, 'entregado', '2026-10-02 12:10:00'),
  (1005, 1, 2, 'entregado', '2026-10-09 13:40:00'),
  (1006, 1, 2, 'entregado', '2026-10-18 12:25:00'),
  (1007, 1, 2, 'preparado', '2026-10-27 14:05:00'),
  (1008, 1, 2, 'entregado', '2026-11-05 12:00:00'),
  (1009, 1, 2, 'entregado', '2026-11-14 13:20:00'),
  (1010, 1, 2, 'preparado', '2026-11-21 12:45:00'),
  (1011, 1, 2, 'preparado', '2026-11-29 14:30:00'),
  (1012, 1, 2, 'entregado', '2026-12-02 12:15:00'),
  (1013, 1, 2, 'preparado', '2026-12-05 13:00:00'),
  (1014, 1, 2, 'recibido', '2026-12-07 12:35:00');

-- Ítems con el precio del producto al momento de la venta.
INSERT IGNORE INTO pedido_items (id, pedido_id, producto_id, cantidad, precio_unitario) VALUES
  (1001, 1001, 1, 1, 85000),
  (1002, 1001, 2, 1, 32000),
  (1003, 1002, 1002, 2, 12500),
  (1004, 1002, 1003, 1, 9500),
  (1005, 1003, 1001, 1, 98000),
  (1006, 1004, 1005, 1, 45000),
  (1007, 1004, 1008, 1, 18000),
  (1008, 1005, 2, 2, 32000),
  (1009, 1005, 1010, 1, 15500),
  (1010, 1006, 1006, 1, 76000),
  (1011, 1007, 1, 1, 85000),
  (1012, 1007, 1007, 1, 22000),
  (1013, 1008, 1003, 3, 9500),
  (1014, 1009, 1004, 1, 120000),
  (1015, 1010, 2, 1, 32000),
  (1016, 1010, 1002, 1, 12500),
  (1017, 1010, 1010, 2, 15500),
  (1018, 1011, 1005, 2, 45000),
  (1019, 1012, 1001, 1, 98000),
  (1020, 1012, 1003, 2, 9500),
  (1021, 1013, 1, 2, 85000),
  (1022, 1014, 1008, 2, 18000),
  (1023, 1014, 1010, 1, 15500);
