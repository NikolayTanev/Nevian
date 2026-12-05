import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import ScratchNav from './ScratchNav.jsx';
import ContactSection from './ContactSection.jsx';
import Footer from './Footer.jsx';
import { ArrowIcon } from './BentoVisuals.jsx';

gsap.registerPlugin(ScrollToPlugin);

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* -------------------------------------------------------------------------
   Routing board: requests on the left, Nevian's decision in the middle, and
   where each request goes on the right. Connectors are drawn in one SVG from
   the measured card positions, with rounded elbows like the homepage hero.
   ------------------------------------------------------------------------- */

const requests = [
  {
    id: 'excel', who: 'Amira Haddad', initials: 'AH', time: '09:41', text: 'Excel crashes every time I open the budget file.',
    category: 'Software', device: 'NEV-LT-118 · Windows 11', team: 'Sales · Berlin', priority: 'Normal', rule: 'Office app crash', dest: 'desk',
    why: 'The crash only happens on one laptop, and the Desk Agent can repair Office there.',
  },
  {
    id: 'drive', who: 'Marek Nowak', initials: 'MN', time: '09:44', text: 'The S: drive is gone for our whole team.',
    category: 'File share', device: 'NEV-SRV-07 · File server', team: 'Support · Kraków', priority: 'High', rule: 'Shared drive outage', dest: 'server',
    why: 'S: is a share on NEV-SRV-07. The fix belongs on that file server, not on Marek’s laptop.',
  },
  {
    id: 'locked', who: 'Priya Shah', initials: 'PS', time: '09:46', text: 'I’m locked out after changing my password.',
    category: 'Account', device: 'NEV-LT-156 · Windows 11', team: 'HR · London', priority: 'Normal', rule: 'Account lockout', dest: 'auto',
    why: 'Lockouts match the published Unlock account runbook. Nevian verifies it’s really Priya before anything happens.',
  },
  {
    id: 'admin', who: 'Tomás Ortega', initials: 'TO', time: '09:52', text: 'Can I get admin rights to install a scanner driver?',
    category: 'Access', device: 'NEV-LT-089 · Windows 11', team: 'Legal · Madrid', priority: 'Normal', rule: 'Admin rights', dest: 'person',
    why: 'Your policy never grants admin rights automatically, and this laptop has an open security finding.',
  },
];

