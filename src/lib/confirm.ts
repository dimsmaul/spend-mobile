// The app's own dialogs. These functions only queue them; `DialogHost` draws them. The device's
// built-in alert is not used, so every dialog follows the app's design.
import { create } from 'zustand';

export interface Dialog {
  id: number;
  message: string;
  okLabel: string;
  /** Null for a notice, which has only one button. */
  cancelLabel: string | null;
  /** Red confirm button, for deleting and the like. */
  destructive: boolean;
  resolve: (ok: boolean) => void;
}

/** Shown one at a time, in the order they were asked for. */
export const useDialogs = create<{ queue: Dialog[] }>(() => ({ queue: [] }));

let nextId = 0;

function open(dialog: Omit<Dialog, 'id' | 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    useDialogs.setState(({ queue }) => ({
      queue: [...queue, { ...dialog, id: ++nextId, resolve }],
    }));
  });
}

/** Answers a dialog. A second answer, such as a double tap, does nothing. */
export function closeDialog(id: number, ok: boolean): void {
  const dialog = useDialogs.getState().queue.find((item) => item.id === id);
  if (!dialog) return;
  useDialogs.setState(({ queue }) => ({ queue: queue.filter((item) => item.id !== id) }));
  dialog.resolve(ok);
}

/** Yes/no question. Destructive unless said otherwise, since most questions are about removing. */
export const confirm = (
  message: string,
  okLabel: string,
  cancelLabel: string,
  { destructive = true }: { destructive?: boolean } = {},
) => open({ message, okLabel, cancelLabel, destructive });

/** Something to read, with one button. */
export const notify = (message: string, okLabel: string) =>
  open({ message, okLabel, cancelLabel: null, destructive: false });
