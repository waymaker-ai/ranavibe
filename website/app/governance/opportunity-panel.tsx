'use client';

import { useRef, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { assessment, rating } from '../assessment/model';
import {
  actions,
  bases,
  catalog,
  decisions,
  discover,
  economics,
  figureError,
  goals,
  matches,
  newValue,
  priority,
  rank,
  routineFindings,
  starterPlan,
  type Figure,
  type Opportunity,
  type ValueInputs,
} from './opportunities';
import './opportunities.css';

type Props = {
  items: Opportunity[];
  selected: string;
  onSelect: (id: string) => void;
  onChange: (items: Opportunity[]) => void;
  onAssess: (id: string) => void;
};
const groups = [...new Set(catalog.map((i) => i.group))];
const amount = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const money = (n: number | null) => (n === null ? 'Unknown' : amount.format(n));
const duration = (n: number | null) =>
  n === null ? 'Unknown' : number.format(n) + ' h';
function horizon(e: ReturnType<typeof economics>) {
  if (e.net !== null && e.net <= 0) return 'No return';
  if (e.payback === null) return 'Unknown';
  if (e.payback === 0) return 'Immediate';
  return (e.payback < 0.01 ? '<0.01' : number.format(e.payback)) + ' mo';
}
const nameOf = (item: Opportunity) => item.plan.title || 'Untitled workflow';
const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const explanations: Record<ReturnType<typeof priority>, string> = {
  'Private rehearsal':
    'Try a private run with fictional cases. Check the result against your source before proposing any live use.',
  'Specialist review':
    'A specialist should review the risk or proposed change. Keep the action on hold.',
  'Required control':
    'Review this obligation with its owner, even if it costs more than it saves.',
  'Review costs':
    'Setup outweighs the first three months of value. Consider a smaller step or document the nonfinancial benefit.',
  'Simplify first':
    'Remove the extra step or simplify it before building an automation.',
  Stop: 'Keep this action off. Check the proposed access and any critical risks before continuing.',
  Paused: 'Check the original request and safeguards before resuming the plan.',
  'Complete safeguards':
    'Review the procedure, success measure and safety checks before rehearsing.',
  'Measure first':
    'Complete the forecast, time a sample of current work and record your evidence reference.',
  'Check for reuse':
    'Check for an existing workflow. Record why you need a new one in the assessment notes.',
};

function FigureInput({
  field,
  label,
  value,
  change,
}: {
  field: Figure;
  label: string;
  value: number | null;
  change: (n: number | null) => void;
}) {
  const [draft, setDraft] = useState<{
    raw: string;
    parsed: number | null;
    error: string;
  } | null>(null);
  const current = draft && draft.parsed === value ? draft : null;
  const err = current?.error;
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode={field === 'volume' ? 'numeric' : 'decimal'}
        maxLength={18}
        autoComplete="off"
        placeholder="Unknown"
        value={current?.raw ?? value ?? ''}
        aria-invalid={!!err}
        aria-describedby={err ? 'opp-' + field : undefined}
        onBlur={() => {
          if (!err) setDraft(null);
        }}
        onChange={(event) => {
          const raw = event.target.value;
          const trimmed = raw.trim();
          const parsed =
            trimmed === ''
              ? null
              : /^(?:\d+\.?\d*|\.\d+)$/.test(trimmed)
                ? Number(trimmed)
                : NaN;
          const error = parsed === null ? '' : figureError(field, parsed);
          const next = error ? null : parsed;
          setDraft({ raw, parsed: next, error });
          change(next);
        }}
      />
      {err && (
        <span id={'opp-' + field} className="opp-error">
          {err} This field counts as unknown.
        </span>
      )}
    </label>
  );
}

