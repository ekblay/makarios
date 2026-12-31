import "./addons.css";
import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";

type Props = { state: any; save: (id: string, quantity: number) => Promise<void> };

/** What the signed-in business can buy on top of its plan, and what it will pay each month. */
export function AddOns({ state, save }: Props) {
  const [busy, setBusy] = useState(""), [error, setError] = useState("");
  const { school, catalog } = state;
  const currency = school.currency;
  const chosen = state.addOns || {};
  const plan = catalog.plans.find((p: any) => p.id === school.planId);
  const available = catalog.addOns.filter((a: any) => a.plans.includes(school.planId));
  const storage = catalog.addOns.find((a: any) => a.id === "storage");
  const extraGb = (chosen.storage || 0) * storage.gb;
  const monthly = monthlyTotal(state);

  const change = async (id: string, quantity: number) => {
    setBusy(id); setError("");
    try { await save(id, quantity); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(""); }
  };

  return (
    <div>
      <div className="page-title"><h1>Add-ons</h1><p>Add only what you need. You can remove monthly add-ons at any time.</p></div>
      <div className="addon-summary">
        <div><small>Your plan</small><b>{school.plan}</b></div>
        <div><small>Storage</small><b>{(plan?.storageGb || 0) + extraGb} GB</b></div>
        <div><small>Each month</small><b>{currency} {monthly}</b></div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="addon-grid">
        {available.map((a: any) => {
          const quantity = chosen[a.id] || 0, waiting = busy === a.id;
          return (
            <article key={a.id} className={quantity ? "on" : ""}>
              <h2>{a.name}</h2>
              <p>{a.description}</p>
              <strong>{a.includedIn?.includes(school.planId) ? "Included" : <>{currency} {a.price}<small> {a.billing === "month" ? "a month" : "once"}</small></>}</strong>
              {a.max > 1 ? (
                <div className="stepper">
                  <button aria-label={`Remove ${a.name}`} disabled={waiting || quantity === 0} onClick={() => change(a.id, quantity - 1)}><Minus /></button>
                  <span>{quantity * a.gb} GB added</span>
                  <button aria-label={`Add ${a.name}`} disabled={waiting || quantity >= a.max} onClick={() => change(a.id, quantity + 1)}><Plus /></button>
                </div>
              ) : (
                <button className={`addon-toggle${quantity ? " added" : ""}`} disabled={waiting} onClick={() => change(a.id, quantity ? 0 : 1)}>
                  {waiting ? "Saving…" : quantity
                    ? <><Check /> {a.billing === "month" ? "Added. Remove" : "Requested. Cancel"}</>
                    : a.billing === "month" ? "Add" : "Request"}
                </button>
              )}
            </article>
          );
        })}
      </div>
      <p className="addon-note">Development mode: nothing is charged and nothing is provisioned yet.</p>
    </div>
  );
}

/** Plan price plus every monthly add-on, in the business's currency. */
export function monthlyTotal(state: any): number {
  return state.catalog.addOns
    .filter((a: any) => a.billing === "month" && !a.includedIn?.includes(state.school.planId))
    .reduce((total: number, a: any) => total + a.price * (state.addOns?.[a.id] || 0), state.school.monthlyPrice);
}
