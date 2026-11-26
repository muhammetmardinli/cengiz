import { z } from "zod";
const text = (max:number) => z.string().trim().max(max);
export const departmentSchema = z.enum(["kadin","erkek"]);
export const targetSchema = z.discriminatedUnion("kind",[
 z.object({kind:z.literal("department"),department:departmentSchema}).strict(),
 z.object({kind:z.literal("products"),department:departmentSchema}).strict(),
 z.object({kind:z.literal("category"),id:z.uuid(),department:departmentSchema}).strict(),
 z.object({kind:z.literal("collection"),id:z.uuid(),department:departmentSchema}).strict(),
 z.object({kind:z.literal("page"),key:text(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)}).strict(),
]);
const image = {imageAssetId:z.uuid().nullable(),mobileImageAssetId:z.uuid().nullable(),alt:text(250)};
const linked = {title:text(80),text:text(300),label:text(50),target:targetSchema};
const common = {id:z.uuid(),enabled:z.boolean(),department:z.enum(["all","kadin","erkek"])};
export const sectionSchema = z.discriminatedUnion("type",[
 z.object({...common,type:z.literal("hero"),...image,...linked,startsAt:z.iso.datetime().nullable(),endsAt:z.iso.datetime().nullable()}).strict(),
 z.object({...common,type:z.literal("marquee"),messages:z.array(text(100).min(1)).max(3)}).strict(),
 z.object({...common,type:z.literal("category_tiles"),title:text(80),categoryIds:z.array(z.uuid()).max(100)}).strict(),
 z.object({...common,type:z.literal("collection_tiles"),title:text(80),collectionIds:z.array(z.uuid()).max(50)}).strict(),
 z.object({...common,type:z.literal("product_rail"),title:text(80),source:z.enum(["newest","manual","collection","bestsellers"]),productIds:z.array(z.uuid()).max(8),collectionId:z.uuid().nullable(),limit:z.number().int().min(1).max(8)}).strict(),
 z.object({...common,type:z.enum(["editorial","department_teaser"]),...image,...linked}).strict(),
 z.object({...common,type:z.literal("service_strip"),items:z.array(z.object({title:text(60),text:text(160),pageKey:text(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)}).strict()).max(3)}).strict(),
]);
const socialUrl=(host:string)=>text(300).refine(value=>{if(!value)return true;try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&(url.hostname===host||url.hostname==="www."+host);}catch{return false;}},"İlgili platformun https:// ile başlayan hesap bağlantısını girin.");
export const socialLinksSchema=z.object({instagram:socialUrl("instagram.com"),facebook:socialUrl("facebook.com"),tiktok:socialUrl("tiktok.com"),youtube:socialUrl("youtube.com")}).strict();
export const storefrontDocumentSchema = z.object({
 schemaVersion:z.literal(1),palette:z.literal("espresso"),font:z.enum(["Arial","Manrope"]),motion:z.boolean(),
 announcement:text(150),tagline:text(150),seoTitle:text(70),seoDescription:text(160),whatsapp:z.string().regex(/^(?:[1-9][0-9]{7,14})?$/),
 socialLinks:socialLinksSchema.optional(),
 homeMedia:z.object({heroVideo:text(240).regex(/^(?:\/storefront-video\/[a-zA-Z0-9_-]+\.(?:mp4|webm))?$/, "Video yolu /storefront-video/dosya.mp4 veya .webm olmalı."),galleryIds:z.array(z.uuid()).max(6),intervalSeconds:z.number().int().min(4).max(12)}).strict().optional(),
 sections:z.array(sectionSchema).max(16),links:z.array(z.object({label:text(60).min(1),location:z.enum(["header","footer"]),target:targetSchema}).strict()).max(30),
}).strict().superRefine((v,ctx)=>{if(new Set(v.sections.map(s=>s.id)).size!==v.sections.length)ctx.addIssue({code:"custom",message:"Bölüm kimlikleri tekrarlanamaz."});});
export type StorefrontDocument=z.infer<typeof storefrontDocumentSchema>;
export type StorefrontSection=z.infer<typeof sectionSchema>;
export type StorefrontTarget=z.infer<typeof targetSchema>;
export function emptyStorefront():StorefrontDocument{return {schemaVersion:1,palette:"espresso",font:"Arial",motion:true,announcement:"",tagline:"",seoTitle:"",seoDescription:"",whatsapp:"",sections:[],links:[]};}
export const storefrontCommandSchema=z.discriminatedUnion("action",[
 z.object({action:z.literal("save"),version:z.number().int().min(0),document:storefrontDocumentSchema}).strict(),
 z.object({action:z.literal("publish"),version:z.number().int().positive()}).strict(),
]);
export const analyticsInputSchema=z.object({id:z.uuid(),event:z.enum(["view_product","view_catalog","view_cart","add_to_cart"]),productId:z.uuid().optional()}).strict();

