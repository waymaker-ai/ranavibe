'use client';
import { useState } from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import {
  actions,
  decide,
  noteFor,
  live,
  updateNote,
  type Client,
  type Access,
} from './portfolio';
import type { Opportunity } from './opportunities';

export function AccessPlan({
  c,
  item,
  onChange,
  onAssess,
}: {
  c: Client;
  item: Opportunity;
  onChange: (c: Client) => void;
  onAssess: () => void;
}) {
  const [action, setAction] = useState<(typeof actions)[number]>('Read source');
  const [verified, verify] = useState(true);
  const n = noteFor(c, item.id),
    access = n.access,
    p = item.plan;
  function change(fields: Partial<Access>) {
    const updated = { ...access, ...fields };
    if (!updated.read) {
      updated.draft = false;
      updated.request = false;
    }
    onChange(updateNote(c, { ...n, access: updated }));
  }
  return (
    <div className="gro-grid">
      <div>
        <section className="gro-box">
          <p className="cf-kicker">Permission plan</p>
          <h2>
            {p.agent || 'Unassigned'} · {p.title || 'Unnamed workflow'}
          </h2>
          <p>
            Define the smallest set of permissions this workflow needs. This
            local plan can’t change an agent or connect a tool. Use Waymaker to
            manage live restrictions. Changes here reset safeguard checks and
            require fresh practice for affected workflows.
          </p>
          <div className="gro-inset">
            <b>Source · {p.tool || 'Unassigned'}</b>
            <p>Responsible role · {p.owner || 'Unassigned'}</p>
            <button className="bare" onClick={onAssess}>
              Edit agent or source
            </button>
          </div>
          <div className="gro-fields">
            <label className="wide">
              Allowed records and fields
              <textarea
                value={access.scope}
                onChange={(e) => change({ scope: e.target.value })}
                maxLength={240}
                placeholder="Approved estimate ID, due date and quote total"
              />
            </label>
          </div>
          <label className="gro-check">
            <input
              type="checkbox"
              checked={access.read}
              onChange={(e) => change({ read: e.target.checked })}
            />{' '}
            Read the listed fields from this source
          </label>
          <label className="gro-check">
            <input
              type="checkbox"
              disabled={!access.read}
              checked={access.draft}
              onChange={(e) => change({ draft: e.target.checked })}
            />{' '}
            Prepare a private draft for this workflow
          </label>
          <label className="gro-check">
            <input
              type="checkbox"
              disabled={!access.read}
              checked={access.request}
              onChange={(e) => change({ request: e.target.checked })}
            />{' '}
            Request human review of a proposed change
          </label>
          <p className="gro-fine">
            Changes to the agent, source or procedure reset the permission plan.
            Sending, publishing and spending are always off here.
          </p>
        </section>
        <section className="gro-box">
          <h2>Try a request</h2>
          <div className="gro-fields">
            <label className="wide">
              Proposed action
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as typeof action)}
              >
                {actions.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="gro-check">
            <input
              type="checkbox"
              checked={!verified}
              onChange={(e) => verify(!e.target.checked)}
            />
            Request is outside the listed records or fields
          </label>
          <div className="gro-inset" role="status">
            <b>{decide(item, access, action, verified)}</b>
            <p>Simulation only. No request leaves this page.</p>
          </div>
        </section>
      </div>
      <aside>
        <section className="gro-summary">
          <p className="gro-overline">
            <ShieldCheck size={18} />
            Waymaker
          </p>
          <h2>Manage live agents</h2>
          <p>
            Sign in to your own account to check permissions and see live
            activity. Client selections here never change the signed-in account.
          </p>
          <div className="gro-tools">
            <a
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
              href={live}
            >
              Open Waymaker <ArrowUpRight size={17} />
            </a>
          </div>
        </section>
        <section className="gro-box">
          <h3>Access by workflow</h3>
          {c.items.map((t) => {
            const a = noteFor(c, t.id).access;
            return (
              <div className="gro-line" key={t.id}>
                <b>
                  {t.plan.agent || 'Unassigned'} · {t.plan.title}
                </b>
                <p>
                  {a.read && a.scope.trim()
                    ? [
                        'Read',
                        a.draft ? 'Draft' : '',
                        a.request ? 'Request review' : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    : 'No scoped access'}
                </p>
              </div>
            );
          })}
        </section>
      </aside>
    </div>
  );
}
