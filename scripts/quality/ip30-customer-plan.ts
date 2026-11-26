import {randomUUID} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {createDatabaseClient} from "@cengiz/db";
import {loadFixture,root} from "./ip30-fixture";

// Read-only plans against the isolated capacity fixture, never development data.
const client=createDatabaseClient("test"),fixture=await loadFixture();
const missing=randomUUID(),store=fixture.stores[0].id;
const queries=[
 {name:"first-order",sql:"SELECT id FROM orders WHERE store_id=$1 AND customer_id=$2 AND status<>'cancelled' AND payment_status IN ('pending','paid','review','refunded') LIMIT 1"},
 {name:"customer-history",sql:"SELECT id FROM orders WHERE store_id=$1 AND customer_id=$2 ORDER BY created_at DESC,id DESC LIMIT 20"},
 {name:"active-checkout",sql:"SELECT id FROM checkout_intents WHERE store_id=$1 AND cart_id=$2 AND status IN ('started','reserved') LIMIT 1"},
 {name:"cart-quote",sql:"SELECT id FROM checkout_quotes WHERE store_id=$1 AND cart_id=$2 ORDER BY created_at DESC LIMIT 1"},
];
try{
 const plans=[];
 for(const query of queries){const result=await client.pool.query("EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) "+query.sql,[store,missing]);const plan=result.rows[0]["QUERY PLAN"][0];plans.push({name:query.name,plan});console.log(JSON.stringify({name:query.name,ms:plan["Execution Time"],plan:plan.Plan}));}
 const label=process.argv.includes("--after")?"after":"before";
 await mkdir(join(root,"test/ip30"),{recursive:true});
 await writeFile(join(root,`test/ip30/customer-plans-${label}.json`),JSON.stringify({at:new Date().toISOString(),products:fixture.products,historyOrders:fixture.historyOrders,plans},null,2));
}finally{await client.close();}