function Routine({
  items,
  inspect,
}: {
  items: Opportunity[];
  inspect: (task: string) => void;
}) {
  const [source, setSource] = useState('');
  const [result, setResult] = useState<ReturnType<typeof routineFindings>>([]);
  const [message, say] = useState('');
  const drawer = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  function reset(value: string) {
    setSource(value);
    setResult([]);
    say('');
  }
  return (
    <details
      className="gro-details opp-routine"
      ref={drawer}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>Find tasks in my routine</summary>
      <p>
        What do you copy, chase, compare or correct each week? Remove names and
        private details before pasting. Keywords suggest ideas locally. Only
        workflows you choose to add enter the client file. This list clears when
        you leave this section.
      </p>
      <label>
        One task per line · up to 20
        <textarea
          value={source}
          rows={4}
          autoComplete="off"
          spellCheck={false}
          placeholder={
            'Follow up on quotes\nReview overdue invoices\nCheck tomorrow’s bookings'
          }
          onChange={(event) => reset(event.target.value)}
        />
      </label>
      <div className="opp-routine-tools">
        <button
          className="btn-primary"
          onClick={() => {
            try {
              const list = routineFindings(source, items);
              setResult(list);
              say(
                list.length +
                  ' distinct ' +
                  (list.length === 1 ? 'task' : 'tasks') +
                  '. Choose a line to see ideas or add it in your own words.'
              );
            } catch (e) {
              say(e instanceof Error ? e.message : 'Check the task list.');
            }
          }}
        >
          Find matching ideas
        </button>
        <button className="bare" onClick={() => reset('')}>
          Clear list
        </button>
      </div>
      <p className="gro-fine" role="status">
        {message}
      </p>
      {open &&
        result.map((r, i) => {
          const existing = matches(items, r.task).map(nameOf).slice(0, 2);
          return (
            <div key={r.task} className="opp-task">
              <div>
                <strong>{r.task}</strong>
                {r.copies > 1 && <span> · {r.copies} mentions</span>}
                <p>
                  {r.suggestion
                    ? 'Suggested idea · ' + r.suggestion
                    : 'No keyword match. Use your own wording.'}
                </p>
                {existing.length > 0 && (
                  <p>Possible overlap · {existing.join(', ')}</p>
                )}
              </div>
              <button
                aria-label={'Review task ' + (i + 1) + ' · ' + r.task}
                onClick={() => {
                  if (drawer.current) drawer.current.open = false;
                  inspect(r.task);
                }}
              >
                Review task <ChevronRight size={16} />
              </button>
            </div>
          );
        })}
    </details>
  );
}

