/** 켜기·끄기 스위치 (알림 받기 #253). 동그라미가 켜진 쪽으로 미끄러진다. busy 동안은 누를 수 없다 */
export function Switch({ label, on, busy, onChange }: { label: string; on: boolean; busy?: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" disabled={busy} onClick={onChange}>
      <span className="switch__knob" />
    </button>
  );
}
