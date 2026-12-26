// Internal-only paid policy; never constructed from a request body.
export const paidBillingMode="paid-production-advisory-v1";
export const paidBillingEnabled=(env=process.env,kind)=>env.VITE_FORTUNE_SITE_MODE==="production"&&env.FORTUNE_PAID_RELEASE_APPROVED==="1"&&(env.FORTUNE_PAID_BILLING_ADVISORY==="1"||kind==="tarot"&&env.FORTUNE_TAROT_OPUS_PRODUCTION_BILLING==="1");
const paidKinds=new Set(["saju","tarot","couple","premium","annual","face","palm"]);
const testProviders=new Set(["mock","test","demo","synthetic","local","development","preview","rehearsal"]);
export const nonMockProvider=x=>typeof x==="string"&&x.trim().length>0&&!testProviders.has(x.trim().toLowerCase());
export function verifiedPaidBilling(sale,{kind,mode="live",dev=false,rehearsal=false,env=process.env}={}){
 return paidKinds.has(kind)&&paidBillingEnabled(env,kind)&&!dev&&!rehearsal&&mode==="live"&&sale?.productKey===kind&&nonMockProvider(sale.provider)&&Number.isSafeInteger(sale.amount)&&sale.amount>0&&/^K[0-9]{8,24}$/u.test(sale.orderId??"")&&/^[a-f0-9]{64}$/u.test(sale.reportProofHash??"")&&!sale.refund&&!sale.cancellation;
}
export function prospectivePaidBilling({kind,provider,ready,env=process.env}={}){return paidKinds.has(kind)&&paidBillingEnabled(env,kind)&&nonMockProvider(provider)&&ready===true;}
export const paidBillingPolicy=(policy,verified)=>verified?{...policy,billingPolicy:paidBillingMode}:policy;
export const billingAdvisory=policy=>policy?.billingPolicy===paidBillingMode;

// Classify only known provider codes/status, never copy raw error bodies or infer invoices.
export function providerFailureClass(error){
 const code=error?.code??error?.error?.code;
 if(["provider_billing","provider_auth","provider_model_access","provider_rate_limit","provider_timeout","provider_connection","provider_unavailable","provider_invalid_request"].includes(code))return code;
 if(["insufficient_quota","billing_hard_limit_reached","billing_not_active","spend_limit_reached","billing_error"].includes(code))return "provider_billing";
 const m=/^anthropic_http_(\d{3})$/u.exec(String(error?.message??code??"")),status=error?.status??(m?Number(m[1]):null);
 if(status===402)return "provider_billing";if(status===429||code==="rate_limit_exceeded")return "provider_rate_limit";if(status===401)return "provider_auth";if(status===403||status===404||code==="model_not_found")return "provider_model_access";if(status===408||status===504||error?.name==="TimeoutError"||error?.name==="APIConnectionTimeoutError")return "provider_timeout";if(status===400)return "provider_invalid_request";if(status>=500)return "provider_unavailable";return null;
}
