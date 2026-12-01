/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { pickShared } from './shared';

describe('pickShared', () => {
  const image = { value: 'content://a', shareType: 'image', contentType: 'image', contentUri: 'file:///a.jpg' };
  const text = { value: ' Transfer Rp 50.000 ', shareType: 'text', contentType: 'text', contentUri: null };

  it('prefers the picture, even with a caption beside it', () => {
    expect(pickShared([text, image])).toEqual({ kind: 'image', uri: 'file:///a.jpg' });
  });

  it('takes text when there is no picture', () => {
    expect(pickShared([text])).toEqual({ kind: 'text', text: 'Transfer Rp 50.000' });
  });

  it('refuses other files and empty shares', () => {
    expect(pickShared([{ value: 'x', shareType: 'file', contentType: 'file', contentUri: 'file:///a.pdf' }])).toBeNull();
    expect(pickShared([{ value: '  ', shareType: 'text' }])).toBeNull();
    expect(pickShared([])).toBeNull();
  });
});
