import { describe, expect, it } from 'vitest';
import { BAOS_QUEUE_NAMES } from './queues';

describe('workflow-engine queues', () => {
  it('defines collect, knowledge and workflow queue names', () => {
    expect(BAOS_QUEUE_NAMES.COLLECT).toBe('collect');
    expect(BAOS_QUEUE_NAMES.KNOWLEDGE).toBe('knowledge');
    expect(BAOS_QUEUE_NAMES.WORKFLOW).toBe('workflow');
  });
});
