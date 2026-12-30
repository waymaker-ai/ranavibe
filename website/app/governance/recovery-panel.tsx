'use client';
import { useEffect, useRef, useState } from 'react';
import { Cable, CirclePause, Timer, UserRoundMinus } from 'lucide-react';
import {
  editLink,
  historyLimit,
  impact,
  incidentName,
  linkFor,
  maxMinutes,
  observations,
  outcome,
  recordDrill,
  scenarios,
  type RecoveryState,
  type Row,
} from './recovery';
import './recovery.css';

type Props = {
  items: Row[];
  selected: string;
  onSelect: (id: string) => void;
  state: RecoveryState;
  onChange: (state: RecoveryState) => void;
  onAssess: (id: string) => void;
};
type Incident = 'owner' | 'tools' | 'job';
const kinds = [
  {
    type: 'owner',
    label: 'Person away',
    icon: UserRoundMinus,
    instruction:
      'The primary role is unavailable. Have a different backup find the approved instructions and work without contacting that person.',
  },
  {
    type: 'tools',
    label: 'System offline',
    icon: Cable,
    instruction:
      'Use a fictional offline copy with a known revision. Set aside anything newer until the system can be reconciled.',
  },
  {
    type: 'job',
    label: 'Automation failed',
    icon: CirclePause,
    instruction:
      'Assume the run stopped after one step, with delivery unknown. Freeze retries. Match case IDs to the destination before marking anything complete.',
  },
] as const;
const display = (row: Row) =>
  row.plan.title.trim() || row.plan.id || 'Untitled workflow';
const time = (seconds: number) =>
  String(Math.floor(seconds / 60)).padStart(2, '0') +
  ':' +
  String(seconds % 60).padStart(2, '0');

function Links({ items, state, onChange, selected }: Props) {
  const link = linkFor(state, selected);
  const [minutes, setMinutes] = useState(String(link.limit));
  const [from, setFrom] = useState(link.from);
  const [notice, say] = useState('');
  const downstream = new Set(
    impact(state, items, 'job:' + selected).map((x) => x.row.id)
  );
  const modified =
    minutes !== String(link.limit) ||
    String([...from].sort()) !== String([...link.from].sort());
  return (
    <details className="gro-details">
      <summary>Dependencies and recovery target</summary>
      <p>
        Link steps that must finish first. A disruption can affect every later
        step. Circular links are unavailable.
      </p>
      <label>
        Target minutes from disruption
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max={maxMinutes}
          step="1"
          value={minutes}
          onChange={(e) => {
            setMinutes(e.target.value);
            say('');
          }}
        />
      </label>
      <fieldset className="rc-inputs">
        <legend>Required earlier workflows</legend>
        {items.length === 1 ? (
          <p>Add another workflow to test a handoff.</p>
        ) : (
          items
            .filter((r) => r.id !== selected)
            .map((r) => (
              <label className="gro-check" key={r.id}>
                <input
                  type="checkbox"
                  checked={from.includes(r.id)}
                  disabled={downstream.has(r.id)}
                  onChange={(e) => {
                    setFrom(
                      e.target.checked
                        ? [...from, r.id]
                        : from.filter((x) => x !== r.id)
                    );
                    say('');
                  }}
                />
                {display(r)}
                {downstream.has(r.id) ? ' · depends on this step' : ''}
              </label>
            ))
        )}
      </fieldset>
      <p className="gro-fine">
        Changing these settings requires fresh drills for this workflow and the
        steps that depend on it.
      </p>
      <button
        type="button"
        disabled={!modified}
        onClick={() => {
          const limit = Number(minutes);
          if (!Number.isInteger(limit) || limit < 1 || limit > maxMinutes) {
            say('Enter a whole number from 1 to 525,600.');
            return;
          }
          try {
            onChange(editLink(state, items, { id: selected, from, limit }));
            setMinutes(String(limit));
            say('Recovery map updated.');
          } catch (e) {
            say(
              e instanceof Error
                ? e.message
                : 'Check the links and time target.'
            );
          }
        }}
      >
        Apply map changes
      </button>
      <p role="status">
        {notice ||
          (modified
            ? 'The drill uses the saved map until you apply these changes.'
            : '')}
      </p>
    </details>
  );
}

