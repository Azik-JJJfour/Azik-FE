import type { MenuItem } from '../api/types';

/**
 * 교수회관 고정 메뉴 사진. 메뉴가 바뀌지 않아 서버에 올리지 않고 화면 파일로 둔다 (public/menu/faculty).
 * 식당 메뉴판 이미지에서 음식 사진 부분만 잘랐다. 실제 배식 사진이 아니라 예시 사진이다
 */
export const FIXED_PHOTOS: Record<string, string> = {
  돌담아래순두부: '/menu/faculty/sundubu.jpg',
  제주도새기국밥: '/menu/faculty/gukbap.jpg',
  '장인떡만둣국(고기)': '/menu/faculty/mandu-meat.jpg',
  '장인떡만둣국(김치)': '/menu/faculty/mandu-kimchi.jpg',
  제주돔베고기국수: '/menu/faculty/dombae-noodle.jpg',
  들기름비빔국수: '/menu/faculty/perilla-noodle.jpg',
};

/** 홈 교수회관 카드에서 맨 앞에 보이는 메뉴 사진 */
export const FIXED_COVER = '제주돔베고기국수';

export const fixedPhotoOf = (item: MenuItem): string | undefined => (item.fixed ? FIXED_PHOTOS[item.name] : undefined);
