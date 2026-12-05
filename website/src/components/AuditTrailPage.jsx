import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import ScratchNav from './ScratchNav.jsx';
import ContactSection from './ContactSection.jsx';
import Footer from './Footer.jsx';
import { ArrowIcon } from './BentoVisuals.jsx';

gsap.registerPlugin(ScrollToPlugin);

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Flips to true the first time the element scrolls into view.
function useInView(threshold = 0.3) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || inView) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    }, { threshold });
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, threshold]);
  return [ref, inView];
}

/* -------------------------------------------------------------------------
   Ticket #4821 as it appears afterwards: the ticket timeline plus the device
   activity record for the restart. Same story as the device context page.
   Field names follow what the docs say each record keeps today.
   ------------------------------------------------------------------------- */

const restartRecord = {
  record: 'device_activity',
  actor: 'nevian (for jordan.okafor@acme.com)',
  target: 'NEV-LT-042',
  action: 'Restart-Computer -Force',
  reason: 'Ticket #4821',
  created: '09:13:22',
  claimed: '09:13:24',
  completed: '09:15:40',
  status: 'completed',
  exit_code: 0,
  output: 'Restart initiated. Agent reconnected at 09:15:38.',
};

const events = [
  {
    id: 'opened', time: '09:12:04', actor: 'Jordan Okafor', kind: 'person', type: 'Ticket opened', text: '“I can’t sign in to the finance portal.”',
    record: { record: 'ticket_activity', ticket: '#4821', actor: 'jordan.okafor@acme.com', event: 'ticket.created', source: 'chat', text: 'I can’t sign in to the finance portal.', occurred: '09:12:04' },
  },
  {
    id: 'device', time: '09:12:05', actor: 'Nevian', kind: 'nevian', type: 'Device attached', text: 'NEV-LT-042, Jordan is its primary user',
    record: { record: 'ticket_activity', ticket: '#4821', actor: 'nevian', event: 'ticket.device_linked', source: 'endpoint-agent', device: 'NEV-LT-042', primary_user: 'jordan.okafor@acme.com', occurred: '09:12:05' },
  },
  {
    id: 'cause', time: '09:12:09', actor: 'Nevian', kind: 'nevian', type: 'Cause noted', text: 'KB5039 installed at 02:14, reboot pending',
    record: { record: 'ticket_activity', ticket: '#4821', actor: 'nevian', event: 'ticket.note_added', source: 'windows-update', text: 'KB5039 installed 02:14. Reboot pending since then.', occurred: '09:12:09' },
  },
  {
    id: 'offered', time: '09:12:11', actor: 'Nevian', kind: 'nevian', type: 'Reply sent', text: 'Offered a restart to finish the update',
    record: { record: 'ticket_activity', ticket: '#4821', actor: 'nevian', event: 'ticket.message_sent', source: 'chat', text: 'Your laptop installed an update last night and is waiting for a restart. Restart now?', occurred: '09:12:11' },
  },
  {
    id: 'approved', time: '09:13:21', actor: 'Jordan Okafor', kind: 'person', type: 'Restart approved', text: '“Go ahead.”',
    record: { record: 'ticket_activity', ticket: '#4821', actor: 'jordan.okafor@acme.com', event: 'ticket.message_received', source: 'chat', text: 'Go ahead.', occurred: '09:13:21' },
  },
  {
    id: 'queued', time: '09:13:22', actor: 'Nevian', kind: 'nevian', type: 'Command queued', text: 'Restart-Computer on NEV-LT-042',
    record: restartRecord,
  },
  {
    id: 'completed', time: '09:15:40', actor: 'NEV-LT-042', kind: 'device', type: 'Command completed', text: 'Exit code 0, back online after 2 min 16 s',
    record: restartRecord,
  },
  {
    id: 'resolved', time: '09:16:02', actor: 'Nevian', kind: 'nevian', type: 'Ticket resolved', text: 'Jordan confirmed the sign-in works',
    record: { record: 'ticket_activity', ticket: '#4821', actor: 'nevian', event: 'ticket.resolved', source: 'chat', text: 'Restarted. You’re signed in, and the ticket is closed.', occurred: '09:16:02' },
  },
];

