import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from '../pages/public/HomePage';
import { ReportFormPage } from '../pages/public/ReportFormPage';
import { TrackReportPage } from '../pages/public/TrackReportPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/denunciar" element={<ReportFormPage />} />
        <Route path="/seguimiento" element={<TrackReportPage />} />
      </Routes>
    </BrowserRouter>
  );
}
