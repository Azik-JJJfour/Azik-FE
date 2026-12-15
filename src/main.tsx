import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { warmMenus } from './student/data';
import './styles.css';

// 학생 화면이면 화면을 그리는 동안 오늘·두 주 치 메뉴를 미리 받기 시작한다
if (!location.pathname.startsWith('/owner')) warmMenus();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
