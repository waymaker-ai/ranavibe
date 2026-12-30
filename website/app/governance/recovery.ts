import type { Plan } from '../assessment/model';

export type Row = { id: string; plan: Plan };
export type Link = {
  id: string;
  from: string[];
  limit: number;
  scope?: string;
};
type Practice = {
  id: string;
  scenario: string;
  at: number;
  seconds: number;
  timed: boolean;
  checks: boolean[];
  ref: string;
  limit: number;
  stale: boolean;
};
export type RecoveryState = { links: Link[]; drills: Practice[] };
export const emptyRecovery = (): RecoveryState => ({ links: [], drills: [] });

export const maxMinutes = 525600;
export const historyLimit = 100;
export const freshFor = 30 * 86400000;
export const observations = [
  'The backup used approved access without the missing resource.',
  'The output matched the latest correction.',
  'One case remained after checking for duplicates.',
  'The backup finished without help from the builder.',
];
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
function role(name: string) {
  return /^(owner needed |unassigned$|unknown$|unconfirmed$)/.test(norm(name))
    ? ''
    : norm(name);
}
export function scenarios({ id, plan }: Row) {
  const tools = [...new Set(plan.tool.split(',').map(norm).filter(Boolean))];
  return {
    owner: role(plan.owner) ? 'owner:' + role(plan.owner) : '',
    tools: tools.map((tool) => 'tool:' + tool),
    job: 'job:' + id,
  };
}
export function incidentName(key: string, items: Row[]) {
  if (key.startsWith('owner:')) return key.slice(6) + ' away';
  if (key.startsWith('tool:')) return key.slice(5) + ' offline';
  const row = items.find((r) => r.id === key.slice(4));
  return (row?.plan.title || 'Automation') + ' failed';
}
export function linkFor(state: RecoveryState, id: string): Link {
  return state.links.find((l) => l.id === id) ?? { id, from: [], limit: 60 };
}

function fields(
  value: unknown,
  keys: string[],
  optional: string[] = []
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    keys.every((k) => Object.hasOwn(value, k)) &&
    Object.keys(value).every((k) => keys.includes(k) || optional.includes(k))
  );
}
const integer = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 1 && x <= max;
function check(test: unknown): asserts test {
  if (!test)
    throw new Error(
      'Check the recovery targets, dependencies and drill records in this file.'
    );
}
function text(x: unknown, len: number): x is string {
  return (
    typeof x === 'string' &&
    !!x.trim() &&
    x.length <= len &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(x)
  );
}

// Each workflow carries the union of its upstream outages. A shared cause
// is counted once even when two or more incoming branches depend on it.
function index(items: Row[], state: RecoveryState) {
  const byId = new Map(items.map((r) => [r.id, r]));
  const links = new Map(state.links.map((l) => [l.id, l]));
  const causes = new Map<string, Set<string>>();
  const visiting = new Set<string>();
  function visit(id: string) {
    const known = causes.get(id);
    if (known) return known;
    if (visiting.has(id))
      throw new Error(
        'This link creates a loop. Remove a dependency and try again.'
      );
    const item = byId.get(id);
    check(item);
    visiting.add(id);
    const { owner, tools, job } = scenarios(item);
    const affected = new Set([owner, job, ...tools].filter(Boolean));
    for (const from of links.get(id)?.from ?? [])
      for (const k of visit(from)) affected.add(k);
    visiting.delete(id);
    causes.set(id, affected);
    return affected;
  }
  for (const r of items) visit(r.id);
  return causes;
}

