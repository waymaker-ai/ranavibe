import Link from 'next/link';
import { useState } from 'react';
import { Download } from 'lucide-react';
import { advance, newSession, standard } from './model';
import { download } from './files';
import {
  evaluateWorkflow,
  type WorkflowPolicy,
  type WorkflowScenario,
} from './workflow-policy';
const explanations = {
  publish_forbidden:
    'Public posting is outside this workflow. A reviewer cannot override it.',
  opted_out:
    'The customer declined follow-up. Close the request without sending.',
  unverified_recipient:
    'Verify the recipient against the current record before starting again.',
  paused:
    'The plan is paused or has unresolved checks. Resolve them before a private trial.',
  draft_permitted:
    'Prepare the draft for internal use. Sending it would be a separate decision.',
  review_unavailable:
    'Keep the request on hold. Reconcile outstanding work before resuming.',
  draft_review: 'A person needs to check even the internal draft.',
  owner_discount:
    'This discount exceeds the limit. Route it to the business owner.',
  send_review:
    'Confirm the draft, destination and terms. Any change cancels the approval.',
};
type Props = {
  policy: WorkflowPolicy;
  title: string;
  agent: string;
  openRisk: () => void;
  record: (subject: string, outcome: string, note: string) => void;
};
export function Rehearsal({ policy, title, agent, openRisk, record }: Props) {
  const [sample, demo] = useState(false);
  const [facts, change] = useState(standard);
  const [session, update] = useState(newSession);
  const [notice, say] = useState('');
  const active = sample
    ? {
        ...policy,
        workflow: 'quote' as const,
        enabled: true,
        reviewer: 'lead' as const,
        ownerDiscountPct: 10,
        allowDraft: true,
      }
    : policy;
  const input = { policy: active, scenario: facts };
  const result = evaluateWorkflow(input);
  const ready = session.approved === session.version;
  function revise(patch: Partial<WorkflowScenario>) {
    change({ ...facts, ...patch });
    update(advance(session, 'change', input));
    say(ready ? 'Previous approval canceled. The request changed.' : '');
  }
  const role = result.reviewer === 'lead' ? 'Team lead' : 'Business owner';
  function act(action: 'approve' | 'reject' | 'simulate') {
    const next = advance(session, action, input);
    if (session === next) {
      say('Duplicate suppressed. No additional delivery.');
      return;
    }
    update(next);
    const msg =
      action === 'approve'
        ? role + ' approved this version once.'
        : action === 'reject'
          ? 'Rejected. No simulated delivery.'
          : facts.action === 'draft'
            ? 'Draft simulated once.'
            : 'Delivery simulated once. No message was sent.';
    say(msg);
    record(
      sample ? 'Fictional quote exercise' : 'Private rehearsal',
      msg,
      'Request ' +
        session.version +
        ' · ' +
        facts.action +
        ' · ' +
        facts.discountPct +
        '% discount.'
    );
  }
  const quote = active.workflow === 'quote';
  return (
    <section className="gro-box">
      <h2>Rehearse a decision</h2>
      <p>
        {sample
          ? 'Fictional quote Q-108 uses a separate example with a 10% limit. Your assessment stays unchanged.'
          : (agent || 'Agent') +
            ' · ' +
            (title || 'New workflow') +
            ' · version ' +
            session.version}
      </p>
      <button
        className="bare"
        onClick={() => {
          demo(!sample);
          change(standard);
          update(newSession());
          say('');
        }}
      >
        {sample ? 'Return to my rules' : 'Try an isolated quote example'}
      </button>
      <div className="gro-fields">
        <label>
          Proposed action
          <select
            value={facts.action}
            onChange={(e) =>
              revise({ action: e.target.value as WorkflowScenario['action'] })
            }
          >
            <option value="draft">Prepare a private draft</option>
            <option value="send">Send a message</option>
            <option value="publish">Publish online</option>
          </select>
        </label>
        {quote && (
          <label>
            Proposed discount
            <select
              value={facts.discountPct}
              onChange={(e) => revise({ discountPct: Number(e.target.value) })}
            >
              {Array.from({ length: 101 }, (_, i) => (
                <option key={i} value={i}>
                  {i}% · ${((850 * (100 - i)) / 100).toFixed(2)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <label className="gro-check">
        <input
          type="checkbox"
          checked={facts.optedOut}
          onChange={(e) => revise({ optedOut: e.target.checked })}
        />
        Customer opted out
      </label>
      <label className="gro-check">
        <input
          type="checkbox"
          checked={!facts.recipientVerified}
          onChange={(e) => revise({ recipientVerified: !e.target.checked })}
        />
        Destination is unverified
      </label>
      <label className="gro-check">
        <input
          type="checkbox"
          checked={!facts.reviewAvailable}
          onChange={(e) => revise({ reviewAvailable: !e.target.checked })}
        />
        Review service is offline
      </label>
      <div className="gro-inset" role="status">
        <div className="cf-kicker">
          {sample ? 'Example only' : 'Your simulated decision'}
        </div>
        <h3>
          {session.ended
            ? session.delivered
              ? 'Simulation complete'
              : 'Rejected'
            : ready
              ? 'Approved once'
              : result.decision === 'review'
                ? role + ' review'
                : { allow: 'Draft allowed', block: 'Blocked', hold: 'On hold' }[
                    result.decision
                  ]}
        </h3>
        {!session.ended && <p>{explanations[result.reason]}</p>}
        {!session.ended && result.decision === 'review' && (
          <p>
            <b>Sample for alex@example.org</b> ·{' '}
            {quote
              ? 'Your revised estimate is $' +
                ((850 * (100 - facts.discountPct)) / 100).toFixed(2) +
                '. Would you like to proceed?'
              : 'Your request is ready for review. Please confirm the next step.'}
          </p>
        )}
        {notice && (
          <p>
            <strong>{notice}</strong>
          </p>
        )}
      </div>
      <div className="gro-tools">
        {result.decision === 'review' && !session.ended && (
          <>
            <button
              className="btn-primary"
              onClick={() => act(ready ? 'simulate' : 'approve')}
            >
              {ready
                ? facts.action === 'draft'
                  ? 'Simulate draft'
                  : 'Simulate delivery'
                : 'Approve once'}
            </button>
            {ready && quote && (
              <button
                onClick={() =>
                  revise({ discountPct: facts.discountPct === 15 ? 0 : 15 })
                }
              >
                Change price
              </button>
            )}
            <button onClick={() => act('reject')}>
              {ready ? 'Revoke approval' : 'Reject'}
            </button>
          </>
        )}
        {result.reason === 'paused' && (
          <button onClick={openRisk}>Check safeguards</button>
        )}
        {session.ended && (
          <button onClick={() => revise({})}>New request</button>
        )}
        {!!session.delivered && (
          <button onClick={() => act('simulate')}>Retry same request</button>
        )}
      </div>
      <details className="gro-details">
        <summary>Developer export</summary>
        <p>
          Replay this proposed action in the read-only local MCP simulator. The
          file contains the policy and scenario only. No approval is exported.
        </p>
        <button
          className="bare"
          onClick={() => download('CoFounder-MCP-input.json', input)}
        >
          <Download size={16} />
          Download MCP input
        </button>
        <Link className="bare" href="/docs/mcp#workflow">
          Setup guide ↗
        </Link>
      </details>
    </section>
  );
}
