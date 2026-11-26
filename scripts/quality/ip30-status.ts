import {createDatabaseClient} from "@cengiz/db";
const client=createDatabaseClient("test",process.argv.includes("--admin")?"migration":"application");
try{
 console.log(JSON.stringify((await client.pool.query("SELECT pid,state,wait_event_type,wait_event,left(query,160) query FROM pg_stat_activity WHERE datname=current_database() ORDER BY pid")).rows,null,2));
 console.log(JSON.stringify((await client.pool.query("SELECT count(*) products,(SELECT count(*) FROM orders o JOIN stores s ON s.id=o.store_id WHERE s.code LIKE 'ip30-%') orders FROM products p JOIN stores s ON s.id=p.store_id WHERE s.code LIKE 'ip30-%'")).rows));
}finally{await client.close();}
