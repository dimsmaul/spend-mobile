import type { WalletType } from '@/types';

// Same list as the web app (code, display name, wallet type it prefills).
const BANKS: [string, string][] = [
  ['bca', 'BCA'],
  ['mandiri', 'Bank Mandiri'],
  ['bri', 'BRI'],
  ['bni', 'BNI'],
  ['btn', 'BTN'],
  ['bsi', 'Bank Syariah Indonesia (BSI)'],
  ['cimb', 'CIMB Niaga'],
  ['danamon', 'Bank Danamon'],
  ['permata', 'PermataBank'],
  ['ocbc', 'OCBC'],
  ['maybank', 'Maybank'],
  ['uob', 'UOB'],
  ['hsbc', 'HSBC'],
  ['btpn', 'BTPN'],
  ['jenius', 'Jenius (BTPN)'],
  ['jago', 'Bank Jago'],
  ['seabank', 'SeaBank'],
  ['superbank', 'Superbank'],
  ['allo-bank', 'Allo Bank'],
  ['bank-aladin', 'Bank Aladin'],
  ['bank-bjb', 'Bank BJB'],
  ['bank-dki', 'Bank DKI'],
  ['bank-mega', 'Bank Mega'],
  ['bank-saqu', 'Bank Saqu'],
  ['blu-by-bca', 'blu by BCA Digital'],
  ['dbs-bank', 'DBS / Digibank'],
  ['krom-bank', 'Krom Bank'],
  ['neobank', 'Neobank (BNC)'],
];
const E_WALLETS: [string, string][] = [
  ['gopay', 'GoPay'],
  ['ovo', 'OVO'],
  ['dana', 'DANA'],
  ['shopeepay', 'ShopeePay'],
  ['linkaja', 'LinkAja'],
  ['flazz-bca', 'Flazz BCA'],
  ['mandiri-e-money', 'Mandiri e-Money'],
];

export const INSTITUTIONS: { value: string; label: string; type: WalletType }[] = [
  ...BANKS.map(([value, label]) => ({ value, label, type: 'BANK' as const })),
  ...E_WALLETS.map(([value, label]) => ({ value, label, type: 'E_WALLET' as const })),
  // PayLater only; the web app also files it as a bank.
  { value: 'kredivo', label: 'Kredivo', type: 'BANK' },
  { value: 'cash', label: 'Uang Tunai / Dompet Fisik', type: 'CASH' },
];

/** The institution a wallet name most likely belongs to, to prefill the edit form. */
export function matchInstitution(walletName: string, type: WalletType): string {
  const lower = walletName.toLowerCase();
  const found = INSTITUTIONS.find((i) => lower.includes(i.label.toLowerCase()));
  return found?.value ?? (type === 'CASH' ? 'cash' : 'bca');
}
