import { locale } from '../i18n'

/** Kraje UE poza Polską; tę samą listę sprawdza serwer. */
const EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'GR', 'ES', 'NL', 'IE', 'LT', 'LU', 'LV', 'MT',
  'DE', 'PT', 'RO', 'SK', 'SI', 'SE', 'HU', 'IT']

export const countryName = (code: string) => new Intl.DisplayNames([locale()], { type: 'region' }).of(code) ?? code

export const euCountries = () =>
  EU.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, locale()))
