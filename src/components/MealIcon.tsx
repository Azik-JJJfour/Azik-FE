import type { MealType } from '../api/types';

/**
 * 끼니 아이콘: 아침(간편식 포함)은 해 뜨는 모양, 점심(정식·일품)은 해, 저녁은 달.
 * 글자를 읽기 전에 시간대가 눈에 들어오게 끼니 이름 앞에 붙인다. 선 굵기는 다른 아이콘과 같게
 */
export function MealIcon({ meal }: { meal: MealType }) {
  const part = meal === 'simple' || meal === 'breakfast' ? 'morning' : meal === 'dinner' ? 'evening' : 'noon';
  return (
    <svg className={`meal-icon meal-icon--${part}`} viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {part === 'morning' && (
        <>
          <path d="M7 17a5 5 0 0 1 10 0" />
          <path d="M3 17h18M12 5.5v3M5.6 9.6l1.6 1.6M18.4 9.6l-1.6 1.6M7 20.5h10" />
        </>
      )}
      {part === 'noon' && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
        </>
      )}
      {part === 'evening' && <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />}
    </svg>
  );
}
