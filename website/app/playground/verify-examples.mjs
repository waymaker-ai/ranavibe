import assert from 'node:assert/strict';
import { checkToolCall } from '@waymakerai/aicofounder-guard';
import { policy, toolExamples } from './tool-examples.mjs';

assert.ok(toolExamples.length > 0);
for (const { label, call, result } of toolExamples) {
  assert.deepEqual(checkToolCall(call, policy), result, label);
}
console.log(
  'PASS · All playground decisions match the installed Guard package.'
);