const filters = [
  ['all', 'All'],
  ['person', 'People'],
  ['nevian', 'Nevian'],
  ['device', 'Devices'],
];

const recordTitle = {
  ticket_activity: 'Ticket activity',
  device_activity: 'Device activity',
};

function ActorMark({ kind, name }) {
  if (kind === 'nevian') return <img className="atx-actor-mark is-nevian" src="/assets/logo.png" alt="" />;
  if (kind === 'device') {
    return (
      <span className="atx-actor-mark is-device" aria-hidden="true">
        <svg viewBox="0 0 20 20"><rect x="3" y="4.5" width="14" height="9" rx="1.5" /><path d="M7.5 16.5h5" /></svg>
      </span>
    );
  }
  const initials = name.split(' ').map((part) => part[0]).join('');
  return <span className="atx-actor-mark is-person" aria-hidden="true">{initials}</span>;
}

function RecordPanel({ event }) {
  const [copied, setCopied] = useState(false);
  const { record } = event;
  const { output, record: kind, ...fields } = record;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(record, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside className="atx-panel" aria-live="polite" aria-label={`Record for ${event.type}`}>
      <header className="atx-panel-head">
        <span>{recordTitle[kind]}</span>
        <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy JSON'}</button>
      </header>
      <div className="atx-panel-title">
        <b>{event.type}</b>
        <small>{event.time} · {event.actor}</small>
      </div>
      <dl className="atx-record">
        {Object.entries(fields).map(([key, value]) => (
          <div key={key}>
            <dt>{key.replace('_', ' ')}</dt>
            <dd className={key === 'status' || (key === 'exit_code' && value === 0) ? 'is-good' : ''}>{String(value)}</dd>
          </div>
        ))}
      </dl>
      {output && (
        <div className="atx-output">
          <span>Output</span>
          <pre>{output}</pre>
        </div>
      )}
    </aside>
  );
}

function TicketLog() {
  const [ref, inView] = useInView(0.2);
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('queued');

  const visible = events.filter((event) => filter === 'all' || event.kind === filter);
  const selected = events.find((event) => event.id === selectedId) || visible[0];

  const pickFilter = (id) => {
    setFilter(id);
    const stillVisible = events.some((event) => event.id === selectedId && (id === 'all' || event.kind === id));
    if (!stillVisible) setSelectedId(events.find((event) => id === 'all' || event.kind === id)?.id);
  };

  return (
    <div ref={ref} className={`device-window atx-log ${inView ? 'is-in' : ''}`}>
      <div className="atx-log-main">
        <div className="atx-log-bar">
          <div className="atx-log-ticket">
            <b>#4821</b>
            <span>Can’t sign in to the finance portal</span>
            <em>Resolved</em>
          </div>
          <div className="atx-filters" role="group" aria-label="Filter by actor">
            {filters.map(([id, label]) => (
              <button
                type="button"
                key={id}
                className={filter === id ? 'is-active' : ''}
                aria-pressed={filter === id}
                onClick={() => pickFilter(id)}
              >{label}</button>
            ))}
          </div>
        </div>
        <ol className="atx-events">
          {visible.map((event, index) => (
            <li key={event.id} style={{ '--i': index }}>
              <button
                type="button"
                className={`atx-event ${selected?.id === event.id ? 'is-selected' : ''}`}
                aria-pressed={selected?.id === event.id}
                onClick={() => setSelectedId(event.id)}
              >
                <time>{event.time}</time>
                <span className="atx-actor"><ActorMark kind={event.kind} name={event.actor} />{event.actor}</span>
                <span className="atx-what"><b>{event.type}</b><small>{event.text}</small></span>
              </button>
            </li>
          ))}
        </ol>
        <p className="atx-log-foot">8 entries · 4 min from first message to resolved</p>
      </div>
      {selected && <RecordPanel key={selected.id} event={selected} />}
    </div>
  );
}

/* -------------------------------------------------------------------------
   Where each kind of record lives.
   ------------------------------------------------------------------------- */

