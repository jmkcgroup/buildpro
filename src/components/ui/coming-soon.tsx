import { Construction } from "lucide-react";

// Temporary card: jo page abhi nahi bana, uspe kya aayega wo dikhata hai.
export function ComingSoon({ step, features }: { step: string; features: string[] }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Construction size={24} />
      </div>
      <p className="mt-4 font-semibold">Coming in {step}</p>
      <p className="mt-1 text-sm text-muted">This page will include:</p>
      <ul className="mt-4 flex max-w-xl flex-wrap justify-center gap-2">
        {features.map((f) => (
          <li key={f} className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs text-muted">
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}
