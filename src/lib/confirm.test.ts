/// <reference types="bun" />
import { describe, expect, it } from 'bun:test';

import { closeDialog, confirm, notify, useDialogs } from './confirm';

const queue = () => useDialogs.getState().queue;

describe('dialogs', () => {
  it('answers each question with the button pressed, one after another', async () => {
    const first = confirm('Delete?', 'Delete', 'Cancel');
    const second = confirm('Approve?', 'Approve', 'Cancel', { destructive: false });
    expect(queue().map((d) => [d.message, d.destructive])).toEqual([
      ['Delete?', true],
      ['Approve?', false],
    ]);
    closeDialog(queue()[0].id, true);
    expect(queue().map((d) => d.message)).toEqual(['Approve?']);
    closeDialog(queue()[0].id, false);
    expect(await Promise.all([first, second])).toEqual([true, false]);
    expect(queue()).toHaveLength(0);
  });

  it('ignores a second answer to the same dialog', async () => {
    const answer = confirm('Delete?', 'Delete', 'Cancel');
    const next = confirm('Another?', 'Yes', 'Cancel');
    const { id } = queue()[0];
    closeDialog(id, false);
    closeDialog(id, true);
    expect(await answer).toBe(false);
    expect(queue().map((d) => d.message)).toEqual(['Another?']);
    closeDialog(queue()[0].id, false);
    await next;
  });

  it('makes a notice with a single button', async () => {
    const done = notify('Recorded.', 'OK');
    expect([queue()[0].cancelLabel, queue()[0].destructive]).toEqual([null, false]);
    closeDialog(queue()[0].id, true);
    await done;
  });
});
