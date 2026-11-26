"use client";
import Link from 'next/link';
import {DataTable} from '@cengiz/ui';
type Entry={id:string;name:string;kind:string;email:string;emailVerified:boolean;membershipActivatedAt:Date|string|null;marketingDecision:string|null;orderCount:number;paidMinusRefundedMinor?:string|null};
export function CustomerList({items,finance}:{items:Entry[];finance:boolean}){return <DataTable caption="Müşteriler" rows={items} rowKey={r=>r.id} columns={[
 {id:'name',title:'Müşteri',cell:r=><Link href={'/yonetim/musteriler/'+r.id}>{r.name}</Link>},
 {id:'kind',title:'Tür',cell:r=>r.kind==='member'?'Üye':'Misafir'},
 {id:'email',title:'E-posta',cell:r=>r.email},
 {id:'verification',title:'Doğrulama',cell:r=>r.emailVerified?'Doğrulandı':'Doğrulanmadı'},
 {id:'membership',title:'Üyelik etkinleşmesi',cell:r=>r.membershipActivatedAt?new Date(r.membershipActivatedAt).toLocaleString('tr-TR'):'—'},
 {id:'marketing',title:'İzin',cell:r=>r.marketingDecision??'Kayıt yok'},
 {id:'orders',title:'Sipariş adedi',numeric:true,value:r=>r.orderCount,cell:r=>r.orderCount},
 ...(finance?[{id:'amount',title:'Net harcama',numeric:true,value:(r:Entry)=>BigInt(r.paidMinusRefundedMinor??0),cell:(r:Entry)=>(Number(r.paidMinusRefundedMinor??0)/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'})}]:[])
 ]}/>;}
