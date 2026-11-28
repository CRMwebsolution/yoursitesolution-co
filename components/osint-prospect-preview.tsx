"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  MessageSquareText,
  Wrench,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { getTradeConcept, type DecodedPreviewPayload } from "@/lib/osint-preview";

type Props = { payload: DecodedPreviewPayload };

const estimateTimelines = ["As soon as possible", "In the next month", "In the next few months", "I’m planning ahead"];
const serviceIcons = [ClipboardList, Wrench, CalendarDays];

function ConceptNav({ name, automation }: { name: string; automation: boolean }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "Y";

  return (
    <>
      <div className="concept-notice">
        <div className="concept-width">
          <span>Illustrative concept for <strong>{name}</strong></span>
          <Link href="/work">Built by Your Site Solution <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </div>
      </div>
      <nav className="concept-nav concept-width" aria-label="Concept navigation">
        <a href="#concept-top" className="concept-identity">
          <span className="concept-monogram" aria-hidden="true">{initials}</span>
          <span>{name}</span>
        </a>
        <div className="concept-nav-links">
          <a href={automation ? "#workflow" : "#services"}>{automation ? "Workflow" : "Services"}</a>
          <a className="concept-nav-action" href={automation ? "#workflow-demo" : "#estimate"}>
            {automation ? "Try the demo" : "Request an estimate"}
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </nav>
    </>
  );
}

