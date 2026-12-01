// Shapes shared by several features (same fields as the web app).
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string; // YYYY-MM-DD
  wallet_id: string;
  wallet_name: string | null;
  to_wallet_id: string | null; // transfers only
  admin_fee: number; // transfers only
  goal_id: string | null; // set on the web; the app keeps its bookkeeping in step
}

export type WalletType = 'BANK' | 'E_WALLET' | 'CASH' | 'INVESTMENT';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  balance: number;
  account_number: string | null;
  goal_ids: string[];
}

export interface Goal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null; // YYYY-MM-DD
  /** The primary wallet; `Wallet.goal_ids` holds the other connections. */
  wallet_id: string | null;
  icon: string | null;
}

export interface Budget {
  id: string;
  category: string;
  target_amount: number;
  spent_amount: number;
  period: string; // YYYY-MM
  category_ids: string[];
}

/** A draft transaction waiting to be approved. */
export interface InboxItem {
  id: string;
  source: 'RECEIPT' | 'BANK_CSV' | 'RECURRING' | 'MANUAL';
  description: string;
  amount: number;
  date: string; // YYYY-MM-DD
  category: string;
  wallet_id: string | null;
  wallet_name: string | null;
  /** Storage path of a receipt photo sent to a bot; deleted after seven days. */
  photo: string | null;
  /** The receipt date could not be read, so `date` is the day it arrived. */
  date_guessed: boolean;
}

export type Interval = 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface RecurringRule {
  id: string;
  name: string;
  amount: number;
  type: 'EXPENSE' | 'INCOME';
  interval: Interval;
  next_due_date: string; // YYYY-MM-DD
  category: string;
  is_paused: boolean;
  wallet_id: string | null;
  wallet_name: string | null;
}

export type DebtType = 'PAYABLE' | 'RECEIVABLE';
export type DebtStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';

export interface Debt {
  id: string;
  type: DebtType;
  status: DebtStatus;
  person_name: string;
  amount: number;
  remaining_amount: number;
  due_date: string; // YYYY-MM-DD
  wallet_id: string | null;
  wallet_name: string | null;
  notes: string | null;
}
