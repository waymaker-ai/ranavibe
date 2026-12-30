// Generate from an allowlist of one client's fields. Never embed a serialized
// workspace, source excerpt, private journal, or another client's details.
import { assessment, rating } from '../assessment/model';
import { economics, priority, rank } from './opportunities';
import { noteFor, type Client } from './portfolio';
import { compareWeeks } from './results';
import { recoverySummary } from './recovery';

const money = (x: number | null) =>
  x === null
    ? 'Pending'
    : x.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
      });
const escape = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export function packet(c: Client, day: string) {
  if (
    !c.name.trim() ||
    !c.brand.trim() ||
    !c.items.length ||
    !/^#[a-f0-9]{6}$/i.test(c.color)
  )
    throw new Error(
      'Add a client name, your organization and at least one workflow.'
    );
  const s = (t: string) => escape(t.trim() || 'To confirm');
  const recovery = recoverySummary(c.recovery, c.items);
  const rows = rank(c.items)
    .map((item, i) => {
      const a = assessment(item.plan),
        value = economics(item),
        p = item.plan;
      const drill = recovery.find((r) => r.id === item.id)!;
      const { window: recent, observed, planned } = compareWeeks(c.weeks, item);
      const rights = noteFor(c, item.id).access;
      return `<article><p class="step">WORKFLOW ${String(i + 1).padStart(2, '0')} · ${s(priority(item))}</p>
 <h2>${s(p.title)}</h2><p>${s(p.task)}</p>
 <dl>${[
   ['Source and trigger', [p.tool, p.trigger].filter(Boolean).join(' · ')],
   [
     'Owner and backup',
     (p.owner || 'Unassigned') + ' / ' + (p.backup || 'Unassigned'),
   ],
   ['Human check', p.check],
   ['Stop condition', p.limits],
   ['Manual fallback', p.fallback],
   [
     'Proposed AI access',
     (p.agent || 'Unassigned') +
       ' · ' +
       (rights.read && rights.scope.trim()
         ? [
             rights.read ? 'read' : '',
             rights.draft ? 'draft' : '',
             rights.request ? 'request review' : '',
           ]
             .filter(Boolean)
             .join(', ') +
           ' · ' +
           rights.scope
         : 'no scoped access') +
       '. No external execution.',
   ],
   [
     'Highest risk estimate',
     rating(a.top) + ' · ' + a.top + '/25 · ' + a.label,
   ],
   ['Open actions', [...a.stops, ...a.gaps].join(' ') || a.advice],
   [
     'Monthly estimates',
     (value.hours === null ? 'Time pending' : value.hours + ' hours') +
       ' · new sales ' +
       money(value.revenue) +
       ' · net value ' +
       money(value.net),
   ],
   ['Backup practice', drill.label + ' · ' + drill.detail],
   ['Measure', p.metric],
   ...(recent.length
     ? [
         [
           'Reported results',
           recent.length +
             ' recorded week(s) through ' +
             recent[0].week +
             ' · ' +
             observed.correct +
             ' correct of ' +
             observed.expected +
             ' expected · ' +
             observed.unresolved +
             ' unresolved · ' +
             observed.hours +
             ' hours reclaimed' +
             (planned === null
               ? ''
               : ' vs ' + planned + ' planned at this volume'),
         ],
       ]
     : []),
 ]
   .map(([k, v]) => `<div><dt>${k}</dt><dd>${s(v)}</dd></div>`)
   .join('')}</dl>
 <fieldset><legend>Reviewer’s assessment</legend>
 <label><input type="radio" name="step${i}"> Keep manual</label>
 <label><input type="radio" name="step${i}"> Repair first</label>
 <label><input type="radio" name="step${i}"> Rehearse privately</label>
 <label>Next action, owner and date<textarea rows="3" maxlength="180"></textarea></label></fieldset></article>`;
    })
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${s(c.brand)} | Workflow review</title><style>
 *{box-sizing:border-box}body{max-width:780px;margin:auto;padding:6vw 5vw;font:16px/1.47 system-ui;color:#193233;overflow-wrap:anywhere}header{border-top:8px solid ${c.color};padding-top:20px}strong{font-size:1.18rem}h1,h2{line-height:1.1;letter-spacing:-.035em;margin:10px 0}h1{font-size:clamp(32px,6vw,48px)}small{display:block;color:#385451}article{border-top:2px solid ${c.color};margin-top:38px;padding:14px 0}.step,dt{font-weight:650}dl div{border-top:1px solid #bed2ce;display:grid;grid-template-columns:28% 1fr;gap:15px;padding:8px 0}dd{margin:0}fieldset{border:1px solid #acc6be;border-radius:10px}label{display:inline-block;padding:6px}label:last-child,textarea{display:block;width:100%}textarea{font:inherit;border:1px solid #89a59d;border-radius:4px;padding:5px;margin-top:5px}footer{margin:20px 0} @media(max-width:510px){dl div{display:block}} @media print{body{padding:0;font-size:10pt}article{break-before:page;margin:0}article:first-of-type{break-before:auto;margin-top:12pt}fieldset,dl div{break-inside:avoid}h2{break-after:avoid}textarea{resize:none;height:6em}.screen{display:none}}
 </style></head><body><header><strong>${s(c.brand)}</strong><p>${c.sample ? 'Fictional example · ' : ''}Workflow review · ${s(day)}</p><h1>${s(c.name)}</h1>
 <p>Next review · ${s(c.next)} · ${s(c.cycle)} · ${s(c.owner)}</p>
 <small>Planning estimates include the value of time reclaimed and incremental gross profit, less recurring costs plus separate cash savings. Unknown amounts stay pending. Practice results are self-reported. No action is authorized.</small>
 <p class="screen">Review each workflow, then print or save a PDF before closing this file. Responses stay in this tab. Disable browser headers and footers when printing.</p></header>
 ${rows}<footer>${escape(c.signoff)}</footer></body></html>`;
}
