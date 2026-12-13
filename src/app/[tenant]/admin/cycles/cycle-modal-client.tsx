"use client";

import { useRef, useState, useTransition } from "react";
import { LoaderCircle, Plus, X } from "lucide-react";
import type { CycleDurationType } from "@prisma/client";
import { actionStyle, formControlStyle } from "@/components/ui/action-styles";
import { createCycleAction } from "@/modules/practicum-core/actions";

interface CycleModalClientProps {
  tenantSlug: string;
  programmes: { id: string; name: string }[];
}

export function CycleModalClient({ tenantSlug, programmes }: CycleModalClientProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [asw, setAsw] = useState(false);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setError(null);

    startTransition(async () => {
      try {
        const result = await createCycleAction({
          tenantSlug,
          name: String(fields.get("name") ?? "").trim(),
          academicYear: String(fields.get("academicYear") ?? "").trim(),
          programmeId: String(fields.get("programmeId") ?? ""),
          durationType: String(fields.get("durationType")) as CycleDurationType,
          requiredHours: Number(fields.get("requiredHours")),
          startDate: String(fields.get("startDate") ?? ""),
          endDate: String(fields.get("endDate") ?? ""),
          welcomeMessage: String(fields.get("welcomeMessage") ?? "").trim(),
          asw: fields.get("edition") === "asw",
          countSimulationHours: fields.get("simulationHours") === "on",
        });
        if (result.success) {
          form.reset();
          setAsw(false);
          dialog.current?.close();
        } else {
          setError(result.error || "Couldn’t create the cycle. Check the details and try again.");
        }
      } catch {
        setError("Couldn’t create the cycle. Please try again.");
      }
    });
  }

  return (
    <>
      <button type="button" className={actionStyle()} onClick={() => { setError(null); dialog.current?.showModal(); }}>
        <Plus aria-hidden="true" className="size-4" /> New practicum cycle
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="new-cycle-title"
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        className="m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-lg overscroll-contain rounded-lg border border-slate-200 bg-white p-5 text-navy-900 backdrop:bg-navy-950/65 sm:p-6"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <h2 id="new-cycle-title" className="font-display text-3xl">Create a practicum cycle</h2>
            <p className="mt-1 text-sm text-slate-600">Enter the dates and hours approved by your department.</p>
          </div>
          <button type="button" aria-label="Close cycle form" disabled={pending} onClick={() => dialog.current?.close()} className={actionStyle("secondary", "shrink-0 px-2.5")}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <form onSubmit={submit} aria-busy={pending} className="mt-4 space-y-4">
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <fieldset disabled={pending} className="space-y-4">
            {tenantSlug === "rsu" && <div className="space-y-2">
              <label className="block text-sm font-medium">Practicum edition
                <select name="edition" value={asw ? "asw" : "standard"} onChange={(event) => setAsw(event.target.value === "asw")} className={formControlStyle}>
                  <option value="standard">Standard</option>
                  <option value="asw">Rivers State ASW · December 2026 partner review</option>
                </select>
              </label>
              {asw && <label className="flex items-center gap-2 text-sm"><input name="simulationHours" type="checkbox" /> Count simulation toward required hours under approved cohort rules</label>}
            </div>}
            <label className="block text-sm font-medium">Cycle name
              <input name="name" type="text" required placeholder="e.g. Social Work Field Practicum" className={formControlStyle} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Academic session
                <input name="academicYear" type="text" required placeholder="e.g. 2026/2027" className={formControlStyle} />
              </label>
              <label className="block text-sm font-medium">Programme
                <select name="programmeId" defaultValue={programmes.length === 1 ? programmes[0].id : ""} className={formControlStyle}>
                  <option value="">General practicum</option>
                  {programmes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">Duration
                <select name="durationType" defaultValue="SEMESTER" className={formControlStyle}>
                  <option value="SEMESTER">One semester</option>
                  <option value="ONE_MONTH">1 month</option>
                  <option value="THREE_MONTH">3 months</option>
                  <option value="SIX_MONTH">6 months</option>
                  <option value="HOURS_BASED">Based on hours</option>
                  <option value="CUSTOM">Custom</option>
                </select>
              </label>
              <label className="block text-sm font-medium">Required hours
                <input name="requiredHours" type="number" min={10} max={2000} required className={formControlStyle} />
              </label>
              <label className="block text-sm font-medium">Start date
                <input name="startDate" type="date" required className={formControlStyle} />
              </label>
              <label className="block text-sm font-medium">End date
                <input name="endDate" type="date" required className={formControlStyle} />
              </label>
            </div>
            <label className="block text-sm font-medium">Welcome note for students (optional)
              <textarea name="welcomeMessage" rows={2} className={formControlStyle} />
            </label>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
              <button type="button" className={actionStyle("secondary")} onClick={() => dialog.current?.close()}>Cancel</button>
              <button type="submit" className={actionStyle()}>
                {pending && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
                {pending ? "Creating…" : "Create cycle"}
              </button>
            </div>
          </fieldset>
        </form>
      </dialog>
    </>
  );
}
