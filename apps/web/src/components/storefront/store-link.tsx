"use client";
import NextLink, {useLinkStatus} from "next/link";
import type {ComponentProps} from "react";

function NavigationHint() {
 const {pending}=useLinkStatus();
 return pending?<span className="sf-navigation-hint" role="status"><span className="sf-spinner" aria-hidden="true"/>Sayfa açılıyor…</span>:null;
}

/** Next owns navigation, prefetch and history; feedback never delays a completed route. */
export default function StoreLink({children,...props}:ComponentProps<typeof NextLink>) {
 return <NextLink {...props}>{children}<NavigationHint/></NextLink>;
}
