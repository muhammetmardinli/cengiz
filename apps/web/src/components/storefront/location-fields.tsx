"use client";
import { findProvince, findDistrict, provinces } from "@cengiz/shipping/locations";

export function LocationFields({value,onChange,prefix=""}:{value:{province:string;district:string};onChange:(v:{province:string;district:string})=>void;prefix?:string}) {
 const province=findProvince(value.province); const district=findDistrict(value.province,value.district);
 return <><label className="sf-field">İl<select name={prefix+"province"} autoComplete={(prefix?prefix+" ":"")+"address-level1"} required value={province?.name??""} onChange={e=>onChange({province:e.target.value,district:""})}><option value="">İl seçin</option>{provinces.map(p=><option key={p.id} value={p.name}>{p.name}</option>)}</select></label><label className="sf-field">İlçe<select name={prefix+"district"} autoComplete={(prefix?prefix+" ":"")+"address-level2"} required disabled={!province} value={district?.name??""} onChange={e=>onChange({province:province?.name??"",district:e.target.value})}><option value="">{province?"İlçe seçin":"Önce il seçin"}</option>{province?.districts.toSorted((a,b)=>a.name.localeCompare(b.name,"tr")).map(d=><option key={d.id} value={d.name}>{d.name}</option>)}</select></label>{value.province&&(!province||value.district&&!district)&&<p role="status" className="sf-field-note sf-full">Kayıtlı adresinizin il ve ilçe bilgisini listeden yeniden seçin.</p>}</>;
}
