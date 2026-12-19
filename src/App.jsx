import { BrowserRouter, Routes, Route, useLocation, Outlet } from 'react-router-dom';
import { ReportsProvider } from './state.jsx';
import Layout from './components/Layout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Board from './pages/Board.jsx';
import Report from './pages/Report.jsx';
import AreaDetail from './pages/AreaDetail.jsx';
import Compare from './pages/Compare.jsx';
import About from './pages/About.jsx';
import NotFound from './pages/NotFound.jsx';

function Guarded() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname}>
      <Outlet />
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ReportsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route element={<Guarded />}>
              <Route index element={<Board />} />
              <Route path="report" element={<Report />} />
              <Route path="area/:areaId" element={<AreaDetail />} />
              <Route path="compare" element={<Compare />} />
              <Route path="about" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </ReportsProvider>
    </BrowserRouter>
  );
}
