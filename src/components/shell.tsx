import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Compass, Home, Info, LayoutGrid, Map, MessageCircle, PlayCircle, RotateCcw, Send, Shield, AlertTriangle, Menu, X } from 'lucide-react';
import { useStore } from '@/store';
import { ROLE_HOME, ROLE_LABEL, roleForPath, type Role } from '@/lib/rbac';
import { Button, SandboxBadge } from './ui';
import { cn } from '@/lib/cn';
import { ImpactView } from './impact';
import { StoryRunner } from './story';

function PageLoading() {
  return <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500">Loading…</div>;
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="HorizonOS AI home">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill={light ? '#ffffff' : '#142542'} />
        <circle cx="16" cy="19" r="7" fill="#14b8a6" />
        <rect x="5" y="19" width="22" height="2.2" fill={light ? '#142542' : '#f8f7f3'} />
      </svg>
      <span className={cn('whitespace-nowrap text-base font-bold tracking-tight sm:text-lg', light ? 'text-white' : 'text-navy-800')}>
        HorizonOS <span className="text-teal-600">AI</span>
      </span>
    </Link>
  );
}

function Toaster() {
  const toast = useStore((s) => s.toast);
  const [visible, setVisible] = useState<typeof toast>(null);
  useEffect(() => {
    if (!toast) return;
    setVisible(toast);
    const t = setTimeout(() => setVisible(null), toast.undo ? 5000 : 3800);
    return () => clearTimeout(t);
  }, [toast]);
  if (!visible) return null;
  const Icon = visible.tone === 'warn' ? AlertTriangle : visible.tone === 'info' ? Info : CheckCircle2;
  return (
    <div role="status" aria-live="polite" className="fixed bottom-24 left-1/2 z-[90] -translate-x-1/2 md:bottom-8">
      <div className={cn('flex items-center gap-3 rounded-2xl px-5 py-3 text-sm font-medium text-white shadow-xl', visible.tone === 'warn' ? 'bg-amber-600' : 'bg-navy-800')}>
        <Icon className="h-5 w-5 text-teal-300" aria-hidden /> {visible.text}
        {visible.undo && <button type="button" className="underline" onClick={() => { visible.undo?.(); setVisible(null); }}>Undo</button>}
      </div>
    </div>
  );
}

function RoleSwitcher() {
  const { pathname } = useLocation();
  const role = roleForPath(pathname);
  const setRole = useStore((s) => s.setRole);
  const nav = useNavigate();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-slate-500 lg:inline">View as</span>
      <select
        aria-label="Switch demo portal"
        value={role}
        onChange={(e) => {
          const r = e.target.value as Role;
          setRole(r);
          nav(ROLE_HOME[r]);
        }}
        className="h-9 rounded-xl border-0 bg-slate-100 px-3 text-sm font-medium text-navy-800 ring-1 ring-slate-200 focus:ring-2 focus:ring-teal-500"
      >
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
          <option key={r} value={r}>
            {ROLE_LABEL[r]}
          </option>
        ))}
      </select>
    </label>
  );
}

function ResetButton() {
  const reset = useStore((s) => s.reset);
  const toast = useStore((s) => s.showToast);
  const nav = useNavigate();
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        reset();
        toast('Demo reset. Everything is back to the start.', 'info');
        nav('/app');
      }}
      aria-label="Reset demo"
    >
      <RotateCcw className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Reset demo</span>
    </Button>
  );
}

const SITE_GROUPS: [string, [string, string][]][] = [
    ['Product', [['/app', 'Immigrant app'], ['/demo-user', 'Story mode'], ['/app/simulator', 'Pathway simulator']]],
    ['Portals', [['/attorney', 'Attorney'], ['/nonprofit', 'Nonprofit'], ['/recruiter', 'Recruiter'], ['/admin', 'Admin'], ['/demo-admin', 'Admin demo']]],
    ['Trust', [['/security', 'Security'], ['/data', 'Data & residency'], ['/audit', 'Audit report'], ['/admin/evals', 'Evaluations']]],
    ['Learn', [['/architecture', 'Architecture'], ['/presentation', 'Presentation'], ['/pitchdeck', 'Pitch deck'], ['/docs', 'Docs'], ['/prompt', 'Master prompt']]],
  ];

