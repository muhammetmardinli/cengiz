import type { Metadata } from "next";
import { StaffLogin } from "./staff-login";
export const metadata: Metadata = { title: "Yönetici girişi", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function LoginPage() { return <StaffLogin />; }
