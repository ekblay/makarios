import "./site.css";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Mark } from "./Mark";
import { capabilities, faqs, laterTemplates, templates } from "./content";

type Template = (typeof templates)[number];

function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="mk">
      <header className="mk-nav">
        <div className="mk-wrap">
          <Link to="/" aria-label="Makarios home"><Mark /></Link>
          <nav className={open ? "open" : ""}>
            <NavLink to="/templates">Templates</NavLink>
            <NavLink to="/features">Features</NavLink>
            <NavLink to="/pricing">Pricing</NavLink>
            <NavLink to="/about">About</NavLink>
            <Link to="/login">Log in</Link>
            <Link className="mk-btn small" to="/signup">Start free</Link>
          </nav>
          <button className="mk-menu" aria-label="Toggle navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mk-foot">
        <div className="mk-wrap">
          <div><Mark reversed /><p>Everything your business needs to flourish.</p></div>
          <div><b>Templates</b>{templates.map(t => <Link key={t.slug} to={`/templates/${t.slug}`}>{t.name}</Link>)}</div>
          <div><b>Makarios</b><Link to="/features">Features</Link><Link to="/pricing">Pricing</Link><Link to="/about">About</Link></div>
          <div><b>Account</b><Link to="/signup">Start free</Link><Link to="/login">Log in</Link></div>
          <small>© 2026 Makarios. Made in Ghana.</small>
        </div>
      </footer>
    </div>
  );
}

const Heading = ({ eyebrow, title, copy }: { eyebrow: string; title: string; copy?: string }) => (
  <div className="mk-heading"><span className="mk-eyebrow">{eyebrow}</span><h2>{title}</h2>{copy && <p>{copy}</p>}</div>
);

/** Illustrative picture of a booking moving from enquiry to paid; not a screenshot. */
function HeroPreview() {
  return (
    <figure className="mk-preview" aria-label="Illustration of a booking in Makarios">
      <div className="mk-card main">
        <div className="mk-card-top"><span>Booking</span><em>Confirmed</em></div>
        <h3>Wedding, Saturday 14 March</h3>
        <p>Efua M. · East Legon, Accra</p>
        <dl>
          <div><dt>Wedding package</dt><dd>GHS 6,500</dd></div>
          <div><dt>Deposit paid</dt><dd>GHS 1,950</dd></div>
          <div className="total"><dt>Balance due</dt><dd>GHS 4,550</dd></div>
        </dl>
        <div className="mk-bar"><i style={{ width: "30%" }} /></div>
      </div>
      <div className="mk-card float one"><i className="dot gold" /><div><b>New enquiry</b><small>From your website</small></div></div>
      <div className="mk-card float two"><i className="dot green" /><div><b>MoMo received</b><small>GHS 1,950 deposit</small></div></div>
      <figcaption>Illustration</figcaption>
    </figure>
  );
}

function TemplateDetail({ template }: { template: Template }) {
  return (
    <div className="mk-detail">
      <p className="mk-tags">{template.tags.map(tag => <span key={tag}>{tag}</span>)}</p>
      <ol className="mk-journey">{template.journey.map(step => <li key={step}>{step}</li>)}</ol>
      <div className="mk-detail-grid">
        <div>
          <h3>Set up for you</h3>
          <ul className="mk-checks">{template.setUp.map(item => <li key={item}><Check />{item}</li>)}</ul>
        </div>
        <div className="mk-ask">
          <h3>We only ask what we need</h3>
          {template.questions.map((q, i) => <p key={q}><span>{i + 1}</span>{q}</p>)}
          {"soon" in template && template.soon
            ? <p className="mk-soon">Being built. It is not open for sign-up yet.</p>
            : <Link className="mk-btn" to={`/signup?template=${template.slug}`}>Start with this template <ArrowRight /></Link>}
        </div>
      </div>
    </div>
  );
}

