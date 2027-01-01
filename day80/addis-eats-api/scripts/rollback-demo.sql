-- A failed order line rolls the order header back. Run with scripts\rollback-demo.sql via psql.
BEGIN;
INSERT INTO orders (customer_id, restaurant_id, status, total_santim)
VALUES ('u-1', 1, 'PENDING', 45000);
-- Dish 9999 does not exist, so this line fails with SQLSTATE 23503.
INSERT INTO order_items (order_id, dish_id, quantity, unit_price_santim)
VALUES (currval(pg_get_serial_sequence('orders', 'id')), 9999, 1, 45000);
ROLLBACK;