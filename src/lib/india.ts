
export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

export const PINCODE_RE = /^[1-9][0-9]{5}$/;
export const MOBILE_RE = /^[6-9][0-9]{9}$/; // without +91

// India Post still uses a few old state names
export function normaliseState(name: string) {
  const n = name.trim().toLowerCase().replace(/&/g, "and");
  if (n === "nct of delhi" || n === "new delhi") return "Delhi";
  if (n === "pondicherry") return "Puducherry";
  if (n === "orissa") return "Odisha";
  return INDIAN_STATES.find((s) => s.toLowerCase() === n) ?? null;
}
