import { describe, expect, it } from 'vitest';

describe('Foundation', () => {
  it('loads test environment', () => {
    expect(process.env.BAOS_NODE_ENV).toBe('test');
    expect(process.env.BAOS_PORT).toBe('3000');
  });
});
