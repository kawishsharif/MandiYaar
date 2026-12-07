// Real support number comes from admin settings (A25); env is the interim source. Never hard-code it.
export const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? "phone to be supplied";

export const hasSupportPhone = !!process.env.NEXT_PUBLIC_SUPPORT_PHONE;
