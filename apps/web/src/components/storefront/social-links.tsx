import type {StorefrontDocument} from "@cengiz/content/storefront-contracts";

type Platform="instagram"|"facebook"|"tiktok"|"youtube"|"whatsapp";
export function SocialIcon({name}:{name:Platform}){
 return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
  {name==="instagram"&&<><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></>}
  {name==="facebook"&&<path fill="currentColor" stroke="none" d="M14 22v-9h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.4C17.2 1.2 16 1 15 1c-3 0-5 1.8-5 5v3H7v4h3v9z"/>}
  {name==="tiktok"&&<path d="M14 3v12.5a4.5 4.5 0 1 1-4-4.47V15a1.5 1.5 0 1 0 1 1.5V3h3c.5 3 2.5 5 6 5v3c-2.4 0-4.4-.8-6-2.2"/>}
  {name==="youtube"&&<><rect x="2" y="5" width="20" height="14" rx="4"/><path fill="currentColor" stroke="none" d="m10 9 6 3-6 3z"/></>}
  {name==="whatsapp"&&<><path d="M20.5 11.5a9 9 0 0 1-13.3 7.9L3 21l1.5-4.5a9 9 0 1 1 16-5Z"/><path d="m8 7 2 3-1.2 1.2a8 8 0 0 0 4 4L14 14l3 2c-1 3-4 2-7-1S6 9 8 7Z"/></>}
 </svg>;
}
const platforms=[['instagram','Instagram'],['facebook','Facebook'],['tiktok','TikTok'],['youtube','YouTube']] as const;
export function SocialLinks({links}:{links:StorefrontDocument["socialLinks"]}){
 return <nav className="sf-social-links" aria-label="Sosyal medya">{platforms.map(([key,label])=>links?.[key]?<a key={key} href={links[key]} target="_blank" rel="noopener noreferrer" aria-label={label+" (yeni sekmede açılır)"} title={label}><SocialIcon name={key}/></a>:<span key={key} aria-label={label+" hesabı henüz eklenmedi"} title={label+" hesabı henüz eklenmedi"} aria-disabled="true"><SocialIcon name={key}/></span>)}</nav>;
}
export function WhatsAppLink({number}:{number:string}){
 return <a className="sf-whatsapp-float" href={number?"https://wa.me/"+number:"/destek"} target={number?"_blank":undefined} rel={number?"noopener noreferrer":undefined} aria-label={number?"WhatsApp ile iletişime geç (yeni sekmede açılır)":"İletişim ve destek"} title={number?"WhatsApp ile bize ulaşın":"Bize ulaşın"}><SocialIcon name="whatsapp"/><span>{number?"WhatsApp":"Bize ulaşın"}</span></a>;
}
