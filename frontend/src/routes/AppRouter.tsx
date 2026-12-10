import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from '../pages/public/HomePage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