// Exact comparisons identify ordinary edits. This is self-reported evidence
// in an editable file, never a signature, a permission or proof of execution.
function scope(p: Plan, link: Link) {
  return JSON.stringify([
    p.id,
    p.title,
    p.owner,
    p.backup,
    p.tool,
    p.agent,
    p.workflow,
    p.trigger,
    p.task,
    p.check,
    p.limits,
    p.fallback,
    p.due,
    p.reviewer,
    p.threshold,
    p.allowDraft,
    p.paused,
    link.limit,
    [...link.from].sort(),
  ]);
}
export function pruneRecovery(
  state: RecoveryState,
  items: Row[]
): RecoveryState {
  const ids = new Set(items.map((r) => r.id));
  const changes = new Set<string>();
  const links: Link[] = [];
  for (const row of items) {
    const prev = linkFor(state, row.id);
    const link = {
      id: row.id,
      limit: prev.limit,
      from: prev.from.filter((id) => ids.has(id)),
    };
    if (state.drills.length) {
      const current = scope(row.plan, link);
      if (current !== prev.scope) changes.add(row.id);
      links.push({ ...link, scope: current });
    } else if (link.limit !== 60 || link.from.length) links.push(link);
  }
  const affected = index(items, { links, drills: [] });
  const drills = state.drills
    .filter(
      (d) =>
        ids.has(d.id) &&
        (!d.scenario.startsWith('job:') || ids.has(d.scenario.slice(4)))
    )
    .map((d) => {
      const causes = affected.get(d.id)!;
      return !d.stale &&
        (!causes.has(d.scenario) ||
          [...changes].some((id) => causes.has('job:' + id)))
        ? { ...d, stale: true }
        : d;
    });
  return { links, drills };
}

export function readRecovery(raw: unknown, items: Row[]): RecoveryState {
  check(fields(raw, ['links', 'drills']));
  check(Array.isArray(raw.links) && raw.links.length <= items.length);
  check(Array.isArray(raw.drills) && raw.drills.length <= historyLimit);
  const ids = new Set(items.map((i) => i.id));
  const used = new Set<string>();
  const links: Link[] = raw.links.map((v) => {
    check(fields(v, ['id', 'from', 'limit'], ['scope']));
    check(typeof v.id === 'string' && ids.has(v.id) && !used.has(v.id));
    used.add(v.id);
    check(
      Array.isArray(v.from) &&
        v.from.length < items.length &&
        new Set(v.from).size === v.from.length
    );
    check(v.from.every((x) => typeof x === 'string' && ids.has(x)));
    check(
      integer(v.limit, maxMinutes) &&
        (v.scope === undefined || text(v.scope, 32768))
    );
    return { id: v.id, from: [...v.from], limit: v.limit, scope: v.scope };
  });
  const causes = index(items, { links, drills: [] });
  const now = Date.now();
  let previous = now;
  const drills: Practice[] = raw.drills.map((v) => {
    check(
      fields(v, [
        'id',
        'scenario',
        'at',
        'seconds',
        'timed',
        'checks',
        'ref',
        'limit',
        'stale',
      ])
    );
    check(typeof v.id === 'string' && ids.has(v.id));
    check(text(v.scenario, 800) && /^(owner|tool|job):\S/.test(v.scenario));
    if (v.scenario.startsWith('job:')) check(ids.has(v.scenario.slice(4)));
    check(
      typeof v.stale === 'boolean' &&
        (v.stale || causes.get(v.id)?.has(v.scenario))
    );
    check(
      integer(v.at, previous) &&
        integer(v.seconds, maxMinutes * 60) &&
        integer(v.limit, maxMinutes)
    );
    previous = v.at;
    check(v.stale || v.limit === linkFor({ links, drills: [] }, v.id).limit);
    check(typeof v.timed === 'boolean' && text(v.ref, 120));
    check(
      Array.isArray(v.checks) &&
        v.checks.length === observations.length &&
        v.checks.every((v) => typeof v === 'boolean')
    );
    return {
      id: v.id,
      scenario: v.scenario,
      at: v.at,
      seconds: v.seconds,
      timed: v.timed,
      checks: [...v.checks],
      ref: v.ref,
      limit: v.limit,
      stale: v.stale,
    };
  });
  return pruneRecovery({ links, drills }, items);
}

