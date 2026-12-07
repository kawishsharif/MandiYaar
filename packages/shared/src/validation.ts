/** Pakistani mobile: 03XX XXXXXXX, 11 digits (spaces/dashes allowed while typing). */
export const normalizePhone = (s: string) => s.replace(/[\s-]/g, "");
export const isValidPhone = (s: string) => /^03\d{9}$/.test(normalizePhone(s));
export const isValidPin = (s: string) => /^\d{4}$/.test(s);
export const formatPhone = (s: string) => {
  const d = normalizePhone(s);
  return d.length > 4 ? `${d.slice(0, 4)} ${d.slice(4)}` : d;
};
