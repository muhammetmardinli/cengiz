CREATE TABLE "admin_notification_settings" (
	"store_id" uuid PRIMARY KEY NOT NULL,
	"low_stock_threshold" integer DEFAULT 5 NOT NULL,
	CONSTRAINT "admin_notification_threshold_valid" CHECK ("admin_notification_settings"."low_stock_threshold" BETWEEN 0 AND 1000000000)
);
--> statement-breakpoint
CREATE TABLE "admin_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"event_key" varchar(180) NOT NULL,
	"kind" varchar(32) NOT NULL,
	"source_id" uuid NOT NULL,
	"required_permission" varchar(64) NOT NULL,
	"priority" varchar(16) NOT NULL,
	"title" varchar(200) NOT NULL,
	"message" varchar(500) NOT NULL,
	"href" varchar(300) NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "admin_notification_valid" CHECK ("admin_notifications"."priority" IN ('info','attention','critical') AND "admin_notifications"."revision">0 AND "admin_notifications"."href" LIKE '/yonetim/%')
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "creation_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "admin_notification_settings" ADD CONSTRAINT "admin_notification_settings_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_notifications" ADD CONSTRAINT "admin_notifications_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_notification_event_unique" ON "admin_notifications" USING btree ("store_id","event_key");--> statement-breakpoint
CREATE INDEX "admin_notification_feed_idx" ON "admin_notifications" USING btree ("store_id","occurred_at","id");
--> statement-breakpoint
-- Events are written in the source transaction: rollbacks and duplicate callbacks cannot lose or multiply them.
CREATE FUNCTION admin_emit_notification(s uuid,k text,t text,src uuid,perm text,priority_value text,heading text,body text,url text,reopen boolean DEFAULT true,event_time timestamptz DEFAULT clock_timestamp()) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
 INSERT INTO admin_notifications(store_id,event_key,kind,source_id,required_permission,priority,title,message,href,occurred_at,updated_at)
 VALUES(s,k,t,src,perm,priority_value,left(heading,200),left(body,500),url,event_time,event_time)
 ON CONFLICT(store_id,event_key) DO UPDATE SET title=excluded.title,message=excluded.message,href=excluded.href,priority=excluded.priority,revision=admin_notifications.revision+1,occurred_at=excluded.occurred_at,updated_at=excluded.updated_at,resolved_at=NULL WHERE reopen;
END $$;
--> statement-breakpoint
CREATE FUNCTION admin_refresh_stock(s uuid,ids uuid[] DEFAULT NULL) RETURNS void LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
 UPDATE admin_notifications n SET resolved_at=clock_timestamp()
 FROM product_variants v JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
 LEFT JOIN inventory_balances b ON b.store_id=v.store_id AND b.variant_id=v.id
 LEFT JOIN admin_notification_settings cfg ON cfg.store_id=v.store_id
 WHERE n.store_id=s AND n.kind='stock' AND n.source_id=v.id AND v.store_id=s AND n.resolved_at IS NULL AND (ids IS NULL OR v.id=ANY(ids))
 AND (v.retired OR NOT v.active OR p.status='archived' OR coalesce(b.physical-b.unsellable-b.reserved,0)>coalesce(nullif(b.low_threshold,0),cfg.low_stock_threshold,5));
 INSERT INTO admin_notifications(store_id,event_key,kind,source_id,required_permission,priority,title,message,href)
 SELECT s,'stock:'||v.id,'stock',v.id,'products.read',CASE WHEN coalesce(b.physical-b.unsellable-b.reserved,0)=0 THEN 'critical' ELSE 'attention' END,
 CASE WHEN coalesce(b.physical-b.unsellable-b.reserved,0)=0 THEN 'Stok tükendi' ELSE 'Stok azalıyor' END,
 left(p.title||' · '||v.sku||' · '||coalesce(b.physical-b.unsellable-b.reserved,0)||' kullanılabilir adet'||CASE WHEN p.status='draft' THEN ' · Taslak ürün' ELSE '' END,500),'/yonetim/stok?q='||v.sku
 FROM product_variants v JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
 LEFT JOIN inventory_balances b ON b.store_id=v.store_id AND b.variant_id=v.id LEFT JOIN admin_notification_settings cfg ON cfg.store_id=v.store_id
 WHERE v.store_id=s AND (ids IS NULL OR v.id=ANY(ids)) AND v.active AND NOT v.retired AND p.status<>'archived' AND coalesce(b.physical-b.unsellable-b.reserved,0)<=coalesce(nullif(b.low_threshold,0),cfg.low_stock_threshold,5)
 ON CONFLICT(store_id,event_key) DO UPDATE SET title=excluded.title,message=excluded.message,href=excluded.href,priority=excluded.priority,resolved_at=NULL,
 revision=CASE WHEN admin_notifications.resolved_at IS NOT NULL OR admin_notifications.priority<>excluded.priority THEN admin_notifications.revision+1 ELSE admin_notifications.revision END,
 updated_at=CASE WHEN admin_notifications.resolved_at IS NOT NULL OR admin_notifications.priority<>excluded.priority THEN clock_timestamp() ELSE admin_notifications.updated_at END,
 occurred_at=CASE WHEN admin_notifications.resolved_at IS NOT NULL OR admin_notifications.priority<>excluded.priority THEN clock_timestamp() ELSE admin_notifications.occurred_at END
 WHERE admin_notifications.message IS DISTINCT FROM excluded.message OR admin_notifications.priority<>excluded.priority OR admin_notifications.resolved_at IS NOT NULL;
