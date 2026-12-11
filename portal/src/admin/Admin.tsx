import "./admin.css";
import { useEffect, useState } from "react";
import { Activity, CreditCard, Inbox, LayoutDashboard, LogOut, Settings, Tags, Users } from "lucide-react";
import { Link, NavLink, Navigate, Route, Routes, useParams } from "react-router-dom";
import { monthlyTotal } from "../portal/AddOns";
import { Mark } from "../site/Mark";
import { describeAnswer } from "../onboarding/Setup";
import { isAnswered, stepsFor } from "../onboarding/questions";

/** Sends one change to the server and refreshes the screen; rejects with the server's message. */
type Send = (url: string, body: unknown) => Promise<void>;
type Props = { state: any; send: Send; logout: () => void };

const money = (amount: number, currency = "GHS") => `${currency} ${amount.toLocaleString()}`;
const when = (time: string) => (Number.isNaN(Date.parse(time)) ? time : new Date(time).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }));

const total = (customer: any, catalog: any) => monthlyTotal({ school: customer, addOns: customer.addOns, catalog });
const storageGb = (customer: any, catalog: any) => {
  const plan = catalog.plans.find((p: any) => p.id === customer.planId);
  const extra = catalog.addOns.find((a: any) => a.id === "storage");
  return (plan?.storageGb || 0) + (customer.addOns.storage || 0) * extra.gb;
};
const openRequests = (customers: any[], catalog: any) =>
  customers.flatMap(customer => catalog.addOns
    .filter((a: any) => (a.billing === "once" || a.needsSetup) && customer.addOns[a.id] && !customer.addOnsDone[a.id])
    .map((addOn: any) => ({ customer, addOn })));

const Badge = ({ value }: { value: string }) => {
  const tone = ["ACTIVE", "READY", "CONFIRMED", "Closed"].includes(value) ? "good" : ["SUSPENDED", "FAILED"].includes(value) ? "bad" : "wait";
  const label = value.replace(/_/g, " ").toLowerCase();
  return <span className={`ad-badge ${tone}`}>{label.charAt(0).toUpperCase() + label.slice(1)}</span>;
};

/** Runs a change with a busy state and shows what went wrong. */
function useAction() {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const run = async (change: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await change(); return true; }
    catch (e: any) { setError(e.message); return false; }
    finally { setBusy(false); }
  };
  return { busy, error, run };
}

/** A button that asks once more, in place, before doing something with consequences. */
function Confirm({ label, question, onConfirm, disabled, danger }: { label: string; question: string; onConfirm: () => void; disabled?: boolean; danger?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button className={`ad-btn ${danger ? "danger" : ""}`} disabled={disabled} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <span className="ad-confirm" role="group" aria-label={question}>
      <span>{question}</span>
      <button className="ad-btn solid" disabled={disabled} onClick={() => { setAsking(false); onConfirm(); }}>Yes</button>
      <button className="ad-btn" onClick={() => setAsking(false)}>No</button>
    </span>
  );
}

const Head = ({ title, copy }: { title: string; copy: string }) => <div className="ad-head"><h1>{title}</h1><p>{copy}</p></div>;
const Empty = ({ children }: { children: React.ReactNode }) => <p className="ad-empty">{children}</p>;

function Overview({ state }: { state: any }) {
  const { schools, config, support } = state.admin;
  const paying = schools.filter((c: any) => c.subscriptionStatus === "ACTIVE" && c.accountStatus === "ACTIVE");
  const trials = schools.filter((c: any) => c.subscriptionStatus === "TRIAL");
  const sum = (list: any[]) => list.reduce((n, c) => n + total(c, config), 0);
  const requests = openRequests(schools, config);
  const attention = [
    ...schools.filter((c: any) => c.accountStatus === "SUSPENDED").map((c: any) => ({ c, text: "Account is suspended" })),
    ...schools.filter((c: any) => c.provisioning.status !== "READY").map((c: any) => ({ c, text: c.setup?.completedAt ? "Ready for site setup" : "Setup questions not finished" })),
    ...requests.map(({ customer, addOn }) => ({ c: customer, text: `Asked for ${addOn.name.toLowerCase()}` })),
    ...support.filter((t: any) => t.status !== "Closed").map((t: any) => ({ c: schools.find((c: any) => c.id === t.orgId), text: `Support: ${t.subject}` })),
  ];
  return (
    <>
      <Head title="Overview" copy="Where the business stands today." />
      <div className="ad-stats">
        <div><small>Customers</small><b>{schools.length}</b><span>{trials.length} on trial</span></div>
        <div><small>Paid each month</small><b>{money(sum(paying))}</b><span>{paying.length} paying</span></div>
        <div><small>If trials convert</small><b>{money(sum(trials))}</b><span>more each month</span></div>
        <div><small>Storage sold</small><b>{schools.reduce((n: number, c: any) => n + storageGb(c, config), 0)} GB</b><span>use is not measured yet</span></div>
      </div>
      <section className="ad-card">
        <h2>Needs attention</h2>
        {attention.length === 0 && <Empty>Nothing is waiting on you.</Empty>}
        {attention.map(({ c, text }, i) => (
          <Link className="ad-row" key={i} to={`/admin/customers/${c.id}`}><b>{c.name}</b><span>{text}</span></Link>
        ))}
      </section>
    </>
  );
}

