import { useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import FeedbackPage from './owner/FeedbackPage';
import MenuReviewPage from './owner/MenuReviewPage';
import NoticePage from './owner/NoticePage';
import OwnerLayout, { OwnerIndex } from './owner/OwnerLayout';
import OwnerInstallPage from './owner/OwnerInstallPage';
import OwnerLogin from './owner/OwnerLogin';
import { MealReportPage, ReportsPage } from './owner/ReportsPage';
import SoldOutPage from './owner/SoldOutPage';
import TodayMenuPage from './owner/TodayMenuPage';
import WeekMenuPage from './owner/WeekMenuPage';
import CafeteriaPage from './student/CafeteriaPage';
import AskPage from './student/AskPage';
import StudentFeedbackPage from './student/FeedbackPage';
import GuidePage from './student/GuidePage';
import HomePage from './student/HomePage';
import MorePage from './student/MorePage';
import InstallPage from './student/InstallPage';
import PrivacyPage from './student/PrivacyPage';
import PushPage from './student/PushPage';
import RatePage from './student/RatePage';
import RatePickPage from './student/RatePickPage';
import RoulettePage from './student/RoulettePage';
import WeekPage from './student/WeekPage';
import PullToRefresh from './components/PullToRefresh';
import { useLang } from './lib/i18n';
import { trackPage } from './lib/analytics';
import { startClarity } from './lib/clarity';
import { refreshPush } from './lib/push';
import { reloadOnReturn } from './lib/version';

/** 화면을 옮길 때마다 방문 통계에 남긴다 (VITE_GA_ID가 있을 때만). 학생 화면이면 히트맵(Clarity)도 켠다 (VITE_CLARITY_ID가 있을 때만) */
function PageViews() {
  const { pathname } = useLocation();
  useEffect(() => {
    trackPage(pathname);
    startClarity(pathname);
  }, [pathname]);
  return null;
}

/**
 * 다른 화면으로 넘어가면 맨 위부터 보여준다 (주간 메뉴를 내려서 끼니를 누르면 식당 화면이 아래에서 열리던 문제).
 * 뒤로 가기는 브라우저가 원래 위치로 돌려 두고, 같은 화면에서 끼니·탭만 바꿀 때(주소 ? 뒤만 바뀜)는 그대로 둔다
 */
function ScrollToTop() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0);
  }, [pathname, type]);
  return null;
}

export default function App() {
  // 언어를 바꾸면 화면을 새로 그린다 (문구·날짜·메뉴 번역이 모두 바뀐다)
  const lang = useLang();
  // 앱으로 돌아왔는데 새 버전이 배포돼 있으면 다시 불러온다 (홈 화면에 추가한 앱도 새 화면을 받게)
  useEffect(() => reloadOnReturn(), []);
  // 켜 둔 학생 알림의 토큰을 서버에 다시 알린다 (토큰은 가끔 바뀐다). 식당 화면은 OwnerLayout 이 한다
  useEffect(() => {
    if (!location.pathname.startsWith('/owner')) refreshPush(false);
  }, []);
  return (
    <BrowserRouter>
      <ScrollToTop />
      <PageViews />
      {/* 어느 화면이든 맨 위에서 끌어내리면 새로 불러온다 (터치 화면) */}
      <PullToRefresh />
      <Routes key={lang}>
        {/* 학생 */}
        <Route path="/" element={<HomePage />} />
        <Route path="/cafeterias/:id" element={<CafeteriaPage />} />
        <Route path="/cafeterias/:id/rate" element={<RatePage />} />
        <Route path="/rate" element={<RatePickPage />} />
        <Route path="/week" element={<WeekPage />} />
        <Route path="/roulette" element={<RoulettePage />} />
        <Route path="/feedback" element={<StudentFeedbackPage />} />
        <Route path="/claude-guide" element={<GuidePage />} />
        <Route path="/ask" element={<AskPage />} />
        <Route path="/more" element={<MorePage />} />
        <Route path="/install" element={<InstallPage />} />
        <Route path="/alerts" element={<PushPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        {/* 식당 (대표 폰) */}
        <Route path="/owner/login/:slug" element={<OwnerLogin />} />
        <Route path="/owner" element={<OwnerLayout />}>
          <Route index element={<OwnerIndex />} />
          <Route path="soldout" element={<SoldOutPage />} />
          <Route path="menu" element={<TodayMenuPage />} />
          <Route path="menu/week" element={<WeekMenuPage />} />
          <Route path="notice" element={<NoticePage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="feedback/reports" element={<ReportsPage />} />
          <Route path="feedback/reports/:date/:meal" element={<MealReportPage />} />
          <Route path="feedback/:meal/:name" element={<MenuReviewPage />} />
          <Route path="install" element={<OwnerInstallPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
