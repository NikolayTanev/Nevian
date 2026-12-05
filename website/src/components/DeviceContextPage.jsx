import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import ScratchNav from './ScratchNav.jsx';
import ContactSection from './ContactSection.jsx';
import Footer from './Footer.jsx';
import { ArrowIcon, DeviceContextTable, OsMark, fleetDevices } from './BentoVisuals.jsx';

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
   Fleet view: the shared device table plus a side panel for the picked device.
   ------------------------------------------------------------------------- */

// Hand-written details for the endpoints people actually click first. Every
// other row gets sensible values derived from its table data.
const deviceDetails = {
  'NEV-LT-042': {
    owner: 'Jordan Okafor', where: 'Finance · Warsaw', model: 'Dell Latitude 7440', specs: '16 GB · disk 61% used',
    events: [['09:08', 'Failed sign-in to Finance Portal'], ['02:14', 'KB5039 installed, reboot pending'], ['Mon', 'Finance Portal client 3.8 installed']],
  },
  'NEV-LT-118': {
    owner: 'Amira Haddad', where: 'Sales · Berlin', model: 'Lenovo ThinkPad T14', specs: '16 GB · disk 84% used',
    events: [['08:51', 'Disk usage crossed 80%'], ['07:30', 'KB5041 download started'], ['Mon', 'Salesforce desktop updated']],
  },
  'NEV-MB-207': {
    owner: 'Lena Fischer', where: 'Design · Remote', model: 'MacBook Pro 14"', specs: '32 GB · disk 48% used',
    events: [['08:12', 'New sign-in to Figma, verified'], ['Tue', 'macOS 14.5 installed'], ['Mon', 'FileVault key escrowed']],
  },
  'NEV-LT-311': {
    owner: 'Marek Nowak', where: 'Support · Kraków', model: 'Dell Latitude 5440', specs: '8 GB · disk 72% used',
    events: [['08:54', 'Restart postponed by user'], ['06:00', 'KB5039 installed, reboot pending'], ['Mon', 'Teams cache cleared']],
  },
  'NEV-LT-204': {
    owner: 'Sam Rivera', where: 'Ops · Warsaw', model: 'HP EliteBook 840', specs: '16 GB · disk 39% used',
    events: [['09:01', 'VPN connected'], ['Tue', 'Patched to latest'], ['Mon', 'BitLocker check passed']],
  },
  'NEV-LT-156': {
    owner: 'Priya Shah', where: 'HR · London', model: 'Dell Latitude 7440', specs: '16 GB · disk 55% used',
    events: [['08:40', 'Workday sign-in'], ['Tue', 'Patched to latest'], ['Mon', 'Password changed']],
  },
  'NEV-LT-089': {
    owner: 'Tomás Ortega', where: 'Legal · Madrid', model: 'Lenovo ThinkPad X1', specs: '16 GB · disk 67% used', riskNote: 'USB storage policy finding',
    events: [['08:22', 'USB drive blocked by policy'], ['Tue', 'Patched to latest'], ['Mon', 'Adobe Acrobat updated']],
  },
  'NEV-DT-011': {
    owner: 'Front desk', where: 'Reception · Warsaw', model: 'Dell OptiPlex 7010', specs: '8 GB · disk 33% used',
    events: [['07:58', 'Shared sign-in, kiosk mode'], ['Tue', 'Patched to latest'], ['Mon', 'Printer driver updated']],
  },
  'NEV-DT-046': {
    owner: 'Workshop crew', where: 'Workshop · Łódź', model: 'Lenovo ThinkCentre M70', specs: '16 GB · disk 77% used', riskNote: 'Defender definitions 4 days old',
    events: [['08:30', 'CAD licence checked out'], ['07:30', 'KB5041 download started'], ['Sun', 'Defender update failed']],
  },
  'NEV-DT-052': {
    owner: 'Lab bench 2', where: 'Lab · Warsaw', model: 'Dell Precision 3660', specs: '64 GB · disk 58% used',
    events: [['08:36', 'Restart postponed, job running'], ['04:10', 'KB5039 installed, reboot pending'], ['Mon', 'MATLAB updated']],
  },
};

const minutesSince = (seen) => (seen === 'now' ? 0 : Number.parseInt(seen, 10) || 0);