function BuildFooter({ automation, showTrailer }: { automation: boolean; showTrailer: boolean }) {
  return (
    <footer className="concept-footer">
      <div className="concept-width">
        {showTrailer && (
          <aside className="concept-rental">
            <p><strong>Need a backup trailer?</strong> 3 M Trailer Rental in Newport rents dump and utility trailers by the day or week.</p>
            <a href="https://3mtr.com" target="_blank" rel="noopener noreferrer">Check availability <ArrowUpRight size={15} aria-hidden="true" /></a>
          </aside>
        )}
        <div className="concept-footer-row">
          <div>
            <p className="concept-kicker">Your Site Solution · Newport, NC</p>
            <h2>{automation ? "Want to try this with your own process?" : "Want a site like this for your business?"}</h2>
            <p>{automation ? "Tell Cody which handoff takes the most time and what you use today." : "Tell Cody which services you want to feature and how customers should get in touch."}</p>
          </div>
          <div className="concept-actions">
            <Link className="concept-button" href={automation ? "/contact" : "/free-demo"}>
              {automation ? "Talk through your workflow" : "Request a mockup"} <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link className="concept-link" href="/pricing">See pricing <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function EstimateConcept({ payload }: Props) {
  const concept = getTradeConcept(payload.tr, payload.n);
  const [service, setService] = useState(concept.services[0].title);
  const [location, setLocation] = useState(payload.c);
  const [timing, setTiming] = useState(estimateTimelines[1]);
  const [submitted, setSubmitted] = useState(false);

  function submitEstimate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="concept-site" data-theme={concept.theme} id="concept-top">
      <ConceptNav name={payload.n} automation={false} />
      <section className="concept-width concept-hero">
        <div className="concept-hero-copy">
          <p className="concept-kicker"><MapPin size={15} aria-hidden="true" /> {concept.sector} · {payload.c}, NC</p>
          <h1>{concept.headline} <em>{concept.accent}</em></h1>
          <p className="concept-lede">{concept.description}</p>
          <div className="concept-actions">
            <a className="concept-button" href="#estimate">Try an estimate request <ArrowRight size={18} aria-hidden="true" /></a>
            <a className="concept-link" href="#services">Browse example services</a>
          </div>
        </div>
        {concept.image ? (
          <figure className="concept-figure">
            <div className="concept-photo">
              <Image
                src={"/prospect/" + concept.image.name + ".png"}
                alt={concept.image.alt}
                fill
                sizes="(max-width: 780px) 95vw, (max-width: 1232px) 53vw, 610px"
                fetchPriority="high"
              />
            </div>
            <figcaption><strong>{concept.image.caption}</strong><span>Illustrative image</span></figcaption>
          </figure>
        ) : (
          <div className="concept-service-visual" aria-label="Example service request">
            <span className="concept-window-icon"><Wrench size={23} aria-hidden="true" /></span>
            <p className="concept-kicker">Example service request</p>
            <h2>{concept.sector} in {payload.c}</h2>
            <dl>
              <div><dt>Type</dt><dd>Service call</dd></div>
              <div><dt>Location</dt><dd>{payload.c}, NC</dd></div>
              <div><dt>Timing</dt><dd>As soon as possible</dd></div>
            </dl>
          </div>
        )}
      </section>

      <section className="concept-width concept-services" id="services">
        <div className="concept-section-heading">
          <div>
            <p className="concept-kicker">Example services</p>
            <h2>What can we help with?</h2>
          </div>
          <p>See how customers could choose the right kind of work and get straight to the request.</p>
        </div>
        <div className="concept-service-grid">
          {concept.services.map(({ title, detail }, index) => {
            const Icon = serviceIcons[index];
            return (
              <article key={title} className="concept-service-card">
                <Icon size={23} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{detail}</p>
                <a href="#estimate" aria-label={"Try an estimate for " + title} onClick={() => {
                  setService(title);
                  setSubmitted(false);
                }}>Try this request <ArrowUpRight size={15} aria-hidden="true" /></a>
              </article>
            );
          })}
        </div>
      </section>

      <div className="concept-estimate-band" id="estimate">
        <section className="concept-width concept-interactive">
          <div>
            <p className="concept-kicker">Interactive demo</p>
            <h2>See what happens after a customer clicks “Request an estimate.”</h2>
            <p className="concept-lede">Try a sample request to see the details the crew would receive and the confirmation the customer would see.</p>
            <p className="concept-demo-note">Demo only. Nothing is sent.</p>
          </div>
          <div className="concept-form-card">
            {submitted ? (
              <div className="concept-result" role="status">
                <div className="concept-result-title"><CheckCircle2 size={23} aria-hidden="true" /><h3>Sample request received</h3></div>
                <p>Thanks for the details. {payload.n} would review your request and be in touch to talk through the next step.</p>
                <dl>
                  <div><dt>Service</dt><dd>{service}</dd></div>
                  <div><dt>Location</dt><dd>{location.trim()}</dd></div>
                  <div><dt>Timing</dt><dd>{timing}</dd></div>
                </dl>
                <button className="concept-link" type="button" onClick={() => setSubmitted(false)}>Try another request</button>
              </div>
            ) : (
              <form onSubmit={submitEstimate}>
                <h3>Request an estimate</h3>
                <label htmlFor="concept-service">What are you planning?</label>
                <select id="concept-service" value={service} onChange={(event) => setService(event.target.value)}>
                  {concept.services.map((item) => <option key={item.title}>{item.title}</option>)}
                  <option>Something else</option>
                </select>
                <label htmlFor="concept-location">Where is the property?</label>
                <input id="concept-location" value={location} onChange={(event) => setLocation(event.target.value)} maxLength={80} required placeholder="Town or ZIP code" />
                <label htmlFor="concept-timing">When would you like to start?</label>
                <select id="concept-timing" value={timing} onChange={(event) => setTiming(event.target.value)}>
                  {estimateTimelines.map((option) => <option key={option}>{option}</option>)}
                </select>
                <button className="concept-button" type="submit">Preview the response <ArrowRight size={18} aria-hidden="true" /></button>
              </form>
            )}
          </div>
        </section>
      </div>
      <BuildFooter automation={false} showTrailer={payload.f === "both" || payload.f === "3mtr_trailer"} />
    </div>
  );
}

const scenarios = [
  {
    label: "New inquiry",
    event: "Customer asks for an estimate",
    action: "Collect the details and confirm receipt",
    outcome: "A request with the customer’s project type, location, and preferred timing lands in your inbox.",
    stages: ["Request received", "Customer confirmation queued", "Team receives the request"],
  },
  {
    label: "Scheduling",
    event: "Customer asks for an appointment",
    action: "Capture the preferred time and flag it for review",
    outcome: "The team sees the requested date and any notes, then confirms a time that really works.",
    stages: ["Preferred date collected", "Calendar request queued", "Team reviews and confirms"],
  },
  {
    label: "Follow-up",
    event: "An estimate is waiting for a reply",
    action: "Put the next step in the team’s queue",
    outcome: "The team gets a reminder tied to the original quote, with the context needed to pick up where they left off.",
    stages: ["Estimate status checked", "Follow-up reminder queued", "Team receives the context"],
  },
];

function WorkflowConcept({ payload }: Props) {
  const [selected, setSelected] = useState(0);
  const [ran, setRan] = useState(false);
  const [requests, setRequests] = useState(20);
  const scenario = scenarios[selected];

  return (
    <div className="concept-site" data-theme="workflow" id="concept-top">
      <ConceptNav name={payload.n} automation />
      <section className="concept-width concept-hero concept-workflow-hero" id="workflow">
        <div className="concept-hero-copy">
          <p className="concept-kicker"><MapPin size={15} aria-hidden="true" /> Workflow concept · {payload.c}, NC</p>
          <h1>From first inquiry <em>to the next step.</em></h1>
          <p className="concept-lede">See how requests, scheduling, and follow-ups could move through one process for {payload.n}, with a clear place for your team to take over.</p>
          <div className="concept-actions">
            <a className="concept-button" href="#workflow-demo">Try a sample workflow <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="concept-workflow-card" id="workflow-demo">
          <div className="concept-workflow-header">
            <div><p className="concept-kicker">Interactive demo</p><h2>Follow one request</h2></div>
            <span className="concept-window-icon"><MessageSquareText size={23} aria-hidden="true" /></span>
          </div>
          <div className="concept-scenario-list" aria-label="Workflow examples" role="group">
            {scenarios.map(({ label }, index) => (
              <button type="button" key={label} aria-pressed={index === selected} onClick={() => {
                setSelected(index);
                setRan(false);
              }}>{label}</button>
            ))}
          </div>
          <ol className="concept-workflow-steps">
            <li><Mail size={20} aria-hidden="true" /><div><p>What comes in</p><strong>{scenario.event}</strong></div></li>
            <li><Clock size={20} aria-hidden="true" /><div><p>What the workflow does</p><strong>{scenario.action}</strong></div></li>
            <li><CheckCircle2 size={20} aria-hidden="true" /><div><p>What the team gets</p><strong>{scenario.outcome}</strong></div></li>
          </ol>
          <button className="concept-button" type="button" onClick={() => setRan(true)}>
            Run sample <ArrowRight size={18} aria-hidden="true" />
          </button>
          {ran && (
            <div className="concept-run-result" role="status">
              <strong>Sample run complete</strong>
              <ul>{scenario.stages.map((stage) => <li key={stage}><CheckCircle2 size={15} aria-hidden="true" /> {stage}</li>)}</ul>
              <p>Demo only. Nothing is sent.</p>
            </div>
          )}
        </div>
      </section>
      <section className="concept-estimate-band">
        <div className="concept-width concept-interactive">
          <div>
            <p className="concept-kicker">Time estimate</p>
            <h2>How much time could this give you back?</h2>
            <p className="concept-lede">This example assumes five minutes of manual work per request. The actual time saved depends on your process.</p>
          </div>
          <div className="concept-form-card concept-time">
            <label htmlFor="concept-volume">Requests per week <strong>{requests}</strong></label>
            <input id="concept-volume" type="range" min={0} max={100} step={5} value={requests} onChange={(event) => setRequests(Number(event.target.value))} />
            <p><strong>{(requests * 5 / 60).toFixed(1)}</strong> hours per week in the example</p>
          </div>
        </div>
      </section>
      <BuildFooter automation showTrailer={payload.f === "both" || payload.f === "3mtr_trailer"} />
    </div>
  );
}

export function OsintProspectPreview({ payload }: Props) {
  const rawName = payload.n.replace(/\s+\(Active Permit Site\)$/i, '').trim();
  const name = /^(?:Permit Site|Hiring Employer)\s*:/i.test(rawName) ? "Your business" : rawName || "Your business";
  const displayPayload = name === payload.n ? payload : { ...payload, n: name };

  if (payload.tr === "service_admin" || payload.jt) return <WorkflowConcept payload={displayPayload} />;
  return <EstimateConcept payload={displayPayload} />;
}
