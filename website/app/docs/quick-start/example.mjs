export const example = `import { createGuard } from '@waymakerai/aicofounder-guard';

const guard = createGuard({ pii: 'redact', reporter: false });

function checked(text, direction) {
  const result = guard.check(text, { direction });
  if (result.blocked) throw new Error('Blocked ' + direction);
  return result.redacted ?? text;
}

const email = 'customer@example.com';
const input = checked('Contact me at ' + email, 'input');

// Simulate a reply that adds the address back.
const output = checked('Your contact email is ' + email, 'output');

if (input.includes(email) || output.includes(email)) {
  throw new Error('The test address was still visible');
}
console.log('PASS · Email redacted in input and output.');`;

export const channels = `import {
  checkStream, checkAttachment, checkToolCall
} from '@waymakerai/aicofounder-guard';
import assert from 'node:assert/strict';

const reply = await checkStream(['Reply to demo@', 'example.org']);
assert.equal(reply.decision, 'redact');
assert.ok(!reply.text.includes('demo@example.org'));

const note = checkAttachment({
  type: 'text/plain', data: 'Quote for demo@example.org',
});
assert.equal(note.decision, 'redact');
assert.ok(!note.text.includes('demo@example.org'));

// Keep the policy in your application. No tools run here.
const policy = { lookup: 'read', send: 'write' };
const args = { quote: 'Q-108' };
for (const [name, expected] of [
  ['lookup', 'allow'], ['send', 'review'], ['unknown', 'block']
]) {
  const result = checkToolCall({ name, arguments: args }, policy);
  assert.equal(result.decision, expected);
}
console.log('PASS · Stream and file redacted. Tool decisions checked.');`;
