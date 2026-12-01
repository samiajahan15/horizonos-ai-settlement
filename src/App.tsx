import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout, SiteShell } from './components/shell';
import Landing from './pages/Landing';
import AppHome from './pages/app/Home';

const Roadmap = lazy(() => import('./pages/app/Roadmap'));
const Assistant = lazy(() => import('./pages/app/Assistant'));
const Services = lazy(() => import('./pages/app/Services'));
const Career = lazy(() => import('./pages/app/Career'));
const Language = lazy(() => import('./pages/app/Language'));
const HousingBenefits = lazy(() => import('./pages/app/HousingBenefits'));
const Documents = lazy(() => import('./pages/app/Documents'));
const Community = lazy(() => import('./pages/app/Community'));
const CasePage = lazy(() => import('./pages/app/Case'));
const Simulator = lazy(() => import('./pages/app/Simulator'));
const Referrals = lazy(() => import('./pages/app/Referrals'));
const Privacy = lazy(() => import('./pages/app/Privacy'));
const DemoUser = lazy(() => import('./pages/DemoUser'));
const Attorney = lazy(() => import('./pages/portals/Attorney'));
const Nonprofit = lazy(() => import('./pages/portals/Nonprofit'));
const Recruiter = lazy(() => import('./pages/portals/Recruiter'));
const Admin = lazy(() => import('./pages/portals/Admin'));
const Evals = lazy(() => import('./pages/portals/Evals'));
const DataPage = lazy(() => import('./pages/gov/Data'));
const Security = lazy(() => import('./pages/gov/Security'));
const Architecture = lazy(() => import('./pages/gov/Architecture'));
const Audit = lazy(() => import('./pages/gov/Audit'));
const Docs = lazy(() => import('./pages/gov/Docs'));
const Slides = lazy(() => import('./pages/gov/Slides'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Loading() {
  return <div className="flex min-h-[50vh] items-center justify-center text-slate-500">Loading…</div>;
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<SiteShell />}>
          <Route index element={<Landing />} />
          <Route path="app" element={<AppLayout />}>
            <Route index element={<AppHome />} />
            <Route path="roadmap" element={<Roadmap />} />
            <Route path="assistant" element={<Assistant />} />
            <Route path="services" element={<Services />} />
            <Route path="career" element={<Career />} />
            <Route path="language" element={<Language />} />
            <Route path="housing-benefits" element={<HousingBenefits />} />
            <Route path="documents" element={<Documents />} />
            <Route path="community" element={<Community />} />
            <Route path="case" element={<CasePage />} />
            <Route path="simulator" element={<Simulator />} />
            <Route path="referrals" element={<Referrals />} />
            <Route path="privacy" element={<Privacy />} />
          </Route>
          <Route path="demo-user" element={<DemoUser />} />
          <Route path="demo-admin" element={<Admin demo />} />
          <Route path="attorney" element={<Attorney />} />
          <Route path="nonprofit" element={<Nonprofit />} />
          <Route path="recruiter" element={<Recruiter />} />
          <Route path="admin" element={<Admin />} />
          <Route path="admin/evals" element={<Evals />} />
          <Route path="data" element={<DataPage />} />
          <Route path="security" element={<Security />} />
          <Route path="architecture" element={<Architecture />} />
          <Route path="audit" element={<Audit />} />
          <Route path="docs" element={<Docs />} />
          <Route path="prompt" element={<Docs initialTab="prompt" />} />
          <Route path="documentation" element={<Navigate to="/docs" replace />} />
          <Route path="presentation" element={<Slides deck="presentation" />} />
          <Route path="pitchdeck" element={<Slides deck="pitch" />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
