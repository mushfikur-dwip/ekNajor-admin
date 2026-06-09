import { AlertTriangle, CheckCircle2 } from "lucide-react";

type EnvStatusProps = {
  status: {
    ok: boolean;
    provider: string;
    missing: string[];
    warnings: string[];
  };
};

export function EnvStatus({ status }: EnvStatusProps) {
  const hasIssues = status.missing.length > 0 || status.warnings.length > 0;

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-6">
      <div className="flex items-center gap-3">
        {hasIssues ? (
          <AlertTriangle className="text-amber-600" size={20} />
        ) : (
          <CheckCircle2 className="text-emerald-700" size={20} />
        )}
        <div>
          <h3 className="font-serif text-xl font-bold">Environment checklist</h3>
          <p className="mt-1 text-sm text-stone-600">AI provider: {status.provider}</p>
        </div>
      </div>
      <div className="mt-4 space-y-2 text-sm">
        {!hasIssues ? (
          <p className="font-semibold text-emerald-800">Required environment variables are configured.</p>
        ) : null}
        {status.missing.map((item) => (
          <p key={item} className="font-semibold text-red-700">
            Missing: {item}
          </p>
        ))}
        {status.warnings.map((item) => (
          <p key={item} className="font-semibold text-amber-700">
            {item}
          </p>
        ))}
      </div>
    </section>
  );
}
