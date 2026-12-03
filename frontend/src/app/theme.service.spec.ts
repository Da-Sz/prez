import { describe, expect, it } from 'vitest';
import { resolveInitialMode } from './theme.service';

describe('resolveInitialMode', () => {
  it('uses an explicit stored choice over the system preference', () => {
    expect(resolveInitialMode('dark', false)).toBe('dark');
    expect(resolveInitialMode('light', true)).toBe('light');
  });

  it('falls back to the system preference when nothing is stored', () => {
    expect(resolveInitialMode(null, true)).toBe('dark');
    expect(resolveInitialMode(null, false)).toBe('light');
  });

  it('ignores an invalid stored value', () => {
    expect(resolveInitialMode('auto', true)).toBe('dark');
  });
});
