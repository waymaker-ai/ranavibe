'use client';
import { useState } from 'react';
import { CalendarDays, FileDown, CheckCircle2 } from 'lucide-react';
import { save } from './exchange';
import { packet } from './packet';
import {
  cadence,
  calendar,
  recordReview,
  outcomes,
  type Review,
  type Client,
  today,
} from './portfolio';

export function Clients({
  client: c,
  onChange,
  all,
  open,
}: {
  client: Client;
  onChange: (c: Client) => void;
  all: Client[];
  open: (id: string) => void;
}) {
  const [reviewer, assign] = useState(''),
    [note, write] = useState(''),
    [decision, pick] = useState<Review['decision']>('Keep manual'),
    [message, tell] = useState('');
  function patch(change: Partial<Client>) {
    const next = { ...c, ...change };
    if (change.next !== undefined || change.cycle !== undefined)
      next.anchor = next.next;
    if (change.name !== undefined || change.brand !== undefined)
      next.items = c.items.map((row) => ({
        ...row,
        plan: { ...row.plan, client: next.name, brand: next.brand },
      }));
    onChange(next);
    tell('');
  }
  function task(action: () => void, success: string) {
    try {
      action();
      tell(success);
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Check the client details.');
    }
  }
  return (
    <div className="gro-grid">
      <div>
        <section className="gro-box">
          <p className="cf-kicker">Client workspace</p>
          <h2>Prepare the client assessment</h2>
          <p>
            Your selected client gets a standalone workbook with your name,
            color and sign-off. They can mark decisions offline and print a PDF.
          </p>
          <div className="gro-fields">
            <label>
              Client or business alias
              <input
                value={c.name}
                maxLength={64}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
            <label>
              Your organization
              <input
                value={c.brand}
                maxLength={64}
                onChange={(e) => patch({ brand: e.target.value })}
                placeholder="Your consulting practice"
              />
            </label>
            <label>
              Accent color
              <input
                type="color"
                value={c.color}
                onChange={(e) => patch({ color: e.target.value })}
              />
            </label>
            <label>
              Report sign-off
              <input
                value={c.signoff}
                maxLength={120}
                onChange={(e) => patch({ signoff: e.target.value })}
              />
            </label>
          </div>
          <div className="gov-letter" style={{ borderColor: c.color }}>
            <b>{c.brand || 'Your organization'} · Workflow review</b>
            <h3>{c.name || 'Client name'}</h3>
            <p>
              {c.items.length} workflows · {c.next || 'Review date pending'}
            </p>
          </div>
          <p className="gro-fine">
            Includes this client’s workflow descriptions, rules, scope,
            estimates and recovery summary. Check the contents before sharing.
            Private notes and other clients stay out.
          </p>
          <div className="gro-tools">
            <button
              className="btn-primary"
              onClick={() =>
                task(
                  () =>
                    save(
                      'Workflow-assessment.html',
                      packet(c, today()),
                      'text/html'
                    ),
                  'Client copy prepared. Open the downloaded file in a browser to review it.'
                )
              }
            >
              <FileDown size={17} /> Download client assessment
            </button>
          </div>
        </section>
        <section className="gro-box">
          <h2>Schedule the next review</h2>
          <div className="gro-fields">
            <label>
              Review owner
              <input
                value={c.owner}
                maxLength={64}
                onChange={(e) => patch({ owner: e.target.value })}
              />
            </label>
            <label>
              Repeat
              <select
                value={c.cycle}
                onChange={(e) =>
                  patch({ cycle: e.target.value as Client['cycle'] })
                }
              >
                {cadence.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Next review date
              <input
                type="date"
                min="2000-01-01"
                max="2099-12-31"
                value={c.next}
                onChange={(e) => patch({ next: e.target.value })}
              />
            </label>
          </div>
          <div className="gro-tools">
            <button
              onClick={() =>
                task(
                  () =>
                    save(
                      'Workflow-review.ics',
                      calendar(c, new Date()),
                      'text/calendar'
                    ),
                  'Calendar file downloaded. Import the series once in the calendar you choose. No invitation was sent.'
                )
              }
            >
              <CalendarDays size={17} />
              Download recurring calendar file
            </button>
          </div>
          <p className="gro-fine">
            Includes the client alias and owner. Import once to set reminders in
            your calendar. Later edits here won’t change an imported series.
          </p>
        </section>
        <section className="gro-box">
          <h2>Record a review</h2>
          <p>
            Compare the original target with actual outcomes. Capture one next
            action. This entry records a decision without changing live
            permissions.
          </p>
          <div className="gro-fields">
            <label>
              Reviewer role
              <input
                maxLength={64}
                value={reviewer}
                onChange={(e) => assign(e.target.value)}
              />
            </label>
            <label>
              Review outcome
              <select
                value={decision}
                onChange={(e) => pick(e.target.value as Review['decision'])}
              >
                {outcomes.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label className="wide">
              Evidence reference and next action
              <textarea
                maxLength={240}
                value={note}
                onChange={(e) => write(e.target.value)}
              />
            </label>
          </div>
          <div className="gro-tools">
            <button
              className="btn-primary"
              onClick={() =>
                task(() => {
                  onChange(recordReview(c, today(), reviewer, decision, note));
                  write('');
                }, 'Review logged. The next scheduled date is shown above.')
              }
            >
              <CheckCircle2 size={18} />
              Record today’s review
            </button>
          </div>
          {c.history.map((r, i) => (
            <div key={i} className="gro-line">
              <b>
                {r.day} · {r.decision}
              </b>
              <p>
                {r.reviewer} · {r.note}
              </p>
              <p>Next review · {r.next}</p>
            </div>
          ))}
        </section>
      </div>
      <aside>
        <section className="gro-box">
          <h2>Review calendar</h2>
          <p>All clients in this file, earliest due first.</p>
          {[...all]
            .sort((a, b) => (a.next || 'z').localeCompare(b.next || 'z'))
            .map((x) => (
              <div className="gro-line" key={x.id}>
                <button
                  aria-pressed={x.id === c.id}
                  className="bare"
                  onClick={() => open(x.id)}
                >
                  {x.name || 'Unnamed client'} {x.sample ? '· Example' : ''}
                </button>
                <p>
                  {!x.next
                    ? 'Date needed'
                    : (x.next <= today() ? 'Due · ' : 'Next · ') + x.next}
                </p>
                <p>{x.owner || 'Assign a review owner'}</p>
              </div>
            ))}
        </section>
      </aside>
      {message && (
        <button className="gov-toast" role="status" onClick={() => tell('')}>
          {message} ×
        </button>
      )}
    </div>
  );
}
