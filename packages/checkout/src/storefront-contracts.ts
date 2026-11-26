import {validateLocation} from "@cengiz/shipping/locations";
import {z} from "zod";
import {checkoutAddressSchema} from "./contracts";
const billingAddressSchema=z.object({...checkoutAddressSchema.shape,phone:z.string().trim().max(32).default("")}).strict().superRefine(validateLocation);
export const billingSchema=z.discriminatedUnion("kind",[
 z.object({kind:z.literal("personal"),sameAddress:z.boolean(),address:billingAddressSchema.nullable()}).strict(),
 z.object({kind:z.literal("company"),sameAddress:z.boolean(),address:billingAddressSchema.nullable(),company:z.string().trim().min(2).max(160),taxOffice:z.string().trim().min(2).max(100),taxNumber:z.string().regex(/^\d{10}$/)}).strict(),
]).refine(v=>v.sameAddress||!!v.address,"Fatura adresini tamamlayın.");
export const purchaseInputSchema=z.object({version:z.number().int().positive(),email:z.email().max(100),address:checkoutAddressSchema,billing:billingSchema}).strict();
export const submitPurchaseSchema=z.object({quoteId:z.uuid(),preliminary:z.literal(true),contract:z.literal(true),privacyRevisionId:z.uuid(),marketing:z.boolean(),marketingRevisionId:z.uuid().nullable()}).strict();
export const storefrontCartCommand=z.discriminatedUnion("action",[
 z.object({action:z.literal("sync")}).strict(),
 z.object({action:z.enum(["add","set"]),variantId:z.uuid(),quantity:z.number().int().min(1).max(1000),version:z.number().int().min(0)}).strict(),
 z.object({action:z.literal("remove"),variantId:z.uuid(),version:z.number().int().positive()}).strict(),
 z.object({action:z.literal("coupon"),code:z.string().trim().max(64).regex(/^[A-Za-z0-9_-]*$/),version:z.number().int().positive()}).strict(),
]);
export type StorefrontCart={version:number;count:number;subtotalMinor:string;discountMinor:string;totalMinor:string;taxMinor:string;couponCode:string;couponValid:boolean;notice:string;locked:boolean;ready:boolean;items:{variantId:string;title:string;slug:string;quantity:number;values:string[];priceMinor:string;seenPriceMinor:string|null;priceChanged:boolean;available:number;imageId:string|null;active:boolean}[]};
export type CheckoutLegal={key:string;id:string;title:string;body:string;sha256:string};
export type PurchasePreview={id:string;expiresAt:string;cartVersion:number;email:string;address:z.infer<typeof checkoutAddressSchema>;billing:z.infer<typeof billingSchema>;shippingLabel:string;quote:{payableMinor:string;shippingMinor:string;shippingDiscountMinor:string;shippingTaxMinor:string;lines:{id:string;quantity:number;grossMinor:string;discountMinor:string;payableMinor:string;taxMinor:string}[]};legal:CheckoutLegal[];paymentReady:boolean};
export type PurchaseResult={orderId:string;status:"pending"|"paid"|"refunded"|"failed"|"review";cancelled:boolean;totalMinor:string;createdAt:string;member:boolean;canPay:boolean;canRecover:boolean;trackingHref:string;lines:{title:string;quantity:number;values?:string[]}[]};