export function OpportunityPanel({
  items,
  selected,
  onChange,
  onSelect,
  onAssess,
}: Props) {
  const listing = rank(items);
  const item = items.find((i) => i.id === selected) ?? listing[0];
  const [show, setShow] = useState(!items.length);
  const [group, filter] = useState('');
  const [q, search] = useState('');
  const [limit, more] = useState(4);
  const [notice, tell] = useState('');
  const detail = useRef<HTMLDivElement>(null);
  const finder = useRef<HTMLInputElement>(null);
  const matchesInClient = matches(items, q.trim()).slice(0, 4);
  const found = discover(q, group);
  const top = listing.find((i) => priority(i) === 'Private rehearsal');
  const first = listing.find(
    (i) =>
      i.value.goal !== 'Required control' &&
      ['Complete safeguards', 'Check for reuse', 'Measure first'].includes(
        priority(i)
      ) &&
      (economics(i).quarter ?? 0) > 0
  );
  const duties = listing.filter((i) => i.value.goal === 'Required control');
  const full = items.length >= 100;
  function select(id: string) {
    onSelect(id);
    requestAnimationFrame(() => {
      detail.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: 'start' });
    });
  }
  function add(starter: string | (typeof catalog)[number]) {
    const name = typeof starter === 'string' ? starter.trim() : starter.title;
    if (!name) return;
    const prior = items.find((i) => normalize(nameOf(i)) === normalize(name));
    if (prior) {
      tell('Already in your list. Review this workflow before adding another.');
      select(prior.id);
      return;
    }
    if (full) return;
    const id = crypto.randomUUID();
    const plan = starterPlan(starter, 'W-' + id.slice(0, 8).toUpperCase());
    const next = { id, plan, value: newValue() };
    onChange([...items, next]);
    tell(
      'Workflow added. Confirm the intended action and enter estimates for one month.'
    );
    setShow(false);
    select(id);
  }
  function remove() {
    if (
      !item ||
      !window.confirm(
        'Remove “' +
          nameOf(item) +
          '” and its assessment from this client? Save a copy first if you need the current version.'
      )
    )
      return;
    const rest = items.filter((i) => i.id !== item.id);
    onChange(rest);
    onSelect(rank(rest)[0]?.id ?? '');
    tell('Workflow removed from this client.');
    if (!rest.length) setShow(true);
  }
  function edit(patch: Partial<ValueInputs>) {
    onChange(
      items.map((i) =>
        i.id === item.id ? { ...i, value: { ...i.value, ...patch } } : i
      )
    );
    tell('');
  }
  const v = item?.value;
  const e = item && economics(item);
  const input = (field: Figure, label: string) => (
    <FigureInput
      key={field}
      field={field}
      label={label}
      value={v[field]}
      change={(n) => edit({ [field]: n })}
    />
  );
  function menu(
    k: 'action' | 'basis' | 'goal' | 'decision',
    label: string,
    options: readonly string[]
  ) {
    return (
      <label>
        {label}
        <select
          value={v[k]}
          onChange={(event) => edit({ [k]: event.target.value })}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="opp-root">
      <section className="gro-box">
        <div className="opp-toolbar">
          <h2>What should you automate first?</h2>
          <button
            className={show ? '' : 'btn-primary'}
            aria-expanded={show}
            aria-controls="opp-catalog"
            onClick={() => {
              setShow(!show);
              tell('');
              if (!show) requestAnimationFrame(() => finder.current?.focus());
            }}
          >
            {show ? (
              'Close ideas'
            ) : (
              <>
                <Plus size={17} />
                Add workflow
              </>
            )}
          </button>
        </div>
        <p>
          Start with a delayed reply, a repeated correction or a task only one
          person knows how to do.
        </p>
        <div hidden={!show} id="opp-catalog">
          <Routine
            items={items}
            inspect={(task) => {
              search(task);
              filter('');
              more(4);
              requestAnimationFrame(() => finder.current?.focus());
            }}
          />
          <div className="gro-fields">
            <label>
              Search {catalog.length} ideas or name your own task
              <input
                ref={finder}
                type="search"
                maxLength={240}
                value={q}
                autoComplete="off"
                placeholder="Try quotes, leads or booking"
                onChange={(event) => {
                  search(event.target.value);
                  more(4);
                }}
              />
            </label>
            <label>
              Team or industry
              <select
                value={group}
                onChange={(event) => {
                  filter(event.target.value);
                  more(4);
                }}
              >
                <option value="">All teams and industries</option>
                {groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
          </div>
          {full && (
            <p role="status">
              This client has reached 100 workflows. Review the existing list
              before adding another.
            </p>
          )}
          {q.trim() && (
            <div className="opp-related">
              {matchesInClient.length > 0 && (
                <>
                  <strong>Similar work here</strong>
                  {matchesInClient.map((x) => (
                    <button
                      key={x.id}
                      className="bare"
                      onClick={() => select(x.id)}
                    >
                      {nameOf(x)} <ChevronRight size={15} />
                    </button>
                  ))}
                </>
              )}
              {!items.some((i) => normalize(nameOf(i)) === normalize(q)) && (
                <button disabled={full} onClick={() => add(q)}>
                  <Plus size={16} />
                  Add “{q.trim()}” as my own task
                </button>
              )}
            </div>
          )}
          <p role="status" className="gro-fine">
            {found.length} {found.length === 1 ? 'idea' : 'ideas'} found.
            {!found.length
              ? ' Try fewer words or choose another team.'
              : ' Select a starting point to adapt its checks.'}
          </p>
          <div className="opp-ideas">
            {found.slice(0, limit).map((i) => {
              const existing = items.find(
                (row) => normalize(nameOf(row)) === normalize(i.title)
              );
              return (
                <article key={i.title}>
                  <div className="opp-team">
                    {i.group}
                    {i.tool ? ' · ' + i.tool : ''}
                  </div>
                  <h3>{i.title}</h3>
                  <p>
                    {i.tool ? '' : i.task + ' '}
                    <strong>Human check</strong> · {i.check}
                  </p>
                  <button
                    aria-label={(existing ? 'Open ' : 'Add ') + i.title}
                    className="bare"
                    disabled={full && !existing}
                    onClick={() => add(i)}
                  >
                    {existing ? (
                      <>
                        <Check size={16} />
                        Open existing
                      </>
                    ) : (
                      <>
                        <Plus size={16} />
                        Use idea
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
          {limit < found.length && (
            <button onClick={() => more(limit + 8)}>
              Show {Math.min(8, found.length - limit)} more ideas
            </button>
          )}
        </div>
        {items.length > 0 && (
          <>
            <div className="gro-inset">
              {top ? (
                <>
                  <h3>Try {nameOf(top)} in private</h3>
                  <p>
                    {money(economics(top).quarter)} estimated value over three
                    months after setup. Rehearse with fictional records only.
                  </p>
                </>
              ) : first ? (
                <>
                  <h3>Review {nameOf(first)} first</h3>
                  <p>
                    {money(economics(first).quarter)} potential value over three
                    months after setup. {explanations[priority(first)]} Keep
                    work on hold until checks are complete.
                  </p>
                </>
              ) : (
                <>
                  <h3>Compare before you commit</h3>
                  <p>
                    No workflow meets the private rehearsal criteria yet. Select
                    one below to review its numbers and safeguards.
                  </p>
                </>
              )}
              {duties.length > 0 && (
                <p>
                  <b>Required controls</b> · {duties.map(nameOf).join(', ')}.
                  Review separately regardless of return.
                </p>
              )}
            </div>
            <p className="gro-fine">
              Review status comes first, then lower risk bands and higher
              three-month value. A forecast grants no permissions.
            </p>
            <div className="opp-ledger">
              <div className="opp-cells opp-header" aria-hidden="true">
                {[
                  'Workflow',
                  'Risk',
                  'Hours / mo',
                  'Sales / mo',
                  'Net / mo',
                  '3 months',
                  'Payback',
                ].map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </div>
              {listing.map((row) => {
                const result = economics(row),
                  risk = assessment(row.plan).top,
                  state = priority(row);
                return (
                  <button
                    key={row.id}
                    className="opp-cells"
                    aria-pressed={row.id === item?.id}
                    onClick={() => {
                      tell('');
                      select(row.id);
                    }}
                  >
                    <span className="opp-caption">
                      {nameOf(row)}
                      <small>
                        {state} · {row.value.basis}
                      </small>
                    </span>
                    <span>
                      <small>Risk</small>
                      {rating(risk)}
                    </span>
                    <span>
                      <small>Hours / mo</small>
                      {duration(result.hours)}
                    </span>
                    <span>
                      <small>Sales / mo</small>
                      {money(result.revenue)}
                    </span>
                    <span>
                      <small>Net / mo</small>
                      {money(result.net)}
                    </span>
                    <span>
                      <small>3 months</small>
                      {money(result.quarter)}
                    </span>
                    <span>
                      <small>Payback</small>
                      {horizon(result)}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="gro-fine">
              Each estimate stands alone. Two workflows may reclaim the same
              minutes or sales. Check for overlap before combining results.
            </p>
          </>
        )}
      </section>
      <div className="opp-detail" tabIndex={-1} ref={detail}>
        {notice && (
          <p role="status" className="gro-alert">
            {notice}
          </p>
        )}
        {item && (
          <div className="gro-grid" key={item.id}>
            <section className="gro-box">
              <div className="opp-toolbar">
                <h2>{nameOf(item)}</h2>
                <button className="bare" onClick={() => onAssess(item.id)}>
                  Edit SOP &amp; risk <ArrowRight size={16} />
                </button>
              </div>
              {item.plan.task && <p>{item.plan.task}</p>}
              {item.plan.check && (
                <p className="gro-fine">
                  <strong>Human check</strong> · {item.plan.check}
                </p>
              )}
              <div className="gro-fields">
                {menu('goal', 'Main goal', goals)}
                {menu('action', 'Proposed action', actions)}
                {menu('decision', 'Existing automation', decisions)}
                {menu('basis', 'Current workload', bases)}
                {v.basis === 'Observed baseline' && (
                  <label className="wide">
                    Evidence reference · no names or private data
                    <input
                      placeholder="Time study 02"
                      maxLength={120}
                      value={v.proof}
                      onChange={(event) => edit({ proof: event.target.value })}
                    />
                  </label>
                )}
              </div>
              {v.decision === 'New with reason' && (
                <p className="gro-fine">
                  Document why a new workflow is necessary in the assessment
                  notes.
                </p>
              )}
              <h3 className="gro-line">Count one month of work</h3>
              <p className="gro-fine">
                Use eligible cases only. Enter 0 for a known zero. Leave unknown
                figures blank.
              </p>
              <div className="gro-fields">
                {input('volume', 'Cases per month')}
                {input('before', 'Minutes now per case')}
                {input('after', 'Minutes left before review')}
                {input('review', 'Review and rework minutes')}
                {input('rate', 'Value per usable hour ($)')}
                {input('monthly', 'Tools and upkeep per month ($)')}
                {input('setup', 'One-time setup hours')}
                {input('upfront', 'Other setup costs ($)')}
              </div>
              <h3 className="gro-line">What else changes?</h3>
              <p className="gro-fine">
                Keep avoided expenses separate from labor. Use only additional
                sales attributable to this workflow. If the freed time produces
                those sales, set its hourly value to zero and include setup
                labor under other setup costs.
              </p>
              <div className="gro-fields">
                {input('cash', 'Other cash savings per month ($)')}
                {input('revenue', 'Added sales per month ($)')}
                {v.revenue !== null &&
                  v.revenue > 0 &&
                  input('margin', 'Gross margin on added sales (%)')}
              </div>
              {v.revenue === null && (
                <button
                  className="bare"
                  onClick={() => edit({ revenue: 0, margin: null })}
                >
                  No extra sales
                </button>
              )}
              <div className="gro-next">
                <button className="bare" onClick={remove}>
                  <Trash2 size={15} /> Remove workflow
                </button>
                <button
                  className="btn-primary"
                  onClick={() => onAssess(item.id)}
                >
                  Review SOP &amp; risk <ArrowRight size={17} />
                </button>
              </div>
            </section>
            <aside
              className="gro-summary opp-forecast"
              aria-label="Selected workflow forecast"
            >
              <p className="gro-overline">Three months after setup</p>
              <h2 aria-live="polite">{money(e.quarter)}</h2>
              <p>Estimated value in USD</p>
              <dl>
                {[
                  ['Hours freed per month', duration(e.hours)],
                  ['Value of time', money(e.capacity)],
                  ['Additional gross profit', money(e.grossProfit)],
                  ['Cash savings', money(v.cash)],
                  ['Tools and upkeep', money(v.monthly)],
                  ['Net monthly value', money(e.net)],
                  ['Setup investment', money(e.investment)],
                  ['Setup payback', horizon(e)],
                ].map(([k, val]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
              <p className="gro-fine">
                Time value + cash savings + gross profit − upkeep. Freed time
                becomes cash only if spending falls or more work sells.
              </p>
              {e.hours !== null && e.hours < 0 && (
                <p>Human workload would increase. Check the review time.</p>
              )}
              <hr />
              <h3>{priority(item)}</h3>
              <p>{explanations[priority(item)]}</p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
