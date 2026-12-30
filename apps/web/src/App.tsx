import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Activity, ArrowUpRight, CalendarDays, Check, Copy,
  ChevronRight, Compass, FolderKanban, Home, NotebookPen, Plus,
  Search, ShieldCheck, Trash2, Wrench, Zap, Crown, Calculator,
  Settings
} from 'lucide-react';
import {
  calculateHighestSingleApplianceSurge,
  calculateLoadSummary,
  type ApplianceInput,
} from '../../../packages/shared/src';
import { ApiError } from './api/client';
import { applianceCatalogue } from './config';
const AuthView = lazy(() => import('./auth/AuthView'));
import { useAuth } from './auth/AuthContext';
import {
  createProjectAndCalculation,
  deleteProject as deleteServerProject,
  persistApplianceChanges,
  synchronizeLocalData,
} from './persistence/sync';
import type {
  Load,
  Period,
  Project,
  ServerCalculation,
  ServerProject,
} from './persistence/types';
import type {
  SubscriptionCurrent,
  SubscriptionEntitlements,
  SubscriptionPlansResponse,
  PaymentInitializeResponse,
} from './subscriptions/types';
const NotesView = lazy(() => import('./notes/NotesView'));
const LegalViews = lazy(() => import('./legal/LegalViews'));
const AdvancedSizingPanel = lazy(() => import('./engineering/AdvancedSizingPanel'));
import { getGreetingForDate } from './greeting';
import SolarTools from './solar-tools/SolarTools';
import ProfileSettings from './account/ProfileSettings';
import InternalAccessPanel from './account/InternalAccessPanel';

type View = 'home' | 'projects' | 'estimate' | 'tools' | 'settings' | 'notes' | 'legal';

const catalogueCategories = [
  'Kitchen',
  'Cooling',
  'Lighting',
  'Electronics',
  'Laundry',
  'Water Systems',
  'Entertainment',
  'Office Equipment',
  'Security',
  'Other',
] as const;

const fmt = (n: number, digits = 0) => n.toLocaleString('en-NG', { maximumFractionDigits: digits, minimumFractionDigits: digits });
const loadKey = 'borex-solaris-loads';
const projectKey = 'borex-solaris-projects';
const migrationMarkerKey = 'borex-solaris-storage-migrated-user';

function read<T,>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; }
  catch { return fallback; }
}

function userStorageKey(userId: string, key: string): string {
  return `${key}:${userId}`;
}

function migrateLegacyStorage(userId: string): void {
  if (localStorage.getItem(migrationMarkerKey)) {
    return;
  }

  const legacyLoads = localStorage.getItem(loadKey);
  const legacyProjects = localStorage.getItem(projectKey);
  if (legacyLoads !== null) {
    localStorage.setItem(userStorageKey(userId, loadKey), legacyLoads);
  }
  if (legacyProjects !== null) {
    localStorage.setItem(userStorageKey(userId, projectKey), legacyProjects);
  }
  localStorage.removeItem(loadKey);
  localStorage.removeItem(projectKey);
  localStorage.setItem(migrationMarkerKey, userId);
}

function readLoads(userId: string): Load[] {
  const stored = read<Partial<Load>[]>(
    userStorageKey(userId, loadKey),
    [],
  );
  return stored.map(load => {
    const legacy = load as Partial<Load> & { period?: Period; hours?: number };
    const period = legacy.period ?? 'Day';
    const hours = Number.isFinite(legacy.hours) ? Number(legacy.hours) : 0;
    const daytimeHours = period === 'Night' ? 0 : (legacy.daytimeHours ?? (period === 'Both' ? 0 : hours));
    const nighttimeHours = period === 'Day' ? 0 : (legacy.nighttimeHours ?? (period === 'Both' ? 0 : hours));
    return {
      id: typeof legacy.id === 'string' ? legacy.id : crypto.randomUUID(),
      serverId: typeof legacy.serverId === 'string' ? legacy.serverId : undefined,
      name: typeof legacy.name === 'string' ? legacy.name : 'Appliance',
      category: typeof (legacy as Partial<Load>).category === 'string'
        ? (legacy as Partial<Load>).category as string
        : 'General',
      watts: typeof legacy.watts === 'number' ? legacy.watts : 1,
      qty: typeof legacy.qty === 'number' ? legacy.qty : 1,
      hours,
      daytimeHours,
      nighttimeHours,
      period,
      critical: typeof legacy.critical === 'boolean' ? legacy.critical : false,
      surge: typeof legacy.surge === 'number' ? legacy.surge : 1,
    };
  });
}

function readProjects(userId: string): Project[] {
  const stored = read<Partial<Project>[]>(
    userStorageKey(userId, projectKey),
    [],
  );
  return stored.map(project => ({
    id: typeof project.id === 'string' ? project.id : crypto.randomUUID(),
    serverId:
      typeof project.serverId === 'string' ? project.serverId : undefined,
    version:
      typeof project.version === 'number' && project.version >= 1
        ? project.version
        : 1,
    name: typeof project.name === 'string' ? project.name : 'Project',
    createdAt:
      typeof project.createdAt === 'string'
        ? project.createdAt
        : new Date().toISOString(),
    connected:
      typeof project.connected === 'number' ? project.connected : 0,
    daily: typeof project.daily === 'number' ? project.daily : 0,
    updatedAt:
      typeof project.updatedAt === 'string'
        ? project.updatedAt
        : typeof project.createdAt === 'string'
          ? project.createdAt
          : new Date().toISOString(),
  }));
}

