import AsyncStorage from '@react-native-async-storage/async-storage';
import { ADDRESSES } from '../constants/addresses';

export interface Address {
  label: string;
  customerAddress: string;
  customerPostalCodeCity: string;
}

const KEY = 'saved_addresses';

export async function loadAddresses(): Promise<Address[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  await AsyncStorage.setItem(KEY, JSON.stringify(ADDRESSES));
  return ADDRESSES;
}

export async function saveAddresses(addresses: Address[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(addresses));
}