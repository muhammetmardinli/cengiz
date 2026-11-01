import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins";

// IP-03 şema üretim girdisi; gerçek kimlik servisi IP-05'te kurulacak.
export const auth = betterAuth({
  appName: "Cengiz IP-03",
  baseURL: "http://127.0.0.1:3000",
  emailAndPassword: { enabled: true },
  plugins: [twoFactor({ issuer: "Cengiz IP-03" })],
});
