import type { ListQuery } from "@cengiz/catalog/contracts";
export const productSortColumns={title:["name_asc","name_desc"],status:["status_asc","status_desc"],price:["price_asc","price_desc"],stock:["stock_desc","stock_asc"],updated:["updated_desc","updated_asc"]} as const;
export const productSortLabels:Record<ListQuery["sort"],string>={updated_desc:"Son güncellenen",updated_asc:"İlk güncellenen",name_asc:"Ürün adı A–Z",name_desc:"Ürün adı Z–A",status_asc:"Durum A–Z",status_desc:"Durum Z–A",price_asc:"Fiyat artan",price_desc:"Fiyat azalan",stock_asc:"Stok artan",stock_desc:"Stok azalan"};
export function productSortLink(queryString:string,current:ListQuery["sort"],column:keyof typeof productSortColumns){
 const choices=productSortColumns[column];const next=current===choices[0]?choices[1]:choices[0];const params=new URLSearchParams(queryString);params.set("sort",next);params.set("page","1");
 return {href:`/yonetim/urunler?${params}`,direction:choices.some(x=>x===current)?current.endsWith("_asc")?"ascending" as const:"descending" as const:"none" as const};
}
