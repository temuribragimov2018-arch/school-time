import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';
import { BookOpen, ClipboardList, Calendar, StickyNote, ChevronRight } from 'lucide-react';

export default function StudentDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api('/student/dashboard')
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="skeleton h-40" />
          <div className="skeleton h-40" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-6 text-center">
        <p className="text-red-600 mb-3">{error}</p>
        <button className="btn-primary" onClick={load}>{t('retry')}</button>
      </div>
    );
  }

  const current = data?.today?.currentLesson;
  const next = data?.today?.nextLesson;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t('welcome')}, {user?.firstName}!
        </h1>
        <p className="text-slate-500 mt-1">
          {data?.today?.date} · {data?.student?.className} · {data?.student?.studentId}
        </p>
      </div>

      {/* Current / Next lesson */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {current ? (
          <div className="card p-5 border-l-4 border-l-primary-500">
            <p className="text-sm font-medium text-primary-600 mb-1">🔵 {t('currentLesson')}</p>
            <h2 className="text-xl font-semibold">{current.subject?.name}</h2>
            <p className="text-slate-500 text-sm mt-1">
              {current.startTime} — {current.endTime}
              {current.room && ` · каб. ${current.room}`}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Link to="/app/notebooks" className="btn-primary text-sm py-1.5">Открыть тетрадь</Link>
              <Link to="/app/homework" className="btn-secondary text-sm py-1.5">ДЗ</Link>
            </div>
          </div>
        ) : (
          <div className="card p-5">
            <p className="text-sm font-medium text-slate-500 mb-1">{t('currentLesson')}</p>
            <p className="text-slate-400">Сейчас нет урока</p>
            {next && (
              <p className="mt-2 text-sm">
                Далее: <strong>{next.subject?.name}</strong> в {next.startTime}
              </p>
            )}
          </div>
        )}

        <div className="card p-5">
          <p className="text-sm font-medium text-slate-500 mb-2">Статистика</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-2xl font-bold text-primary-600">
                {data?.stats?.averageGrade ?? '—'}
              </p>
              <p className="text-xs text-slate-500">Средний балл</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{data?.stats?.gradesCount ?? 0}</p>
              <p className="text-xs text-slate-500">Оценок</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { to: '/app/notes', icon: StickyNote, label: 'Новая заметка' },
          { to: '/app/notebooks', icon: BookOpen, label: 'Тетради' },
          { to: '/app/homework', icon: ClipboardList, label: 'Задания' },
          { to: '/app/schedule', icon: Calendar, label: 'Расписание' },
        ].map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="card p-4 flex flex-col items-center gap-2 hover:shadow-md transition-shadow text-center"
          >
            <a.icon size={24} className="text-primary-600" />
            <span className="text-sm font-medium">{a.label}</span>
          </Link>
        ))}
      </div>

      {/* Homework deadlines */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Ближайшие дедлайны</h2>
          <Link to="/app/homework" className="text-sm text-primary-600 flex items-center gap-1">
            Все <ChevronRight size={16} />
          </Link>
        </div>
        {!data?.homeworks?.length ? (
          <p className="text-slate-400 text-sm">{t('empty')}</p>
        ) : (
          <ul className="space-y-3">
            {data.homeworks.slice(0, 5).map((hw: any) => {
              const deadline = new Date(hw.deadline);
              const isToday = deadline.toDateString() === new Date().toDateString();
              const status = hw.submissions?.[0]?.status || 'not_submitted';
              return (
                <li key={hw.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-700 last:border-0">
                  <div>
                    <p className="font-medium">{hw.title}</p>
                    <p className="text-sm text-slate-500">{hw.subject?.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-medium ${isToday ? 'text-amber-600' : 'text-slate-500'}`}>
                      {isToday ? 'Сегодня' : deadline.toLocaleDateString('ru')}
                    </p>
                    <StatusBadge status={status} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Recent grades */}
      {data?.recentGrades?.length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold text-lg mb-4">Новые оценки</h2>
          <div className="flex flex-wrap gap-3">
            {data.recentGrades.map((g: any) => (
              <div key={g.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-700/50">
                <span className="text-xl font-bold text-primary-600">{g.value}</span>
                <span className="text-sm text-slate-600 dark:text-slate-300">{g.subject?.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    not_submitted: { label: 'Не отправлено', cls: 'bg-slate-100 text-slate-600' },
    pending: { label: 'На проверке', cls: 'bg-amber-50 text-amber-700' },
    graded: { label: 'Проверено', cls: 'bg-green-50 text-green-700' },
    needs_revision: { label: 'Исправить', cls: 'bg-red-50 text-red-700' },
    overdue: { label: 'Просрочено', cls: 'bg-red-50 text-red-700' },
  };
  const s = map[status] || map.not_submitted;
  return <span className={`text-xs px-2 py-0.5 rounded-full ${s.cls}`}>{s.label}</span>;
}
