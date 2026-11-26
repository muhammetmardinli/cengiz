import assert from "node:assert/strict";
import {test} from "node:test";
import {provinces,findProvince,findDistrict} from "../src/locations";
import {checkAddressEligibility} from "../src/service";
import {checkoutAddressSchema} from "../../checkout/src/contracts";
import {billingSchema} from "../../checkout/src/storefront-contracts";
import {addressInput} from "../../customers/src/contracts";
import {createOrderAdminService} from "../../checkout/src/order";
test("IP-37 location snapshot has 81 unique provinces and 973 unique districts with real parentage",()=>{
 assert.equal(provinces.length,81);assert.equal(new Set(provinces.map(p=>p.id)).size,81);const districts=provinces.flatMap(p=>p.districts);assert.equal(districts.length,973);assert.equal(new Set(districts.map(d=>d.id)).size,973);
 for(const p of provinces)for(const d of p.districts)assert.equal(findDistrict(p.name,d.name)?.id,d.id);
 assert.equal(findProvince("  istanbul ")?.id,34);assert.equal(findDistrict("ISTANBUL","kadikoy")?.name,"Kadıköy");assert.equal(findDistrict("Ankara","Kadıköy"),undefined);assert.equal(findDistrict("İstanbul","Saçma İlçe"),undefined);
});
test("IP-37 manual order and address correction reject foreign districts before writing",async()=>{
 const service=createOrderAdminService({client:{} as never,staff:{} as never,storeId:crypto.randomUUID(),baseURL:"http://127.0.0.1:3000"});
 const address={recipient:"Test Alıcı",phone:"05000000000",province:"İstanbul",district:"Çankaya",line1:"Rıhtım Cad. 10",line2:"",postalCode:"34710"};
 await assert.rejects(()=>service.correctAddress(new Headers(),crypto.randomUUID(),address),/geçerli bir ilçe/);
 await assert.rejects(()=>service.manualCreate(new Headers(),{address,items:[{variantId:crypto.randomUUID(),quantity:1}]}),/geçerli bir ilçe/);
});
test("IP-37 shipping, saved address, delivery and billing reject invented or mismatched locations",()=>{
 const address={recipient:"Test Alıcı",phone:"05000000000",province:"İstanbul",district:"Kadıköy",line1:"Rıhtım Cad. 10",line2:"",postalCode:"34710"};
 assert.equal(checkoutAddressSchema.safeParse(address).success,true);assert.equal(addressInput.safeParse({...address,label:"Ev"}).success,true);
 for(const invalid of [{province:"Abuk"},{district:"Uydurma"},{province:"Ankara",district:"Kadıköy"}]){assert.equal(checkoutAddressSchema.safeParse({...address,...invalid}).success,false);assert.equal(addressInput.safeParse({...address,...invalid,label:"Ev"}).success,false);assert.equal(billingSchema.safeParse({kind:"personal",sameAddress:false,address:{...address,...invalid}}).success,false);}
 const result=checkAddressEligibility({country:"TR",province:"İstanbul",district:"Çankaya",postalCode:"34710",addressLine1:"Rıhtım Cad. 10"},{version:1});assert.equal(result.code,"DISTRICT_NOT_SUPPORTED");
});
