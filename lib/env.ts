import "server-only";

export function getEnvStatus() {
  const required = ["DATABASE_URL", "AUTH_SECRET", "CRON_SECRET"] as const;
  const aiProvider = process.env.AI_PROVIDER ?? "openrouter";
  const aiKey =
    aiProvider === "openai"
      ? "OPENAI_API_KEY"
      : aiProvider === "anthropic"
        ? "ANTHROPIC_API_KEY"
        : "OPENROUTER_API_KEY";

  const missing = [...required, aiKey].filter((key) => !process.env[key]);
  const warnings: string[] = [];

  if ((process.env.AUTH_SECRET ?? "").length > 0 && (process.env.AUTH_SECRET ?? "").length < 24) {
    warnings.push("AUTH_SECRET should be at least 24 characters.");
  }

  if (process.env.NODE_ENV === "production" && process.env.ADMIN_DEFAULT_PASSWORD === "admin123456") {
    warnings.push("ADMIN_DEFAULT_PASSWORD must be changed before production.");
  }

  return {
    ok: missing.length === 0 && warnings.length === 0,
    provider: aiProvider,
    missing,
    warnings
  };
}
