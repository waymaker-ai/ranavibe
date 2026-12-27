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