const destinations = [
  { id: 'desk', name: 'Desk Agent', body: 'Fixes on the person’s laptop or desktop', icon: <><rect x="3" y="4.5" width="14" height="9" rx="1.5" /><path d="M7.5 16.5h5" /></> },
  { id: 'server', name: 'Server Agent', body: 'Fixes on servers and shared services', icon: <><rect x="3.5" y="3.5" width="13" height="5.5" rx="1.3" /><rect x="3.5" y="11" width="13" height="5.5" rx="1.3" /><path d="M6.5 6.25h.01M6.5 13.75h.01" /></> },
  { id: 'auto', name: 'Runbook', body: 'A published fix for a known problem', icon: <><path d="M5 3.5h8.5L16 6v10.5H5z" /><path d="M8 9h5M8 12h5" /></> },
  { id: 'person', name: 'IT team', body: 'A person, with the context attached', icon: <><circle cx="10" cy="7" r="3" /><path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" /></> },
];

const CYCLE_MS = 4200;

// Right-angle connector with rounded corners, turning at the midpoint.
function elbow(x1, y1, x2, y2) {
  const dy = y2 - y1;
  if (Math.abs(dy) < 1) return `M ${x1} ${y1} H ${x2}`;
  const mid = x1 + (x2 - x1) / 2;
  const r = Math.min(10, Math.abs(dy) / 2, (x2 - x1) / 2);
  const s = dy > 0 ? 1 : -1;
  return `M ${x1} ${y1} H ${mid - r} Q ${mid} ${y1} ${mid} ${y1 + s * r} V ${y2 - s * r} Q ${mid} ${y2} ${mid + r} ${y2} H ${x2}`;
}

function DestIcon({ children }) {
  return <svg viewBox="0 0 20 20" aria-hidden="true">{children}</svg>;
}

function RoutingBoard() {
  const boardRef = useRef(null);
  const reqRefs = useRef({});
  const destRefs = useRef({});
  const decisionRef = useRef(null);
  const [activeId, setActiveId] = useState(requests[0].id);
  const [lines, setLines] = useState({ left: [], right: [], width: 0, height: 0 });
  const [pinned, setPinned] = useState(false);
  const [inView, setInView] = useState(false);

  const active = requests.find((request) => request.id === activeId);

  // Recompute every connector from the cards' current boxes.
  const measure = useCallback(() => {
    const board = boardRef.current;
    const decision = decisionRef.current;
    if (!board || !decision) return;
    const origin = board.getBoundingClientRect();
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - origin.left, right: r.right - origin.left, mid: r.top - origin.top + r.height / 2 };
    };
    const d = box(decision);
    const left = requests.map((request) => {
      const el = reqRefs.current[request.id];
      if (!el) return null;
      const b = box(el);
      return { id: request.id, d: elbow(b.right, b.mid, d.left, d.mid) };
    }).filter(Boolean);
    const right = destinations.map((dest) => {
      const el = destRefs.current[dest.id];
      if (!el) return null;
      const b = box(el);
      return { id: dest.id, d: elbow(d.right, d.mid, b.left, b.mid) };
    }).filter(Boolean);
    setLines({ left, right, width: origin.width, height: origin.height });
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure, activeId]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return undefined;
    const resize = new ResizeObserver(measure);
    resize.observe(board);
    const view = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    view.observe(board);
    return () => {
      resize.disconnect();
      view.disconnect();
    };
  }, [measure]);

  // Step through the requests while the board is on screen, until someone clicks.
  useEffect(() => {
    if (pinned || !inView || prefersReducedMotion()) return undefined;
    const timer = setInterval(() => {
      setActiveId((current) => {
        const index = requests.findIndex((request) => request.id === current);
        return requests[(index + 1) % requests.length].id;
      });
    }, CYCLE_MS);
    return () => clearInterval(timer);
  }, [pinned, inView]);

  const pick = (id) => {
    setPinned(true);
    setActiveId(id);
  };

  return (
    <div className="device-window rtx-board" ref={boardRef}>
      <svg className="rtx-lines" width={lines.width} height={lines.height} aria-hidden="true">
        {lines.left.map((line) => line.id !== activeId && <path key={line.id} d={line.d} />)}
        {lines.right.map((line) => line.id !== active.dest && <path key={line.id} d={line.d} />)}
        {lines.left.filter((line) => line.id === activeId).map((line) => (
          <path key={`on-${line.id}`} className="is-on is-first" pathLength="1" d={line.d} />
        ))}
        {lines.right.filter((line) => line.id === active.dest).map((line) => (
          <path key={`on-${activeId}-${line.id}`} className="is-on is-second" pathLength="1" d={line.d} />
        ))}
      </svg>

      <div className="rtx-col rtx-requests">
        <span className="rtx-label">Incoming</span>
        {requests.map((request, index) => (
          <button
            type="button"
            key={request.id}
            style={{ '--row': index + 2 }}
            ref={(el) => { reqRefs.current[request.id] = el; }}
            className={`rtx-request ${request.id === activeId ? 'is-active' : ''}`}
            aria-pressed={request.id === activeId}
            onClick={() => pick(request.id)}
          >
            <span className="rtx-request-head">
              <span className="rtx-avatar" aria-hidden="true">{request.initials}</span>
              <b>{request.who}</b>
              <time>{request.time}</time>
            </span>
            <span className="rtx-request-text">{request.text}</span>
          </button>
        ))}
      </div>

      <div className="rtx-col rtx-middle">
        <span className="rtx-label">Decision</span>
        <div className="rtx-decision" ref={decisionRef} aria-live="polite">
          <header>
            <img src="/assets/logo.png" alt="" />
            <b>Routing {active.who.split(' ')[0]}’s request</b>
          </header>
          <dl key={active.id}>
            <div><dt>Category</dt><dd>{active.category}</dd></div>
            <div><dt>Device</dt><dd>{active.device}</dd></div>
            <div><dt>Team</dt><dd>{active.team}</dd></div>
            <div><dt>Priority</dt><dd className={active.priority === 'High' ? 'is-high' : ''}>{active.priority}</dd></div>
            <div><dt>Rule</dt><dd>{active.rule}</dd></div>
          </dl>
          <p key={`why-${active.id}`}>{active.why}</p>
        </div>
      </div>

      <div className="rtx-col rtx-dests">
        <span className="rtx-label">Sent to</span>
        {destinations.map((dest, index) => (
          <div
            key={dest.id}
            style={{ '--row': index + 2 }}
            ref={(el) => { destRefs.current[dest.id] = el; }}
            className={`rtx-dest ${dest.id === active.dest ? 'is-active' : ''}`}
          >
            <span className="rtx-dest-icon"><DestIcon>{dest.icon}</DestIcon></span>
            <span><b>{dest.name}</b><small>{dest.body}</small></span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   What a route is based on.
   ------------------------------------------------------------------------- */

const signals = [
  { name: 'What it’s about', body: 'The category and intent come from the message itself, so “my S: drive is gone” and “can’t open shared files” land in the same place.', example: 'Marek: File share' },
  { name: 'Who’s asking', body: 'Role, team, and manager come from Entra ID. An access request from Finance can need a different approver than one from Sales.', example: 'Tomás: Legal, manager Ana Ruiz' },
  { name: 'Which device', body: 'The device context decides whether a fix can run there at all. Offline or flagged devices never get an automatic fix.', example: 'NEV-LT-089: open security finding' },
  { name: 'What your rules match', body: 'Rules match tickets on category and known phrases and point them at a published runbook. A match shows on the ticket as a suggestion.', example: 'Account lockout: Unlock account v2' },
];

/* -------------------------------------------------------------------------
   Rule simulation: run a rule against past tickets before switching it on.
   ------------------------------------------------------------------------- */

const ruleConditions = ['Category is Printing', 'Message mentions “print” or “queue”', 'Ticket was just created'];

const matchedTickets = [
  ['#4702', 'Printer shows offline', 'NEV-LT-311'],
  ['#4719', 'Nothing prints from Excel', 'NEV-DT-011'],
  ['#4788', 'Print job stuck at 0%', 'NEV-LT-204'],
];

const exampleRules = [
  ['Account lockout', 'Unlock account v2'],
  ['Stuck print queue', 'Clear a stuck print queue v3'],
  ['Office app crash', 'Repair Microsoft 365 apps v1'],
  ['VPN won’t connect', 'Reset VPN profile v4'],
];

function RuleSimulator() {
  const [state, setState] = useState('idle');
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const simulate = () => {
    clearTimeout(timer.current);
    if (prefersReducedMotion()) {
      setState('done');
      return;
    }
    setState('running');
    timer.current = setTimeout(() => setState('done'), 1300);
  };

  return (
    <div className="rtx-rule">
      <div className="rtx-rule-bar">
        <b>Stuck print queue</b>
        <span className="rtx-rule-state">{state === 'done' ? 'Simulated' : 'Draft'}</span>
      </div>
      <div className="rtx-rule-body">
        <span className="rtx-rule-key">When</span>
        <ul className="rtx-conditions">
          {ruleConditions.map((condition) => <li key={condition}>{condition}</li>)}
        </ul>
        <span className="rtx-rule-key">Then</span>
        <p className="rtx-rule-then">Suggest the runbook <b>Clear a stuck print queue</b> v3</p>
      </div>

      <div className={`rtx-sim is-${state}`} aria-live="polite">
        {state === 'idle' && <p className="rtx-sim-note">See which past tickets this rule would have matched.</p>}
        {state === 'running' && <p className="rtx-sim-note"><i className="dcx-spin" /> Checking 212 recent tickets…</p>}
        {state === 'done' && (
          <>
            <div className="rtx-sim-counts">
              <div><strong>212</strong><span>evaluated</span></div>
              <div><strong>9</strong><span>would match</span></div>
              <div><strong>0</strong><span>tickets changed</span></div>
            </div>
            <ol className="rtx-sim-list">
              {matchedTickets.map(([id, title, device]) => (
                <li key={id}><span>{id}</span><b>{title}</b><small>{device}</small></li>
              ))}
              <li className="is-more">and 6 more</li>
            </ol>
          </>
        )}
      </div>

      <div className="rtx-rule-foot">
        <span>{state === 'done' ? 'The result and who ran it are recorded on the rule.' : 'Rules can be simulated as often as you like.'}</span>
        <button type="button" onClick={simulate} disabled={state === 'running'}>
          {state === 'done' ? 'Simulate again' : 'Simulate on past tickets'}
        </button>
      </div>
    </div>
  );
}

const nextPages = [
  { href: '/human-handoff.html', title: 'Human handoff', body: 'What your team sees when a request comes to them.' },
  { href: '/device-context.html', title: 'Device context', body: 'The device details every route is based on.' },
  { href: '/audit-trail.html', title: 'Audit trail', body: 'Rule changes and simulations, on the record.' },
];

export default function SmartRoutingPage() {
  // Clean "/smart-routing" in the address bar.
  useEffect(() => {
    if (window.location.pathname.endsWith('/smart-routing.html')) {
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
    <main className="scratch-page feature-page device-page routing-page">
      <ScratchNav />

      <section className="dcx-hero">
        <h1>Every request goes <span>to the right place.</span></h1>
        <div className="dcx-hero-side">
          <p>Nevian reads each request, checks who’s asking and which device it’s about, and sends it to the agent or runbook that can finish it. Anything that shouldn’t run on its own goes to a person, with the context attached.</p>
          <div className="dcx-actions">
            <a className="scratch-primary" href="#contact">Book a demo</a>
            <a className="scratch-secondary" href="/#how">See it resolve a request</a>
          </div>
        </div>
      </section>

      <section className="device-showcase dcx-showcase" aria-label="Routing board">
        <RoutingBoard />
        <p className="dcx-hint">Four requests from one morning. Click any of them to see where it goes and why.</p>
      </section>

      <section className="dcx-section" aria-labelledby="rtx-signals">
        <header className="dcx-head">
          <h2 id="rtx-signals">What a route is based on</h2>
          <p>Every decision on the board above comes from these four things. Each one is visible on the ticket, so anyone can see why it went where it did.</p>
        </header>
        <ul className="atx-kinds">
          {signals.map((signal) => (
            <li key={signal.name}>
              <h3>{signal.name}</h3>
              <div>
                <p>{signal.body}</p>
                <span className="atx-fields">{signal.example}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="dcx-section dcx-act" aria-labelledby="rtx-rules">
        <div className="dcx-act-copy">
          <header className="dcx-head">
            <h2 id="rtx-rules">Test a rule on past tickets</h2>
            <p>A simulation runs a rule against a sample of past tickets and shows how many it would have matched, with examples. It doesn’t change any ticket, and the result is recorded on the rule.</p>
          </header>
          <div className="dcx-presets">
            <h3>Rules and the runbook they suggest</h3>
            <ul>
              {exampleRules.map(([name, where]) => (
                <li key={name}><span>{name}</span><time>{where}</time></li>
              ))}
            </ul>
          </div>
        </div>
        <RuleSimulator />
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
