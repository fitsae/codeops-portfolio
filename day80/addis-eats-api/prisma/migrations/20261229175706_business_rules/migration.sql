-- Business rules the schema language cannot express. Violations raise SQLSTATE 23514.
ALTER TABLE users ADD CONSTRAINT users_email_lower CHECK (email = lower(email));
ALTER TABLE users ADD CONSTRAINT users_roles_nonempty CHECK (cardinality(roles) > 0);
ALTER TABLE dishes ADD CONSTRAINT dishes_name_length CHECK (char_length(name) BETWEEN 2 AND 80);
ALTER TABLE dishes ADD CONSTRAINT dishes_price_positive CHECK (price_santim >= 1);
ALTER TABLE orders ADD CONSTRAINT orders_status_known
  CHECK (status IN ('PENDING', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'));
ALTER TABLE orders ADD CONSTRAINT orders_total_nonnegative CHECK (total_santim >= 0);
ALTER TABLE order_items ADD CONSTRAINT order_items_quantity_positive CHECK (quantity >= 1);
ALTER TABLE order_items ADD CONSTRAINT order_items_price_positive CHECK (unit_price_santim >= 1);