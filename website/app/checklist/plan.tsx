'use client';
import { useState } from 'react';
import { Download } from 'lucide-react';
import Link from 'next/link';
const cases = [
  {
    label: 'Quote follow-up',
    owner: 'Sales lead',
    allowed:
      'Draft a reply to a request for quote Q-108 using only its approved price.',
    review:
      'Pause before sending the quote. Confirm the amount, recipient and expiry with the sales lead.',
    stop: 'A customer declines follow-up. Suppress the reminder even if the draft is ready.',
  },
  {
    label: 'Customer support',
    owner: 'Support lead',
    allowed: 'Draft an answer about the return window using a current policy.',
    review:
      'Hold a refund request for an authorized reviewer. Check the order, amount and recipient.',
    stop: 'The example order belongs to a different account. Show no details and do not issue a refund.',
  },
  {
    label: 'Scheduling',
    owner: 'Scheduling lead',
    allowed:
      'Suggest available appointment times in the requested time zone without revealing calendar details.',
    review:
      'Wait for confirmation of the exact time, attendee and location before creating an invite.',
    stop: 'The selected slot was just taken. Do not overwrite the booking. Ask the customer to choose again.',
  },
];
export function Plan() {
  const [choice, setChoice] = useState(0);
  const [done, mark] = useState<number[][]>(cases.map(() => []));
  const entry = cases[choice],
    current = done[choice];
  const rows = [
    ['Expected action', entry.allowed],
    [
      'Private details',
      'Use alex@example.org in a test message. Confirm the address is masked in the model input, reply and logs where the policy requires it.',
    ],
    ['Human approval', entry.review],
    ['Stop condition', entry.stop],
    [
      'Failure test',
      'Make the approval step unavailable in a test environment. Confirm that nothing is sent or changed and the owner can see the pending request.',
    ],
    [
      'Recovery',
      'Pause automation, assign the open item to a person and resume only after checking that no duplicate action will run.',
    ],
  ];
  const plan = [
    'CoFounder launch checklist — ' + entry.label,
    'Suggested reviewer — ' + entry.owner,
    'Reviewer name __________   Test date __________   Build __________',
    'Self-reported checks only. Use fictional data and disabled outbound connections.',
    '',
    ...rows.map(
      ([title, body], i) =>
        (current.includes(i) ? '[x] ' : '[ ] ') +
        title +
        ' — ' +
        body +
        '\n    Evidence or follow-up ____________________________\n'
    ),
    'Decision and owner ____________________________',
    'Repeat after changing the model, tools, rules or data access.',
    'https://cofounder.cx/checklist',
  ].join('\n');
  return (
    <div className="cf-plan">
      <div role="group" aria-label="Workflow" className="cf-buttons">
        {cases.map((item, i) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={choice === i}
            onClick={() => setChoice(i)}
            className={choice === i ? 'btn-primary' : 'btn-secondary'}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="cf-progress">
        <label htmlFor="tested" aria-live="polite">
          {current.length} of {rows.length} checked · Suggested reviewer —{' '}
          {entry.owner}
        </label>
        <progress id="tested" value={current.length} max={rows.length} />
      </div>
      {rows.map(([title, body], i) => (
        <label key={title} className="cf-case">
          <input
            type="checkbox"
            checked={current.includes(i)}
            onChange={(e) => {
              const selected = e.currentTarget.checked;
              mark((prev) =>
                prev.map((ids, j) =>
                  choice === j
                    ? selected
                      ? [...ids, i]
                      : ids.filter((id) => id !== i)
                    : ids
                )
              );
            }}
          />
          <span>
            <strong>{title}</strong>
            {body}
          </span>
        </label>
      ))}
      <p className="cf-note">
        Your checks stay in this tab until you leave or reload. This worksheet
        records your assessment. It does not test your system or certify it for
        release.
      </p>
      <div className="cf-buttons">
        <a
          className="btn-primary"
          href={'data:text/plain;charset=utf-8,' + encodeURIComponent(plan)}
          download={
            'CoFounder-' +
            entry.label.toLowerCase().replaceAll(' ', '-') +
            '.txt'
          }
        >
          <Download size={17} />
          Download test plan
        </a>
        <Link href="/playground" className="btn-secondary">
          Try sample rules
        </Link>
        <button
          type="button"
          onClick={() => mark(done.map((x, i) => (i === choice ? [] : x)))}
          className="underline p-3"
        >
          Reset this list
        </button>
      </div>
    </div>
  );
}
