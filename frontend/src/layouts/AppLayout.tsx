import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home, BookOpen, FileText, BarChart3, Calendar, CheckSquare,
  MessageSquare, Bell, User, Menu, X, Notebook, ClipboardList,
  Megaphone, StickyNote, LogOut, Moon, Sun, ChevronLeft, ChevronRight,
  GraduationCap, Users, Settings, School, Shield
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import clsx from 'clsx';

const studentNav = [
  { to: '/app', icon: Home, key: 'home', end: true },
  { to: '/app/notebooks', icon: Notebook, key: 'notebooks' },
  { to: '/app/homework', icon: ClipboardList, key: 'homework' },
  { to: '/app/grades', icon: BarChart3, key: 'grades' },
  { to: '/app/schedule', icon: Calendar, key: 'schedule' },
  { to: '/app/attendance', icon: CheckSquare, key: 'attendance' },
  { to: '/app/notes', icon: StickyNote, key: 'notes' },
  { to: '/app/messages', icon: MessageSquare, key: 'messages' },
  { to: '/app/announcements', icon: Megaphone, key: 'announcements' },
  { to: '/app/profile', icon: User, key: 'profile' },
];

const teacherNav = [
  { to: '/app', icon: Home, key: 'home', end: true },
  { to: '/app/homework', icon: ClipboardList, key: 'homework' },
  { to: '/app/grades', icon: BarChart3, key: 'grades' },
  { to: '/app/attendance', icon: CheckSquare, key: 'attendance' },
  { to: '/app/materials', icon: BookOpen, key: 'materials' },
  { to: '/app/messages', icon: MessageSquare, key: 'messages' },
  { to: '/app/profile', icon: User, key: 'profile' },
];

const directorNav = [
  { to: '/app', icon: Home, key: 'home', end: true },
  { to: '/app/teachers', icon: Users, key: 'teachers' },
  { to: '/app/classes', icon: GraduationCap, key: 'classes' },
  { to: '/app/announcements', icon: Megaphone, key: 'announcements' },
  { to: '/app/profile', icon: User, key: 'profile' },
];

const adminNav = [
  { to: '/app', icon: Home, key: 'home', end: true },
  { to: '/app/schools', icon: School, key: 'schools' },
  { to: '/app/users', icon: Users, key: 'users' },
  { to: '/app/logs', icon: Shield, key: 'logs' },
  { to: '/app/profile', icon: User, key: 'profile' },
];

const mobileNav = [
  { to: '/app', icon: Home, key: 'home', end: true },
  { to: '/app/homework', icon: ClipboardList, key: 'homework' },
  { to: '/app/messages', icon: MessageSquare, key: 'messages' },
  { to: '/app/profile', icon: User, key: 'profile' },
];

export default function AppLayout() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const [reduceMotion, setReduceMotion] = useState(() => localStorage.getItem('reduceMotion') === '1');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
    localStorage.setItem('reduceMotion', reduceMotion ? '1' : '0');
  }, [reduceMotion]);

  if (!user) return null;

  const nav =
    user.role === 'teacher' ? teacherNav :
    user.role === 'director' ? directorNav :
    user.role === 'admin' ? adminNav :
    studentNav;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-900">
      {/* Desktop sidebar */}
      <aside
        className={clsx(
          'hidden md:flex flex-col border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 transition-all duration-300',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        <div className="flex items-center gap-2 px-4 h-16 border-b border-slate-200 dark:border-slate-700">
          <div className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
            S
          </div>
          {!collapsed && (
            <span className="font-semibold text-slate-900 dark:text-white truncate">
              School Time
            </span>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                )
              }
            >
              <item.icon size={20} className="shrink-0" />
              {!collapsed && <span>{t(item.key)}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="p-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
          <button
            onClick={() => setDark(!dark)}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
            {!collapsed && <span>{dark ? t('lightMode') : t('darkMode')}</span>}
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <LogOut size={20} />
            {!collapsed && <span>{t('logout')}</span>}
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between h-14 px-4 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
          <button onClick={() => setSidebarOpen(true)} aria-label="Menu">
            <Menu size={24} />
          </button>
          <span className="font-semibold">School Time</span>
          <NavLink to="/app/notifications">
            <Bell size={22} />
          </NavLink>
        </header>

        {/* Mobile drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-72 bg-white dark:bg-slate-800 shadow-xl animate-slide-in">
              <div className="flex items-center justify-between h-14 px-4 border-b border-slate-200 dark:border-slate-700">
                <span className="font-semibold">School Time</span>
                <button onClick={() => setSidebarOpen(false)}><X size={22} /></button>
              </div>
              <nav className="p-2 space-y-0.5">
                {nav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      clsx(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium',
                        isActive
                          ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700'
                          : 'text-slate-600 dark:text-slate-300'
                      )
                    }
                  >
                    <item.icon size={20} />
                    <span>{t(item.key)}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        )}

        <main className="flex-1 overflow-auto p-4 md:p-6 pb-20 md:pb-6">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center justify-around z-40">
          {mobileNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  'flex flex-col items-center gap-0.5 text-xs',
                  isActive ? 'text-primary-600' : 'text-slate-500'
                )
              }
            >
              <item.icon size={22} />
              <span>{t(item.key)}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
