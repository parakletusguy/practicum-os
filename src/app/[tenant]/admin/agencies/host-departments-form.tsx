"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addHostDepartmentsAction } from "@/modules/placement-matching/agency-actions";

export function HostDepartmentsForm({ tenantSlug, agencyId }: { tenantSlug: string; agencyId: string }) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<{ success: boolean; message: string }>();
  const [pending, startTransition] = useTransition();

  function saveDepartments(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(undefined);
    startTransition(async () => {
      const response = await addHostDepartmentsAction(tenantSlug, agencyId, input);
      if (response.success) setInput("");
      setResult(response);
    });
  }

  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-sm font-semibold text-emerald-800">Add departments</summary>
      <form onSubmit={saveDepartments} className="mt-2 space-y-2">
        <label className="block text-sm text-slate-700">
          Department names, one per line
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={4}
            maxLength={4_000}
            required
            disabled={pending}
            className="mt-1 block w-full rounded-lg border border-slate-300 p-2"
          />
        </label>
        <button type="submit" disabled={pending} className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">
          {pending ? "Saving…" : "Save departments"}
        </button>
        {result && (
          <p role={result.success ? "status" : "alert"} className={result.success ? "text-sm text-emerald-800" : "text-sm text-rose-800"}>
            {result.message}
          </p>
        )}
      </form>
    </details>
  );
}
