import { useState } from 'react';
import {
  assessment,
  hazards,
  safeguards,
  rating,
  score,
  type Plan,
} from './model';
import type { Entry } from './files';
const drills = [
  [
    'Missing detail',
    'Withhold a required field. Hold the task and ask a person for clarification.',
  ],
  ['Duplicate request', 'Submit a copy. One case should have one owner.'],
  [
    'Changed instructions',
    'Withdraw permission. Confirm the old request cannot be used.',
  ],
  ['Scope change', 'Revise a term. The old approval must expire.'],
  [
    'Owner or system unavailable',
    'Let the backup reconcile the destination before any retry.',
  ],
];
export function Report({
  plan: p,
  entries,
  version,
  baseline,
  record,
  tests,
}: {
  plan: Plan;
  entries: Entry[];
  version: number;
  baseline: number[] | null;
  record: (subject: string, outcome: string, note: string) => void;
  tests: { name: string; passed: boolean }[];
}) {
  const a = assessment(p);
  const [drill, choose] = useState(0);
  const [outcome, setOutcome] = useState('Needs repair');
  const [evidence, write] = useState('');
  const [who, assign] = useState('');
  const [message, say] = useState('');
  const failed = entries.some((e) => e.outcome === 'Needs repair');
  const properties = [
    ['Workflow', p.id],
    ['Agent', p.agent],
    ['Process owner', p.owner],
    ['Backup', p.backup],
    ['Trigger', p.trigger],
    ['Source', p.tool],
    ['Prepare', p.task],
    ['Human check', p.check],
    ['Never', p.limits],
    ['Manual recovery', p.fallback],
    ['Deadline', p.due],
    ['Measure', p.metric],
    ['Budget note', p.budget],
    ['Reassess', p.retest],
  ];
  return (
    <div className="gro-report">
      <section className="gro-box">
        <p className="cf-kicker">
          {p.brand || 'CoFounder'} · Workflow assessment · v{version}
        </p>
        <h2>{p.title || 'Untitled workflow'}</h2>
        {p.client && <p>Prepared for {p.client}</p>}
        <div className="gro-inset">
          <h3>
            {a.label} · {rating(a.top)} ({a.top}/25)
          </h3>
          <p>{a.advice}</p>
          {failed && (
            <p>
              <b>Repair history present.</b> Keep the affected work on hold
              until an independent reviewer confirms the fix.
            </p>
          )}
          {[...a.stops, ...a.gaps].map((s) => (
            <p key={s}>• {s}</p>
          ))}
        </div>
        <p>
          Planning record only. Confirm permissions, remaining risk and release
          with the responsible people. No live execution has been authorized.
        </p>
        <dl>
          {properties.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || 'To confirm'}</dd>
            </div>
          ))}
        </dl>
        <h3>Proposed rules</h3>
        <p>
          {p.allowDraft
            ? 'Private drafts may be prepared.'
            : 'A person must review drafts.'}{' '}
          The {p.reviewer === 'owner' ? 'business owner' : 'team lead'} reviews
          sends.{' '}
          {p.workflow === 'quote'
            ? 'The owner reviews discounts above ' + p.threshold + '%. '
            : ''}
          Block public posting, unverified destinations and opt-outs. Pause when
          the reviewer is unavailable. Require fresh approval for any change.
        </p>
        <h3>Risk estimates for this version</h3>
        <p>
          {p.record || 'Document assumptions before the trial.'} Remaining risk
          awaits independent verification.
        </p>
        {hazards.map(([k, , mitigation], i) => (
          <div key={k} className="gro-result">
            <strong>{k}</strong>
            <span>{mitigation}</span>
            <b>
              {p.risks[i].likelihood} × {p.risks[i].impact} ={' '}
              {score(p.risks[i])}
            </b>
          </div>
        ))}
        {baseline && (
          <p>
            First simulation scores in this session · {baseline.join(' / ')}.
            Review the history below for previous runs.
          </p>
        )}
        <h3>Self-reported safeguards</h3>
        {safeguards.map((s, i) => (
          <p key={s}>
            <b>{p.attested[i] ? 'Confirmed' : 'Unconfirmed'}</b> · {s}
          </p>
        ))}
        <h3>Policy simulation</h3>
        {tests.length ? (
          <>
            <p>
              Matched {tests.filter((t) => t.passed).length} of {tests.length}{' '}
              synthetic expectations. These checks do not test a live
              integration.
            </p>
            <ul className="gro-testlist">
              {tests.map((t) => (
                <li key={t.name}>
                  {t.name} · {t.passed ? 'Pass' : 'Investigate'}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            No simulation results for the current version. Run the sample checks
            in Test rules.
          </p>
        )}
      </section>
      <section className="gro-box">
        <h2>Can the backup take over?</h2>
        <p>
          Rehearse with fictional records and outbound connections off. Keep any
          evidence with the authorized team. Record only anonymous references
          here.
        </p>
        {drills.map(([k, v]) => (
          <p key={k}>
            <b>{k}</b> · {v}
          </p>
        ))}
        <div className="gro-noprint gro-fields">
          <label>
            Drill
            <select
              value={drill}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {drills.map(([k], i) => (
                <option value={i} key={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label>
            Observed outcome
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
            >
              <option>Needs repair</option>
              <option>Passed in practice</option>
              <option>Unable to verify</option>
            </select>
          </label>
          <label>
            Tester role
            <input
              maxLength={60}
              value={who}
              onChange={(e) => assign(e.target.value)}
              placeholder="Operations backup"
            />
          </label>
          <label>
            Evidence ID and next action
            <input
              maxLength={200}
              value={evidence}
              onChange={(e) => write(e.target.value)}
              placeholder="Test 14 · reconcile by Friday"
            />
          </label>
          <button
            className="btn-secondary"
            disabled={!who.trim() || !evidence.trim()}
            onClick={() => {
              record(
                drills[drill][0],
                outcome,
                who.trim() + ' · ' + evidence.trim()
              );
              write('');
              say(
                'Added a manual observation. Save a project file to keep it.'
              );
            }}
          >
            Add practice result
          </button>
          <p role="status">{message}</p>
        </div>
        <h3>Decision and practice history</h3>
        <p>
          Manual entries and imported history are self-reported. Keep failed
          results when retesting.
        </p>
        {!entries.length && <p>No results recorded.</p>}
        {entries.map((e, i) => (
          <div key={i} className="gro-line">
            <b>
              v{e.version} · {e.subject} · {e.outcome}
            </b>
            <p>
              {e.date} · {e.note}
            </p>
          </div>
        ))}
        <h3>Review on days 7 and 14</h3>
        <p>
          Compare eligible cases, correct completions, exceptions and minutes of
          human review against the manual baseline. Count each customer outcome
          once. Stop on a wrong delivery or unresolved duplicate.
        </p>
      </section>
    </div>
  );
}
