"use client";

import { useState, useTransition } from "react";
import { submitAswWeekAction } from "@/modules/logbook/actions";

export function AswWeekSubmit({ tenant, allocationId, week, eventIds }: {
  tenant: string; allocationId: string; week: string; eventIds: string[];
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  return <div className="space-y-1">
    <button type="button" disabled={pending} className="rounded bg-emerald-700 px-3 py-2 text-sm text-white disabled:opacity-50" onClick={() => {
      setMessage("");
      startTransition(async () => {
        try {
          const result = await submitAswWeekAction(tenant, allocationId, week, eventIds);
          setMessage(result.success ? "Week sent to your supervisor." : result.error || "Unable to send this week.");
        } catch {
          setMessage("Reconnect and try submitting this week again.");
        }
      });
    }}>{pending ? "Submitting…" : `Submit ${eventIds.length} saved ${eventIds.length === 1 ? "entry" : "entries"}`}</button>
    {message && <p role="status" className="text-sm">{message}</p>}
  </div>;
}
