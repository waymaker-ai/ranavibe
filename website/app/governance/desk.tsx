'use client';
import { useEffect, useRef, useState, Fragment } from 'react';
import { Download, FolderOpen, Plus, ArrowUpRight, X } from 'lucide-react';
import { Workspace } from '../assessment/workspace';
import { OpportunityPanel } from './opportunity-panel';
import { RecoveryPanel } from './recovery-panel';
import { ResultsPanel } from './results-panel';
import { Overview } from './overview';
import { Clients } from './clients';
import { AccessPlan } from './access';
import {
  client,
  demo,
  live,
  noteFor,
  setItems,
  updateNote,
  type Client,
} from './portfolio';
import { backup, fileLimit, parseFile, save } from './exchange';
const pages = [
  'Overview',
  'Opportunities',
  'SOP & risk',
  'Agent access',
  'Continuity',
  'Clients',
  'Results',
];
export function Desk() {
  const [clients, setClients] = useState<Client[]>(() => [demo()]);
  const [active, activate] = useState('sample'),
    [chosen, select] = useState('W01');
  const [tab, pick] = useState(0),
    [epoch, reset] = useState(0);
  const [creating, create] = useState(false),
    [name, setName] = useState('');
  const [dirty, mark] = useState(false),
    [message, tell] = useState('');
  const [loading, wait] = useState(false);
  const file = useRef<HTMLInputElement>(null),
    tabs = useRef<HTMLElement>(null);
  const c = clients.find((x) => x.id === active) ?? clients[0];
  const item = c.items.find((x) => x.id === chosen) ?? c.items[0];
  const current = item?.id ?? '';
  const notes = noteFor(c, current);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  function edit(next: Client) {
    setClients((prev) => prev.map((v) => (v.id === next.id ? next : v)));
    mark(true);
    tell('');
  }
  function go(index: number, id?: string) {
    if (id) select(id);
    pick(index);
    tell('');
    create(false);
    requestAnimationFrame(() => {
      tabs.current?.scrollIntoView({ block: 'start' });
      tabs.current
        ?.querySelectorAll('button')
        [index]?.focus({ preventScroll: true });
    });
  }
  function open(id: string) {
    activate(id);
    select('');
    create(false);
    tell('');
    if (tab !== 5) pick(0);
  }
  function add() {
    if (!name.trim() || clients.length >= 30) return;
    if (
      clients.some(
        (x) => x.name.trim().toLowerCase() === name.trim().toLowerCase()
      )
    ) {
      tell('Choose a different client alias.');
      return;
    }
    const next = client(crypto.randomUUID(), name.trim());
    setClients([...clients, next]);
    open(next.id);
    pick(1);
    setName('');
    mark(true);
  }
  function download(onlyOne = false) {
    try {
      const list = onlyOne ? [c] : clients;
      save(
        onlyOne ? 'Private-client.json' : 'Private-workspace.json',
        backup(list),
        'application/json'
      );
      if (!onlyOne || clients.length === 1) mark(false);
      tell(
        onlyOne
          ? 'Current client backup requested. This private file contains notes.'
          : 'Workspace download requested. It contains every client and private note. Keep it secure.'
      );
    } catch (e) {
      tell(
        e instanceof Error
          ? e.message
          : 'Please check these entries before saving.'
      );
    }
  }
  async function load(f: File) {
    if (f.size > fileLimit) {
      tell('Choose a JSON file up to 10 MB.');
      return;
    }
    wait(true);
    try {
      const parsed = parseFile(JSON.parse(await f.text()), crypto.randomUUID());
      if (!parsed.replace && clients.length >= 30) {
        tell(
          'This workspace already has 30 clients. Save it and open another.'
        );
        return;
      }
      if (
        parsed.replace &&
        dirty &&
        !window.confirm(
          'Replace the open workspace and discard unsaved changes? Cancel to save first.'
        )
      )
        return;
      const next = parsed.replace
        ? parsed.clients
        : [...clients, ...parsed.clients];
      if (new Blob([JSON.stringify(next)]).size > fileLimit)
        throw new Error('Combined file too large.');
      setClients(next);
      open(parsed.clients[0].id);
      reset((v) => v + 1);
      pick(0);
      mark(!parsed.replace);
      tell(parsed.message);
    } catch {
      tell(
        'Could not open this file. Use a valid workspace, assessment, Planner, Quote Handoff, handoff map or Fallback Studio backup with up to 100 workflows per client. Your open work is unchanged.'
      );
    } finally {
      wait(false);
    }
  }
  const shared = {
    items: c.items,
    selected: current,
    onSelect: select,
    onAssess: (id: string) => go(2, id),
  };
  return (
    <>
      <header className="gov-head">
        <div>
          <p className="cf-kicker">CoFounder · AI governance</p>
          <h1>Automation workspace</h1>
        </div>
        <a
          className="btn-secondary"
          href={live}
          target="_blank"
          rel="noreferrer"
        >
          Live Waymaker dashboard <ArrowUpRight size={17} />
        </a>
      </header>
      <fieldset disabled={loading} className="gov-filebar">
        <label>
          Current business
          <select value={c.id} onChange={(e) => open(e.target.value)}>
            {clients.map((x, i) => (
              <option key={x.id} value={x.id}>
                {i + 1} · {x.name || 'Untitled'}
                {x.sample ? ' (example)' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="gro-tools">
          <button
            aria-expanded={creating}
            disabled={clients.length >= 30}
            onClick={() => create(!creating)}
          >
            <Plus size={17} />
            New client
          </button>
          <input
            type="file"
            accept=".json,application/json"
            aria-label="Choose a workspace or planner file"
            ref={file}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void load(f);
            }}
          />
          <button onClick={() => file.current?.click()}>
            <FolderOpen size={17} />
            Open file
          </button>
          <button className="btn-primary" onClick={() => download()}>
            <Download size={17} />
            Save workspace
          </button>
        </div>
      </fieldset>
      {creating && (
        <form
          className="gov-add"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <label>
            New business or client alias
            <input
              required
              value={name}
              maxLength={64}
              placeholder="Use a short, non-sensitive label"
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button type="submit" disabled={!name.trim()} className="btn-primary">
            Create workspace
          </button>
          <button
            type="button"
            aria-label="Cancel new client"
            onClick={() => create(false)}
          >
            <X size={16} />
          </button>
        </form>
      )}
      <details className="gov-help">
        <summary>
          {dirty ? 'Unsaved changes · ' : ''}Private to this tab · Save before
          closing <span>File guide</span>
        </summary>
        <p>
          Use fictional cases or remove customer details first. Close this tab
          to clear the working copy. Save workspace downloads all clients as one
          unencrypted JSON file. Open file restores it and resets safeguard
          confirmations. Use a new client for your own data. The example stays
          marked as fictional.
        </p>
        <p>
          You can also add a CoFounder project, Waymaker Planner, Quote Handoff,
          handoff map or Fallback Studio backup as a separate draft. Prior
          approvals and live permissions never transfer. Use Clients to export a
          single client assessment or calendar.
        </p>
      </details>
      {message && (
        <p className="gro-alert" role="status">
          {message}
        </p>
      )}
      <nav ref={tabs} className="gov-nav" aria-label="Governance workspace">
        {pages.map((s, i) => (
          <button
            key={i}
            onClick={() => go(i)}
            aria-current={tab === i ? 'page' : undefined}
          >
            {s}
          </button>
        ))}
      </nav>
      <Fragment key={epoch + '-' + c.id}>
        {tab === 0 && <Overview client={c} go={go} />}
        {tab === 1 && (
          <OpportunityPanel
            {...shared}
            onChange={(rows) => edit(setItems(c, rows))}
          />
        )}
        {tab === 5 && (
          <>
            <Clients client={c} onChange={edit} all={clients} open={open} />
            <section className="gro-box gov-archive">
              <h3>Private file for {c.name || 'this client'}</h3>
              <p>
                Includes the full project and your private notes. Use the
                assessment above for a shareable copy.
              </p>
              <div className="gro-tools">
                <button onClick={() => download(true)}>
                  Save this client only
                </button>
                {clients.length > 1 && (
                  <button
                    onClick={() => {
                      if (
                        !window.confirm(
                          'Remove this client from this tab? Cancel and save first if you need a backup.'
                        )
                      )
                        return;
                      const next = clients.filter((r) => r.id !== c.id);
                      setClients(next);
                      open(next[0].id);
                      mark(true);
                    }}
                  >
                    Remove from this tab
                  </button>
                )}
              </div>
            </section>
          </>
        )}
        {tab === 6 && item && (
          <ResultsPanel
            {...shared}
            weeks={c.weeks}
            onChange={(weeks) => edit({ ...c, weeks })}
          />
        )}
        {((tab >= 2 && tab <= 4) || tab === 6) && !item && (
          <section className="gro-box">
            <h2>Choose the work to assess</h2>
            <p>Add a recurring task before setting rules or running a drill.</p>
            <button className="bare" onClick={() => go(1)}>
              Explore ideas
            </button>
          </section>
        )}
        {item && (tab === 2 || tab === 3) && (
          <div className="gov-select">
            <label>
              Selected workflow
              <select value={current} onChange={(e) => select(e.target.value)}>
                {c.items.map((t, i) => (
                  <option key={t.id} value={t.id}>
                    {i + 1} · {t.plan.title || 'Untitled'}
                  </option>
                ))}
              </select>
            </label>
            {tab === 2 && (
              <p className="gov-guard-note">
                These checks test the procedure only. Review the proposed
                permissions in Agent access. No simulation authorizes live
                actions.
              </p>
            )}
            {tab === 2 && notes.source && (
              <details>
                <summary>Imported reference · review before use</summary>
                <p>{notes.source}</p>
              </details>
            )}
          </div>
        )}
        {tab === 2 && item && (
          <Workspace
            key={item.id}
            binding={{
              plan: item.plan,
              entries: notes.entries,
              commit: (plan, entries) => {
                const next = updateNote(c, { ...notes, entries });
                edit(
                  setItems(
                    next,
                    c.items.map((x) => (x.id === item.id ? { ...x, plan } : x))
                  )
                );
              },
            }}
          />
        )}
        {tab === 3 && item && (
          <AccessPlan
            key={item.id}
            c={c}
            item={item}
            onChange={edit}
            onAssess={() => go(2)}
          />
        )}
        {tab === 4 && item && (
          <RecoveryPanel
            {...shared}
            state={c.recovery}
            onChange={(recovery) => edit({ ...c, recovery })}
          />
        )}
      </Fragment>
    </>
  );
}
