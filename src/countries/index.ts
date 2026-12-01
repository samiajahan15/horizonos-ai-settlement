import type { CountryId, CountryModule } from '@/lib/planning/types';
import { CANADA } from './canada';
import { GERMANY, UK } from './uk-germany';

export const COUNTRIES: Record<CountryId, CountryModule> = { canada: CANADA, uk: UK, germany: GERMANY };
export const COUNTRY_LIST = [CANADA, UK, GERMANY];
export const getCountry = (id: CountryId) => COUNTRIES[id];

const SYMBOL = { CAD: 'CA$', GBP: '£', EUR: '€' } as const;
export function money(amount: number, country: CountryId) {
  const c = COUNTRIES[country].currency;
  return `${SYMBOL[c]}${Math.round(amount).toLocaleString('en')}`;
}
