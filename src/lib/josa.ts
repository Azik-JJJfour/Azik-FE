/** 받침에 따라 을/를 붙이기: "탕수육을", "간짜장을", "추가밥을", "샐러드를" */
export function eulReul(word: string): string {
  const last = word.trim().replace(/[^가-힣]+$/, '').slice(-1);
  if (!last || last < '가' || last > '힣') return `${word}을(를)`;
  const hasBatchim = (last.charCodeAt(0) - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? '을' : '를'}`;
}

/** 스낵바에 쓸 짧은 이름: "수제흑돈탕수육" → 그대로, 괄호는 뗀다 */
export function shortName(name: string): string {
  return name.replace(/\(.*?\)/g, '').trim() || name;
}
