import { describe, expect, it } from 'vitest';
import { APP_NAME, asOrganizationId } from './index';

describe('@baos/shared', () => {
  it('exports app name', () => {
    expect(APP_NAME).toBe('BAOS Studio');
  });

  it('creates branded organization id', () => {
    const id = asOrganizationId('550e8400-e29b-41d4-a716-446655440000');
    expect(id).toBe('550e8400-e29b-41d4-a716-446655440000');
  });
});