function App() {
  const { status } = useAuth();
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  const hasAuthActionToken =
    searchParams.has('token') ||
    searchParams.has('verifyEmailToken') ||
    hashParams.has('token') ||
    hashParams.has('verifyEmailToken');
  if (hasAuthActionToken) {
    return (
      <Suspense fallback={<div className="splash-screen">Loading...</div>}>
        <AuthView />
      </Suspense>
    );
  }
  if (status === 'restoring') {
    return (
      <main className="appShell authScreen">
        <div className="authRestoring">Restoring secure session…</div>
      </main>
    );
  }
  if (status === 'unauthenticated') {
    return (
      <Suspense fallback={<div className="splash-screen">Loading...</div>}>
        <AuthView />
      </Suspense>
    );
  }
  return <BorexApp />;
}

function BorexApp() {
  const { user, request, logout } = useAuth();
  const userId = user!.id;
  migrateLegacyStorage(userId);
  const scopedLoadKey = userStorageKey(userId, loadKey);
  const scopedProjectKey = userStorageKey(userId, projectKey);
  const [view, setViewState] = useState<View>('home');
  const [loads, setLoads] = useState<Load[]>(() => readLoads(userId));
  const [projects, setProjects] = useState<Project[]>(() =>
    readProjects(userId),
  );
  const [calculations, setCalculations] = useState<ServerCalculation[]>([]);
  const [client, setClient] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customWatts, setCustomWatts] = useState('');
  const [customCategory, setCustomCategory] = useState('General');
  const [search, setSearch] = useState('');
  const [catalogueSearch, setCatalogueSearch] = useState('');
  const [catalogueCategory, setCatalogueCategory] = useState('All');
  const [notice, setNotice] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [historyCount, setHistoryCount] = useState(0);
  const [subscriptionPlans, setSubscriptionPlans] =
    useState<SubscriptionPlansResponse | null>(null);
  const [subscriptionCurrent, setSubscriptionCurrent] =
    useState<SubscriptionCurrent | null>(null);
  const [subscriptionEntitlements, setSubscriptionEntitlements] =
    useState<SubscriptionEntitlements | null>(null);
  const [subscriptionLoadFailed, setSubscriptionLoadFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [reduceMotion, setReduceMotion] = useState(
    () => localStorage.getItem('borex-solaris-reduce-motion') === 'true',
  );
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectDirty, setProjectDirty] = useState(false);
  const [projectSaveStatus, setProjectSaveStatus] =
    useState<'saved' | 'saving' | 'failed'>('saved');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reduceMotion', reduceMotion);
    localStorage.setItem(
      'borex-solaris-reduce-motion',
      reduceMotion ? 'true' : 'false',
    );
  }, [reduceMotion]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (projectDirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [projectDirty]);

  useEffect(() => {
    let active = true;
    synchronizeLocalData(request, loads, projects)
      .then((result) => {
        if (!active) return;
        setLoads(result.loads);
        setProjects(result.projects);
        setCalculations(result.calculations);
        setHistoryCount(result.calculations.length);
        localStorage.setItem(scopedLoadKey, JSON.stringify(result.loads));
        localStorage.setItem(scopedProjectKey, JSON.stringify(result.projects));
      })
      .catch(() => {
        if (active) {
          setNotice('Server sync unavailable. Your local data remains safe on this device.');
        }
      });
    return () => {
      active = false;
    };
  }, [request, scopedLoadKey, scopedProjectKey]);

  useEffect(() => {
    let active = true;
    Promise.all([
      request<SubscriptionPlansResponse>('/subscriptions/plans'),
      request<SubscriptionCurrent>('/subscriptions/current'),
      request<SubscriptionEntitlements>('/subscriptions/entitlements'),
    ])
      .then(([plans, current, entitlements]) => {
        if (!active) return;
        setSubscriptionPlans(plans);
        setSubscriptionCurrent(current);
        setSubscriptionEntitlements(entitlements);
        setSubscriptionLoadFailed(false);
      })
      .catch(() => {
        if (active) {
          setSubscriptionLoadFailed(true);
          setNotice('Subscription status unavailable.');
        }
      });
    return () => {
      active = false;
    };
  }, [request]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get('reference');
    if (!reference || params.get('payment') !== 'callback') {
      return;
    }
    setView('settings');
    void request<unknown>(`/subscriptions/payments/verify/${encodeURIComponent(reference)}`)
      .then(async () => {
        const [current, entitlements] = await Promise.all([
          request<SubscriptionCurrent>('/subscriptions/current'),
          request<SubscriptionEntitlements>('/subscriptions/entitlements'),
        ]);
        setSubscriptionCurrent(current);
        setSubscriptionEntitlements(entitlements);
        setNotice('Payment verified. Premium access is active.');
      })
      .catch(() => {
        setNotice('Payment verification failed or is pending. Check billing status.');
      });
  }, [request]);

  const updateLoads = (next: Load[]) => {
    const previous = loads;
    setLoads(next);
    setProjectDirty(true);
    setProjectSaveStatus('saving');
    localStorage.setItem(scopedLoadKey, JSON.stringify(next));
    void persistApplianceChanges(request, next, previous)
      .then((persisted) => {
        setLoads(persisted);
        localStorage.setItem(scopedLoadKey, JSON.stringify(persisted));
      })
      .catch(() => {
        setNotice('Appliance changes were kept locally but could not be saved to the server.');
      });
  };
  const updateProjects = (next: Project[]) => {
    setProjects(next);
    localStorage.setItem(scopedProjectKey, JSON.stringify(next));
  };

  const setView = (next: View) => {
    if (
      view === 'estimate' &&
      next !== 'estimate' &&
      projectDirty &&
      !window.confirm('You have unsaved project changes. Leave this estimate?')
    ) {
      return;
    }
    setViewState(next);
  };

  const removeProject = async (project: Project) => {
    if (!window.confirm(`Delete "${project.name}"? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteServerProject(request, project);
      setProjects((current) => {
        const next = current.filter((candidate) => candidate.id !== project.id);
        localStorage.setItem(scopedProjectKey, JSON.stringify(next));
        return next;
      });
      setNotice('Project deleted.');
    } catch {
      setNotice('Project could not be deleted.');
    }
  };

  const startTrial = async () => {
    try {
      const current = await request<SubscriptionCurrent>(
        '/subscriptions/trials',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
        },
      );
      const entitlements = await request<SubscriptionEntitlements>(
        '/subscriptions/entitlements',
      );
      setSubscriptionCurrent(current);
      setSubscriptionEntitlements(entitlements);
      setNotice('Your seven-day Premium trial is active.');
    } catch {
      setNotice('The Premium trial could not be activated.');
    }
  };

  const cancelSubscription = async () => {
    try {
      const current = await request<SubscriptionCurrent>(
        '/subscriptions/cancel',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
        },
      );
      const entitlements = await request<SubscriptionEntitlements>(
        '/subscriptions/entitlements',
      );
      setSubscriptionCurrent(current);
      setSubscriptionEntitlements(entitlements);
      setNotice('Premium cancellation scheduled. Access remains until expiry.');
    } catch {
      setNotice('Premium cancellation could not be completed.');
    }
  };

  const startPremiumPayment = async () => {
    try {
      const payment = await request<PaymentInitializeResponse>(
        '/subscriptions/payments/initialize',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
        },
      );
      window.location.assign(payment.authorizationUrl);
    } catch {
      setNotice('Paystack is unavailable or not configured.');
    }
  };

  const openAdvancedSizing = () => {
    if (!subscriptionEntitlements) {
      setNotice(
        subscriptionLoadFailed
          ? 'Premium access could not be checked. Reload subscription status and try again.'
          : 'Checking your Premium access…',
      );
      return;
    }
    if (subscriptionEntitlements.premium) {
      setView('estimate');
      return;
    }
    setView('settings');
    setNotice('Choose a Premium trial or upgrade to unlock advanced sizing.');
  };

  const totals = useMemo(() => {
    const applianceInputs: ApplianceInput[] = loads.map(load => ({
      id: load.id,
      name: load.name,
      quantity: load.qty,
      unitWatts: load.watts,
      daytimeHours: load.daytimeHours,
      nighttimeHours: load.nighttimeHours,
      startingMultiplier: load.surge,
      includedInScenario: load.critical,
    }));
    if (!applianceInputs.length) {
      return {
        connected: 0,
        daily: 0,
        peak: 0,
        dayEnergy: 0,
        nightEnergy: 0,
        simultaneous: 0,
      };
    }
    const summary = calculateLoadSummary(applianceInputs);
    const surge = calculateHighestSingleApplianceSurge(applianceInputs);
    return {
      connected: summary.connectedLoadW,
      daily: summary.dailyEnergyKwh,
      peak: surge.requiredSurgePowerW,
      dayEnergy: summary.daytimeEnergyKwh,
      nightEnergy: summary.nighttimeEnergyKwh,
      simultaneous: summary.simultaneousLoadW,
    };
  }, [loads]);

  const addLoad = (name: string, category: string, watts: number, surge: number) => {
    updateLoads([...loads, {
      id: crypto.randomUUID(),
      name,
      category,
      watts,
      qty: 1,
      hours: 4,
      daytimeHours: 4,
      nighttimeHours: 0,
      period: 'Day',
      critical: false,
      surge,
    }]);
    setShowPresets(false);
  };
  const patchLoad = (id: string, patch: Partial<Load>) => updateLoads(loads.map(l => l.id === id ? { ...l, ...patch } : l));
  const openProject = (project: Project) => {
    const latestCalculation = calculations
      .filter((calculation) => calculation.projectId === project.serverId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    setLoads(latestCalculation ? loadsFromCalculation(latestCalculation) : []);
    setClient(project.name);
    setEditingProject(project);
    setProjectDirty(false);
    setProjectSaveStatus('saved');
    setView('estimate');
  };

  const duplicateProject = async (project: Project) => {
    const latestCalculation = calculations
      .filter((calculation) => calculation.projectId === project.serverId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const duplicateLoads = latestCalculation
      ? loadsFromCalculation(latestCalculation)
      : [];
    const duplicate: Project = {
      id: crypto.randomUUID(),
      version: 1,
      name: `${project.name} copy`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      connected: project.connected,
      daily: project.daily,
    };
    try {
      const result = await createProjectAndCalculation(
        request,
        duplicate,
        duplicateLoads,
      );
      setProjects((current) => [result.project, ...current]);
      setCalculations((current) => [result.calculation, ...current]);
      const nextProjects = [result.project, ...projects];
      localStorage.setItem(scopedProjectKey, JSON.stringify(nextProjects));
      setNotice('Project duplicated.');
    } catch {
      setNotice('Project could not be duplicated.');
    }
  };

  const saveProject = async () => {
    if (!client.trim()) { setNotice('Enter a project or client name before saving.'); return; }
    if (!loads.length) { setNotice('Add at least one appliance before saving.'); return; }
    setProjectSaveStatus('saving');
    try {
      if (editingProject?.serverId) {
        const serverProject = await request<ServerProject>(
          `/projects/${editingProject.serverId}`,
          {
            method: 'PATCH',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              name: client.trim(),
              connected: totals.connected,
              daily: totals.daily,
              expectedVersion: editingProject.version,
            }),
          },
        );
        const calculation = await request<ServerCalculation>('/calculations', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            projectId: serverProject.id,
            localId: crypto.randomUUID(),
            name: client.trim(),
            inputs: { appliances: loads.map(toCalculationInput) },
          }),
        });
        const updated = toProject(serverProject);
        setEditingProject(updated);
        setCalculations((current) => [calculation, ...current]);
        setProjects((current) => {
          const next = current.map((candidate) =>
            candidate.id === updated.id ? updated : candidate,
          );
          localStorage.setItem(scopedProjectKey, JSON.stringify(next));
          return next;
        });
        setProjectDirty(false);
        setProjectSaveStatus('saved');
        setHistoryCount((count) => count + 1);
        setNotice('Project changes saved.');
      } else {
        const project: Project = {
          id: crypto.randomUUID(),
          version: 1,
          name: client.trim(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          connected: totals.connected,
          daily: totals.daily,
        };
        const result = await createProjectAndCalculation(request, project, loads);
        setProjects((current) => [result.project, ...current]);
        setCalculations((current) => [result.calculation, ...current]);
        setEditingProject(result.project);
        setProjectDirty(false);
        setProjectSaveStatus('saved');
        setHistoryCount((count) => count + 1);
        localStorage.setItem(
          scopedProjectKey,
          JSON.stringify([result.project, ...projects]),
        );
        setNotice('Estimate saved to your account.');
      }
    } catch (caught) {
      setProjectSaveStatus('failed');
      setNotice(
        caught instanceof ApiError && caught.status === 409
          ? 'This project changed in another session. Reopen it before saving.'
          : 'Project changes could not be saved.',
      );
    }
  };
  const filtered = projects.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const filteredCatalogue = applianceCatalogue.filter((appliance) => {
    const searchable = [
      appliance.name,
      appliance.category,
      appliance.model ?? '',
      ...(appliance.aliases ?? []),
    ].join(' ').toLowerCase();
    return (
      (catalogueCategory === 'All' ||
        appliance.category === catalogueCategory) &&
      searchable.includes(catalogueSearch.toLowerCase())
    );
  });
  const dateLabel = new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
  const greeting = getGreetingForDate(now);
  const firstName = user?.name.trim().split(/\s+/)[0] ?? '';
  const deviceTimezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Device timezone';
  const freePlan = subscriptionPlans?.plans.find((plan) => plan.id === 'FREE');
  const premiumPlan = subscriptionPlans?.plans.find((plan) => plan.id === 'PREMIUM');
  const trialStart = subscriptionCurrent?.trialStartedAt
    ? new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium' }).format(
        new Date(subscriptionCurrent.trialStartedAt),
      )
    : null;
  const trialEnd = subscriptionCurrent?.trialEndsAt
    ? new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium' }).format(
        new Date(subscriptionCurrent.trialEndsAt),
      )
    : null;

  return <main className="appShell">
    <header className="topbar">
      <button className="brand" onClick={() => setView('home')} aria-label="Borex home">
        <img className="brandLogo" src="/borex-Asset1.png" alt="Borex" />
      </button>
      <div className="topActions">
        <button className="avatar" onClick={() => setView('settings')} aria-label="Settings">
          {profilePhotoUrl ? <img className="avatarPhoto" src={profilePhotoUrl} alt=""/> : firstName.charAt(0).toUpperCase()}
          <span/>
        </button>
      </div>
    </header>

    {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice('')}>Dismiss</button></div>}

    <div className="content">
      {view === 'home' && <>
        <section className="welcome">
          <div><h1>{greeting}, {firstName}<span>.</span></h1><p>Your solar engineering workspace at a glance.</p></div>
          <div className="datePill"><CalendarDays size={14}/>{dateLabel}</div>
        </section>
        <section className="heroCard">
          <div className="heroTop">
            <div><div className="liveLabel"><span className="liveDot"/> CURRENT WORKSPACE</div><p className="heroLabel">Aggregate connected load</p><div className="heroValue">{fmt(totals.connected)} <small>W</small></div><p className="heroSub">{loads.length ? `${loads.length} appliance types in current estimate` : 'Start an estimate to see your load data here.'}</p></div>
            <div className="heroIcon"><Activity size={25}/></div>
          </div>
          <div className="heroMetrics">
            <div><span>DAILY ENERGY</span><b>{fmt(totals.daily, 2)} <small>kWh</small></b></div>
            <div><span>PEAK / SURGE</span><b>{fmt(totals.peak)} <small>W</small></b></div>
            <div><span>DAYTIME ENERGY</span><b>{fmt(totals.dayEnergy, 2)} <small>kWh</small></b></div>
          </div>
          <div className="heroFooter"><span><ShieldCheck size={14}/> Calculated from current appliance entries</span><button onClick={() => setView('estimate')}>Open calculator <ArrowUpRight size={15}/></button></div>
        </section>
        <section className="quickGrid">
          <Quick icon={<Calculator size={21}/>} title="Load calculator" sub="Build a new estimate" onClick={() => setView('estimate')}/>
          <Quick icon={<FolderKanban size={21}/>} title="Projects" sub={`${projects.length} saved estimates`} onClick={() => setView('projects')}/>
          <Quick icon={<Wrench size={21}/>} title="Solar tools" sub="Guidance and references" onClick={() => setView('tools')}/>
        </section>
        <section className="sectionBlock">
          <div className="sectionHeading"><div><div className="eyebrow">WORKSPACE</div><h2>Recent projects</h2></div><button className="textLink" onClick={() => setView('projects')}>View all <ChevronRight size={15}/></button></div>
          {projects.length ? <div className="projectList">{projects.slice(0, 3).map(p => <ProjectRow key={p.id} project={p} onDelete={removeProject} onOpen={openProject} onDuplicate={duplicateProject}/>)}</div> : <div className="emptyCard"><div className="emptyIcon"><FolderKanban size={22}/></div><div><b>No saved projects yet</b><p>Your saved load estimates will appear here.</p></div><Button onClick={() => setView('estimate')}><Plus size={16}/> New estimate</Button></div>}
        </section>
        <section className="premiumStrip">
          <div className="premiumIcon"><Crown size={20}/></div>
          <div><b>Advanced solar recommendations</b><p>System sizing, lithium battery planning and professional reports.</p></div>
          {subscriptionEntitlements?.premium
            ? <Button onClick={openAdvancedSizing}>Open advanced sizing <ArrowUpRight size={15}/></Button>
            : <Button disabled={!subscriptionEntitlements || subscriptionLoadFailed} onClick={openAdvancedSizing}>
                {subscriptionEntitlements ? 'Unlock Premium' : subscriptionLoadFailed ? 'Access unavailable' : 'Checking access…'}
              </Button>}
        </section>
      </>}

      {view === 'projects' && <>
        <section className="pageHeading"><div className="eyebrow">YOUR WORKSPACE</div><h1>Projects</h1><p>Manage your solar estimates and saved calculations.</p><Button onClick={() => { setClient(''); updateLoads([]); setView('estimate'); }}><Plus size={17}/> New estimate</Button></section>
        <div className="searchBox"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by project name"/></div>
        <div className="sectionHeading"><h2>Saved estimates</h2><span className="mutedCount">{filtered.length} {filtered.length === 1 ? 'project' : 'projects'}</span></div>
        {filtered.length ? <div className="projectList">{filtered.map(p => <ProjectRow key={p.id} project={p} onDelete={removeProject} onOpen={openProject} onDuplicate={duplicateProject}/>)}</div> : <div className="emptyLarge"><div className="emptyIcon"><FolderKanban size={24}/></div><h3>{search ? 'No matching projects' : 'Your project space is ready'}</h3><p>{search ? 'Try another project name.' : 'Create your first estimate and save it here for easy access.'}</p><Button onClick={() => { setSearch(''); setClient(''); updateLoads([]); setView('estimate'); }}><Plus size={16}/> Create project</Button></div>}
      </>}

      {view === 'estimate' && <>
        <section className="pageHeading"><div className="eyebrow">ENGINEERING WORKSPACE · 01</div><h1>Load estimate</h1><p>Enter appliances and usage patterns to calculate your load.</p></section>
        <div className="estimateLayout">
          <section className="panel">
            <div className="panelHead"><div><div className="eyebrow">APPLIANCE INVENTORY</div><h2>Connected loads</h2></div><Button onClick={() => setShowPresets(v => !v)}><Plus size={16}/> Add appliance</Button></div>
            {showPresets && <div className="cataloguePanel">
              <div className="searchBox catalogueSearch"><Search size={18}/><input value={catalogueSearch} onChange={e => setCatalogueSearch(e.target.value)} placeholder="Search appliance name, category, alias or model"/></div>
              <label className="catalogueCategorySelect">
                CATEGORY
                <select
                  className="categorySelect"
                  value={catalogueCategory}
                  onChange={(event) => setCatalogueCategory(event.target.value)}
                >
                  <option value="All">All categories</option>
                  {catalogueCategories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>
              <div className="presetGrid">{filteredCatalogue.map(appliance => <button key={appliance.id} onClick={() => addLoad(appliance.name, appliance.category, appliance.defaultWattageW, appliance.startingMultiplier ?? 1)}><span>{appliance.name}<small>{appliance.category} · {appliance.status === 'provisional' ? 'Suggested, provisional' : 'Suggested'}</small></span><b>{appliance.defaultWattageW} W</b></button>)}</div>
              {!filteredCatalogue.length && <p className="mutedText">No catalogue appliances match this search.</p>}
              <div className="customEntry"><input value={customName} onChange={e => setCustomName(e.target.value)} placeholder="Custom appliance name"/><select className="categorySelect" value={customCategory} onChange={e => setCustomCategory(e.target.value)}>{catalogueCategories.map(category => <option key={category}>{category}</option>)}</select><input type="number" value={customWatts} onChange={e => setCustomWatts(e.target.value)} placeholder="Wattage"/><Button onClick={() => { const w = Number(customWatts); if (customName.trim() && w > 0) { addLoad(customName.trim(), customCategory, w, 1); setCustomName(''); setCustomWatts(''); } }}>Add custom</Button></div>
            </div>}
            {loads.length ? <div className="loadList">{loads.map(load => <div className="loadRow" key={load.id}>
              <div className="loadName"><span className="loadGlyph"><Zap size={15}/></span><div><b>{load.name}</b><small>Surge factor ×{load.surge}</small></div></div>
              <label className="categoryField">CATEGORY<select className="categorySelect" value={load.category} onChange={e => patchLoad(load.id, {category: e.target.value})}>{!catalogueCategories.includes(load.category as typeof catalogueCategories[number]) && <option>{load.category}</option>} {catalogueCategories.map(category => <option key={category}>{category}</option>)}</select></label>
              <label className="qtyField">QTY<input type="number" min="1" value={load.qty} onChange={e => patchLoad(load.id, {qty: Math.max(1, Number(e.target.value))})}/></label>
              <label className="wattsField">WATTS<input type="number" min="1" value={load.watts} onChange={e => patchLoad(load.id, {watts: Math.max(1, Number(e.target.value))})}/></label>
              <label className="surgeField">SURGE<input type="number" min="1" step="0.1" value={load.surge} onChange={e => patchLoad(load.id, {surge: Math.max(1, Number(e.target.value))})}/></label>
              <label className="dayField">DAY HRS<input type="number" min="0" max="24" value={load.daytimeHours} onChange={e => {
                const daytimeHours = Math.max(0, Math.min(24 - load.nighttimeHours, Number(e.target.value)));
                patchLoad(load.id, {daytimeHours, hours: daytimeHours + load.nighttimeHours, period: load.nighttimeHours > 0 ? 'Both' : 'Day'});
              }}/></label>
              <label className="nightField">NIGHT HRS<input type="number" min="0" max="24" value={load.nighttimeHours} onChange={e => {
                const nighttimeHours = Math.max(0, Math.min(24 - load.daytimeHours, Number(e.target.value)));
                patchLoad(load.id, {nighttimeHours, hours: load.daytimeHours + nighttimeHours, period: load.daytimeHours > 0 ? 'Both' : 'Night'});
              }}/></label>
              <label className="periodField">PERIOD<button className="periodButton" onClick={() => {
                const nextPeriod: Period = load.period === 'Day' ? 'Night' : load.period === 'Night' ? 'Both' : 'Day';
                patchLoad(load.id, {
                  period: nextPeriod,
                  daytimeHours: nextPeriod === 'Night' ? 0 : load.daytimeHours || load.hours,
                  nighttimeHours: nextPeriod === 'Day' ? 0 : nextPeriod === 'Both' ? load.nighttimeHours : load.hours,
                });
              }}>{load.period}</button></label>
              <button className="priorityButton" onClick={() => patchLoad(load.id, {critical: !load.critical})}>{load.critical ? 'Critical' : 'Occasional'}</button>
              <button className="deleteButton" onClick={() => updateLoads(loads.filter(x => x.id !== load.id))} aria-label={`Delete ${load.name}`}><Trash2 size={16}/></button>
            </div>)}</div> : <div className="emptyLoads"><div className="emptyIcon"><Zap size={22}/></div><b>No appliances added</b><p>Add a preset appliance or enter a custom load to begin.</p><Button onClick={() => setShowPresets(true)}><Plus size={16}/> Add first appliance</Button></div>}
            <div className="clientField"><label>PROJECT / CLIENT NAME</label><input value={client} onChange={e => { setClient(e.target.value); setProjectDirty(true); setProjectSaveStatus('saving'); }} placeholder="e.g. Chief Albert Residence"/></div>
            <div className={`projectSaveState save-${projectSaveStatus}`}>
              {projectSaveStatus === 'saving' ? 'Unsaved changes' : projectSaveStatus === 'failed' ? 'Save failed' : editingProject ? `Saved · modified ${new Date(editingProject.updatedAt).toLocaleString()}` : 'Saved'}
            </div>
          </section>
          <aside className="sideStack">
            <Suspense fallback={<p className="muted">Loading advanced sizing...</p>}>
              <AdvancedSizingPanel
                loads={loads}
                projectId={editingProject?.serverId}
                projectName={client}
                premiumAccess={subscriptionEntitlements?.premium ?? null}
                onStartTrial={() => { void startTrial(); }}
                onUpgrade={() => { void startPremiumPayment(); }}
              />
            </Suspense>
            <section className="resultCard"><div className="eyebrow">LIVE CALCULATION</div><h2>Load summary</h2><Result label="Connected load" value={`${fmt(totals.connected)} W`}/><Result label="Daily energy" value={`${fmt(totals.daily, 2)} kWh`}/><Result label="Daytime energy" value={`${fmt(totals.dayEnergy, 2)} kWh`}/><Result label="Nighttime energy" value={`${fmt(totals.nightEnergy, 2)} kWh`}/><Result label="Simultaneous load" value={`${fmt(totals.simultaneous)} W`}/><Result label="Starting/surge estimate" value={`${fmt(totals.peak)} W`}/><Button className="saveButton" onClick={saveProject}><Check size={16}/> Save estimate</Button></section>
          </aside>
        </div>
      </>}

      {view === 'tools' && <>
        <section className="pageHeading"><div className="eyebrow">REFERENCE CENTER</div><h1>Solar tools</h1><p>Practical information for planning a reliable solar installation.</p></section>
        <SolarTools />
      </>}

      {view === 'settings' && <>
        <section className="pageHeading"><div className="eyebrow">ACCOUNT</div><h1>Settings</h1><p>Manage your account and Borex workspace.</p></section>
        <div className="settingsGrid">
          <ProfileSettings user={user!} onPhotoUrlChange={setProfilePhotoUrl}/>
          <section className="panel settingsSection">
            <h2>Account information</h2>
            <div className="accountInformation">
              <AccountInfo label="Email address" value={user?.email ?? ''}/>
              <AccountInfo label="Member since" value={user?.createdAt ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(user.createdAt)) : 'Unavailable'}/>
              <AccountInfo label="Access role" value={subscriptionEntitlements?.role?.replaceAll('_', ' ') ?? 'Checking…'}/>
              <AccountInfo label="Server-saved calculations" value={String(historyCount)}/>
              <AccountInfo label="Device timezone" value={deviceTimezone}/>
            </div>
            <p>Greeting and date values follow this device's local timezone.</p>
            <label className="toggleRow accountMotionSetting">
              <span><b>Reduce motion</b><small>Minimize interface animations</small></span>
              <input
                type="checkbox"
                checked={reduceMotion}
                onChange={(event) => setReduceMotion(event.target.checked)}
              />
            </label>
            <p>Remove this device's local project and appliance cache. Server account data remains intact.</p>
            <Button onClick={() => {
              localStorage.removeItem(scopedLoadKey);
              localStorage.removeItem(scopedProjectKey);
              setNotice('Local cache cleared.');
            }}>Clear local cache</Button>
            <Button onClick={() => setView('legal')}>Privacy, Terms &amp; Billing</Button>
          </section>
          <section className="panel settingsSection">
            <h2>Subscription &amp; Billing</h2>
            <div className="planCard">
              <div className="premiumIcon"><Crown size={20}/></div>
              <div>
                <b>{subscriptionCurrent?.plan === 'PREMIUM' ? 'Premium plan' : 'Free plan'}</b>
                <p>{freePlan?.name ?? 'Free'}: basic calculator and saved projects.</p>
                <p>{premiumPlan?.name ?? 'Premium'}: ₦{fmt((premiumPlan?.monthlyPriceKobo ?? 500000) / 100)} per month · {premiumPlan?.trialDays ?? 7}-day trial.</p>
                <p>Status: {subscriptionCurrent?.status ?? 'FREE'} · {subscriptionEntitlements?.premium ? 'Premium access active' : 'Premium access unavailable'}.</p>
                {trialStart && trialEnd && <p>Trial: {trialStart} to {trialEnd}</p>}
                {subscriptionCurrent?.status === 'FREE' && <Button onClick={() => { void startTrial(); }}>Start 7-day free trial</Button>}
                {!subscriptionEntitlements?.premium && <Button onClick={() => { void startPremiumPayment(); }}>Upgrade with Paystack · ₦5,000/month</Button>}
                {subscriptionCurrent?.premiumAccess && subscriptionCurrent.status !== 'CANCELED' && <Button onClick={() => { void cancelSubscription(); }}>Cancel Premium</Button>}
              </div>
              <span className="planBadge">{subscriptionCurrent?.status ?? 'FREE'}</span>
            </div>
          </section>
          <section className="panel settingsSection">
            <h2>Security</h2>
            <p>Your password and active sessions are protected by Borex authentication.</p>
            <p>To reset your password, use the account recovery flow from the sign-in screen.</p>
          </section>
          <section className="panel settingsSection">
            <h2>Logout</h2>
            <p>Sign out of this device. Other active sessions remain until they expire.</p>
            <Button onClick={() => { void logout().catch(() => setNotice('Logout failed.')); }}>Logout</Button>
          </section>
          {subscriptionEntitlements?.role === 'SUPER_ADMIN' && (
            <InternalAccessPanel request={request}/>
          )}
        </div>
      </>}

      {view === 'notes' && <>
        <section className="pageHeading"><div className="eyebrow">PRIVATE WORKSPACE</div><h1>Notes</h1><p>Create and manage notes for your Borex account.</p></section>
        <Suspense fallback={<p className="muted">Loading notes...</p>}>
          <NotesView />
        </Suspense>
      </>}

      {view === 'legal' && (
        <Suspense fallback={<p className="muted">Loading legal documents...</p>}>
          <LegalViews />
        </Suspense>
      )}

    </div>

    <nav className="bottomNav" aria-label="Main navigation">
      <NavItem active={view === 'home'} icon={<Home size={21}/>} label="Home" onClick={() => setView('home')}/>
      <NavItem active={view === 'projects'} icon={<FolderKanban size={21}/>} label="Projects" onClick={() => setView('projects')}/>
      <NavItem active={view === 'estimate'} icon={<Zap size={21}/>} label="Estimate" onClick={() => setView('estimate')}/>
      <NavItem active={view === 'tools'} icon={<Compass size={21}/>} label="Tools" onClick={() => setView('tools')}/>
      <NavItem active={view === 'notes'} icon={<NotebookPen size={21}/>} label="Notes" onClick={() => setView('notes')}/>
      <NavItem active={view === 'settings'} icon={<Settings size={21}/>} label="Settings" onClick={() => setView('settings')}/>
    </nav>
  </main>;
}

function Button({ children, onClick, className = '', disabled = false }: { children: ReactNode; onClick: () => void; className?: string; disabled?: boolean }) {
  return <button className={`primaryButton ${className}`} onClick={onClick} disabled={disabled}>{children}</button>;
}
function Quick({ icon, title, sub, onClick }: { icon: ReactNode; title: string; sub: string; onClick: () => void }) {
  return <button className="quickCard" onClick={onClick}><span className="quickIcon">{icon}</span><b>{title}</b><small>{sub}</small><ChevronRight size={17}/></button>;
}
function NavItem({ active, icon, label, onClick }: { active: boolean; icon: ReactNode; label: string; onClick: () => void }) {
  return <button className={`navItem ${active ? 'navActive' : ''}`} onClick={onClick}>{icon}<span>{label}</span></button>;
}
function ProjectRow({ project, onDelete, onOpen, onDuplicate }: { project: Project; onDelete: (project: Project) => void; onOpen: (project: Project) => void; onDuplicate: (project: Project) => void }) {
  return <article className="projectRow"><button className="projectMain projectOpen" onClick={() => onOpen(project)}><div className="projectIcon"><FolderKanban size={18}/></div><div><b>{project.name}</b><small><CalendarDays size={12}/>{new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(project.updatedAt))}</small></div></button><div className="projectStats"><span><Zap size={13}/>{fmt(project.connected)} W</span><span><Activity size={13}/>{fmt(project.daily, 2)} kWh/day</span></div><span className="savedBadge">Saved</span><button className="deleteButton projectDuplicate" onClick={() => onDuplicate(project)} aria-label={`Duplicate ${project.name}`}><Copy size={16}/></button><button className="deleteButton projectDelete" onClick={() => onDelete(project)} aria-label={`Delete ${project.name}`}><Trash2 size={16}/></button><ChevronRight size={18} className="projectChevron"/></article>;
}
function Result({ label, value }: { label: string; value: string }) { return <div className="resultLine"><span>{label}</span><b>{value}</b></div>; }
function Field({ label, suffix, value, set }: { label: string; suffix: string; value: string; set: (v: string) => void }) {
  return <label className="fieldLabel">{label}<span>{suffix}</span><input type="number" min="0" value={value} onChange={e => set(e.target.value)}/></label>;
}
function AccountInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="accountInfoRow">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function loadsFromCalculation(calculation: ServerCalculation): Load[] {
  const inputs = calculation.inputs as {
    appliances?: Array<{
      id: string;
      name: string;
      category?: string;
      quantity: number;
      unitWatts: number;
      daytimeHours: number;
      nighttimeHours: number;
      startingMultiplier: number;
      includedInScenario: boolean;
    }>;
  };
  return (inputs.appliances ?? []).map((appliance) => {
    const daytimeHours = appliance.daytimeHours ?? 0;
    const nighttimeHours = appliance.nighttimeHours ?? 0;
    const period: Period =
      daytimeHours > 0 && nighttimeHours > 0
        ? 'Both'
        : nighttimeHours > 0
          ? 'Night'
          : 'Day';
    return {
      id: appliance.id,
      name: appliance.name,
      category: appliance.category ?? 'General',
      watts: appliance.unitWatts,
      qty: appliance.quantity,
      hours: daytimeHours + nighttimeHours,
      daytimeHours,
      nighttimeHours,
      period,
      critical: appliance.includedInScenario,
      surge: appliance.startingMultiplier,
    };
  });
}

function toCalculationInput(load: Load): {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unitWatts: number;
  daytimeHours: number;
  nighttimeHours: number;
  startingMultiplier: number;
  includedInScenario: boolean;
} {
  return {
    id: load.id,
    name: load.name,
    category: load.category,
    quantity: load.qty,
    unitWatts: load.watts,
    daytimeHours: load.daytimeHours,
    nighttimeHours: load.nighttimeHours,
    startingMultiplier: load.surge,
    includedInScenario: load.critical,
  };
}

function toProject(record: ServerProject): Project {
  return {
    id: record.localId,
    serverId: record.id,
    version: record.version,
    name: record.name,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    connected: record.connected,
    daily: record.daily,
  };
}

export default App;
