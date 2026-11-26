import locations from "./tr-locations.json";
import { z } from "zod";

/** TurkiyeAPI snapshot, 2026-11-09. No network or personal data is sent at checkout. */
export const locationVersion = "tr-2026-11-09";
export const normalizeLocation = (value: string) => value.trim().replace(/\s+/g, " ").toLocaleUpperCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const provinces = [...locations].sort((a, b) => a.name.localeCompare(b.name, "tr"));
export function findProvince(name: string) { return provinces.find(p => normalizeLocation(p.name) === normalizeLocation(name)); }
export function findDistrict(province: string, district: string) { return findProvince(province)?.districts.find(d => normalizeLocation(d.name) === normalizeLocation(district)); }
export function validateLocation(value: { province: string; district: string }, ctx: z.RefinementCtx) {
  if (!findProvince(value.province)) ctx.addIssue({ code: "custom", path: ["province"], message: "Listeden geçerli bir il seçin." });
  else if (!findDistrict(value.province, value.district)) ctx.addIssue({ code: "custom", path: ["district"], message: "Seçtiğiniz ile bağlı geçerli bir ilçe seçin." });
}
export const locationFields = { province: z.string().trim().min(2).max(100), district: z.string().trim().min(2).max(100) };