function SiteMenus({mobile=false}:{mobile?:boolean}) {
  return <>{SITE_GROUPS.map(([label,links])=><details name={mobile?'mobile-site-menu':'desktop-site-menu'} key={label} className={cn('relative', mobile && 'rounded-lg bg-slate-50')}>
    <summary className="cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-navy-800 hover:bg-white">{label}</summary>
    <ul className={cn('min-w-44 space-y-1 rounded-xl bg-white p-2', !mobile && 'absolute left-0 top-full z-50 mt-1 shadow-xl ring-1 ring-slate-200')}>
      {links.map(([to,title])=><li key={to}><Link className="block rounded-lg px-3 py-2 text-sm text-navy-800 hover:bg-teal-50" to={to} onClick={(event)=>event.currentTarget.closest('details')?.removeAttribute('open')}>{title}</Link></li>)}
    </ul>
  </details>)}</>;
}
function Breadcrumb({path}:{path:string}) {
  if(path==='/') return null;
  const top=SITE_GROUPS.flatMap(([label,links])=>links.map(([to,title])=>({label,to,title})));
  const match=top.find((entry)=>entry.to===path);
  const appPages:Record<string,string>={'roadmap':'My Plan',assistant:'Ask HorizonOS',services:'Services',career:'Career',language:'Language','housing-benefits':'Housing and benefits',documents:'Documents',community:'Community',referrals:'Referrals',privacy:'Privacy',case:'My case'};
  const title=match?.title??appPages[path.split('/').at(-1)??'']??(path==='/documentation'?'Documentation':'Page not found');
  return <nav aria-label="Breadcrumb" className="no-print mx-auto flex max-w-7xl items-center gap-2 px-4 pt-4 text-sm text-slate-600 sm:px-6">
    <Link to="/" className="hover:underline">Home</Link><span aria-hidden="true">›</span><span>{match?.label??'Product'}</span><span aria-hidden="true">›</span><span className="font-semibold text-navy-800" aria-current="page">{title}</span>
  </nav>;
}


export function SiteShell() {
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setMenu(false);
  }, [loc.pathname]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  return (
    <div className="min-h-screen">
      <div className="no-print bg-navy-900 px-4 py-1.5 text-center text-xs text-navy-100">
        <Shield className="mr-1 inline h-3.5 w-3.5 text-teal-300" aria-hidden />
        General information, not legal advice. All people and organisations are fictional.
      </div>
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-2 sm:gap-4 sm:px-6">
          <Logo />
          <SandboxBadge className="hidden sm:inline-flex" />
          <Link to="/demo-user" aria-label="Story mode" className="shrink-0 rounded-lg px-1 py-2 sm:px-2 text-sm font-semibold text-teal-800"><PlayCircle className="h-5 w-5 sm:hidden" aria-hidden/><span className="hidden sm:inline">Story mode</span></Link>
          <nav className="hidden items-center xl:flex" aria-label="Site" key={loc.pathname}><SiteMenus /></nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <RoleSwitcher />
            <ResetButton />
            <Button variant="ghost" size="icon" className="xl:hidden" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu((m) => !m)}>
              {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
        {menu && (
          <nav className="border-t border-slate-200 bg-white px-4 py-3 xl:hidden" aria-label="Site mobile">
            <div className="mb-2 sm:hidden"><SandboxBadge /></div>
            <SiteMenus mobile />
          </nav>
        )}
      </header>
      <Breadcrumb path={loc.pathname} />
      <Suspense fallback={<PageLoading />}>
        <Outlet />
      </Suspense>
      <SiteFooter />
      <Toaster />
      <ImpactView />
      <StoryRunner />
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-white pb-24 md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-slate-500">Beyond Borders. Beyond Arrival. Free for immigrants. We never sell data.</p>
        </div>
        {SITE_GROUPS.map(([title, links]) => (
          <div key={title}>
            <div className="mb-2 text-sm font-semibold text-navy-800">{title}</div>
            <ul className="space-y-1.5">
              {links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="text-sm text-slate-600 hover:text-teal-700">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-100 px-6 py-4 text-center text-xs text-slate-500">
        HorizonOS AI is not a lawyer, government authority, credential evaluator or employer. It never guarantees visas, jobs, recognition, benefits or housing.
      </div>
    </footer>
  );
}

const APP_NAV = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/roadmap', label: 'My Plan', icon: Map },
  { to: '/app/assistant', label: 'Ask HorizonOS', icon: MessageCircle },
  { to: '/app/services', label: 'Services', icon: LayoutGrid },
  { to: '/app/referrals', label: 'Referrals', icon: Send },
  { to: '/app/privacy', label: 'Privacy', icon: Shield },
];

export function AppLayout() {
  return (
    <div className="mx-auto flex max-w-7xl gap-8 px-4 py-8 sm:px-6">
      <aside className="no-print sticky top-24 hidden h-fit w-56 shrink-0 md:block">
        <nav aria-label="Immigrant app" className="space-y-1">
          {APP_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} data-story={`nav-${label}`} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition', isActive ? 'bg-navy-800 text-white shadow' : 'text-slate-600 hover:bg-white hover:text-navy-800')}>
              <Icon className="h-5 w-5" aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 rounded-2xl bg-teal-50 p-4 text-sm text-teal-900 ring-1 ring-teal-100">
          <Compass className="mb-2 h-5 w-5" aria-hidden />
          New here? <Link to="/demo-user" className="font-semibold underline">Play the 60–90 second story</Link>.
        </div>
      </aside>
      <main className="min-w-0 flex-1 pb-20 md:pb-0">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </main>
      <nav aria-label="Immigrant app mobile" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white md:hidden">
        {APP_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium', isActive ? 'text-teal-700' : 'text-slate-500')}>
            <Icon className="h-5 w-5" aria-hidden />
            <span className="truncate">{label === 'Ask HorizonOS' ? 'Ask' : label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function PortalPage({ children }: { children: ReactNode }) {
  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>;
}

export function StoryCta() {
  return (
    <Link to="/demo-user" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900">
      <PlayCircle className="h-4 w-4" aria-hidden /> Play the story
    </Link>
  );
}
