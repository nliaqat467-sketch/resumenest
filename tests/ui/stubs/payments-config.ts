export const paymentsMode = () => "test" as const;
export const paymentsStatus = () => ({ mode: "test" as const, stripe: true, safepay: false, ready: true });
