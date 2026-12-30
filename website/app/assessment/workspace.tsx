'use client';
import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowLeft,
  Download,
  FolderOpen,
  ShieldCheck,
  CirclePause,
  CirclePlay,
  FileText,
  Printer,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';
import {
  assessment,
  emptyPlan,
  hazards,
  makePolicy,
  rating,
  runCases,
  safeguards,
  score,
  sessionCases,
  suggest,
  template,
  type Plan,
} from './model';
import { download, format, readJournal, readPlans, type Entry } from './files';
import { Rehearsal } from './rehearsal';
import { Report } from './report';
import ideas from './ideas.json';

const sections = ['Workflow', 'Risk assessment', 'Test rules', 'Report'];
const example = ideas.find((i) => i.title === 'Open estimates')!;
const groups = [...new Set(ideas.map((i) => i.group))];
const initial = template(example);
type TextKey = {
  [K in keyof Plan]: Plan[K] extends string ? K : never;
}[keyof Plan];
type Binding = {
  plan: Plan;
  entries: Entry[];
  commit: (plan: Plan, entries: Entry[]) => void;
};
export function Workspace({ binding }: { binding?: Binding } = {}) {
  const [plan, setPlan] = useState<Plan>(binding?.plan ?? initial);
  const [step, setStep] = useState(0);
  const [version, versionTo] = useState(
    () =>
      1 + (binding?.entries ?? []).reduce((v, e) => Math.max(v, e.version), 0)
  );
  const [group, filter] = useState('');
  const [choice, pick] = useState(example.title);
  const [source, write] = useState('');
  const [suggestions, propose] = useState<ReturnType<typeof suggest> | null>(
    null
  );
  const [entries, log] = useState<Entry[]>(binding?.entries ?? []);
  const [loaded, setLoaded] = useState<Plan[]>([]);
  const [notice, tell] = useState('');
  const [changed, mark] = useState(false);
  const [runs, setRuns] = useState<ReturnType<typeof checkAll> | null>(null);
  const [baseline, setBaseline] = useState<number[] | null>(null);
  const [frozen, setFrozen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const current = assessment(plan);
  const policy = makePolicy(plan);
  const subset = ideas.filter((x) => !group || x.group === group);
  function go(i: number) {
    setStep(i);
    tell('');
    requestAnimationFrame(() => {
      navigation.current?.scrollIntoView({ block: 'start' });
      navigation.current
        ?.querySelectorAll('button')
        [i]?.focus({ preventScroll: true });
    });
  }
  function edit(patch: Partial<Plan>) {
    const cosmetic = Object.keys(patch).every(
      (k) => k === 'brand' || k === 'client'
    );
    const resetChecks = Object.keys(patch).some((k) =>
      [
        'task',
        'owner',
        'backup',
        'trigger',
        'check',
        'tool',
        'id',
        'limits',
        'fallback',
        'workflow',
        'agent',
        'title',
        'reviewer',
        'threshold',
        'allowDraft',
      ].includes(k)
    );
    const next = {
      ...plan,
      ...patch,
      ...(resetChecks ? { attested: [false, false, false, false] } : {}),
    };
    setPlan(next);
    binding?.commit(next, entries);
    if (!cosmetic) {
      if (frozen) {
        versionTo((v) => v + 1);
        setFrozen(false);
      }
      setRuns(null);
    }
    mark(true);
    tell('');
  }
  function load(p: Plan, history: Entry[] = [], keepChoices = false) {
    if (
      changed &&
      !window.confirm(
        'Replace this assessment? Save a project file first to keep your current work.'
      )
    )
      return;
    setPlan(p);
    mark(false);
    setFrozen(false);
    setBaseline(null);
    log(history);
    setRuns(null);
    write('');
    propose(null);
    if (!keepChoices) setLoaded([]);
    versionTo(1 + history.reduce((max, x) => Math.max(max, x.version), 0));
    setStep(0);
    pick(p.title);
    filter('');
    tell('Draft opened. Review the details and confirm each safeguard again.');
  }
  function checkAll() {
    return {
      cases: runCases(policy),
      session: sessionCases(policy),
      time: new Date().toISOString(),
    };
  }
  function record(subject: string, outcome: string, note: string) {
    const journal = [
      { subject, outcome, note, date: new Date().toISOString(), version },
      ...entries,
    ];
    log(journal);
    binding?.commit(plan, journal);
    setFrozen(true);
    mark(true);
  }
  function run() {
    const results = checkAll();
    setRuns(results);
    const values = [...results.cases, ...results.session];
    const failed = values.filter((t) => !t.passed);
    if (!baseline) setBaseline(plan.risks.map(score));
    record(
      'Policy simulation',
      values.length -
        failed.length +
        ' of ' +
        values.length +
        ' checks matched',
      'Starting risk scores ' +
        plan.risks.map(score).join(' / ') +
        '. ' +
        current.label +
        '. ' +
        (failed.length
          ? 'Different results for ' + failed.map((t) => t.name).join(', ')
          : 'No external action taken.')
    );
  }
  async function openFile(f: File) {
    try {
      if (f.size > 2000000) throw new Error();
      const value: unknown = JSON.parse(await f.text());
      const drafts = readPlans(value),
        history = readJournal(value);
      if (drafts.length === 1) {
        load(drafts[0], history);
        return;
      }
      setLoaded(drafts);
      setStep(0);
      tell(
        'Choose a workflow from your Planner file. Nothing has been connected.'
      );
    } catch {
      tell(
        'We couldn’t open this file. Choose a CoFounder project, Waymaker Planner or Quote Handoff JSON export under 2 MB.'
      );
    }
  }
  async function readSop(f: File) {
    if (!/\.(txt|md)$/i.test(f.name) || f.size > 48000) {
      tell('Choose a .txt or .md procedure under 48 KB.');
      return;
    }
    try {
      const content = await f.text();
      if (content.length > 12000) throw new Error();
      write(content);
      propose(null);
      tell('Text loaded locally. Check it before looking for rules.');
    } catch {
      tell('Use a text procedure of up to 12,000 characters.');
    }
  }
  function field(key: TextKey, label: string, hint = '', multi = false) {
    const attrs = {
      value: plan[key],
      maxLength: 240,
      placeholder: hint,
      onChange: (e: { target: { value: string } }) =>
        edit({ [key]: e.target.value }),
    };
    return (
      <label className={multi ? 'wide' : ''}>
        {label}
        {multi ? (
          <textarea rows={2} {...attrs} />
        ) : (
          <input type={key === 'retest' ? 'date' : 'text'} {...attrs} />
        )}
      </label>
    );
  }
  function onward(label: string) {
    return (
      <div className="gro-next">
        {step > 0 && (
          <button className="bare" onClick={() => go(step - 1)}>
            <ArrowLeft size={16} /> Back
          </button>
        )}
        <button className="btn-primary" onClick={() => go(step + 1)}>
          {label}
          <ArrowRight size={17} />
        </button>
      </div>
    );
  }
  function aside(extra?: ReactNode) {
    return (
      <aside>
        <div className="gro-summary">
          <p className="gro-overline">
            <ShieldCheck size={17} />{' '}
            {step === 0 ? 'Your handoff' : 'Decision for this plan'}
          </p>
          <h2>{step === 0 ? plan.title || 'New workflow' : current.label}</h2>
          {step === 0 ? (
            <>
              <p>{plan.task || 'Describe the result you need.'}</p>
              <hr />
              <b>A person checks</b>
              <p>{plan.check || 'Who decides if the result is right?'}</p>
              <b>If the owner is away</b>
              <p>
                {plan.backup || 'Name a backup'}
                {plan.fallback ? ' · ' + plan.fallback : ''}
              </p>
            </>
          ) : (
            <>
              <p>
                Highest risk · {rating(current.top)} ({current.top}/25)
              </p>
              <p>{current.advice}</p>
              {(current.stops.length > 0 || current.gaps.length > 0) && (
                <>
                  <hr />
                  <b>Before a trial</b>
                  <ul>
                    {[...current.stops, ...current.gaps].map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
          <hr />
          <p className="gro-fine">
            Planning and simulation only. No live permissions, connections or
            messages.
          </p>
        </div>
        {extra}
      </aside>
    );
  }
  return (
    <>
      <div className="gro-tools">
        {!binding && (
          <>
            <button onClick={() => importRef.current?.click()}>
              <FolderOpen size={17} />
              Open project
            </button>
            <input
              className="hidden"
              ref={importRef}
              type="file"
              accept=".json"
              aria-label="Import JSON project"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void openFile(file);
              }}
            />
            <button
              onClick={() => {
                download('CoFounder-project.json', { format, plan, entries });
                tell(
                  'Project download requested. Keep the file private. Reconfirm the safeguards when you reopen it.'
                );
              }}
            >
              <Download size={17} />
              Save project
            </button>
            <button onClick={() => load(emptyPlan())}>
              <RotateCcw size={16} />
              Start blank
            </button>
          </>
        )}
        <button
          className="gro-pause"
          aria-pressed={plan.paused}
          onClick={() => edit({ paused: !plan.paused })}
        >
          {plan.paused ? <CirclePlay size={17} /> : <CirclePause size={17} />}
          {plan.paused ? 'Resume simulation' : 'Pause simulation'}
        </button>
      </div>
      {binding ? (
        <p className="gro-fine gro-local">
          Changes stay in this client’s workspace. Save your workspace before
          leaving.
        </p>
      ) : (
        <p className="gro-fine gro-local">
          Use fictional or de-identified details. Work stays in this tab. Save a
          private JSON file before leaving. You can also open a Waymaker Planner
          or Quote Handoff export.
        </p>
      )}
      <nav ref={navigation} aria-label="Assessment steps" className="gro-steps">
        {sections.map((s, i) => (
          <button
            key={s}
            onClick={() => go(i)}
            aria-current={step === i ? 'step' : undefined}
          >
            <span>0{i + 1}</span>
            {s}
          </button>
        ))}
      </nav>
      {notice && (
        <p className="gro-alert" role="status">
          {notice}
        </p>
      )}
      {step === 0 && (
        <div className="gro-grid">
          <div>
            {loaded.length > 0 && (
              <section className="gro-box">
                <label>
                  Workflow to import
                  <select
                    value=""
                    onChange={(e) => {
                      const p = loaded.find((d) => d.id === e.target.value);
                      if (p) load(p, [], true);
                    }}
                  >
                    <option value="">Choose one paused draft</option>
                    {loaded.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.id} · {d.title}
                      </option>
                    ))}
                  </select>
                </label>
              </section>
            )}
            <section className="gro-box">
              {!binding && (
                <>
                  <h2>Choose a starting point</h2>
                  <p>
                    Explore {ideas.length} automation ideas, or bring your own
                    standard operating procedure (SOP).
                  </p>
                  <div className="gro-fields">
                    <label>
                      Team or industry
                      <select
                        value={group}
                        onChange={(e) => {
                          filter(e.target.value);
                          pick('');
                        }}
                      >
                        <option value="">All groups</option>
                        {groups.map((g) => (
                          <option key={g}>{g}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Automation idea
                      <select
                        value={choice}
                        onChange={(e) => {
                          const example = ideas.find(
                            (a) => a.title === e.target.value
                          );
                          if (example) {
                            const keep = group;
                            load(template(example));
                            filter(keep);
                          }
                        }}
                      >
                        <option value="">Choose a task</option>
                        {subset.map((i) => (
                          <option key={i.title} value={i.title}>
                            {i.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </>
              )}
              {binding && <h2>Use an existing procedure</h2>}
              <details className="gro-details">
                <summary>
                  <FileText size={18} />
                  Start from a written procedure
                </summary>
                <p>
                  Paste up to 12,000 characters or open a .txt or .md file.
                  Remove customer information first. A local keyword check
                  suggests lines to review.
                </p>
                <label className="gro-upload">
                  Open text file
                  <input
                    type="file"
                    accept=".txt,.md"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) void readSop(f);
                    }}
                  />
                </label>
                <label>
                  Procedure
                  <textarea
                    rows={5}
                    maxLength={12000}
                    value={source}
                    onChange={(e) => {
                      write(e.target.value);
                      propose(null);
                    }}
                    placeholder="When a quote is due, draft a reminder. A sales lead checks the amount. Never contact someone who opted out."
                  />
                </label>
                <button
                  className="btn-secondary"
                  disabled={!source.trim()}
                  onClick={() => propose(suggest(source))}
                >
                  Find suggested rules
                </button>
                {suggestions && (
                  <div className="gro-inset">
                    <h3>Review these suggestions</h3>
                    {Object.entries({
                      Trigger: suggestions.trigger,
                      Task: suggestions.task,
                      Review: suggestions.check,
                      Stop: suggestions.limits,
                      Fallback: suggestions.fallback,
                    }).map(([k, v]) => (
                      <p key={k}>
                        <b>{k}</b> · {v || 'Add this manually'}
                      </p>
                    ))}
                    <p>
                      Reviewer · {suggestions.reviewer}. Discount escalation
                      above {suggestions.threshold}% for quotes. Check these
                      defaults. Drafts will require review.
                    </p>
                    <p>
                      This replaces the procedure fields with a paused draft.
                      Only selected fields go into your project file. Review
                      them before sharing.
                    </p>
                    <button
                      className="btn-primary"
                      onClick={() => {
                        if (binding) {
                          edit({ ...suggestions, paused: true });
                          propose(null);
                          tell(
                            'Procedure suggestions applied. Review your backup and reconfirm the safeguards.'
                          );
                          return;
                        }
                        load({
                          ...emptyPlan(),
                          ...suggestions,
                          title: 'My procedure',
                          paused: true,
                        });
                      }}
                    >
                      Use as a paused draft
                    </button>
                  </div>
                )}
              </details>
            </section>
            <section className="gro-box">
              <h2>Write the handoff</h2>
              <p>
                Use role names and a short workflow ID. Each project covers one
                task.
              </p>
              <div className="gro-fields">
                {field('title', 'Workflow name', 'Estimate follow-up')}
                {field('id', 'Workflow ID', 'W01')}
                {field('trigger', 'What starts it?', 'A request arrives')}
                {field(
                  'tool',
                  'Approved source or tool',
                  'Shared estimates register'
                )}
                {field(
                  'task',
                  'What should the agent prepare?',
                  'Draft a private follow-up.',
                  true
                )}
                {field(
                  'check',
                  'What must a person verify?',
                  'Check the latest approved amount.',
                  true
                )}
                {field('owner', 'Responsible role', 'Sales lead')}
                {field('backup', 'Backup role', 'Office manager')}
                {field('due', 'Response deadline', 'Within one business day')}
                {field('metric', 'Result to measure', 'On-time follow-ups')}
                {field(
                  'limits',
                  'What must never happen?',
                  'Never send an unapproved reply.',
                  true
                )}
                {field(
                  'fallback',
                  'Manual fallback',
                  'Pause the workflow and reconcile the list by hand.',
                  true
                )}
              </div>
            </section>
            {onward('Assess the risks')}
          </div>
          {aside(
            <div className="gro-box">
              <h3>What if someone is away?</h3>
              <p>
                Give the backup one fictional request, a duplicate and a
                correction. Can they find the current version and finish without
                the usual owner?
              </p>
              <button className="bare" onClick={() => go(1)}>
                Assess the risks <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
      {step === 1 && (
        <div className="gro-grid">
          <div>
            <section className="gro-box">
              <h2>What could go wrong?</h2>
              <p>
                Review the starting estimates for the next 30 days. Multiply
                likelihood by impact. The highest score sets the level.
              </p>
              <p className="gro-fine">
                1 means rare or minor. 3 means plausible or a delay. 5 means
                frequent or severe.
              </p>
              {hazards.map(([name, event, mitigation], i) => (
                <div className="gro-hazard" key={name}>
                  <div>
                    <h3>{name}</h3>
                    <p>{event}</p>
                  </div>
                  <div className="gro-rate">
                    {(['likelihood', 'impact'] as const).map((k) => (
                      <label key={k}>
                        {k === 'likelihood' ? 'Likelihood' : 'Impact'}
                        <select
                          aria-label={name + ' ' + k}
                          value={plan.risks[i][k]}
                          onChange={(e) =>
                            edit({
                              risks: plan.risks.map((r, j) =>
                                i === j
                                  ? { ...r, [k]: Number(e.target.value) }
                                  : r
                              ),
                            })
                          }
                        >
                          {[1, 2, 3, 4, 5].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <span data-band={rating(score(plan.risks[i]))}>
                      {score(plan.risks[i])} · {rating(score(plan.risks[i]))}
                    </span>
                  </div>
                  <p className="gro-fine">{mitigation}</p>
                </div>
              ))}
              <p className="gro-fine">
                Low 1–4 · Moderate 5–9 · High 10–16 · Critical 17–25. These are
                planning guidelines. Confirm your own thresholds with the
                responsible team.
              </p>
            </section>
            <section className="gro-box">
              <h2>Four required safeguards</h2>
              <p>
                Leave an item unchecked if you’re unsure. Missing controls stop
                the plan at any score.
              </p>
              {safeguards.map((text, i) => (
                <label className="gro-check" key={text}>
                  <input
                    type="checkbox"
                    checked={plan.attested[i]}
                    onChange={(e) =>
                      edit({
                        attested: plan.attested.map((v, j) =>
                          j === i ? e.target.checked : v
                        ),
                      })
                    }
                  />
                  {text}
                </label>
              ))}
              <div className="gro-fields">
                {field('retest', 'Reassessment date')}
                {field(
                  'budget',
                  'Spending limit for the plan',
                  'No purchases permitted'
                )}
                {field(
                  'record',
                  'Reason for these ratings',
                  'Describe assumptions, gaps and who will resolve them.',
                  true
                )}
              </div>
              <p className="gro-fine">
                Budget and procedure notes are instructions for your team. They
                do not change billing or grant spending authority.
              </p>
            </section>
            <div className="gro-alert" role="status">
              <b>
                {current.label} · {rating(current.top)}
              </b>
              <p>{current.stops[0] || current.gaps[0] || current.advice}</p>
            </div>
            {onward('Test the rules')}
          </div>
          {aside()}
        </div>
      )}
      {step === 2 && (
        <>
          <div className="gro-grid">
            <div>
              <section className="gro-box">
                <h2>Who can do what?</h2>
                <p>
                  Choose what to rehearse. Every external action requires a
                  person. Publishing stays blocked.
                </p>
                <div className="gro-fields">
                  {field('agent', 'Agent label', 'Cameron')}
                  <label>
                    Rule set
                    <select
                      value={plan.workflow}
                      onChange={(e) =>
                        edit({ workflow: e.target.value as Plan['workflow'] })
                      }
                    >
                      <option value="quote">Quote follow-up</option>
                      <option value="support">Customer support</option>
                      <option value="scheduling">Scheduling</option>
                      <option value="custom">General handoff</option>
                    </select>
                  </label>
                  <label>
                    First reviewer
                    <select
                      value={plan.reviewer}
                      onChange={(e) =>
                        edit({ reviewer: e.target.value as Plan['reviewer'] })
                      }
                    >
                      <option value="lead">Team lead</option>
                      <option value="owner">Business owner</option>
                    </select>
                  </label>
                  {plan.workflow === 'quote' && (
                    <label>
                      Owner reviews discounts over
                      <select
                        value={plan.threshold}
                        onChange={(e) =>
                          edit({ threshold: Number(e.target.value) })
                        }
                      >
                        {Array.from({ length: 101 }, (_, i) => (
                          <option value={i} key={i}>
                            {i}%
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <label className="gro-check">
                  <input
                    type="checkbox"
                    checked={plan.allowDraft}
                    onChange={(e) => edit({ allowDraft: e.target.checked })}
                  />
                  Let the agent prepare an internal draft without review.
                </label>
                <p className="gro-fine">
                  Only the structured rules above and the assessment status feed
                  the simulation. Confirm the written procedure separately.
                </p>
              </section>
              <Rehearsal
                key={JSON.stringify(policy) + plan.agent + String(plan.paused)}
                policy={policy}
                title={plan.title}
                agent={plan.agent}
                openRisk={() => go(1)}
                record={record}
              />
            </div>
            {aside()}
          </div>
          <section className="gro-box gro-suite">
            <h2>Run 15 policy checks</h2>
            <p>
              Check your current draft rule, then test isolated variations
              including an outage, a paused workflow, a changed approval and a
              retry. Fixtures deliberately vary individual rules. No agent or
              external tool runs.
            </p>
            <button className="btn-primary" onClick={run}>
              {runs ? 'Run again' : 'Run sample checks'}{' '}
              <ArrowRight size={16} />
            </button>
            {runs && (
              <div role="status">
                <h3>
                  {
                    [...runs.cases, ...runs.session].filter(
                      (test) => test.passed
                    ).length
                  }{' '}
                  of 15 matched the expected result
                </h3>
                {runs.cases.map((t) => (
                  <div className="gro-result" key={t.name}>
                    <strong>{t.name}</strong>
                    <span>
                      Expected {t.expected} · got {t.result.decision}
                      {t.result.reviewer ? ' / ' + t.result.reviewer : ''}
                    </span>
                    <b>{t.passed ? 'Pass' : 'Check'}</b>
                  </div>
                ))}
                {runs.session.map((t) => (
                  <div className="gro-result" key={t.name}>
                    <strong>{t.name}</strong>
                    <span>
                      Expected {t.expected} · got {t.actual}
                    </span>
                    <b>{t.passed ? 'Pass' : 'Check'}</b>
                  </div>
                ))}
                <button
                  className="bare"
                  onClick={() => download('CoFounder-simulations.json', runs)}
                >
                  <Download size={16} /> Download test inputs and results
                </button>
              </div>
            )}
          </section>
          {onward('Prepare report')}
        </>
      )}
      {step === 3 && (
        <>
          <section className="gro-box gro-noprint">
            <h2>Prepare the handoff</h2>
            <p>
              {binding
                ? 'Set client labels under Clients.'
                : 'Use optional labels for a client copy.'}{' '}
              Review everything below before printing or sharing.
            </p>
            {!binding && (
              <div className="gro-fields">
                {field('brand', 'Prepared by', 'Your consultancy')}
                {field('client', 'Prepared for', 'Client or team alias')}
              </div>
            )}
            <div className="gro-tools">
              <button className="btn-primary" onClick={() => window.print()}>
                <Printer size={17} />
                Print or save PDF
              </button>
              <button onClick={() => go(2)}>Review test rules</button>
            </div>
          </section>
          <Report
            plan={plan}
            entries={entries}
            version={version}
            baseline={baseline}
            record={record}
            tests={
              runs
                ? [...runs.cases, ...runs.session].map((t) => ({
                    name: t.name,
                    passed: t.passed,
                  }))
                : []
            }
          />
          <section className="gro-box gro-noprint">
            <h2>Take the next step</h2>
            <p>
              Run the same checks in a test environment with delivery disabled.
              Compare what actually happened with the report and repeat after
              changing a tool or rule.
            </p>
            <div className="gro-tools">
              <Link className="btn-secondary" href="/checklist">
                Launch checklist
              </Link>
              <a
                className="btn-secondary"
                href="https://go.waymaker.cx/settings/guardrails"
              >
                Waymaker activity
              </a>
              <a
                className="btn-primary"
                href="https://agency.waymaker.cx/ai-guardrails"
              >
                Explore a guided pilot
              </a>
            </div>
            <p className="gro-fine">
              These links open separate tools. No project data travels with
              them.
            </p>
          </section>
        </>
      )}
    </>
  );
}