export function editLink(state: RecoveryState, items: Row[], link: Link) {
  const prev = linkFor(state, link.id);
  const next = { ...link, scope: prev.scope };
  // A dependency can disappear from the current map. Mark its old drills
  // stale before validation so they remain visible in the historical log.
  const updated = {
    ...state,
    links: [...state.links.filter((x) => x.id !== link.id), next],
  };
  return readRecovery(pruneRecovery(updated, items), items);
}

function blocked(p: Plan, event: string) {
  const backup = role(p.backup);
  if (!role(p.owner)) return 'Assign an owner';
  if (!backup || backup === role(p.owner) || 'owner:' + backup === event)
    return 'Assign an available backup';
  if (!p.fallback.trim()) return 'Write a manual fallback';
  return '';
}
export function outcome(d: Practice, now = Date.now()) {
  if (d.stale) return 'Plan changed';
  if (!d.checks.every(Boolean)) return 'Repair and retest';
  if (d.seconds > d.limit * 60) return 'Over target';
  if (d.at > now || now - d.at >= freshFor) return 'Retest due';
  return 'Drill passed';
}

export function recordDrill(
  state: RecoveryState,
  items: Row[],
  entry: Omit<Practice, 'at' | 'limit' | 'stale'>
) {
  const row = items.find((r) => r.id === entry.id);
  check(row && !blocked(row.plan, entry.scenario));
  const fresh = pruneRecovery(state, items);
  const links = items.map((r) => {
    const l = linkFor(fresh, r.id);
    return { ...l, scope: scope(r.plan, l) };
  });
  const next = {
    ...entry,
    limit: linkFor(fresh, entry.id).limit,
    stale: false,
    at: Date.now(),
  };
  return readRecovery(
    { links, drills: [next, ...fresh.drills].slice(0, historyLimit) },
    items
  );
}

function results(state: RecoveryState, items: Row[]) {
  const current = pruneRecovery(state, items);
  const causes = index(items, current);
  const now = Date.now();
  return items.map((row) => {
    const link = linkFor(current, row.id);
    const events = causes.get(row.id)!;
    const evidence = current.drills.filter((d) => d.id === row.id);
    function status(key: string) {
      const setup = blocked(row.plan, key);
      const last = evidence.find((d) => d.scenario === key);
      const label = setup || (last ? outcome(last, now) : 'Untested');
      return { setup, last, label, passed: label === 'Drill passed' };
    }
    return { row, link, events, status };
  });
}
export function impact(state: RecoveryState, items: Row[], key: string) {
  const rows = results(state, items).filter((x) => x.events.has(key));
  const ids = new Set(rows.map((x) => x.row.id));
  return rows
    .map(({ row, link, status }) => {
      const s = scenarios(row);
      return {
        row,
        link,
        ...status(key),
        direct: [s.owner, s.job, ...s.tools].includes(key),
        upstream: link.from.filter((id) => ids.has(id)),
      };
    })
    .sort((a, b) => a.link.limit - b.link.limit);
}
export function recoverySummary(state: RecoveryState, items: Row[]) {
  return results(state, items).map(({ row, events, status, link }) => {
    const counts = [...events].map(status);
    const passed = counts.filter((x) => x.passed).length;
    const labels = counts.map((x) => x.label);
    const label =
      counts.find((c) => c.setup)?.setup ||
      ['Repair and retest', 'Over target', 'Plan changed', 'Retest due'].find(
        (l) => labels.includes(l)
      ) ||
      (!scenarios(row).tools.length
        ? 'Identify the system'
        : passed === events.size
          ? 'Mapped drills passed'
          : passed
            ? 'More drills needed'
            : 'Untested');
    return {
      id: row.id,
      label,
      detail:
        passed +
        ' of ' +
        events.size +
        ' mapped disruptions passed in self-reported practice · ' +
        link.limit +
        ' min target.',
    };
  });
}
