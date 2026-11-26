import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {sql} from "drizzle-orm";
import {createDatabaseClient} from "@cengiz/db";
const test=createDatabaseClient("test"),development=createDatabaseClient("development");
try {
 const a=await test.db.execute(sql`SELECT count(*)::int n FROM stores WHERE code LIKE 'ip38-%' OR code LIKE 'ip38-seo-%'`);assert.equal(Number(a.rows[0].n),0,"IP38 fixtures were not rolled back");
 const b=await development.db.execute(sql`SELECT count(*)::int n FROM products WHERE status='published'`);
 const c=await development.db.execute(sql`SELECT count(*)::int n FROM product_search_documents`);
 const result={at:new Date().toISOString(),testStoresRemaining:Number(a.rows[0].n),developmentPublishedProducts:Number(b.rows[0].n),developmentSearchDocuments:Number(c.rows[0].n),syntheticDevelopmentFixturesCreated:false,externalMessagesSent:false,providerPaymentCalls:false};
 await mkdir("test/ip38",{recursive:true});await writeFile("test/ip38/state.json",JSON.stringify(result,null,2)+"\n");console.log(JSON.stringify(result));
}finally{await test.close();await development.close();}
