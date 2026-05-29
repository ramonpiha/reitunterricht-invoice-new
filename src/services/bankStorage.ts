import AsyncStorage from '@react-native-async-storage/async-storage';

export type BankDetail = {
  label: string;
  iban: string;
  bic: string;
  accountHolder: string;
};

const KEY = 'saved_bank_details';

export const DEFAULT_BANKS: BankDetail[] = [
  {
    label: 'Theresa Singer (Standard)',
    iban: 'AT69 2050 3033 5373 3938',
    bic: 'SPIHAT22XXX',
    accountHolder: 'Theresa Singer',
  },
];

export async function loadBankDetails(): Promise<BankDetail[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  await AsyncStorage.setItem(KEY, JSON.stringify(DEFAULT_BANKS));
  return DEFAULT_BANKS;
}

export async function saveBankDetails(banks: BankDetail[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(banks));
}