const recordKinds = [
  {
    name: 'Ticket timeline',
    body: 'Every change to a ticket, in order, with who made it and where it came from.',
    fields: ['actor', 'event type', 'source', 'text', 'time'],
  },
  {
    name: 'Device activity',
    body: 'What was queued on a device, when the endpoint picked it up, and what it reported back.',
    fields: ['actor', 'target', 'script preview', 'created', 'claimed', 'completed', 'status', 'exit code', 'output'],
  },
  {
    name: 'Identity and recovery',
    body: 'Each password-recovery attempt, for Entra ID and on-premises accounts, including the ones that were blocked.',
    fields: ['requester', 'target account', 'proof method', 'result', 'block reason', 'operator reason', 'time'],
  },
  {
    name: 'Automation changes',
    body: 'Who created, edited, published, or simulated a runbook or rule, and which version is live.',
    fields: ['actor', 'runbook', 'version', 'rule', 'evaluated and matched counts', 'time'],
  },
];

/* -------------------------------------------------------------------------
   Runbook versions: a published version can't be edited, so a change lands
   in a new draft and both steps show up in the history.
   ------------------------------------------------------------------------- */

const publishedSteps = [
  'Stop-Service -Name Spooler -Force',
  'Remove-Item "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force',
  'Start-Service -Name Spooler',
];
const addedStep = 'Get-Printer | Where-Object PrinterStatus -ne "Normal"';

const baseHistory = [
  { time: 'Tue 14:02', who: 'Sam Rivera', what: 'Runbook published', detail: 'v3' },
  { time: 'Tue 13:47', who: 'Sam Rivera', what: 'Draft version updated', detail: 'v3, step 2 changed' },
  { time: 'Mon 10:15', who: 'Priya Shah', what: 'Rule simulated', detail: '212 evaluated, 9 matched' },
];

const adminActions = [
  ['Runbook created or updated', 'actor, name, time'],
  ['Draft version updated', 'version number'],
  ['Runbook published', 'published version'],
  ['Rule created, changed, or deleted', 'linked runbook, actor'],
  ['Rule simulated', 'evaluated and matched counts'],
];

function RunbookVersions() {
  const [view, setView] = useState('v3');
  const [hasDraft, setHasDraft] = useState(false);
  const [blocked, setBlocked] = useState(false);

  const tryEdit = () => {
    setBlocked(true);
    setHasDraft(true);
    setView('v4');
  };

  const reset = () => {
    setBlocked(false);
    setHasDraft(false);
    setView('v3');
  };

  const steps = view === 'v4' ? [...publishedSteps, addedStep] : publishedSteps;
  const history = hasDraft
    ? [{ time: 'now', who: 'You', what: 'Draft version updated', detail: 'v4, created from v3', fresh: true }, ...baseHistory]
    : baseHistory;

  return (
    <div className="atx-runbook">
      <div className="atx-runbook-bar">
        <span className="atx-runbook-name">Clear a stuck print queue</span>
        <div className="atx-versions" role="group" aria-label="Versions">
          <button type="button" className={view === 'v3' ? 'is-active' : ''} aria-pressed={view === 'v3'} onClick={() => setView('v3')}>
            v3 <em className="is-live">Published</em>
          </button>
          {hasDraft && (
            <button type="button" className={view === 'v4' ? 'is-active' : ''} aria-pressed={view === 'v4'} onClick={() => setView('v4')}>
              v4 <em>Draft</em>
            </button>
          )}
        </div>
      </div>

      <ol className="atx-steps">
        {steps.map((step, index) => (
          <li key={step} className={view === 'v4' && step === addedStep ? 'is-added' : ''}>
            <span>{index + 1}</span>
            <code>{step}</code>
          </li>
        ))}
      </ol>

      <p className={`atx-runbook-note ${blocked ? 'is-shown' : ''}`} aria-live="polite">
        {blocked ? 'v3 is published, so it can’t be edited. Your new step was saved to draft v4. v3 stays live until v4 is published.' : ''}
      </p>

      <div className="atx-runbook-history">
        <span className="atx-label">History</span>
        <ol>
          {history.map((item) => (
            <li key={`${item.time}-${item.what}`} className={item.fresh ? 'is-fresh' : ''}>
              <time>{item.time}</time>
              <span><b>{item.what}</b> · {item.detail}</span>
              <small>{item.who}</small>
            </li>
          ))}
        </ol>
      </div>

      <div className="atx-runbook-foot">
        <span>{hasDraft ? 'Both versions are kept.' : 'Try changing the published version.'}</span>
        {hasDraft ? (
          <button type="button" className="is-ghost" onClick={reset}>Reset</button>
        ) : (
          <button type="button" onClick={tryEdit}>Add a step to v3</button>
        )}
      </div>
    </div>
  );
}

