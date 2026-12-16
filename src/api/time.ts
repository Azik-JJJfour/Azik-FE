// 모든 시각은 KST(+09:00) 기준 (api-spec 공통 규칙)

import { lang, WEEKDAY_NAMES } from '../lib/i18n';

const KST_OFFSET_MIN = 9 * 60;

/** 지금 KST 시각을 담은 Date (UTC 필드에 KST 값이 들어가도록 이동시킨 값) */
function kstShifted(d = new Date()): Date {
  return new Date(d.getTime() + KST_OFFSET_MIN * 60_000);
}

/**
 * 지금 시각. 시연·테스트용으로 주소 뒤에 ?now=12:31 을 붙이면 오늘 그 시각(KST)으로 고정된다.
 */
export function now(): Date {
  try {
    const p =
      (window as unknown as { __JBOB_NOW?: string }).__JBOB_NOW ||
      new URLSearchParams(window.location.search).get('now');
    if (p && /^\d{1,2}:\d{2}$/.test(p)) {
      const [h, m] = p.split(':').map(Number);
      const today = kstDate(new Date());
      return new Date(`${today}T${pad(h)}:${pad(m)}:00+09:00`);
    }
  } catch {
    /* SSR 등 window 없음 */
  }
  return new Date();
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** "2026-12-08" */
export function kstDate(d: Date = now()): string {
  const k = kstShifted(d);
  return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}`;
}

/** "12:31" */
export function kstHHMM(d: Date = now()): string {
  const k = kstShifted(d);
  return `${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}`;
}

/** "2026-12-08T12:31:00+09:00" */
export function kstISO(d: Date = now()): string {
  const k = kstShifted(d);
  return `${kstDate(d)}T${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}:${pad(k.getUTCSeconds())}+09:00`;
}

/** ISO 문자열에서 "12:31" 꺼내기 */
export function hhmmOf(iso: string | null | undefined): string {
  if (!iso) return '';
  const m = iso.match(/T(\d{2}:\d{2})/);
  return m ? m[1] : '';
}

/** "12/8 (화)" */
export function dateLabel(date: string): string {
  const [y, mo, da] = date.split('-').map(Number);
  const dow = WEEKDAY_NAMES[lang()][new Date(Date.UTC(y, mo - 1, da)).getUTCDay()];
  return `${mo}/${da} (${dow})`;
}

/** "11:40" → 700 (분) */
export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** "2026-12-08" → 1(월) … 7(일). 백엔드 open_weekdays 와 같은 번호 */
export function isoWeekday(date: string): number {
  const [y, mo, da] = date.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, da)).getUTCDay() || 7;
}

/** "2026-12-08" 에 n일 더하기 */
export function addDays(date: string, n: number): string {
  const [y, mo, da] = date.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, da + n)).toISOString().slice(0, 10);
}
