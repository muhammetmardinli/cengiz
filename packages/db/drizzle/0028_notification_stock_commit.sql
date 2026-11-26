-- Custom SQL migration file, put your code below! --
-- Reconcile final state at commit, including catalogue edits that temporarily retire/re-enable variants.
DROP TRIGGER admin_stock_balance ON inventory_balances;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER admin_stock_balance AFTER INSERT OR UPDATE ON inventory_balances DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION admin_stock_event();
--> statement-breakpoint
DROP TRIGGER admin_stock_variant ON product_variants;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER admin_stock_variant AFTER UPDATE ON product_variants DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (OLD.active IS DISTINCT FROM NEW.active OR OLD.retired IS DISTINCT FROM NEW.retired OR OLD.sku IS DISTINCT FROM NEW.sku) EXECUTE FUNCTION admin_stock_event();
--> statement-breakpoint
DROP TRIGGER admin_stock_product ON products;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER admin_stock_product AFTER UPDATE ON products DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status OR OLD.title IS DISTINCT FROM NEW.title) EXECUTE FUNCTION admin_stock_event();
