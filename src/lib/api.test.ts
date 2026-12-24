import { describe, expect, it } from 'vitest';

import { i18n } from './i18n.svelte';
import { toError } from './api';

// Translated error kinds are locale-dependent; pin to English.
i18n.locale = 'en';

describe('toError', () => {
  it('reads nested CommandError details', () => {
    expect(toError({ kind: 'runner', detail: { kind: 'reload-failed', detail: 'bad layer' } }).message).toBe('bad layer');
    expect(toError({ kind: 'io', detail: 'disk full' }).message).toBe('disk full');
  });

  it('falls back to the error kind for unit variants', () => {
    expect(toError({ kind: 'kanata-not-found' }).message).toBe('kanata not found');
    expect(toError({ kind: 'runner', detail: { kind: 'not-connected' } }).message).toBe('not connected');
  });

  it('passes through strings and errors', () => {
    expect(toError('x').message).toBe('x');
    const e = new Error('y');
    expect(toError(e)).toBe(e);
  });
});
