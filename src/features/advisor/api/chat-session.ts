import { create } from 'zustand';

/**
 * Which chat is open: `undefined` follows the newest one (as the web app does), `null` is a new
 * chat that is only stored once it has an answer, and a string is a chosen past chat.
 */
export type SessionChoice = string | null | undefined;

export const useChatSession = create<{ choice: SessionChoice }>(() => ({ choice: undefined }));

export const openChat = (choice: SessionChoice) => useChatSession.setState({ choice });
