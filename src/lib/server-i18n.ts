import { cookies } from 'next/headers';
import type { Lang } from './i18n';

export const LANG_COOKIE = 'hb_lang';
export const LOCATION_COOKIE = 'hb_loc';

export async function getServerLang(): Promise<Lang> {
  const cookieStore = await cookies();
  const val = cookieStore.get(LANG_COOKIE)?.value;
  return val === 'en' ? 'en' : 'bn';
}

export async function getServerLocation(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(LOCATION_COOKIE)?.value || 'all';
}
