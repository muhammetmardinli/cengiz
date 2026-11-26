import assert from "node:assert/strict";
import test from "node:test";
import {renderToStaticMarkup} from "react-dom/server";
import {SocialLinks,WhatsAppLink} from "../src/components/storefront/social-links";
import {emptyStorefront,storefrontDocumentSchema} from "@cengiz/content/storefront-contracts";

test("existing storefront documents remain valid and social URLs reject unrelated or unsafe destinations",()=>{
 assert.ok(storefrontDocumentSchema.safeParse(emptyStorefront()).success);
 const links={instagram:"https://www.instagram.com/magaza",facebook:"https://facebook.com/magaza",tiktok:"https://www.tiktok.com/@magaza",youtube:"https://youtube.com/@magaza"};
 assert.ok(storefrontDocumentSchema.safeParse({...emptyStorefront(),socialLinks:links}).success);
 for(const instagram of ["javascript:alert(1)","http://instagram.com/a","https://instagram.com.evil.test/a","https://user:password@instagram.com/a"]){assert.equal(storefrontDocumentSchema.safeParse({...emptyStorefront(),socialLinks:{...links,instagram}}).success,false);}
 const html=renderToStaticMarkup(<SocialLinks links={links}/>);
 assert.equal((html.match(/target="_blank"/g)??[]).length,4);
 assert.equal((html.match(/rel="noopener noreferrer"/g)??[]).length,4);
});
test("unconfigured social accounts have no fake links and WhatsApp falls back to support",()=>{
 const html=renderToStaticMarkup(<SocialLinks links={undefined}/>);
 assert.equal((html.match(/aria-disabled="true"/g)??[]).length,4);
 assert.ok(!html.includes("href="));
 assert.match(renderToStaticMarkup(<WhatsAppLink number="905551112233"/>),/href="https:\/\/wa.me\/905551112233"/);
 assert.match(renderToStaticMarkup(<WhatsAppLink number=""/>),/href="\/destek"/);
});