const nextPages = [
  { href: '/device-context.html', title: 'Device context', body: 'The device details every ticket arrives with.' },
  { href: '/identity-verification.html', title: 'Identity verification', body: 'How Nevian confirms who’s asking before it acts.' },
  { href: '/security.html', title: 'Security', body: 'How actions are scoped, signed, and checked.' },
];

export default function AuditTrailPage() {
  // Clean "/audit-trail" in the address bar (Pages serves the .html file).
  useEffect(() => {
    if (window.location.pathname.endsWith('/audit-trail.html')) {
      const clean = window.location.pathname.replace(/\.html$/, '');
      window.history.replaceState(null, '', clean + window.location.hash);
    }
  }, []);

  // Smooth-scroll same-page anchors (e.g. "Book a demo" -> contact sheet).
  useEffect(() => {
    const reduce = prefersReducedMotion();
    const handleClick = (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      const raw = link.getAttribute('href') || '';
      if (!raw.startsWith('#')) return;
      const target = document.querySelector(raw);
      if (!target) return;
      event.preventDefault();
      gsap.to(window, { duration: reduce ? 0 : 0.9, ease: 'power2.inOut', scrollTo: { y: target, offsetY: 68 } });
      window.history.pushState(null, '', raw);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return (
    <main className="scratch-page feature-page device-page audit-page">
      <ScratchNav />

      <section className="dcx-hero">
        <h1>Every action Nevian takes <span>leaves a record.</span></h1>
        <div className="dcx-hero-side">
          <p>Ticket changes, device commands, password resets, and runbook edits are each recorded with who started them, what they touched, and what came back.</p>
          <div className="dcx-actions">
            <a className="scratch-primary" href="#contact">Book a demo</a>
            <a className="scratch-secondary" href="/#how">See it resolve a request</a>
          </div>
        </div>
      </section>

      <section className="device-showcase dcx-showcase" aria-label="Ticket #4821 activity">
        <TicketLog />
        <p className="dcx-hint">Ticket #4821 after it closed. Click an entry to see its full record.</p>
      </section>

      <section className="dcx-section" aria-labelledby="atx-where">
        <header className="dcx-head">
          <h2 id="atx-where">Recorded where the work happens</h2>
          <p>Each record stays with the ticket, device, account, or runbook it belongs to, so the history is there when you open it.</p>
        </header>
        <ul className="atx-kinds">
          {recordKinds.map((kind) => (
            <li key={kind.name}>
              <h3>{kind.name}</h3>
              <div>
                <p>{kind.body}</p>
                <span className="atx-fields">{kind.fields.join(' · ')}</span>
              </div>
            </li>
          ))}
        </ul>
        <a className="dcx-link" href="/documentation/audit-trail/">What’s recorded today, in detail <ArrowIcon /></a>
      </section>

      <section className="dcx-section dcx-act" aria-labelledby="atx-runbooks">
        <div className="dcx-act-copy">
          <header className="dcx-head">
            <h2 id="atx-runbooks">Published runbooks stay as published</h2>
            <p>Once a runbook version is published it can’t be edited. Changes go into a new draft, and the live version keeps running until someone publishes the next one.</p>
          </header>
          <div className="dcx-presets">
            <h3>Recorded for every runbook and rule</h3>
            <ul>
              {adminActions.map(([name, detail]) => (
                <li key={name}><span>{name}</span><time>{detail}</time></li>
              ))}
            </ul>
          </div>
        </div>
        <RunbookVersions />
      </section>

      <nav className="dcx-section dcx-next" aria-label="Related capabilities">
        <span className="dcx-next-label">Keep exploring</span>
        <div className="dcx-next-grid">
          {nextPages.map((page) => (
            <a key={page.href} href={page.href}>
              <strong>{page.title} <ArrowIcon /></strong>
              <span>{page.body}</span>
            </a>
          ))}
        </div>
      </nav>

      <ContactSection />
      <Footer showCta={false} />
    </main>
  );
}
