import { describe, expect, it } from 'vitest';

import { codeToName } from './keys';

describe('codeToName', () => {
  it('maps numpad codes by position, regardless of NumLock', () => {
    expect(codeToName('Numpad7')).toBe('kp7');
    expect(codeToName('Numpad0')).toBe('kp0');
    expect(codeToName('NumpadEnter')).toBe('kprt');
    expect(codeToName('NumpadDecimal')).toBe('kp.');
    expect(codeToName('NumpadAdd')).toBe('kp+');
    expect(codeToName('NumpadDivide')).toBe('kp/');
    expect(codeToName('NumLock')).toBe('nlck');
  });

  it('maps letters, digits, F-rows and media keys', () => {
    expect(codeToName('KeyA')).toBe('a');
    expect(codeToName('Digit5')).toBe('5');
    expect(codeToName('F13')).toBe('f13');
    expect(codeToName('VolumeUp')).toBe('volu');
    expect(codeToName('MediaPlayPause')).toBe('pp');
    expect(codeToName('LaunchMail')).toBe('mail');
  });

  it('leaves unknown codes unmapped', () => {
    expect(codeToName('SomeRandomCode')).toBeUndefined();
    expect(codeToName('MediaStop')).toBeUndefined();
  });
});
