import { readWeeks, plannerWeeks } from './results';
import {
  format as assessmentFormat,
  readPlans,
  readJournal,
} from '../assessment/files';
import { emptyPlan } from '../assessment/model';
import {
  client,
  blankNote,
  cadence,
  outcomes,
  validDay,
  type Client,
  type Review,
  type Notes,
} from './portfolio';
import {
  newValue,
  readPlannerValue,
  readValue,
  type Opportunity,
} from './opportunities';
import { readRecovery } from './recovery';
export const format = 'cofounder-governance-v1';
export const fileLimit = 10_000_000;
function check(condition: unknown): asserts condition {
  if (!condition)
    throw new Error('Check the structure and field limits in this file.');
}
function obj(v: unknown): Record<string, unknown> {
  check(!!v && typeof v === 'object' && !Array.isArray(v));
  return v as Record<string, unknown>;
}
function array(v: unknown, max = 100) {
  check(Array.isArray(v) && v.length <= max);
  return v as unknown[];
}
function text(v: unknown, max = 240) {
  check(
    typeof v === 'string' &&
      v.length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)
  );
  return v;
}
function id(v: unknown) {
  const s = text(v, 64);
  check(/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(s));
  return s;
}
function color(v: unknown) {
  const s = text(v, 7);
  check(/^#[0-9a-f]{6}$/i.test(s));
  return s;
}
function day(v: unknown) {
  const s = text(v, 10);
  check(validDay(s));
  return s;
}
function pick<T extends string>(v: unknown, options: readonly T[]): T {
  const match = options.find((x) => x === v);
  check(match);
  return match;
}
function readReview(raw: unknown): Review {
  const r = obj(raw);
  return {
    day: day(r.day),
    next: day(r.next),
    reviewer: text(r.reviewer, 64),
    decision: pick(r.decision, outcomes),
    note: text(r.note),
  };
}
function unique(rows: { id: string }[]) {
  check(new Set(rows.map((x) => x.id)).size === rows.length);
}
function readClient(raw: unknown): Client {
  const r = obj(raw);
  check(typeof r.sample === 'boolean');
  const c = {
    ...client(id(r.id), text(r.name, 64)),
    sample: r.sample,
    brand: text(r.brand, 64),
    color: color(r.color),
    signoff: text(r.signoff, 120),
    owner: text(r.owner, 64),
    cycle: pick(r.cycle, cadence),
    next: r.next === '' ? '' : day(r.next),
    anchor: r.anchor ? day(r.anchor) : '',
    history: array(r.history, 250).map(readReview),
  };
  check(!c.anchor || c.anchor <= c.next);
  c.items = array(r.items).map((raw) => {
    const t = obj(raw);
    const plan = readPlans({ format: assessmentFormat, plan: t.plan })[0];
    return {
      id: id(t.id),
      plan: { ...plan, brand: c.brand, client: c.name },
      value: readValue(t.value),
    };
  });
  unique(c.items);
  c.weeks = readWeeks(r.weeks ?? [], c.items);
  c.notes = array(r.notes).map((n) => {
    const row = obj(n),
      a = obj(row.access);
    check(
      typeof a.read === 'boolean' &&
        typeof a.draft === 'boolean' &&
        typeof a.request === 'boolean' &&
        (a.read || (!a.draft && !a.request))
    );
    return {
      id: id(row.id),
      source: text(row.source, 6000),
      entries: readJournal({ format: assessmentFormat, entries: row.entries }),
      access: {
        read: a.read,
        draft: a.draft,
        request: a.request,
        scope: text(a.scope),
      },
    };
  });
  unique(c.notes);
  check(
    c.items.length === c.notes.length &&
      c.notes.every((n) => c.items.some((x) => x.id === n.id))
  );
  c.recovery = readRecovery(r.recovery, c.items);
  return c;
}
function clipped(v: unknown) {
  return text(v ?? '', 3000)
    .trim()
    .slice(0, 240);
}
function readMap(raw: Record<string, unknown>, key: string) {
  const studio = raw.format === 'fallback-project-1';
  const map = studio ? obj(raw.map) : raw;
  check(map.format === 'handoff-map-1' && typeof map.example === 'boolean');
  const c = client(key, studio ? text(raw.client, 64) : 'Recovery map');
  c.sample = map.example;
  if (studio) {
    const brand = obj(raw.brand);
    c.brand = text(brand.name, 64);
    c.color = color(brand.accent);
    c.signoff = text(brand.signoff ?? '', 120);
  }
  const jobs = array(map.jobs).map(obj);
  const portfolio = studio ? array(raw.portfolio ?? []).map(obj) : [];
  const records = studio ? obj(raw.records ?? {}) : {};
  const sops = array(records.sops ?? [], 500)
    .map(obj)
    .filter((x) => x.status !== 'Retired');
  const risks = array(records.risks ?? [], 500).map(obj);
  c.items = jobs.map((j): Opportunity => {
    const code = id(j.id);
    const v = portfolio.find((p) => p.job === code);
    const sop = sops.find((s) => s.job === code);
    const notes = blankNote(code);
    // Preserve the original scale in a private reference. A 3x3 risk cannot be copied into a 5x5 matrix.
    const previous = risks
      .filter((x) => x.job === code || x.job === '')
      .map((r) => {
        const scale = r.scale;
        check(scale === 3 || scale === 5);
        const factor = (x: unknown) =>
          typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= scale
            ? String(x)
            : '?';
        return (
          text(r.title, 96) +
          ' · original ' +
          factor(r.likelihood) +
          ' × ' +
          factor(r.impact) +
          ' on a ' +
          scale +
          ' by ' +
          scale +
          ' scale · ' +
          text(r.control ?? '', 600)
        );
      });
    const source = [
      sop ? 'Source procedure · ' + text(sop.steps, 2400) : '',
      ...previous,
    ]
      .filter(Boolean)
      .join('\n');
    notes.source =
      source.length > 6000
        ? source.slice(0, 5900) + '\nSee original for the remaining records.'
        : source;
    c.notes.push(notes);
    const plan = {
      ...emptyPlan(),
      id: code,
      title: text(j.name, 64),
      agent: clipped(v?.agent) || 'Unassigned',
      tool: text(j.tools, 240),
      owner: text(j.owner, 64),
      backup: text(j.backup, 64),
      fallback: clipped(j.alt),
      check: clipped(sop?.check),
      task: clipped(sop?.steps ?? v?.pattern),
      trigger: clipped(sop?.trigger),
      limits: clipped(sop?.stop),
      metric: clipped(v?.measure),
      due: 'Recovery target of ' + Number(j.limit) + ' minutes',
      record:
        'Imported from a recovery map. Score the four risks again before testing.',
      brand: c.brand,
      client: c.name,
      paused: true,
      allowDraft: false,
    };
    return { id: code, plan, value: v ? readPlannerValue(v) : newValue() };
  });
  unique(c.items);
  check(portfolio.every((v) => jobs.some((j) => j.id === v.job)));
  c.recovery = readRecovery(
    {
      links: jobs.map((j) => ({ id: j.id, from: j.from, limit: j.limit })),
      drills: [],
    },
    c.items
  );
  return c;
}
export function parseFile(
  value: unknown,
  key: string
): { clients: Client[]; replace: boolean; message: string } {
  const raw = obj(value);
  if (raw.format === format) {
    const clients = array(raw.clients, 30).map(readClient);
    unique(clients);
    check(clients.length);
    return {
      clients,
      replace: true,
      message:
        'Workspace opened. Reconfirm safeguards for each workflow. Earlier observations are self-reported.',
    };
  }
  if (raw.format === 'fallback-project-1' || raw.format === 'handoff-map-1') {
    const c = readMap(raw, key);
    return {
      clients: [c],
      replace: false,
      message:
        'Added a paused client draft. Check the imported map, source excerpts and estimates. Review the original for full text, evidence, images and sign-offs. Score risks again and retest.',
    };
  }
  const plans = readPlans(raw);
  check(plans.length <= 100);
  const c = client(key, plans[0]?.client?.slice(0, 64) || 'Imported workflows');
  c.sample =
    raw.demo === true ||
    (raw.format === 'waymaker-quote-check-v1' && raw.mode === 'sample');
  c.brand = plans[0]?.brand?.slice(0, 64) || '';
  const flows = raw.schema === 1 ? array(raw.flows).map(obj) : [];
  c.items = plans.map((p, i) => {
    const v = flows[i],
      code = 'W' + String(i + 1).padStart(2, '0');
    const note: Notes = blankNote(code);
    if (v)
      note.source = [
        'Original risk · ' + clipped(v.risk),
        clipped(v.control),
        clipped(v.reason),
      ].join('\n');
    if (raw.format === assessmentFormat) note.entries = readJournal(raw);
    c.notes.push(note);
    return {
      id: code,
      plan: {
        ...p,
        id: p.id || code,
        client: c.name,
        brand: c.brand,
        paused: true,
        allowDraft: false,
      },
      value: v ? readPlannerValue(v) : newValue(),
    };
  });
  if (raw.schema === 1 && raw.weeks !== undefined)
    c.weeks = plannerWeeks(raw, c.items);
  return {
    clients: [c],
    replace: false,
    message:
      'Opened as paused drafts in a new client. Review estimates and source notes. No approval or verified result was imported.',
  };
}
export function backup(clients: Client[]) {
  const obj = { format, clients };
  const value = JSON.stringify(obj);
  if (new Blob([value]).size > fileLimit)
    throw new Error('This workspace exceeds 10 MB. Export individual clients.');
  // Reject invalid drafts before offering any file that the operator cannot read back.
  parseFile(obj, 'verify');
  return value;
}
export function save(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
