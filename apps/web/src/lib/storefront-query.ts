import {storefrontQuerySchema} from "@cengiz/catalog/storefront-contracts";
export function queryInput(params:URLSearchParams,scope:Record<string,unknown>={}){const input:Record<string,unknown>={};for(const key of ["department","categoryId","collectionId","q","min","max","sort","page","newOnly","inStock"])if(params.has(key))input[key]=params.get(key);for(const key of ["size","color"])if(params.has(key))input[key]=params.getAll(key).flatMap(v=>v.split(","));return storefrontQuerySchema.parse({...input,...scope});}
export function serialized(params:Record<string,string|string[]|undefined>){const q=new URLSearchParams();for(const [k,v]of Object.entries(params))for(const x of Array.isArray(v)?v:v===undefined?[]:[v])q.append(k,x);return q;}