function initials(name) {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

// Turns a table row into what the side panel shows.
function describeDevice(row) {
  const known = deviceDetails[row.device] || {};
  const [os, role = ''] = row.meta.split(' · ');
  const isService = /tenant|subscription|intune/i.test(role);
  const isServer = /server/i.test(os);
  const isMac = /mac/i.test(os);

  let build = '23H2 · 22631.4169';
  if (isServer) build = '2022 · 20348.2582';
  else if (isMac) build = '14.5 · 23F79';
  else if (/10/.test(os)) build = '22H2 · 19045.4529';

  let patch = { value: 'Up to date', sub: 'Last patched Tue 02:14' };
  if (/reboot/i.test(row.health)) patch = { value: 'KB5039 installed', sub: 'Reboot pending', warn: true };
  else if (/patch pending/i.test(row.health)) patch = { value: 'KB5041 downloading', sub: 'Installs tonight at 01:00', warn: true };
  else if (/sync delayed/i.test(row.health)) patch = { value: 'Replication behind', sub: '6 min behind DC-WAW-01', warn: true };
  else if (isService) patch = { value: 'Managed by Microsoft', sub: 'No agent-side patching' };

  const medium = row.risk === 'Medium';
  return {
    owner: known.owner || 'IT Operations',
    where: known.where || `${role} · managed by IT`,
    match: known.owner && !/desk|crew|bench/i.test(known.owner),
    os: isService ? role : os,
    build: isService ? 'Cloud service' : build,
    patch,
    hardware: known.model || (isService ? 'Cloud hosted' : isServer ? 'Hyper-V VM' : 'Managed endpoint'),
    specs: known.specs || (isService ? 'No local hardware' : isServer ? '8 vCPU · 32 GB' : '16 GB'),
    risk: row.risk,
    riskNote: medium ? (known.riskNote || '1 open finding · auto-fixes paused') : 'No open security findings',
    online: minutesSince(row.seen) <= 15,
    events: known.events || [
      ['09:10', 'Agent checked in'],
      ['02:14', patch.warn ? patch.value : 'Patch scan, nothing missing'],
      ['Mon', 'Inventory refreshed'],
    ],
  };
}

function DevicePanel({ row }) {
  if (!row) {
    return (
      <aside className="dcx-panel is-empty" aria-live="polite">
        <p>Pick a device to see what its tickets carry.</p>
      </aside>
    );
  }
  const info = describeDevice(row);
  return (
    <aside className="dcx-panel" aria-live="polite" aria-label={`Details for ${row.device}`}>
      <header className="dcx-panel-head">
        <OsMark meta={row.meta} className="dcx-panel-os" />
        <b>{row.device}</b>
        <span className={`dcx-panel-state ${info.online ? 'is-online' : ''}`}>
          <i /> {info.online ? 'Online' : `Seen ${row.seen}`}
        </span>
      </header>

      <div className="dcx-panel-owner">
        <span className="dcx-avatar" aria-hidden="true">{initials(info.owner)}</span>
        <div>
          <b>{info.owner}</b>
          <small>{info.where}</small>
        </div>
        {info.match && (
          <span className="dcx-panel-match">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg>
            Primary user
          </span>
        )}
      </div>

      <dl className="dcx-panel-grid">
        <div><dt>OS</dt><dd><strong>{info.os}</strong><small>{info.build}</small></dd></div>
        <div className={info.patch.warn ? 'is-warn' : ''}><dt>Patches</dt><dd><strong>{info.patch.value}</strong><small>{info.patch.sub}</small></dd></div>
        <div><dt>Hardware</dt><dd><strong>{info.hardware}</strong><small>{info.specs}</small></dd></div>
        <div className={info.risk === 'Medium' ? 'is-warn' : ''}><dt>Risk</dt><dd><strong>{info.risk}</strong><small>{info.riskNote}</small></dd></div>
      </dl>

      <div className="dcx-panel-log">
        <span className="dcx-panel-label">Last 24 hours</span>
        <ol>
          {info.events.map(([time, text]) => (
            <li key={`${time}-${text}`}><time>{time}</time><span>{text}</span></li>
          ))}
        </ol>
      </div>

      <p className="dcx-panel-foot">Attached to every ticket raised from this device.</p>
    </aside>
  );
}

function FleetView() {
  const [selected, setSelected] = useState(() => fleetDevices.laptops[0]);
  return (
    <div className="device-window dcx-fleet">
      <div className="dcx-fleet-table">
        <DeviceContextTable interactive selectedDevice={selected?.device} onSelectRow={setSelected} />
      </div>
      <DevicePanel key={selected?.device || 'none'} row={selected} />
    </div>
  );
}

/* -------------------------------------------------------------------------
   One ticket, two mornings: the same request with and without device context.
   ------------------------------------------------------------------------- */

// Who's in the chat. Rendered like a Teams thread: avatar, name, time, bubble.
const people = {
  jordan: { name: 'Jordan Okafor', avatar: 'JO', tone: 'person' },
  desk: { name: 'IT Service Desk', avatar: 'desk', tone: 'desk' },
  nevian: { name: 'Nevian', avatar: 'nevian', tone: 'nevian', tag: 'App' },
};

const slowThread = [
  { who: 'jordan', time: '09:12', text: 'I can’t sign in to the finance portal.' },
  { who: 'desk', time: '09:58', wait: '46 min later', text: 'Which laptop are you on? Can you send the asset tag?' },
  { who: 'jordan', time: '10:40', wait: '42 min later', text: 'The grey Dell. Not sure where the tag is.' },
  { who: 'desk', time: '11:15', wait: '35 min later', text: 'Could you run winver and send us a screenshot?' },
  { who: 'jordan', time: '13:21', wait: '2 h 06 min later', file: 'screenshot.png' },
];

const fastThread = [
  { who: 'jordan', time: '09:12', text: 'I can’t sign in to the finance portal.' },
  { who: 'nevian', time: '09:12', device: true },
  { who: 'nevian', time: '09:12', text: 'Your laptop installed an update last night and is waiting for a restart. That’s what’s blocking the sign-in. Restart now?' },
  { who: 'jordan', time: '09:13', text: 'Go ahead.' },
  { who: 'nevian', time: '09:16', text: 'Restarted. You’re signed in, and the ticket is closed.', done: true },
];

function Avatar({ person }) {
  if (person.avatar === 'nevian') {
    return <span className="dcx-avatar-chat is-nevian"><img src="/assets/logo.png" alt="" /></span>;
  }
  if (person.avatar === 'desk') {
    return (
      <span className="dcx-avatar-chat is-desk">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 11V9.5a5.5 5.5 0 0 1 11 0V11" /><rect x="3.5" y="10.5" width="3" height="5" rx="1.2" /><rect x="13.5" y="10.5" width="3" height="5" rx="1.2" /></svg>
      </span>
    );
  }
  return <span className="dcx-avatar-chat is-person">{person.avatar}</span>;
}

function MessageContent({ message }) {
  if (message.device) {
    return (
      <div className="dcx-attach">
        <OsMark meta="Windows 11" className="dcx-attach-os" />
        <span className="dcx-attach-body">
          <b>NEV-LT-042</b>
          <small>Windows 11 23H2 · Finance · seen 2 min ago</small>
        </span>
        <span className="dcx-attach-flag">Reboot pending</span>
      </div>
    );
  }
  if (message.file) {
    return (
      <span className="dcx-file">
        <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2" /><path d="m5 14 4-4 3 3 2-2 2 2" /></svg>
        <span><b>{message.file}</b><small>PNG · 214 KB</small></span>
      </span>
    );
  }
  return <p className="dcx-bubble">{message.text}</p>;
}

function Thread({ variant, messages }) {
  return (
    <ol className="dcx-thread-list">
      {messages.map((message, index) => {
        const person = people[message.who];
        const previous = messages[index - 1];
        // Like Teams, back-to-back messages from one sender share a header.
        const grouped = previous && previous.who === message.who && !message.wait;
        return (
          <li
            key={`${variant}-${index}`}
            className={`dcx-msg is-${person.tone} ${grouped ? 'is-grouped' : ''} ${message.done ? 'is-done' : ''}`}
            style={{ '--i': index }}
          >
            {message.wait && <span className="dcx-wait">{message.wait}</span>}
            {!grouped && (
              <div className="dcx-msg-head">
                <b>{person.name}</b>
                {person.tag && <em>{person.tag}</em>}
                <time>{message.time}</time>
              </div>
            )}
            {!grouped && <Avatar person={person} />}
            <div className="dcx-msg-main">
              <MessageContent message={message} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function TwoMornings() {
  const [ref, inView] = useInView(0.25);
  return (
    <div ref={ref} className={`dcx-compare ${inView ? 'is-in' : ''}`}>
      <div className="dcx-thread is-slow">
        <header className="dcx-thread-head">
          <span>Without device context</span>
          <small>Ticket #4821</small>
        </header>
        <Thread variant="slow" messages={slowThread} />
        <footer className="dcx-thread-foot">
          <strong>4 h 09 min</strong>
          <span>and nobody has looked at the actual problem yet.</span>
        </footer>
      </div>
      <div className="dcx-thread is-fast">
        <header className="dcx-thread-head">
          <span><img src="/assets/logo.png" alt="" /> With Nevian</span>
          <small>Ticket #4821</small>
        </header>
        <Thread variant="fast" messages={fastThread} />
        <footer className="dcx-thread-foot">
          <strong>4 min</strong>
          <span>from first message to closed. Nobody asked which laptop.</span>
        </footer>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   The questions from the slow morning, each crossed out and answered.
   ------------------------------------------------------------------------- */

const questions = [
  { q: 'Which laptop are you on?', a: 'NEV-LT-042', detail: 'Assigned to Jordan Okafor in Entra ID, and Jordan is the one signed in.' },
  { q: 'Can you send the asset tag?', a: 'DL-7440-0931', detail: 'Dell Latitude 7440, enrolled in Intune since March.' },
  { q: 'Could you run winver for us?', a: 'Windows 11 23H2', detail: 'Build 22631.4169, reported by the endpoint agent two minutes ago.' },
  { q: 'Did anything change last night?', a: 'KB5039, installed 02:14', detail: 'Windows Update finished the install and is waiting for a restart.' },
  { q: 'When did it start?', a: '09:08', detail: 'First failed sign-in to the Finance Portal, four minutes before the ticket.' },
  { q: 'Is it only you?', a: '2 more in Finance', detail: 'Same update, same pending restart. Nevian offers them the fix too.' },
];

function Questions() {
  const listRef = useRef(null);

  // Each row gets crossed out once it is well inside the viewport.
  useEffect(() => {
    const rows = listRef.current?.querySelectorAll('.dcx-q');
    if (!rows?.length) return undefined;
    if (prefersReducedMotion()) {
      rows.forEach((row) => row.classList.add('is-in'));
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0.6 });
    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, []);

  return (
    <ol className="dcx-questions" ref={listRef}>
      {questions.map((item) => (
        <li className="dcx-q" key={item.q}>
          <p className="dcx-q-ask"><span>{item.q}</span></p>
          <div className="dcx-q-answer">
            <strong>{item.a}</strong>
            <p>{item.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* -------------------------------------------------------------------------
   Remote actions: a script that runs across devices when scrolled into view.
   ------------------------------------------------------------------------- */

const runTargets = [
  { device: 'NEV-LT-042', meta: 'Windows 11 · Finance', result: 'ok', after: 1400, label: 'Done · 1.4 s' },
  { device: 'NEV-LT-118', meta: 'Windows 11 · Sales', result: 'ok', after: 1900, label: 'Done · 1.9 s' },
  { device: 'NEV-DT-046', meta: 'Windows 11 · Workshop', result: 'ok', after: 2300, label: 'Done · 2.3 s' },
  { device: 'NEV-LT-311', meta: 'Windows 11 · Support', result: 'queued', after: 2800, label: 'Offline · runs at next check-in' },
];

const presets = [
  ['Clear temp files and cache', 'Daily 02:00'],
  ['Rotate local admin password', 'Sundays'],
  ['Install security patches', 'Sat 01:00'],
  ['Flush DNS cache', 'On demand'],
];

function StatusCell({ status, target }) {
  if (status === 'waiting') return <span className="dcx-status">Waiting</span>;
  if (status === 'running') return <span className="dcx-status is-running"><i className="dcx-spin" /> Running</span>;
  if (target.result === 'queued') return <span className="dcx-status is-queued"><i className="dcx-dot" /> {target.label}</span>;
  return (
    <span className="dcx-status is-ok">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg>
      {target.label}
    </span>
  );
}

function ScriptRun() {
  const [ref, inView] = useInView(0.45);
  const [statuses, setStatuses] = useState(() => runTargets.map(() => 'waiting'));
  const timers = useRef([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const run = () => {
    clearTimers();
    if (prefersReducedMotion()) {
      setStatuses(runTargets.map(() => 'finished'));
      return;
    }
    setStatuses(runTargets.map(() => 'running'));
    runTargets.forEach((target, index) => {
      timers.current.push(setTimeout(() => {
        setStatuses((current) => current.map((status, i) => (i === index ? 'finished' : status)));
      }, target.after));
    });
  };

  useEffect(() => {
    if (inView) run();
    return clearTimers;
  }, [inView]); // eslint-disable-line react-hooks/exhaustive-deps

  const finished = statuses.every((status) => status === 'finished');
  const running = statuses.some((status) => status === 'running');

  return (
    <div className="dcx-run" ref={ref}>
      <div className="dcx-run-bar">
        <span className="dcx-run-file">restart-print-spooler.ps1</span>
        <span className="dcx-run-lang">PowerShell</span>
      </div>
      <pre className="dcx-run-code" aria-label="PowerShell script that restarts the print spooler"><code>
        <span className="c"># Restart a stuck print spooler</span>{'\n'}
        <span className="k">Stop-Service</span> <span className="a">-Name</span> <span className="s">Spooler</span> <span className="a">-Force</span>{'\n'}
        <span className="k">Remove-Item</span> <span className="s">&quot;$env:SystemRoot\System32\spool\PRINTERS\*&quot;</span> <span className="a">-Force</span>{'\n'}
        <span className="k">Start-Service</span> <span className="a">-Name</span> <span className="s">Spooler</span>
      </code></pre>
      <ul className="dcx-run-targets" aria-live="polite">
        {runTargets.map((target, index) => (
          <li key={target.device}>
            <OsMark meta={target.meta} className="dcx-run-os" />
            <span className="dcx-run-device"><b>{target.device}</b><small>{target.meta}</small></span>
            <StatusCell status={statuses[index]} target={target} />
          </li>
        ))}
      </ul>
      <div className="dcx-run-foot">
        <span>{finished ? '3 done, 1 queued. Logged to the audit trail.' : running ? 'Running as SYSTEM on 4 devices…' : 'Ready to run on 4 devices'}</span>
        <button type="button" onClick={run} disabled={running}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" /></svg>
          {finished ? 'Run again' : 'Run as SYSTEM'}
        </button>
      </div>
    </div>
  );
}

const nextPages = [
  { href: '/identity-verification.html', title: 'Identity verification', body: 'How Nevian confirms who’s asking before it acts.' },
  { href: '/audit-trail.html', title: 'Audit trail', body: 'Every script run and ticket change, on the record.' },
  { href: '/smart-routing.html', title: 'Smart routing', body: 'Where a ticket goes when a person needs to see it.' },
];

export default function DeviceContextPage() {
  // Clean "/device-context" in the address bar (Pages serves the .html file).
  useEffect(() => {
    if (window.location.pathname.endsWith('/device-context.html')) {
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
      gsap.to(window, {
        duration: reduce ? 0 : 0.9,
        ease: 'power2.inOut',
        scrollTo: { y: target, offsetY: 68 },
      });
      window.history.pushState(null, '', raw);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return (
    <main className="scratch-page feature-page device-page">
      <ScratchNav />

      <section className="dcx-hero">
        <h1>Every request arrives <span>with the device it came from.</span></h1>
        <div className="dcx-hero-side">
          <p>Nevian looks up the laptop, desktop, or server behind each ticket and puts its owner, build, patch level, and recent activity on the ticket before anyone opens it.</p>
          <div className="dcx-actions">
            <a className="scratch-primary" href="#contact">Book a demo</a>
            <a className="scratch-secondary" href="/#how">See it resolve a request</a>
          </div>
        </div>
      </section>

      <section className="device-showcase dcx-showcase" aria-label="Fleet view">
        <FleetView />
        <p className="dcx-hint">Click any device to see what its tickets carry. Switch sources on the left.</p>
      </section>

      <section className="dcx-section" aria-labelledby="dcx-mornings">
        <header className="dcx-head">
          <h2 id="dcx-mornings">One ticket, two mornings</h2>
          <p>Same person, same problem. The only difference is what the ticket knows when it lands.</p>
        </header>
        <TwoMornings />
      </section>

      <section className="dcx-section" aria-labelledby="dcx-questions">
        <header className="dcx-head">
          <h2 id="dcx-questions">Questions your team stops asking</h2>
          <p>Every one of these came up on the slow morning. With Nevian, the answer is on the ticket before anyone reads it.</p>
        </header>
        <Questions />
      </section>

      <section className="dcx-section dcx-act" aria-labelledby="dcx-act">
        <div className="dcx-act-copy">
          <header className="dcx-head">
            <h2 id="dcx-act">Fix it from the ticket</h2>
            <p>Run a script on one device or forty, without opening a remote session. Nevian checks it against your policy and runs it as SYSTEM only on the devices in scope. Offline machines pick it up at their next check-in.</p>
          </header>
          <div className="dcx-presets">
            <h3>Saved as presets</h3>
            <ul>
              {presets.map(([name, when]) => (
                <li key={name}><span>{name}</span><time>{when}</time></li>
              ))}
            </ul>
          </div>
          <a className="dcx-link" href="/audit-trail.html">How each run is logged <ArrowIcon /></a>
        </div>
        <ScriptRun />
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
