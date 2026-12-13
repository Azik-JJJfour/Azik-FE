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

/** 받침에 따라 으로/로 붙이기: "군만두로", "콩나물국으로", "물냉면으로". ㄹ받침은 '로' ("우동살로") */
export function euroRo(word: string): string {
  const last = word.trim().replace(/[^가-힣]+$/, '').slice(-1);
  if (!last || last < '가' || last > '힣') return `${word}(으)로`;
  const jong = (last.charCodeAt(0) - 0xac00) % 28;
  return `${word}${jong === 0 || jong === 8 ? '로' : '으로'}`;
}

/** 받침에 따라 은/는 붙이기: "탕수육은", "짬뽕국은", "샐러드는" */
export function eunNeun(word: string): string {
  const last = word.trim().replace(/[^가-힣]+$/, '').slice(-1);
  if (!last || last < '가' || last > '힣') return `${word}은(는)`;
  const hasBatchim = (last.charCodeAt(0) - 0xac00) % 28 !== 0;
  return `${word}${hasBatchim ? '은' : '는'}`;
}
