"use client";

import { useActionState, useState, useTransition } from "react";
import { actionStyle, formControlStyle } from "@/components/ui/action-styles";
import { getMinistrySetupKeyAction, reviewMinistryResponseAction } from "@/modules/placement-matching/rsu-ministry-review-actions";

export function MinistryReviewControls({ responseId }: { responseId: string }) {
  const [error, action, pending] = useActionState(reviewMinistryResponseAction, "");
  const [confirmDismiss, setConfirmDismiss] = useState(false);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="responseId" value={responseId} />
      {confirmDismiss && <p className="text-sm text-slate-700">Move this response to Dismissed?</p>}
      <div className="flex flex-wrap gap-2">
        {confirmDismiss ? (
          <>
            <button type="button" className={actionStyle("secondary")} onClick={() => setConfirmDismiss(false)}>Keep response</button>
            <button type="submit" name="status" value="DISMISSED" disabled={pending} className={actionStyle("danger")}>Dismiss response</button>
          </>
        ) : (
          <>
            <button type="submit" name="status" value="REVIEWED" disabled={pending} className={actionStyle()}>Mark reviewed</button>
            <button type="button" className={actionStyle("secondary")} onClick={() => setConfirmDismiss(true)}>Dismiss</button>
          </>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    </form>
  );
}

export function MinistryConnectionControls() {
  const [key, setKey] = useState<string>();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <details className="rounded-lg border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold">Google Forms connection</summary>
      <p className="mb-3 mt-2 text-sm text-slate-600">RSU administrators can copy the setup key to the ministry form’s Apps Script project.</p>
      {key ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm">Setup key<input type="password" readOnly value={key} className={formControlStyle} /></label>
          <button type="button" className={actionStyle("secondary")} onClick={async () => {
            try {
              await navigator.clipboard.writeText(key);
              setMessage("Setup key copied.");
            } catch {
              setMessage("Select the setup key and copy it with your keyboard.");
            }
          }}>Copy setup key</button>
          <button type="button" className={actionStyle("secondary")} onClick={() => { setKey(undefined); setMessage(""); }}>Hide</button>
        </div>
      ) : (
        <button type="button" className={actionStyle("secondary")} disabled={pending} onClick={() => startTransition(async () => {
          setMessage("");
          const result = await getMinistrySetupKeyAction();
          if (result) setKey(result);
          else setMessage("An RSU administrator account and an active integration key are required.");
        })}>{pending ? "Checking access…" : "Get setup key"}</button>
      )}
      {message && <p role="status" className="mt-2 text-sm text-slate-700">{message}</p>}
    </details>
  );
}
