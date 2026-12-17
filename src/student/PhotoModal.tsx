import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../lib/i18n';
import { createPortal } from 'react-dom';
import { Icon } from '../components/icons';

/** 모달에 띄울 사진 한 장: 아래 설명 줄에 title 을 굵게, sub 를 옅게 쓴다 */
export interface ModalPhoto {
  id: number;
  url: string;
  alt: string;
  title: string;
  sub?: string;
}

/** 사진 줄을 from 번째에서 옆 장으로 넘긴다 (dir 1 다음, -1 이전) */
const slide = (t: HTMLDivElement | null, from: number, dir: 1 | -1) => t?.scrollTo({ left: (from + dir) * t.clientWidth, behavior: 'smooth' });

/** 사진 양옆 화살표. 끝 장에서는 보이지만 않게 하고 자리는 둔다 (자리까지 없애면 연달아 누르다 뒤의 사진이 눌린다) */
export function PhotoArrows({ index, count, onMove }: { index: number; count: number; onMove: (dir: 1 | -1) => void }) {
  return (
    <>
      <button type="button" className="photo-arrow photo-arrow--prev" aria-label={t('이전 사진')} disabled={index <= 0} onClick={() => onMove(-1)}>
        <Icon name="back" />
      </button>
      <button type="button" className="photo-arrow photo-arrow--next" aria-label={t('다음 사진')} disabled={index >= count - 1} onClick={() => onMove(1)}>
        <Icon name="back" />
      </button>
    </>
  );
}

/**
 * 사진 크게 보기 모달: 뒤를 어둡게 깔고 가운데 카드에 잘리지 않게 띄운다. 카드는 maxWidth 까지만 커진다
 * (작은 원본을 화면 가득 늘리면 흐려진다). 여러 장이면 옆으로 밀거나 화살표·←→ 키로 넘기고,
 * 닫기 버튼·카드 바깥·Esc 로 닫는다. 닫을 때 마지막으로 본 순서를 넘겨준다.
 * 넓은 화면의 사진 칸(sticky) 안에 그리면 위아래 메뉴 밑에 깔려서 body 에 바로 붙인다
 */
export function PhotoModal({
  photos,
  start,
  ratio,
  maxWidth,
  onClose,
}: {
  photos: ModalPhoto[];
  start: number;
  /** 사진 칸 가로세로 비율. 폰으로 세로로 찍은 배식 사진은 3/4, 고정 메뉴 사진은 4/3 */
  ratio: '3 / 4' | '4 / 3';
  maxWidth: number;
  onClose: (at: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  // 사진마다 실제 비율 (불러오면 채운다). 칸을 사진 비율에 맞춰서 닫기 버튼·설명이 사진에 붙게 한다
  const [sizes, setSizes] = useState<Record<number, string>>({});
  const shape = sizes[index] ?? ratio;
  // Esc 로 닫을 때 쓰는 최신 값
  const last = useRef({ index, onClose });
  useEffect(() => {
    last.current = { index, onClose };
  });

  useLayoutEffect(() => {
    if (track.current) track.current.scrollLeft = start * track.current.clientWidth;
  }, [start]);
  // 사진 비율에 맞춰 칸 크기가 바뀌면 보던 사진에 다시 맞춘다
  useLayoutEffect(() => {
    if (track.current) track.current.scrollLeft = index * track.current.clientWidth;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 칸 크기가 바뀔 때만
  }, [shape]);

  // 뒤 화면이 같이 밀리지 않게 막고, 닫으면 누른 사진 버튼으로 초점을 돌려준다
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') last.current.onClose(last.current.index);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') slide(track.current, last.current.index, e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const p = photos[index];
  const many = photos.length > 1;
  // 사진 바깥을 누르면 닫는다. 사진은 칸 안에 잘리지 않게(contain) 들어가 남는 곳이 검은 여백인데,
  // 그 여백도 img 영역이라 실제 사진이 그려진 곳 밖이면 닫는다 (버튼·화살표는 제외)
  const onModalClick = (e: React.MouseEvent) => {
    const el = e.target as HTMLElement;
    if (el.closest('button')) return;
    if (el instanceof HTMLImageElement && el.naturalWidth) {
      const box = el.getBoundingClientRect();
      const scale = Math.min(box.width / el.naturalWidth, box.height / el.naturalHeight);
      const w = el.naturalWidth * scale;
      const h = el.naturalHeight * scale;
      const x = e.clientX - box.left - (box.width - w) / 2;
      const y = e.clientY - box.top - (box.height - h) / 2;
      if (x >= 0 && x <= w && y >= 0 && y <= h) return;
    }
    onClose(index);
  };
  return createPortal(
    <div className="overlay overlay--center overlay--photo" onClick={() => onClose(index)}>
      {/* 닫기는 화면 왼쪽 위에 X 만 (사진은 옆으로 밀어 넘긴다) */}
      <button
        type="button"
        className="photo-modal__close"
        aria-label={t('닫기')}
        autoFocus
        onClick={(e) => {
          e.stopPropagation();
          onClose(index);
        }}
      >
        <Icon name="close" />
      </button>
      <div
        className="photo-modal"
        // 사진 칸이 화면 높이(위아래 여백 24px씩 뺀 만큼)를 넘지 않게 너비도 같이 줄인다 (넘치면 사진만 작아지고 양옆이 검게 남는다)
        style={{ maxWidth: `min(${maxWidth}px, calc((100dvh - 48px) * ${shape}))` }} role="dialog" aria-modal="true" aria-label={t('{title} 크게 보기', { title: p?.title ?? t('사진') })} onClick={(e) => {
          e.stopPropagation();
          onModalClick(e);
        }}>
        <div
          ref={track}
          className="photo-modal__track"
          style={{ aspectRatio: shape }}
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        >
          {photos.map((x, i) => (
            <img
              key={x.id}
              src={x.url}
              alt={x.alt}
              decoding="async"
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                if (w && h) setSizes((r) => ({ ...r, [i]: `${w} / ${h}` }));
              }}
            />
          ))}
        </div>
        <p className="photo-modal__caption">
          <b>{p?.title}</b>
          {p?.sub && <span>{p.sub}</span>}
          {many && <span>{`${index + 1}/${photos.length}`}</span>}
        </p>
      </div>
    </div>,
    document.body,
  );
}
