// 탭 아이콘 모음. 피그마 SVG를 받으면 이 파일만 교체하면 된다.
import { Calendar, House, Link2, Menu, MessageSquare, SquareCheck, Volume1 } from 'lucide-react';

const p = { size: 22, strokeWidth: 1.6 } as const;

export const NavIcon = {
  soldout: <SquareCheck {...p} />,
  todayMenu: <Menu {...p} />,
  notice: <Volume1 {...p} />,
  feedback: <MessageSquare {...p} />,
  home: <House {...p} />,
  week: <Calendar {...p} />,
  link: <Link2 {...p} />,
};
