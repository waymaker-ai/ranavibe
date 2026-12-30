import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  LifeBuoy,
  ShieldCheck,
} from 'lucide-react';
import { assessment, rating } from '../assessment/model';
import { live, type Client } from './portfolio';
import { recoverySummary } from './recovery';
import { economics, priority, rank, catalog } from './opportunities';
export function Overview({
  client: c,
  go,
}: {
  client: Client;
  go: (index: number, id?: string) => void;
}) {
  const list = rank(c.items);
  const summary = recoverySummary(c.recovery, c.items);
  const peak = Math.max(1, ...list.map((t) => Math.abs(economics(t).net ?? 0)));
  const first = list[0];
  const money = (v: number | null) =>
    v === null
      ? 'Pending'
      : v.toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 2,
        });
  const ready = list.filter((t) => priority(t) === 'Private rehearsal').length;
  const needs = list.filter(
    (t) =>
      assessment(t.plan).top >= 10 || t.value.action !== 'Private read or draft'
  ).length;
  return (
    <>
      <div className="gov-top">
        <section className="gov-focus">
          <div className="gov-eyebrow">
            <ShieldCheck size={17} />
            {c.sample
              ? 'Fictional service business'
              : 'Your planning workspace'}
          </div>
          <h2>
            {first
              ? 'What should you automate first?'
              : 'Where does work get stuck?'}
          </h2>
          <p>
            {first
              ? 'Compare the payoff with what could go wrong. Check the handoff before anyone relies on it.'
              : 'Start with a delayed reply, a repeated correction or a job only one person can do.'}
          </p>
          <button className="btn-primary" onClick={() => go(1, first?.id)}>
            {first
              ? 'Compare workflows'
              : 'Explore ' + catalog.length + ' ideas'}
            <ArrowRight size={17} />
          </button>
        </section>
        <div className="gov-stats">
          {[
            [c.items.length, 'Workflows to compare', 1],
            [ready, 'Ready for private practice', 2],
            [needs, 'Need a specialist or scope check', 3],
            [
              summary.filter((x) => x.label !== 'Mapped drills passed').length,
              'Need a recovery test or repair',
              4,
            ],
          ].map(([n, title, step]) => (
            <button key={title} onClick={() => go(Number(step))}>
              <strong>{n}</strong>
              <span>{title}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="gro-grid gov-space">
        <section className="gro-box">
          <div className="gov-heading">
            <h2>Workflow priorities</h2>
            <button className="bare" onClick={() => go(1)}>
              View all <ArrowRight size={16} />
            </button>
          </div>
          <p>
            Ranked by the next safe step, then estimated value. A larger dollar
            amount never grants permission.
          </p>
          {!first && (
            <div className="gro-inset">
              <h3>Start your inventory</h3>
              <p>
                Choose a starting point, bring a saved plan or describe a
                recurring task.
              </p>
              <button className="bare" onClick={() => go(1)}>
                Find a task <ArrowRight size={16} />
              </button>
            </div>
          )}
          {list.slice(0, 6).map((t) => {
            const e = economics(t),
              risk = assessment(t.plan).top;
            return (
              <button
                className="gov-bar"
                key={t.id}
                onClick={() => go(1, t.id)}
              >
                <span>
                  <b>{t.plan.title || 'Untitled workflow'}</b>
                  <b>
                    {money(e.net)}
                    {e.net !== null ? ' / mo' : ''}
                  </b>
                </span>
                <span className="gov-track">
                  <i
                    style={{ width: (Math.abs(e.net ?? 0) / peak) * 100 + '%' }}
                    data-held={
                      risk >= 10 ||
                      t.value.action !== 'Private read or draft' ||
                      (e.net ?? 0) < 0
                    }
                  />
                </span>
                <span>
                  <small>{priority(t)}</small>
                  <small>
                    {rating(risk)} risk · {risk}/25
                  </small>
                </span>
              </button>
            );
          })}
          {first && (
            <p className="gro-fine">
              Monthly net value combines time reclaimed, cash savings and
              additional gross profit, less recurring costs. These are
              forecasts.
            </p>
          )}
        </section>
        <aside>
          <section className="gro-box">
            <h2>Test the handoff</h2>
            <p>
              Remove a person or system. Find the work affected and time a
              backup’s response.
            </p>
            <button className="bare" onClick={() => go(4)}>
              <LifeBuoy size={17} />
              Start a drill
            </button>
          </section>
          <section className="gro-box">
            <h3>Next client review</h3>
            <p>
              {c.next || 'Choose a review date'} ·{' '}
              {c.owner || 'Assign an owner'}
            </p>
            <button className="bare" onClick={() => go(5)}>
              <CalendarCheck size={17} />
              Prepare review
            </button>
          </section>
        </aside>
      </div>
      <section className="gro-box gov-live">
        <div>
          <p className="cf-kicker">Signed-in Waymaker account</p>
          <h2>Check live agent activity</h2>
          <p>
            Review actual guardrail events separately from the estimates in this
            workspace. No client file is shared.
          </p>
        </div>
        <a
          href={live}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary"
        >
          Live dashboard <ArrowUpRight size={17} />
        </a>
      </section>
    </>
  );
}
