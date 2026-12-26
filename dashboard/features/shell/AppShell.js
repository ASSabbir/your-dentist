'use client';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DataChip } from '@/components/layout/DataChip';
import { Login } from '@/features/auth/Login';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { Overview } from '@/features/overview/Overview';
import { ROLE } from '@/lib/roles';
import { initials } from '@/lib/format';
import { store } from '@/lib/datastore';
import { HELP } from './pageHelp';
import { Ic, ICON } from './icons';
import { useMicroMotion } from '@/hooks/useMicroMotion';
import { NAV, NAVG } from './navigation';
import { SCREENS } from './screens';
import Image from 'next/image';

export function AppShell() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('');
  const [arg, setArg] = useState(null);
  const [navOpen, setNavOpen] = useState(false); // phone menu drawer
  useMicroMotion(user ? `${tab}|${arg || ''}` : '');
  useEffect(() => setNavOpen(false), [tab, arg]);
  // go(tab, arg) changes page and keeps the browser Back button working (list -> patient page -> Back -> list).
  // The existing history.state is kept on purpose: Next.js reloads the whole page on Back if its own marker is missing.
  const go = (t, a = null) => {
    setTab(t);
    setArg(a);
    window.scrollTo(0, 0);
    try {
      history.pushState({ ...history.state, t, a }, '');
    } catch {}
  };
  useEffect(() => {
    const h = (e) => {
      if (e.state?.t) {
        setTab(e.state.t);
        setArg(e.state.a ?? null);
      }
    };
    window.addEventListener('popstate', h);
    return () => window.removeEventListener('popstate', h);
  }, []);
  useEffect(() => {
    try {
      const u = JSON.parse(sessionStorage.getItem('yd_user'));
      if (u) {
        setUser(u);
        setTab(NAV[u.role][0]);
        history.replaceState({ ...history.state, t: NAV[u.role][0], a: null }, '');
      }
    } catch {}
  }, []);
  useEffect(() => {
    if (!user) return;
    const t = () => sessionStorage.setItem('yd_last', Date.now());
    t();
    window.addEventListener('click', t);
    window.addEventListener('keydown', t);
    const i = setInterval(() => {
      if (Date.now() - Number(sessionStorage.getItem('yd_last') || 0) > 30 * 60000) {
        sessionStorage.clear();
        setUser(null);
      }
    }, 30000);
    return () => {
      window.removeEventListener('click', t);
      window.removeEventListener('keydown', t);
      clearInterval(i);
    };
  }, [user]); // 30 min inactivity timeout
  const { data: brs = [] } = useQuery({
    queryKey: ['l-br-app'],
    queryFn: () => store.list('branches'),
    enabled: !!user,
  });
  if (!user)
    return (
      <Login
        onDone={(u) => {
          sessionStorage.setItem('yd_user', JSON.stringify(u));
          setUser(u);
          setTab(NAV[u.role][0]);
          history.replaceState({ ...history.state, t: NAV[u.role][0], a: null }, '');
        }}
      />
    );

  const Page = SCREENS[tab] || Overview;
  const place = user.branchId ? brs.find((b) => b.id === user.branchId)?.name : '';
  return (
    <div className="shell">
      <aside className={navOpen ? 'open' : ''}>
        <div className="flex justify-center items-center gap-3">
          <Image
            src="/logo1.png"
            alt="Your Dentist"
            width={150}
            height={50}
            priority
            className="h-auto w-[160px] object-contain"
          />
        </div>
        <nav className="side ">
          {NAVG[user.role].map(([g, items]) => (
            <div key={g}>
              <div className="ng !text-gray-400">{g}</div>
              {items.map((n) => (
                <button
                  key={n}
                  className={`nv${n === tab ? ' on' : ''}  !text-white`}
                  onClick={() => go(n)}
                >
                  <Ic p={ICON[n]} />
                  {n}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="who ">
          <span className="av ">{initials(user.name)}</span>
          <div>
            <b>{user.name}</b>
            <small>{ROLE[user.role]}</small>
          </div>
          <button
            className="nv out"
            title="Sign out"
            aria-label="Sign out"
            onClick={() => {
              sessionStorage.clear();
              setUser(null);
            }}
          >
            <Ic p="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
          </button>
        </div>
      </aside>
      {navOpen && <div className="nav-scrim" onClick={() => setNavOpen(false)} />}
      <main>
        <header className="top">
          <div className="top-l">
            <button className="menu-btn" aria-label="Open menu" onClick={() => setNavOpen(true)}>
              <Ic p="M4 7h16M4 12h16M4 17h16" />
            </button>
            <div>
              <h1>{tab === 'Patients' && arg ? 'Patient record' : tab}</h1>
              <p>
                {ROLE[user.role]}
                {place ? ` · ${place} branch` : ''}
              </p>
            </div>
          </div>
          <div className="topr">
            <DataChip />
            <NotificationBell user={user} />
          </div>
        </header>
        <div className="content">
          {HELP[tab] && <p className="pagehelp">{HELP[tab]}</p>}
          <Page
            user={user}
            go={go}
            arg={arg}
            setUser={(u) => {
              sessionStorage.setItem('yd_user', JSON.stringify(u));
              setUser(u);
            }}
          />
        </div>
      </main>
    </div>
  );
}
