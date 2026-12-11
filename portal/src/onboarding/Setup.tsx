import "./setup.css";
import { useState } from "react";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { PriceRow, Question, Step, isAnswered, stepsFor } from "./questions";

type Save = (answers: Record<string, unknown>, finish: boolean) => Promise<void>;

/** One-line wording for a saved answer, used on the review screen and in the admin console. */
export function describeAnswer(question: Question, value: any, currency: string): string {
  if (!isAnswered(value)) return "Not answered";
  if (question.type === "priceList") return value.map((r: PriceRow) => `${r.name} (${currency} ${r.price})`).join(", ");
  return Array.isArray(value) ? value.join(", ") : String(value);
}

function Field({ question, value, onChange, currency }: { question: Question; value: any; onChange: (v: unknown) => void; currency: string }) {
  const picked: string[] = Array.isArray(value) ? value : [];
  if (question.type === "single" || question.type === "multi") {
    const multi = question.type === "multi";
    return (
      <div className="su-options" role="group" aria-label={question.label}>
        {question.options!.map(option => {
          const on = multi ? picked.includes(option) : value === option;
          return (
            <button type="button" key={option} aria-pressed={on} className={on ? "on" : ""}
              onClick={() => onChange(multi ? (on ? picked.filter(p => p !== option) : [...picked, option]) : option)}>
              {on && <Check />}{option}
            </button>
          );
        })}
      </div>
    );
  }
  if (question.type === "priceList") {
    const rows: any[] = value?.length ? value : [{ name: "", price: "" }];
    const set = (i: number, patch: object) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
    return (
      <div className="su-prices">
        {rows.map((row, i) => (
          <div key={i}>
            <input aria-label={`Name ${i + 1}`} placeholder="Name" value={row.name} onChange={e => set(i, { name: e.target.value })} />
            <input aria-label={`Price ${i + 1} in ${currency}`} placeholder={`Price, ${currency}`} type="number" min="1" value={row.price} onChange={e => set(i, { price: e.target.value })} />
            <button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => onChange(rows.filter((_, n) => n !== i))}><X /></button>
          </div>
        ))}
        <button type="button" className="su-add" onClick={() => onChange([...rows, { name: "", price: "" }])}><Plus />Add another</button>
      </div>
    );
  }
  if (question.type === "number")
    return <input aria-label={question.label} type="number" min="0" max="500" value={value ?? ""} onChange={e => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
  return <textarea aria-label={question.label} maxLength={500} value={value ?? ""} onChange={e => onChange(e.target.value)} />;
}

/** The questionnaire for the signed-in business. Each step is saved before moving on. */
export function Setup({ state, save }: { state: any; save: Save }) {
  const { school } = state;
  const steps: Step[] = stepsFor(school.type, school.planId);
  const saved = state.setup?.answers || {};
  const [answers, setAnswers] = useState<Record<string, any>>(saved);
  // a returning visitor starts at the first step that still needs an answer
  const [index, setIndex] = useState(() => {
    if (state.setup?.completedAt) return steps.length;
    const open = steps.findIndex(s => s.questions.some(q => !q.optional && !isAnswered(saved[q.id])));
    return open === -1 ? steps.length : open;
  });
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const nav = useNavigate();
  const review = index === steps.length;
  const step = steps[index];
  const done = Boolean(state.setup?.completedAt);

  const submit = async (finish: boolean, then: () => void) => {
    setBusy(true); setError("");
    try {
      const ids = (review ? steps.flatMap(s => s.questions) : step.questions).map(q => q.id);
      await save(Object.fromEntries(ids.filter(id => id in answers).map(id => [id, answers[id]])), finish);
      then();
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  const next = () => {
    const missing = step.questions.find(q => !q.optional && !isAnswered(answers[q.id]));
    if (missing) return setError(`Please answer: ${missing.label}`);
    submit(false, () => setIndex(index + 1));
  };

  return (
    <div className="su">
      <div className="page-title"><h1>Set up your {school.type.toLowerCase()} workspace</h1><p>A few questions so we can shape it around how you work. Your answers are saved as you go.</p></div>
      <ol className="su-steps">
        {[...steps.map(s => s.title), "Review"].map((title, i) => (
          <li key={title} className={i === index ? "now" : i < index ? "done" : ""}>
            <button type="button" disabled={i > index} onClick={() => { setError(""); setIndex(i); }}>{title}</button>
          </li>
        ))}
      </ol>
      <section className="su-card">
        {review ? (
          <>
            <h2>{done ? "Your answers" : "Check your answers"}</h2>
            <dl>
              {steps.flatMap(s => s.questions).map(q => <div key={q.id}><dt>{q.label}</dt><dd>{describeAnswer(q, answers[q.id], school.currency)}</dd></div>)}
            </dl>
          </>
        ) : (
          <>
            <h2>{step.title}</h2>
            {step.questions.map(q => (
              <div className="su-question" key={q.id}>
                <b>{q.label}{q.optional && <small> optional</small>}</b>
                {q.type === "multi" && <p>Choose all that apply.</p>}
                {q.hint && <p>{q.hint}</p>}
                <Field question={q} value={answers[q.id]} currency={school.currency} onChange={v => setAnswers({ ...answers, [q.id]: v })} />
              </div>
            ))}
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="su-foot">
          {index > 0 && <button type="button" className="su-back" onClick={() => { setError(""); setIndex(index - 1); }}>Back</button>}
          {!review && <button type="button" className="su-next" disabled={busy} onClick={next}>{busy ? "Saving…" : "Continue"}<ArrowRight /></button>}
          {review && !done && <button type="button" className="su-next" disabled={busy} onClick={() => submit(true, () => nav("/app"))}>{busy ? "Sending…" : "Finish setup"}<ArrowRight /></button>}
          {review && done && <p>Sent to Makarios. Go back to change anything.</p>}
        </div>
      </section>
      <Link className="su-later" to="/app">{done ? "Back to overview" : "Finish later"}</Link>
    </div>
  );
}