END $$;
--> statement-breakpoint
CREATE FUNCTION admin_stock_event() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
 IF TG_TABLE_NAME='products' THEN PERFORM admin_refresh_stock(NEW.store_id,ARRAY(SELECT id FROM product_variants WHERE store_id=NEW.store_id AND product_id=NEW.id));
 ELSE PERFORM admin_refresh_stock(NEW.store_id,ARRAY[CASE WHEN TG_TABLE_NAME='product_variants' THEN (to_jsonb(NEW)->>'id')::uuid ELSE (to_jsonb(NEW)->>'variant_id')::uuid END]); END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER admin_stock_balance AFTER INSERT OR UPDATE ON inventory_balances FOR EACH ROW EXECUTE FUNCTION admin_stock_event();
--> statement-breakpoint
CREATE TRIGGER admin_stock_variant AFTER UPDATE OF active,retired,sku ON product_variants FOR EACH ROW WHEN (OLD IS DISTINCT FROM NEW) EXECUTE FUNCTION admin_stock_event();
--> statement-breakpoint
CREATE TRIGGER admin_stock_product AFTER UPDATE OF status,title ON products FOR EACH ROW WHEN (OLD IS DISTINCT FROM NEW) EXECUTE FUNCTION admin_stock_event();
--> statement-breakpoint
CREATE FUNCTION admin_source_event() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
DECLARE d jsonb:=to_jsonb(NEW); prev jsonb:='{}'; s uuid:=NEW.store_id; src uuid:=NEW.id; dest text; state text:=d->>'status';
BEGIN
 IF TG_OP='UPDATE' THEN prev:=to_jsonb(OLD); END IF;
 IF TG_TABLE_NAME='orders' THEN
  dest:='/yonetim/siparisler/'||src;
  IF TG_OP='INSERT' THEN PERFORM admin_emit_notification(s,'order:'||src,'order',src,'operations.read','info','Yeni sipariş #'||left(src::text,8),CASE WHEN d->>'payment_status'='paid' THEN 'Ödeme doğrulandı.' ELSE 'Sipariş oluşturuldu; ödeme henüz doğrulanmadı.' END,dest,false,(d->>'created_at')::timestamptz); END IF;
  IF d->>'payment_status'='paid' AND prev->>'payment_status' IS DISTINCT FROM 'paid' THEN
   PERFORM admin_emit_notification(s,'paid:'||src,'payment',src,'operations.read','info','Ödeme doğrulandı #'||left(src::text,8),'Sipariş hazırlama işlemlerine hazır.',dest,false);
   UPDATE admin_notifications SET message='Ödeme doğrulandı; sipariş hazırlanabilir.' WHERE store_id=s AND event_key='order:'||src;
  END IF;
  IF d->>'payment_status'='review' AND prev->>'payment_status' IS DISTINCT FROM 'review' THEN PERFORM admin_emit_notification(s,'review:'||src,'payment',src,'finance.read','critical','Ödeme inceleme bekliyor','Siparişin ödeme kaydı kontrol edilmeli.',dest); END IF;
  IF d->>'payment_status'<>'review' THEN UPDATE admin_notifications SET resolved_at=clock_timestamp() WHERE store_id=s AND event_key='review:'||src AND resolved_at IS NULL; END IF;
  IF state='cancelled' AND prev->>'status' IS DISTINCT FROM 'cancelled' THEN PERFORM admin_emit_notification(s,'cancel:'||src,'cancellation',src,'operations.read','attention','Sipariş iptal edildi #'||left(src::text,8),'İptal ve gerekiyorsa iade işlemlerini kontrol edin.',dest,false);UPDATE admin_notifications SET message='Sipariş iptal edildi.' WHERE store_id=s AND event_key='order:'||src; END IF;
 ELSIF TG_TABLE_NAME='support_tickets' THEN
  IF TG_OP='INSERT' THEN PERFORM admin_emit_notification(s,'support:'||src,'support',src,'customers.read','attention','Yeni destek talebi',d->>'subject','/yonetim/destek?id='||src,false); END IF;
  IF state='resolved' THEN UPDATE admin_notifications SET resolved_at=clock_timestamp() WHERE store_id=s AND event_key='support:'||src AND resolved_at IS NULL;
  ELSIF prev->>'status'='resolved' THEN PERFORM admin_emit_notification(s,'support:'||src,'support',src,'customers.read','attention','Destek talebi yeniden açıldı',d->>'subject','/yonetim/destek?id='||src); END IF;
 ELSIF TG_TABLE_NAME='support_messages' THEN
  IF d->>'kind'='customer' THEN PERFORM admin_emit_notification(s,'support:'||(d->>'ticket_id'),'support',(d->>'ticket_id')::uuid,'customers.read','attention','Müşteriden yeni mesaj',(SELECT subject FROM support_tickets WHERE store_id=s AND id=(d->>'ticket_id')::uuid),'/yonetim/destek?id='||(d->>'ticket_id')); END IF;
 ELSIF TG_TABLE_NAME='privacy_requests' THEN
  IF TG_OP='INSERT' THEN PERFORM admin_emit_notification(s,'privacy:'||src,'privacy',src,'customers.write','attention','Yeni mahremiyet / hak talebi','Talebi destek bölümünde inceleyin.','/yonetim/destek',false,(d->>'received_at')::timestamptz); END IF;
  IF state='resolved' THEN UPDATE admin_notifications SET resolved_at=clock_timestamp() WHERE store_id=s AND event_key='privacy:'||src AND resolved_at IS NULL; END IF;
 ELSIF TG_TABLE_NAME='return_requests' THEN
  IF TG_OP='INSERT' THEN PERFORM admin_emit_notification(s,'return:'||src,'return',src,'returns.review','attention','Yeni ürün iade talebi','İade talebini inceleyin.','/yonetim/siparisler/'||(d->>'order_id'),false); END IF;
  IF state IN ('accepted','rejected','cancelled') THEN UPDATE admin_notifications SET resolved_at=clock_timestamp() WHERE store_id=s AND event_key='return:'||src AND resolved_at IS NULL; END IF;
 ELSIF TG_TABLE_NAME='refund_requests' THEN
  IF TG_OP='INSERT' OR (state IN ('review','failed') AND prev->>'status' IS DISTINCT FROM state) THEN PERFORM admin_emit_notification(s,'refund:'||src,'refund',src,'finance.read',CASE WHEN state IN ('review','failed') THEN 'critical' ELSE 'attention' END,CASE WHEN state IN ('review','failed') THEN 'Para iadesi incelenmeli' ELSE 'Para iadesi işlemi bekliyor' END,'İade sonucunu ve finans kaydını kontrol edin.','/yonetim/siparisler/'||(d->>'order_id')); END IF;
  IF state IN ('succeeded','cancelled') THEN UPDATE admin_notifications SET resolved_at=clock_timestamp() WHERE store_id=s AND event_key='refund:'||src AND resolved_at IS NULL; END IF;
 ELSIF TG_TABLE_NAME='integration_outbox' THEN
  IF state IN ('failed','review') AND prev->>'status' IS DISTINCT FROM state THEN PERFORM admin_emit_notification(s,'delivery:'||src,'delivery',src,'providers.manage','critical','İleti teslimi incelenmeli','İşlemsel ileti teslim edilemedi; sistem kayıtlarını inceleyin.','/yonetim/ayarlar/sistem'); END IF;
  IF state='delivered' THEN UPDATE admin_notifications SET resolved_at=clock_timestamp() WHERE store_id=s AND event_key='delivery:'||src AND resolved_at IS NULL; END IF;
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER admin_orders_event AFTER INSERT OR UPDATE OF payment_status,status ON orders FOR EACH ROW EXECUTE FUNCTION admin_source_event();
--> statement-breakpoint
CREATE TRIGGER admin_support_event AFTER INSERT OR UPDATE OF status ON support_tickets FOR EACH ROW EXECUTE FUNCTION admin_source_event();
--> statement-breakpoint
CREATE TRIGGER admin_message_event AFTER INSERT ON support_messages FOR EACH ROW EXECUTE FUNCTION admin_source_event();
--> statement-breakpoint
CREATE TRIGGER admin_privacy_event AFTER INSERT OR UPDATE OF status ON privacy_requests FOR EACH ROW EXECUTE FUNCTION admin_source_event();
--> statement-breakpoint
CREATE TRIGGER admin_return_event AFTER INSERT OR UPDATE OF status ON return_requests FOR EACH ROW EXECUTE FUNCTION admin_source_event();
--> statement-breakpoint
CREATE TRIGGER admin_refund_event AFTER INSERT OR UPDATE OF status ON refund_requests FOR EACH ROW EXECUTE FUNCTION admin_source_event();
--> statement-breakpoint
CREATE TRIGGER admin_delivery_event AFTER INSERT OR UPDATE OF status ON integration_outbox FOR EACH ROW EXECUTE FUNCTION admin_source_event();
--> statement-breakpoint
-- Backfill only actionable existing records; fulfilled history does not flood a new installation.
SELECT admin_emit_notification(store_id,'order:'||id,'order',id,'operations.read','info','Sipariş #'||left(id::text,8),'Mevcut sipariş kaydı.','/yonetim/siparisler/'||id,false,created_at) FROM orders WHERE status<>'cancelled' AND fulfillment_status<>'fulfilled';
--> statement-breakpoint
SELECT admin_emit_notification(store_id,'support:'||id,'support',id,'customers.read','attention','Destek talebi',subject,'/yonetim/destek?id='||id,false,updated_at) FROM support_tickets WHERE status<>'resolved';
--> statement-breakpoint
SELECT admin_emit_notification(store_id,'privacy:'||id,'privacy',id,'customers.write','attention','Mahremiyet / hak talebi','Talebi destek bölümünde inceleyin.','/yonetim/destek',false,received_at) FROM privacy_requests WHERE status<>'resolved';
--> statement-breakpoint
SELECT admin_emit_notification(store_id,'return:'||id,'return',id,'returns.review','attention','Ürün iade talebi','İade talebini inceleyin.','/yonetim/siparisler/'||order_id,false,created_at) FROM return_requests WHERE status NOT IN ('accepted','rejected','cancelled');
--> statement-breakpoint
SELECT admin_emit_notification(store_id,'refund:'||id,'refund',id,'finance.read','attention','Para iadesi işlemi bekliyor','Finans kaydını inceleyin.','/yonetim/siparisler/'||order_id,false,created_at) FROM refund_requests WHERE status NOT IN ('succeeded','cancelled');
--> statement-breakpoint
SELECT admin_emit_notification(store_id,'delivery:'||id,'delivery',id,'providers.manage','critical','İleti teslimi incelenmeli','Sistem kayıtlarını inceleyin.','/yonetim/ayarlar/sistem',false,created_at) FROM integration_outbox WHERE status IN ('failed','review');
--> statement-breakpoint
SELECT admin_refresh_stock(id) FROM stores;
