import {readStoreCart,mutateStoreCart} from "./storefront-purchase";
export const cartRead=readStoreCart;
export function cartAdd(request:Request,input:unknown){return mutateStoreCart(request,{...(input as Record<string,unknown>),action:"add"});}