type DrillProps = Pick<Props, 'items' | 'state' | 'onChange' | 'onAssess'> & {
  entry: ReturnType<typeof impact>[number];
  event: string;
};
function Drill({ state, onChange, items, onAssess, event, entry }: DrillProps) {
  const { row, link, setup } = entry;
  const { plan, id } = row;
  const [start, setStart] = useState<number | null>(null);
  const [elapsed, showTime] = useState(0);
  const [manual, setManual] = useState(false);
  const [input, enterMinutes] = useState('');
  const [checks, setChecks] = useState(observations.map(() => false));
  const [reference, setReference] = useState('');
  const [message, say] = useState('');
  const seconds = manual
    ? /^([0-9]+(\.[0-9]{1,2})?|\.[0-9]{1,2})$/.test(input)
      ? Math.ceil((Math.round(Number(input) * 100) * 60) / 100)
      : 0
    : elapsed;
  useEffect(() => {
    if (start === null) return;
    const handle = window.setInterval(
      () => showTime(Math.max(0, Math.floor((Date.now() - start) / 1000))),
      500
    );
    return () => window.clearInterval(handle);
  }, [start]);
  function record() {
    if (
      start !== null ||
      !reference.trim() ||
      seconds < 1 ||
      seconds > maxMinutes * 60 ||
      !Number.isFinite(seconds)
    )
      return;
    try {
      const next = recordDrill(state, items, {
        id,
        scenario: event,
        ref: reference.trim(),
        seconds,
        timed: !manual,
        checks,
      });
      onChange(next);
      say(
        outcome(next.drills[0]) +
          ' · Observation recorded. Save your workspace to keep the result.'
      );
      setChecks(observations.map(() => false));
      setReference('');
      showTime(0);
      enterMinutes('');
    } catch (e) {
      say(e instanceof Error ? e.message : 'Could not record this drill.');
    }
  }
  const stopped = start === null;
  return (
    <div className="gro-box">
      <p className="cf-kicker">Practice only · {link.limit} min target</p>
      <h2>Rehearse {display(row)}</h2>
      <p>
        Owner · {plan.owner || 'Unassigned'}
        <br />
        Backup · {plan.backup || 'Unassigned'}
      </p>
      <div className="gro-inset">
        <strong>Manual fallback</strong>
        <p>
          {plan.fallback ||
            'Describe how a person can finish this step safely.'}
        </p>
        {plan.check && <p>Check · {plan.check}</p>}
        {setup && (
          <p>
            <strong>{setup} before recording a drill.</strong>
          </p>
        )}
        <button type="button" className="bare" onClick={() => onAssess(id)}>
          Edit roles and fallback
        </button>
      </div>
      {!setup && (
        <>
          <p>
            Give the backup a fictional request, a duplicate and a late
            correction. Keep all live actions off. Start timing at the
            disruption, including any wait for earlier steps.
          </p>
          <div className="rc-clock">
            {manual ? (
              <label>
                Observed minutes today
                <input
                  inputMode="decimal"
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={maxMinutes}
                  value={input}
                  onChange={(e) => {
                    enterMinutes(e.target.value);
                    say('');
                  }}
                />
              </label>
            ) : (
              <>
                <span role="timer" aria-label="Elapsed minutes and seconds">
                  <Timer size={19} />
                  {time(elapsed)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    say('');
                    if (start === null) {
                      setStart(Date.now());
                      showTime(0);
                    } else {
                      showTime(
                        Math.max(0, Math.ceil((Date.now() - start) / 1000))
                      );
                      setStart(null);
                    }
                  }}
                >
                  {!stopped
                    ? 'Stop timer'
                    : elapsed
                      ? 'Restart timer'
                      : 'Start timer'}
                </button>
              </>
            )}
            {stopped && (
              <button
                type="button"
                className="bare"
                onClick={() => {
                  setManual(!manual);
                  showTime(0);
                  enterMinutes('');
                  say('');
                }}
              >
                {manual ? 'Use timer' : 'Enter minutes'}
              </button>
            )}
          </div>
          {manual && input && (!seconds || seconds > maxMinutes * 60) && (
            <p>Enter 0.01 to 525,600 minutes with up to two decimal places.</p>
          )}
          {seconds > link.limit * 60 && (
            <p>
              <strong>
                Over target. Record the result and review the delay.
              </strong>
            </p>
          )}
          <fieldset className="rc-inputs">
            <legend>Check only what you observed</legend>
            {observations.map((label, i) => (
              <label key={label} className="gro-check">
                <input
                  type="checkbox"
                  checked={checks[i]}
                  onChange={(e) => {
                    setChecks(
                      checks.map((v, j) => (i === j ? e.target.checked : v))
                    );
                    say('');
                  }}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <label>
            Evidence reference and follow-up
            <input
              maxLength={120}
              value={reference}
              placeholder="Drill 07 · verify latest revision"
              onChange={(e) => {
                setReference(e.target.value);
                say('');
              }}
            />
          </label>
          <p className="gro-fine">
            Use a fictional reference. A missed check means repair and retest.
            Record a positive duration and reference before switching views.
          </p>
          {state.drills.length === historyLimit && (
            <p>
              The log keeps the latest {historyLimit} results. Save a copy
              before replacing the oldest result.
            </p>
          )}
          <div className="gro-tools">
            <button
              type="button"
              className="btn-primary"
              disabled={
                !stopped ||
                !reference.trim() ||
                !(seconds >= 1 && seconds <= maxMinutes * 60)
              }
              onClick={record}
            >
              Record drill
            </button>
          </div>
          <p role="status">{message}</p>
        </>
      )}
    </div>
  );
}

function Exercise(props: Props & { source: Row }) {
  const { source, state, items, onSelect, onAssess } = props;
  const [kind, setKind] = useState<Incident>('job');
  const [tool, chooseTool] = useState('');
  const [target, chooseTarget] = useState(source.id);
  const practice = useRef<HTMLDivElement>(null);
  // Keep a long-open tab from reporting yesterday's drill as current.
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!state.drills.length) return;
    const update = () => refresh((n) => n + 1);
    const timer = window.setInterval(update, 60000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [state.drills.length]);
  const s = scenarios(source);
  const key =
    kind === 'tools' ? (s.tools.includes(tool) ? tool : s.tools[0]) : s[kind];
  const affected = key ? impact(state, items, key) : [];
  const current =
    affected.find((x) => x.row.id === target) ??
    affected.find((x) => x.row.id === source.id);
  const firstGap = affected.find((x) => !x.passed);
  const link = linkFor(state, source.id);
  const name = (id: string) => display(items.find((r) => r.id === id)!);
  return (
    <section className="rc-panel" aria-label="Continuity testing">
      <div className="gro-grid">
        <div className="gro-box">
          <h2>What breaks first?</h2>
          <p>
            Test a disruption with fictional work. Nothing here changes a
            person’s access, disconnects a system or runs an automation.
          </p>
          <label className="rc-source">
            Start with a workflow
            <select
              value={source.id}
              onChange={(e) => onSelect(e.target.value)}
            >
              {items.map((r) => (
                <option key={r.id} value={r.id}>
                  {display(r)}
                </option>
              ))}
            </select>
          </label>
          <div className="rc-options" role="group" aria-label="Disruption">
            {kinds.map(({ type, label, icon: Icon }) => (
              <button
                type="button"
                key={type}
                aria-pressed={kind === type}
                onClick={() => {
                  setKind(type);
                  chooseTarget(source.id);
                }}
              >
                <Icon size={18} aria-hidden />
                {label}
              </button>
            ))}
          </div>
          {kind === 'tools' && s.tools.length > 0 && (
            <label className="rc-source">
              Disconnected system
              <select
                value={key}
                onChange={(e) => {
                  chooseTool(e.target.value);
                  chooseTarget(source.id);
                }}
              >
                {s.tools.map((k) => (
                  <option key={k} value={k}>
                    {k.slice(5)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {key ? (
            <p>{kinds.find((k) => k.type === kind)!.instruction}</p>
          ) : (
            <button
              type="button"
              className="bare"
              onClick={() => onAssess(source.id)}
            >
              {kind === 'tools'
                ? 'Add systems separated by commas'
                : 'Assign the primary role'}
            </button>
          )}
          <p className="gro-fine">
            {link.limit} min target ·{' '}
            {link.from.length
              ? 'Needs ' + link.from.map(name).join(', ')
              : 'No earlier workflows linked'}
          </p>
          <Links {...props} />
        </div>
        <aside className="gro-summary" aria-live="polite">
          <div className="gro-overline">Simulated disruption</div>
          <h2>{key ? incidentName(key, items) : 'Add the missing detail'}</h2>
          {key && (
            <>
              <p>
                {affected.length} affected ·{' '}
                {affected.filter((x) => x.direct).length} direct ·{' '}
                {affected.filter((x) => !x.direct).length} downstream
              </p>
              <hr />
              <b>
                {firstGap
                  ? 'Earliest step needing attention'
                  : 'All listed steps rehearsed'}
              </b>
              {firstGap && (
                <p>
                  {display(firstGap.row)} · {firstGap.link.limit} min
                  <br />
                  {firstGap.label}
                </p>
              )}
              <p>
                {affected.filter((x) => x.passed).length} of {affected.length}{' '}
                steps passed in practice for this disruption.
              </p>
            </>
          )}
          <p className="gro-fine">
            Only mapped links and matching role or system names count.
            Individual drills cannot prove the whole chain will finish on time.
          </p>
        </aside>
      </div>
      {current && (
        <>
          <div className="gro-box">
            <h3>Which steps need a backup?</h3>
            <p>
              Review each affected step in deadline order. Select a step to test
              its backup.
            </p>
            <div className="rc-steps">
              {affected.map(({ row, link, upstream, direct, label }) => (
                <button
                  key={row.id}
                  type="button"
                  aria-pressed={row.id === current.row.id}
                  onClick={() => {
                    chooseTarget(row.id);
                    requestAnimationFrame(() => practice.current?.focus());
                  }}
                >
                  <span>{link.limit} min</span>
                  <span>
                    {display(row)}
                    <small>
                      {[
                        direct ? 'Direct disruption' : '',
                        upstream.length
                          ? 'Needs ' + upstream.map(name).join(', ')
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
          <div tabIndex={-1} ref={practice} aria-label="Selected drill">
            <Drill
              {...props}
              key={JSON.stringify([
                key,
                current.row.id,
                current.link.limit,
                current.link.from,
                link.limit,
                link.from,
              ])}
              entry={current}
              event={key}
            />
          </div>
        </>
      )}
      <div className="gro-box">
        <h3>Practice history</h3>
        <p>
          Self-reported results expire after 30 days or when the workflow or an
          earlier step changes. A pass never authorizes live work.
        </p>
        {!state.drills.length && <p>No drills recorded for this client.</p>}
        {state.drills.map((d, i) => (
          <details key={d.at + '-' + i} className="gro-details">
            <summary>
              {name(d.id)} · {outcome(d)} · {Math.floor(d.seconds / 60)}m{' '}
              {d.seconds % 60}s
            </summary>
            <p>
              {incidentName(d.scenario, items)} ·{' '}
              {new Date(d.at).toISOString().slice(0, 16).replace('T', ' ')} UTC
              · {d.timed ? 'Timer' : 'Entered time'} · {d.limit} min target
            </p>
            {d.stale && (
              <p>Original result · {outcome({ ...d, stale: false }, d.at)}</p>
            )}
            <p>{d.ref}</p>
            {observations.map((o, index) => (
              <p key={o}>
                <strong>{d.checks[index] ? 'Observed' : 'Unconfirmed'}</strong>{' '}
                · {o}
              </p>
            ))}
          </details>
        ))}
      </div>
    </section>
  );
}
export function RecoveryPanel(props: Props) {
  const source =
    props.items.find((i) => i.id === props.selected) ?? props.items[0];
  if (!source)
    return (
      <div className="gro-box">
        <h2>Start a continuity test</h2>
        <p>Add a workflow and assign a backup to rehearse a disruption.</p>
      </div>
    );
  return (
    <Exercise key={source.id} {...props} selected={source.id} source={source} />
  );
}
