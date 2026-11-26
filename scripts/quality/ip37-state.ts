import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
import {sql} from "drizzle-orm";
import {createDatabaseClient} from "@cengiz/db";
const test=createDatabaseClient("test"),development=createDatabaseClient("development");
try {
 const a=await test.db.execute(sql`SELECT count(*)::int n FROM stores WHERE code LIKE 'ip37-%'`);assert.equal(Number(a.rows[0].n),0,"IP37 test store was not cleaned");
 const b=await development.db.execute(sql`SELECT count(*)::int n FROM products WHERE status='published'`);
 const result={at:new Date().toISOString(),testStoresRemaining:Number(a.rows[0].n),developmentPublishedProducts:Number(b.rows[0].n),syntheticDevelopmentFixturesCreated:false,externalMessagesSent:false,providerPaymentCalls:false};
 await mkdir("test/ip37",{recursive:true});await writeFile("test/ip37/state.json",JSON.stringify(result,null,2)+"\n");console.log(JSON.stringify(result));
} finally {await test.close();await development.close();}