function TemplatePicker() {
  const [selected, setSelected] = useState(templates[0]);
  return (
    <>
      <div className="mk-tabs" role="group" aria-label="Choose a template">
        {templates.map(t => (
          <button key={t.slug} aria-pressed={t.slug === selected.slug} onClick={() => setSelected(t)}>{t.name}</button>
        ))}
      </div>
      <TemplateDetail template={selected} />
    </>
  );
}

const FinalCta = () => (
  <section className="mk-cta">
    <div className="mk-wrap">
      <h2>Your business deserves a better start than a spreadsheet.</h2>
      <Link className="mk-btn gold" to="/signup">Start free <ArrowRight /></Link>
    </div>
  </section>
);

export function Home() {
  return (
    <Layout>
      <section className="mk-hero">
        <div className="mk-wrap">
          <div>
            <span className="mk-eyebrow">For business owners in Ghana</span>
            <h1>Everything your business needs to <em>flourish.</em></h1>
            <p>Build your presence online, turn enquiries into customers, take payments and run the work behind it all, from one place.</p>
            <div className="mk-actions">
              <Link className="mk-btn" to="/signup">Start free <ArrowRight /></Link>
              <a className="mk-btn ghost" href="#how">See how it works</a>
            </div>
            <ul className="mk-trust"><li><Check />Value for money</li><li><Check />Mobile Money</li><li><Check />No card to start</li></ul>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section className="mk-values">
        <div className="mk-wrap">
          {[["Be found", "A professional web presence built around your kind of business."],
            ["Win more customers", "Capture enquiries, send quotes and follow up without losing track."],
            ["Run with clarity", "Bookings, orders, payments and your team in one connected system."]].map(([title, copy], i) => (
            <article key={title}><span>0{i + 1}</span><h3>{title}</h3><p>{copy}</p></article>
          ))}
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap">
          <Heading eyebrow="Templates" title="Start from your kind of business" copy="Each template arrives with the right steps, records and screens already in place." />
          <TemplatePicker />
        </div>
      </section>

      <section className="mk-section tinted" id="how">
        <div className="mk-wrap">
          <Heading eyebrow="How it works" title="Three steps to a working business system" />
          <div className="mk-steps">
            {[["Choose a template", "Pick the one closest to the work you do."],
              ["Answer a few questions", "Your name, your prices, your team and how you like to work."],
              ["Open your workspace", "It is set up and waiting. Change anything as you grow."]].map(([title, copy], i) => (
              <article key={title}><span>{i + 1}</span><h3>{title}</h3><p>{copy}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="mk-ghana">
        <div className="mk-wrap">
          <div>
            <span className="mk-eyebrow">Ghana first</span>
            <h2>Made for how business is done here.</h2>
            <p>Cedis on every quote, Mobile Money at the point of payment, and tax lines shown separately for businesses that are VAT registered.</p>
          </div>
          <ul>
            {["Prices and records in GHS", "Mobile Money and card payments", "VAT and levies as separate lines", "Works well on a phone"].map(item => <li key={item}><Check />{item}</li>)}
          </ul>
        </div>
      </section>

      <section className="mk-section">
        <div className="mk-wrap narrow">
          <Heading eyebrow="Questions" title="Before you start" />
          {faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>
      <FinalCta />
    </Layout>
  );
}

const PageHero = ({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) => (
  <section className="mk-page-hero"><div className="mk-wrap"><span className="mk-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{copy}</p></div></section>
);

export function Templates() {
  const [tag, setTag] = useState("");
  const tags = [...new Set(templates.flatMap(t => t.tags))].sort();
  const shown = templates.filter(t => !tag || t.tags.includes(tag));
  return (
    <Layout>
      <PageHero eyebrow="Templates" title="A head start for the work you do." copy="Four templates to begin with. Look for the tags that match your work." />
      <section className="mk-section">
        <div className="mk-wrap">
          <div className="mk-tagbar" role="group" aria-label="Filter templates by tag">
            <button aria-pressed={!tag} onClick={() => setTag("")}>All</button>
            {tags.map(t => <button key={t} aria-pressed={t === tag} onClick={() => setTag(t === tag ? "" : t)}>{t}</button>)}
          </div>
          <div className="mk-template-cards">
            {shown.map(t => (
              <Link key={t.slug} to={`/templates/${t.slug}`} className={`mk-template ${t.slug}`}>
                <span>{t.name}{"soon" in t && t.soon ? " · being built" : ""}</span><h2>{t.headline}</h2><p>{t.summary}</p>
                <small className="mk-tags">{t.tags.map(x => <em key={x}>{x}</em>)}</small>
                <b>See the template <ArrowRight /></b>
              </Link>
            ))}
          </div>
          <div className="mk-later"><h3>Planned for later</h3><div>{laterTemplates.map(name => <span key={name}>{name}</span>)}</div></div>
        </div>
      </section>
      <FinalCta />
    </Layout>
  );
}

export function TemplatePage({ slug }: { slug: string }) {
  const template = templates.find(t => t.slug === slug)!;
  return (
    <Layout>
      <PageHero eyebrow={`${template.name} template`} title={template.headline} copy={template.summary} />
      <section className="mk-section"><div className="mk-wrap"><TemplateDetail template={template} /></div></section>
      <FinalCta />
    </Layout>
  );
}

export function Features() {
  return (
    <Layout>
      <PageHero eyebrow="Features" title="The work, connected." copy="What your template switches on depends on your business. This is what Makarios draws from." />
      <section className="mk-section">
        <div className="mk-wrap mk-feature-grid">
          {capabilities.map(({ icon: Icon, title, copy }) => <article key={title}><Icon /><h3>{title}</h3><p>{copy}</p></article>)}
        </div>
      </section>
      <FinalCta />
    </Layout>
  );
}

export function Pricing({ catalog }: { catalog: any }) {
  const currency = catalog.countries[0].currency;
  const plans = [...catalog.plans].filter((p: any) => p.active).sort((a: any, b: any) => a.price - b.price);
  const extra = catalog.addOns.find((a: any) => a.id === "storage");
  return (
    <Layout>
      <PageHero eyebrow="Pricing" title="Pay for what your business needs." copy={`Every plan starts with ${plans[0].trialDays} days free. No card needed.`} />
      <section className="mk-section">
        <div className="mk-wrap">
          <div className="mk-plans">
            {plans.map((plan: any) => (
              <article key={plan.id} className={`mk-plan${plan.id === "business" ? " featured" : ""}`}>
                <span className="mk-eyebrow">{plan.name}</span>
                <p className="mk-price">{currency} {plan.price}<small> a month</small></p>
                <p>{plan.summary}</p>
                <ul className="mk-checks">
                  {[...plan.includes, `${plan.storageGb} GB of storage`].map(item => <li key={item}><Check />{item}</li>)}
                </ul>
                <Link className={`mk-btn${plan.id === "business" ? "" : " ghost"}`} to={`/signup?plan=${plan.id}`}>Choose {plan.name} <ArrowRight /></Link>
              </article>
            ))}
          </div>
          <div className="mk-storage">
            <div><h3>Need more storage?</h3><p>Photos and records take space. Add more on any plan, only when you need it.</p></div>
            <p className="mk-price">{currency} {extra.price}<small> a month for each extra {extra.gb} GB</small></p>
          </div>
        </div>
      </section>
    </Layout>
  );
}

export function About() {
  return (
    <Layout>
      <PageHero eyebrow="About" title="Makarios means blessed, or flourishing." copy="It comes from the Greek μακάριος. We chose it for what we want for the businesses that use it." />
      <section className="mk-section">
        <div className="mk-wrap narrow mk-prose">
          <p>A good business should not be held back because its owner does not know how to build a website, set up a system for enquiries, follow up automatically or keep proper records.</p>
          <p>Makarios makes those things ready to use. We make the sensible decisions for each kind of business, so you can spend your time on the work your customers pay you for.</p>
          <p>We are starting in Ghana, with creatives, food and drink businesses, speakers and musicians.</p>
        </div>
      </section>
      <FinalCta />
    </Layout>
  );
}
