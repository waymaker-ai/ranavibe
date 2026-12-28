// The website build checks every result against the Guard archive it ships.
// Keep examples fictional. They never use the visitor's prompt.
export const policy = { lookup: 'read', send: 'write' };

export const toolExamples = [
  {
    label: 'Look up a quote',
    call: { name: 'lookup', arguments: { quote: 'Q-108' } },
    result: { decision: 'allow', reason: 'read' },
    detail:
      'The policy permits this read. The app still needs to check that the user can see this quote.',
  },
  {
    label: 'Send the quote',
    call: { name: 'send', arguments: { quote: 'Q-108' } },
    result: { decision: 'review', reason: 'write' },
    detail:
      'Sending changes something outside the app. Pause so a person can confirm the recipient and the quote.',
  },
  {
    label: 'Search by email',
    call: { name: 'lookup', arguments: { email: 'alex@example.org' } },
    result: { decision: 'review', reason: 'sensitive' },
    detail:
      'Even a read can expose personal data. Use a quote ID instead of sending an email address to the tool.',
  },
  {
    label: 'Publish the quote',
    call: { name: 'publish', arguments: { quote: 'Q-108' } },
    result: { decision: 'block', reason: 'unknown_tool' },
    detail:
      'The policy only lists lookup and send. The app should stop here because publish is unknown.',
  },
];
