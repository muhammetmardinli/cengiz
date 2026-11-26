import { z } from "zod";
export const clothingSchema=z.object({departments:z.array(z.enum(["kadin","erkek"])).min(1).max(2).refine(v=>new Set(v).size===v.length),fabric:z.string().trim().max(500),fit:z.string().trim().max(200),care:z.string().trim().max(1000),sizeGuide:z.string().trim().max(3000)}).strict();
export const defaultClothing=()=>({departments:["kadin"] as ("kadin"|"erkek")[],fabric:"",fit:"",care:"",sizeGuide:""});
const choices=z.preprocess(v=>typeof v==="string"?v.split(",").filter(Boolean):v,z.array(z.string().trim().min(1).max(40)).max(10).default([]));
export const storefrontQuerySchema=z.object({
 department:z.enum(["kadin","erkek"]).optional(),categoryId:z.uuid().optional(),collectionId:z.uuid().optional(),
 q:z.string().trim().max(80).default("").refine(v=>!/@|[\u0000-\u001f]/.test(v)&&v.split(/\s+/).length<=8,"Aramada ürün adı kullanın; kişisel bilgi girmeyin."),
 size:choices,color:choices,min:z.string().regex(/^(0|[1-9]\d{0,11})$/).optional(),max:z.string().regex(/^(0|[1-9]\d{0,11})$/).optional(),
 inStock:z.preprocess(v=>v==="1"||v==="true"||v===true,z.boolean()),newOnly:z.preprocess(v=>v==="1"||v==="true"||v===true,z.boolean()),
 sort:z.enum(["recommended","newest","price_low","price_high","bestsellers"]).default("recommended"),page:z.coerce.number().int().min(1).max(1000).default(1),
}).strict().refine(v=>!v.min||!v.max||BigInt(v.min)<=BigInt(v.max),"Alt fiyat üst fiyattan büyük olamaz.");
export type StorefrontQuery=z.infer<typeof storefrontQuerySchema>;
export type PublicImage={id:string;alt:string;variantId:string|null;width:number;height:number;alternate?:PublicImage|null;sources?:Partial<Record<"small"|"medium"|"large",{width:number;height:number}>>};
export type PublicCard={id:string;title:string;slug:string;priceMinor:string;maxMinor:string;image:PublicImage;available:boolean;firstPublishedAt:string|null};
export type PublicVariant={id:string;sku:string;values:string[];priceMinor:string;compareAtMinor:string|null;available:number};
export type PublicProduct=PublicCard&{description:string;brand:string;seoTitle:string;seoDescription:string;updatedAt:string;options:{name:string;values:string[]}[];variants:PublicVariant[];images:PublicImage[];clothing:z.infer<typeof clothingSchema>};
export type PublicCategory={id:string;parentId:string|null;name:string;slug:string;path:string;description:string;seoTitle:string;seoDescription:string;departments:string[];pageMode:string;menuVisible:boolean;count:number;updatedAt?:string;homeVisible?:boolean;imageFocalX?:number;imageFocalY?:number;image:PublicImage|null};
export const imageUrl=(assetId:string,kind:"small"|"medium"|"large"="small")=>"/medya/"+assetId+"/"+kind;


export type PublicCollection={id:string;name:string;slug:string;description:string;departments:string[];menuVisible:boolean;homeVisible:boolean;updatedAt?:string;position:number;image:PublicImage|null;imageFocalX:number;imageFocalY:number};
