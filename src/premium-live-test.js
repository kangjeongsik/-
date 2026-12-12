export const premiumLivePath = "/premium-live";
export const premiumLiveApi = "/api/premium-live";
export const premiumLiveModel = "gpt-6.3-astra";
export const premiumMetricsKey = "fortune:premium-live:usage";

export async function checkPremiumLive(send = fetch) {
  const check = async path => {
    try {
      const response = await send(premiumLiveApi + path, {cache:"no-store", signal:AbortSignal.timeout(5000)});
      if (!response.ok) throw Error();
      return await response.json();
    } catch (error) {
      throw Error(error.name === "TimeoutError" ? "client_timeout" : "server_connection");
    }
  };
  const [health, settings] = await Promise.all([check("/health"), check("/settings")]);
  if (health.validation !== "local" || health.isolated !== true) throw Error("premium_live_not_isolated");
  if(health.premiumSchema!=="premium-12-v1")throw Error("premium_live_update_required");
  if (health.ai !== true) throw Error("ai_key_missing");
  if ((health.premiumModel ?? settings.reportModelsByProduct?.premium) !== premiumLiveModel) throw Error("premium_live_wrong_model");
}

export function premiumTestMetrics(result, requestMs) {
  if (result?.type !== "premium" || result.partial || result.report?.mode !== "ai") return null;
  const usage = result.report.usage ?? {};
  const number = value => Number.isFinite(value) && value >= 0 ? value : null;
  return {
    model: typeof usage.model === "string" ? usage.model : null,
    elapsedMs: number(usage.elapsedMs),
    requestMs: number(requestMs),
    input: number(usage.input),
    output: number(usage.output),
    cached: number(usage.cached),
    estimatedUsd: number(usage.estimatedUsd),
    unknownBilledAttempts: number(usage.unknownBilledAttempts)
  };
}
