"use client";
import { products } from "./data";
import { HomeScreen, ListingScreen, ProductScreen } from "./catalog-screens";
import { CartScreen, CheckoutScreen, ResultScreen } from "./purchase-screens";
import { AccountScreen, AuthScreen, ContentScreen, PublicationScreen, StateScreen, SupportScreen } from "./account-screens";
export function PreviewScreen({route,query=""}:{route:string;query?:string}) {
 if(!route||route==="kadin"||route==="erkek")return <HomeScreen department={route==="erkek"?"erkek":"kadin"}/>;
 if(route==="arama"||route.startsWith("kadin/")||route.startsWith("erkek/"))return <ListingScreen route={route} query={query}/>;
 if(route.startsWith("urun/"))return <ProductScreen key={route} product={products.find(p=>p.id===route.split("/")[1])!}/>;
 if(route==="sepet")return <CartScreen/>;
 if(route==="odeme")return <CheckoutScreen/>;
 if(route.startsWith("sonuc/"))return <ResultScreen state={route.split("/")[1]}/>;
 if(["giris","kayit","dogrulama","parolami-unuttum"].includes(route))return <AuthScreen key={route} mode={route}/>;
 if(route.startsWith("hesabim"))return <AccountScreen key={route} route={route}/>;
 if(route==="destek"||route==="sss")return <SupportScreen key={route} faq={route==="sss"}/>;
 if(route.startsWith("bilgi/"))return <ContentScreen route={route}/>;
 if(route==="yayin-sozlesmesi")return <PublicationScreen/>;
 return <StateScreen/>;
}
