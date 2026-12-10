import { BrowserRouter, Route, Routes } from 'react-router-dom';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<p>JBOB 준비 중</p>} />
      </Routes>
    </BrowserRouter>
  );
}
