import {staffRuntime} from "@cengiz/auth/runtime";
import {storeIdentity} from "./storefront";
export async function limitPublicSearch(){await(await staffRuntime()).limitOperation("public-search:"+(await storeIdentity()).id,600);}
