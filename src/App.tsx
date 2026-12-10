import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import FeedbackPage from './owner/FeedbackPage';
import NoticePage from './owner/NoticePage';
import OwnerLayout from './owner/OwnerLayout';
import OwnerLogin from './owner/OwnerLogin';
import SoldOutPage from './owner/SoldOutPage';
import TodayMenuPage from './owner/TodayMenuPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 식당 (대표 폰) */}
        <Route path="/owner/login/:slug" element={<OwnerLogin />} />
        <Route path="/owner" element={<OwnerLayout />}>
          <Route index element={<Navigate to="soldout" replace />} />
          <Route path="soldout" element={<SoldOutPage />} />
          <Route path="menu" element={<TodayMenuPage />} />
          <Route path="notice" element={<NoticePage />} />
          <Route path="feedback" element={<FeedbackPage />} />
        </Route>

        <Route path="*" element={<p>JBOB 준비 중</p>} />
      </Routes>
    </BrowserRouter>
  );
}
