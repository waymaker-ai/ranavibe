'use client';
import { useRef, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Opportunity } from './opportunities';
import {
  compareWeeks,
  counts,
  discrete,
  lastSunday,
  maxFigure,
  metrics,
  readWeeks,
  results,
  type Week,
} from './results';
import './results.css';

type Props = {
  items: Opportunity[];
  selected: string;
  onSelect: (id: string) => void;
  weeks: Week[];
  onChange: (weeks: Week[]) => void;
};
const hours = (n: number | null) =>
  n === null ? 'Unknown' : n.toLocaleString('en-US') + ' h';
const usd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const rate = (n: number | null) => (n === null ? 'No cases' : n + '%');

function Ledger({
  items,
  weeks,
  onChange,
  item,
}: Props & { item: Opportunity }) {
  const [editing, edit] = useState<Week | 'create' | null>(null);
  const [message, tell] = useState('');
  const [expanded, expand] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const start = useRef<HTMLDivElement>(null);
  const {
    rows,
    window: recent,
    observed: o,
    planned,
  } = compareWeeks(weeks, item);
  const existing = editing && editing !== 'create' ? editing : null;
  function open(value: Week | 'create') {
    edit(value);
    tell('');
    requestAnimationFrame(() => {
      if (form.current?.contains(document.activeElement)) return;
      form.current?.scrollIntoView({ block: 'start' });
      form.current
        ?.querySelector<HTMLInputElement>(
          value === 'create' ? '[name=week]' : '[name=version]'
        )
        ?.focus({ preventScroll: true });
    });
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const fields = new FormData(e.currentTarget);
      const next: Record<string, unknown> = {
        id: item.id,
        week: existing?.week ?? fields.get('week'),
        version: fields.get('version'),
        proof: fields.get('proof'),
        lesson: fields.get('lesson'),
      };
      for (const k of counts) {
        const v = fields.get(k);
        if (typeof v !== 'string' || !v.trim())
          throw new Error('Complete each count, using 0 for known zeros.');
        next[k] = Number(v);
      }
      const updated = existing
        ? weeks.map((w) =>
            w.id === item.id && w.week === existing.week ? next : w
          )
        : [next, ...weeks];
      onChange(readWeeks(updated, items));
      edit(null);
      tell('Recorded in this tab. Save the workspace to keep your results.');
      requestAnimationFrame(() => {
        if (!form.current) start.current?.focus();
      });
    } catch (err) {
      tell(err instanceof Error ? err.message : 'Check these figures.');
    }
  }
  function remove() {
    if (
      !existing ||
      !window.confirm(
        'Remove the result for the week ending ' +
          existing.week +
          '? Save a backup first if needed.'
      )
    )
      return;
    onChange(weeks.filter((w) => w.id !== item.id || w.week !== existing.week));
    edit(null);
    tell('Week removed from this tab.');
  }
  return (
    <div className="wr-ledger" ref={start} tabIndex={-1}>
      <div className="wr-title">
        <h3>{item.plan.title || 'Untitled workflow'}</h3>
        {editing === null && (
          <button className="btn-primary" onClick={() => open('create')}>
            <Plus size={16} />
            Record a week
          </button>
        )}
      </div>
      {message && !editing && (
        <p className="gro-inset" role="status">
          {message}
        </p>
      )}
      {editing && (
        <form
          ref={form}
          key={existing?.week ?? 'new'}
          onSubmit={submit}
          className="gro-inset"
        >
          <h3>
            {existing ? 'Correct a weekly result' : 'Record a completed week'}
          </h3>
          <p>
            Count each case once, including unresolved requests. Count every
            attempt separately. Review and correction time belongs in the human
            total.
          </p>
          <div className="gro-fields">
            <label>
              Week ending Sunday
              <input
                type="date"
                name="week"
                required
                readOnly={!!existing}
                max={lastSunday()}
                defaultValue={existing?.week ?? lastSunday()}
              />
            </label>
            <label>
              Procedure version
              <input
                name="version"
                required
                maxLength={240}
                defaultValue={existing?.version}
                placeholder="SOP 1.2"
              />
            </label>
            {counts.map((k) => (
              <label key={k}>
                {metrics[k]}
                <input
                  type="number"
                  name={k}
                  required
                  min={0}
                  step={discrete(k) ? 1 : 'any'}
                  max={maxFigure}
                  defaultValue={existing?.[k]}
                  inputMode={discrete(k) ? 'numeric' : 'decimal'}
                />
              </label>
            ))}
            <label>
              Evidence reference only
              <input
                name="proof"
                required
                maxLength={240}
                defaultValue={existing?.proof}
                placeholder="Review 12"
              />
            </label>
            <label>
              Finding and next action
              <input
                name="lesson"
                required
                maxLength={240}
                defaultValue={existing?.lesson}
                placeholder="Reconcile unmatched cases"
              />
            </label>
          </div>
          <p className="gro-fine">
            Use only role labels and anonymous references. Enter zero only for a
            measured zero. Keep source records with the team.
          </p>
          {message && <p role="alert">{message}</p>}
          <div className="gro-tools">
            <button type="submit" className="btn-primary">
              {existing ? 'Update result' : 'Record result'}
            </button>
            <button
              type="button"
              onClick={() => {
                edit(null);
                tell('');
              }}
            >
              Cancel
            </button>
            {existing && (
              <button type="button" className="bare" onClick={remove}>
                <Trash2 size={15} />
                Remove week
              </button>
            )}
          </div>
        </form>
      )}
      {!rows.length ? (
        <div className="gro-inset">
          <h3>No weekly results recorded</h3>
          <p>
            Compare the source list with final decisions. A retry increases
            activity, never the number of customers helped.
          </p>
        </div>
      ) : (
        <>
          <p>
            Latest {recent.length} recorded{' '}
            {recent.length === 1 ? 'week' : 'weeks'} ·{' '}
            {recent[recent.length - 1].week}
            {recent.length > 1 ? ' to ' + recent[0].week : ''}. Missing weeks
            are excluded.
          </p>
          <dl className="wr-totals">
            {[
              ['Verified correct', rate(o.correctRate)],
              ['Cases still open', o.unresolved],
              ['Hours freed', hours(o.hours)],
              ['Current forecast for these cases', hours(planned)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p>
            {o.correct} of {o.expected} expected cases were verified correct.{' '}
            {o.handled - o.correct} final decisions still need verification or
            correction. {o.exceptions} cases had exceptions.
          </p>
          <p>
            {o.events} activity events · {o.minutes} human minutes ·{' '}
            {usd(o.cost)} in extra tool costs.
          </p>
          {o.hours < 0 && (
            <p>
              <b>Time increased.</b> Check the review steps before expanding the
              pilot.
            </p>
          )}
          <details className="gro-details">
            <summary>How are these figures calculated?</summary>
            <p>
              Each verified correct case earns its manual baseline minutes.
              Subtract all human minutes, including work on incorrect outcomes,
              then divide by 60. Hours represent capacity. A hold counts as
              correct only if the procedure required it. A correct case can also
              have an exception.
            </p>
            <p>
              Correct rate uses every expected case, including open work. The
              forecast applies today’s time assumptions to that same number of
              cases. Estimates and procedure versions can change. Compare the
              week details before drawing conclusions.
            </p>
          </details>
          <h3 className="gro-line">Weekly history</h3>
          {(expanded ? rows : recent).map((w) => {
            const sum = results([w]);
            return (
              <div key={w.week} className="wr-row">
                <div>
                  <b>
                    {w.week} · {w.version}
                  </b>
                  <p>
                    {w.correct} of {w.expected} correct ·{' '}
                    {rate(sum.correctRate)} · {hours(sum.hours)} freed
                  </p>
                  <p className="gro-fine">{w.lesson}</p>
                  <p className="gro-fine">
                    {w.handled} final decisions · {w.exceptions} exceptions ·{' '}
                    {w.events} events · {w.baseline} manual min/case ·{' '}
                    {w.minutes} total human min · {usd(w.cost)} · {w.proof}
                  </p>
                </div>
                <button
                  aria-label={'Edit week ' + w.week}
                  disabled={editing !== null}
                  onClick={() => open(w)}
                >
                  Edit
                </button>
              </div>
            );
          })}
          {rows.length > 4 && (
            <button className="bare" onClick={() => expand(!expanded)}>
              {expanded
                ? 'Show latest four'
                : 'Show all ' + rows.length + ' weeks'}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function ResultsPanel(props: Props) {
  const item =
    props.items.find((i) => i.id === props.selected) ?? props.items[0];
  return (
    <section className="gro-box wr-panel">
      <h2>Did the work improve?</h2>
      <p>
        Track one workflow at a time. These figures come from weekly entries and
        imported reports. Keep live agent activity separate.
      </p>
      {item ? (
        <>
          <label>
            Workflow to measure
            <select
              value={item.id}
              onChange={(e) => props.onSelect(e.target.value)}
            >
              {props.items.map((r, i) => (
                <option key={r.id} value={r.id}>
                  {i + 1} · {r.plan.title || 'Untitled workflow'}
                </option>
              ))}
            </select>
          </label>
          <Ledger {...props} key={item.id} item={item} />
        </>
      ) : (
        <p>Add a workflow before recording results.</p>
      )}
    </section>
  );
}