function Customers({ state }: { state: any }) {
  const { schools, config } = state.admin;
  const [query, setQuery] = useState(""), [status, setStatus] = useState("");
  const shown = schools.filter((c: any) =>
    `${c.name} ${c.owner} ${c.city}`.toLowerCase().includes(query.toLowerCase()) &&
    (!status || (status === "SUSPENDED" ? c.accountStatus === "SUSPENDED" : c.subscriptionStatus === status)));
  return (
    <>
      <Head title="Customers" copy="Every business, its template, plan and status." />
      <div className="ad-filters">
        <input aria-label="Search customers" placeholder="Search by business, owner or town" value={query} onChange={e => setQuery(e.target.value)} />
        <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All statuses</option><option value="TRIAL">On trial</option><option value="ACTIVE">Paying</option><option value="SUSPENDED">Suspended</option>
        </select>
      </div>
      <section className="ad-card flush">
        <table>
          <thead><tr><th>Business</th><th>Template</th><th>Plan</th><th>Each month</th><th>Storage</th><th>Status</th></tr></thead>
          <tbody>
            {shown.map((c: any) => (
              <tr key={c.id}>
                <td data-label="Business"><Link to={`/admin/customers/${c.id}`}>{c.name}</Link><small>{c.owner} · {c.city}</small></td>
                <td data-label="Template">{c.type}</td>
                <td data-label="Plan">{c.plan}</td>
                <td data-label="Each month">{money(total(c, config), c.currency)}</td>
                <td data-label="Storage">{storageGb(c, config)} GB</td>
                <td data-label="Status"><Badge value={c.accountStatus === "SUSPENDED" ? "SUSPENDED" : c.subscriptionStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <Empty>No customer matches.</Empty>}
      </section>
    </>
  );
}

function Customer({ state, send }: { state: any; send: Send }) {
  const { id } = useParams();
  const { schools, config } = state.admin;
  const customer = schools.find((c: any) => c.id === id);
  const [planId, setPlanId] = useState(customer?.planId), [note, setNote] = useState("");
  const { busy, error, run } = useAction();
  const creating = !!customer?.provisioning.building;
  // the site is created in the background, so ask for news until it finishes
  useEffect(() => {
    if (!creating) return;
    const timer = setInterval(() => { send("/api/state", undefined).catch(() => {}); }, 5000);
    return () => clearInterval(timer);
  }, [creating]);
  if (!customer) return <Navigate to="/admin/customers" replace />;
  const url = customer.provisioning.url;
  const noSite = !["Creative services", "Food and drink", "Personal brand", "Musicians and freelancers", "Hotels and stays"].includes(customer.type) ? `There is no site setup for the ${customer.type} template yet.`
    : !customer.setup?.completedAt ? "The site can be created once they finish the setup questions."
    : !state.admin.canBuildSites ? "Sites can only be created from the development portal." : "";
  const createSite = () => run(() => send("/api/admin/site", { orgId: id }));
  const act = (action: string, value?: unknown) => run(() => send("/api/admin/action", { action, id, value }));
  const suspended = customer.accountStatus === "SUSPENDED";
  const siteSuspended = customer.workspaceStatus === "SUSPENDED";
  const nextPlan = config.plans.find((p: any) => p.id === planId);
  const extras = config.addOns.filter((a: any) => customer.addOns[a.id]);
  return (
    <>
      <Link className="ad-back" to="/admin/customers">← All customers</Link>
      <div className="ad-head"><h1>{customer.name}</h1><p>{customer.owner} · {customer.city} · {customer.type} · {customer.users} user{customer.users === 1 ? "" : "s"}</p></div>
      {error && <p className="ad-error" role="alert">{error}</p>}
      <div className="ad-columns">
        <section className="ad-card">
          <h2>Subscription</h2>
          <dl>
            <div><dt>Status</dt><dd><Badge value={customer.subscriptionStatus} /></dd></div>
            <div><dt>Plan</dt><dd>{customer.plan}, {money(customer.monthlyPrice, customer.currency)}</dd></div>
            <div><dt>Each month with add-ons</dt><dd>{money(total(customer, config), customer.currency)}</dd></div>
            <div><dt>Trial ends</dt><dd>{customer.trialEnds}</dd></div>
          </dl>
          <div className="ad-actions">
            <select aria-label="New plan" value={planId} onChange={e => setPlanId(e.target.value)}>
              {config.plans.filter((p: any) => p.active).map((p: any) => <option key={p.id} value={p.id}>{p.name}, {money(p.price)}</option>)}
            </select>
            <Confirm label="Change plan" question={`Move to ${nextPlan?.name}?`} disabled={busy || planId === customer.planId} onConfirm={() => act("change_plan", planId)} />
          </div>
          <div className="ad-actions">
            {customer.subscriptionStatus === "TRIAL" && <>
              <button className="ad-btn" disabled={busy} onClick={() => act("extend_trial", 7)}>Extend trial 7 days</button>
              <Confirm label="Mark as paying" question="Start billing this business?" disabled={busy} onConfirm={() => act("activate_subscription")} />
            </>}
          </div>
        </section>

        <section className="ad-card">
          <h2>Site and access</h2>
          <dl>
            <div><dt>Account</dt><dd><Badge value={customer.accountStatus} /></dd></div>
            <div><dt>Site setup</dt><dd><Badge value={customer.provisioning.status} /></dd></div>
            <div><dt>Site</dt><dd><Badge value={customer.workspaceStatus} /></dd></div>
            {url && <div><dt>Address</dt><dd><a href={url} target="_blank" rel="noreferrer">{url.replace("http://", "")}</a></dd></div>}
            <div><dt>Domain</dt><dd>{customer.domain}</dd></div>
            <div><dt>Storage bought</dt><dd>{storageGb(customer, config)} GB</dd></div>
            <div><dt>Last backup</dt><dd>Not connected yet</dd></div>
          </dl>
          {!creating && url && customer.siteInvite && (
            <p className="ad-hint">Send {customer.owner} this link to choose a password and sign in to their site as {customer.ownerEmail}: <a href={customer.siteInvite} target="_blank" rel="noreferrer">{customer.siteInvite}</a></p>
          )}
          {!creating && url && !customer.siteInvite && <p className="ad-hint">{customer.owner} has signed in to the site, so there is no invite link.</p>}
          {creating && <p className="ad-hint" role="status">Creating the site. This takes a few minutes, and you can leave this page.</p>}
          {!creating && customer.siteError && <p className="ad-error" role="alert">{customer.siteError}</p>}
          {!creating && noSite && <p className="ad-hint">{noSite}</p>}
          <div className="ad-actions">
            {!creating && !noSite && (url
              ? <Confirm label="Apply answers again" question="Overwrite their site settings with their answers?" disabled={busy} onConfirm={createSite} />
              : <button className="ad-btn solid" disabled={busy} onClick={createSite}>Create site</button>)}
            <Confirm label={siteSuspended ? "Resume site" : "Suspend site"} question={`${siteSuspended ? "Resume" : "Suspend"} the site?`} danger={!siteSuspended} disabled={busy} onConfirm={() => act("toggle_workspace")} />
            <Confirm label={suspended ? "Reactivate account" : "Suspend account"} question={suspended ? "Let them sign in again?" : "Block all sign-ins?"} danger={!suspended} disabled={busy} onConfirm={() => act("toggle_school")} />
          </div>
        </section>

        <section className="ad-card">
          <h2>Add-ons</h2>
          {extras.length === 0 && <Empty>None.</Empty>}
          {extras.map((a: any) => (
            <div className="ad-row" key={a.id}>
              <b>{a.name}{a.gb ? `, ${customer.addOns[a.id] * a.gb} GB` : ""}</b>
              {a.billing === "once" || (a.needsSetup && !customer.addOnsDone[a.id])
                ? <button className="ad-btn" disabled={busy} onClick={() => act("complete_request", a.id)}>{a.needsSetup ? "Mark connected" : "Mark done"}</button>
                : <span>{money(a.price * customer.addOns[a.id])} a month</span>}
            </div>
          ))}
        </section>

        <section className="ad-card">
          <h2>Internal notes</h2>
          <form className="ad-note" onSubmit={async e => { e.preventDefault(); if (await act("add_note", note)) setNote(""); }}>
            <textarea aria-label="New note" placeholder="Only Makarios staff see this" value={note} onChange={e => setNote(e.target.value)} />
            <button className="ad-btn solid" disabled={busy || note.trim().length < 2}>Add note</button>
          </form>
          {customer.notes.map((n: any) => <div className="ad-entry" key={n.id}><p>{n.text}</p><small>{n.author} · {when(n.time)}</small></div>)}
        </section>
      </div>
      <section className="ad-card">
        <h2>Setup answers</h2>
        <p className="ad-hint">{customer.setup?.completedAt ? `Completed ${when(customer.setup.completedAt)}` : "Not finished yet."}</p>
        <dl>
          {stepsFor(customer.type, customer.planId).flatMap(s => s.questions).filter(q => isAnswered(customer.setup?.answers[q.id])).map(q => (
            <div key={q.id}><dt>{q.label}</dt><dd>{describeAnswer(q, customer.setup.answers[q.id], customer.currency)}</dd></div>
          ))}
        </dl>
      </section>
      <section className="ad-card">
        <h2>History</h2>
        {customer.audit.map((a: any) => <div className="ad-row" key={a.id}><b>{a.action}</b><span>{a.actor} · {when(a.time)}</span></div>)}
      </section>
    </>
  );
}

function Requests({ state, send }: { state: any; send: Send }) {
  const { schools, config, support } = state.admin;
  const { busy, error, run } = useAction();
  const requests = openRequests(schools, config);
  const tickets = support.filter((t: any) => t.status !== "Closed");
  const act = (action: string, id: unknown, value?: unknown) => run(() => send("/api/admin/action", { action, id, value }));
  return (
    <>
      <Head title="Requests" copy="Setup help, training and support that customers are waiting for." />
      {error && <p className="ad-error" role="alert">{error}</p>}
      <section className="ad-card">
        <h2>Setup and training</h2>
        {requests.length === 0 && <Empty>No open requests.</Empty>}
        {requests.map(({ customer, addOn }) => (
          <div className="ad-row" key={customer.id + addOn.id}>
            <div><b>{addOn.name}</b><small><Link to={`/admin/customers/${customer.id}`}>{customer.name}</Link> · {money(addOn.price)}</small></div>
            <button className="ad-btn" disabled={busy} onClick={() => act("complete_request", customer.id, addOn.id)}>Mark done</button>
          </div>
        ))}
      </section>
      <section className="ad-card">
        <h2>Support</h2>
        {tickets.length === 0 && <Empty>No open support requests.</Empty>}
        {tickets.map((t: any) => (
          <div className="ad-row" key={t.id}>
            <div><b>{t.subject}</b><small><Link to={`/admin/customers/${t.orgId}`}>{t.school}</Link></small></div>
            <button className="ad-btn" disabled={busy} onClick={() => act("close_support", t.id)}>Close</button>
          </div>
        ))}
      </section>
    </>
  );
}

function Payments({ state, send }: { state: any; send: Send }) {
  const { paymentEvents } = state.admin;
  const { busy, error, run } = useAction();
  return (
    <>
      <Head title="Payments" copy="What customers pay Makarios. Sample records until Paystack is connected." />
      {error && <p className="ad-error" role="alert">{error}</p>}
      <section className="ad-card">
        {paymentEvents.map((e: any) => (
          <div className="ad-row" key={e.id}>
            <div><b>{e.school}</b><small>{money(e.amount)} · {e.time}</small></div>
            <div className="ad-actions end">
              <Badge value={e.status} />
              {e.status !== "CONFIRMED" && <Confirm label="Mark received" question="Money received?" disabled={busy} onConfirm={() => run(() => send("/api/admin/action", { action: "confirm_payment", id: e.id }))} />}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

/** One editable price, with storage for plans. Saving is confirmed because customers see it. */
function PriceRow({ item, send, body, note }: { item: any; send: Send; body: Record<string, string>; note: string }) {
  const [price, setPrice] = useState(String(item.price)), [gb, setGb] = useState(String(item.storageGb ?? ""));
  const { busy, error, run } = useAction();
  const hasStorage = "planId" in body;
  const changed = Number(price) !== item.price || (hasStorage && Number(gb) !== item.storageGb);
  return (
    <div className="ad-price">
      <div><b>{item.name}</b><small>{note}</small>{error && <small className="ad-error" role="alert">{error}</small>}</div>
      <label>Price, GHS<input type="number" min="1" value={price} onChange={e => setPrice(e.target.value)} /></label>
      {hasStorage ? <label>Storage, GB<input type="number" min="1" value={gb} onChange={e => setGb(e.target.value)} /></label> : <span />}
      <Confirm label="Save" question="Publish this price?" disabled={busy || !changed} onConfirm={() => run(() => send("/api/admin/config", { ...body, price: Number(price), ...(hasStorage ? { storageGb: Number(gb) } : {}) }))} />
    </div>
  );
}

function Plans({ state, send }: { state: any; send: Send }) {
  const { config, schools } = state.admin;
  return (
    <>
      <Head title="Plans and add-ons" copy="What Makarios sells and what it costs." />
      <section className="ad-card">
        <h2>Plans</h2>
        <p className="ad-hint">A new price applies to new sign-ups and plan changes. Current customers keep theirs.</p>
        {config.plans.map((p: any) => <PriceRow key={p.id} item={p} send={send} body={{ planId: p.id }} note={`${schools.filter((c: any) => c.planId === p.id).length} customers`} />)}
      </section>
      <section className="ad-card">
        <h2>Add-ons</h2>
        <p className="ad-hint">A new add-on price applies to everyone straight away, including customers who already have it.</p>
        {config.addOns.map((a: any) => <PriceRow key={a.id} item={a} send={send} body={{ addOnId: a.id }} note={a.billing === "month" ? "Charged monthly" : "Charged once"} />)}
      </section>
    </>
  );
}

function ActivityLog({ state }: { state: any }) {
  return (
    <>
      <Head title="Activity" copy="Every admin action, newest first." />
      <section className="ad-card">
        {state.admin.globalAudit.map((a: any) => (
          <div className="ad-row" key={a.id}><div><b>{a.action}</b><small>{a.school || "Makarios"}</small></div><span>{a.actor} · {when(a.time)}</span></div>
        ))}
      </section>
    </>
  );
}

function SettingsPage({ state, send }: { state: any; send: Send }) {
  const { countries, blueprints } = state.admin.config;
  const { busy, error, run } = useAction();
  const act = (action: string, id: string) => run(() => send("/api/admin/action", { action, id }));
  return (
    <>
      <Head title="Settings" copy="Where Makarios sells, and the published templates." />
      {error && <p className="ad-error" role="alert">{error}</p>}
      <section className="ad-card">
        <h2>Countries</h2>
        {countries.map((c: any) => (
          <div className="ad-row" key={c.code}><div><b>{c.name}</b><small>{c.currency}</small></div>
            <Confirm label={c.active ? "Turn off" : "Turn on"} question={`${c.active ? "Stop" : "Start"} selling in ${c.name}?`} disabled={busy} onConfirm={() => act("toggle_country", c.code)} />
          </div>
        ))}
      </section>
      <section className="ad-card">
        <h2>Templates</h2>
        {blueprints.map((b: any) => (
          <div className="ad-row" key={b.id}><div><b>{b.name}</b><small>Version {b.version}</small></div><Badge value={b.status} /></div>
        ))}
      </section>
    </>
  );
}

const nav = [
  [LayoutDashboard, "Overview", "/admin"], [Users, "Customers", "/admin/customers"], [Inbox, "Requests", "/admin/requests"],
  [CreditCard, "Payments", "/admin/payments"], [Tags, "Plans", "/admin/plans"], [Activity, "Activity", "/admin/activity"], [Settings, "Settings", "/admin/settings"],
] as const;

/** The staff console. Mounted at /admin/*, behind the administrator guard. */
export function Admin({ state, send, logout }: Props) {
  const waiting = openRequests(state.admin.schools, state.admin.config).length + state.admin.support.filter((t: any) => t.status !== "Closed").length;
  return (
    <div className="ad">
      <aside>
        <Link to="/"><Mark reversed /></Link>
        <nav>
          {nav.map(([Icon, label, url]) => (
            <NavLink key={url} to={url} end={url === "/admin"}><Icon />{label}{label === "Requests" && waiting > 0 && <i>{waiting}</i>}</NavLink>
          ))}
        </nav>
        <button onClick={logout}><LogOut />{state.session.name}</button>
      </aside>
      <main>
        <Routes>
          <Route index element={<Overview state={state} />} />
          <Route path="customers" element={<Customers state={state} />} />
          <Route path="customers/:id" element={<Customer state={state} send={send} />} />
          <Route path="requests" element={<Requests state={state} send={send} />} />
          <Route path="payments" element={<Payments state={state} send={send} />} />
          <Route path="plans" element={<Plans state={state} send={send} />} />
          <Route path="activity" element={<ActivityLog state={state} />} />
          <Route path="settings" element={<SettingsPage state={state} send={send} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}
