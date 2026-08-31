import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';

export default function TeacherDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/teacher/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="skeleton h-40 w-full" />;

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">
        {t('welcome')}, {user?.firstName}!
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-sm text-slate-500">Работы на проверке</p>
          <p className="text-3xl font-bold text-amber-600 mt-1">{data?.pendingReviews ?? 0}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">Предметы</p>
          <p className="text-3xl font-bold mt-1">{data?.teacher?.subjects?.length ?? 0}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">Домашние задания</p>
          <p className="text-3xl font-bold mt-1">{data?.recentHomeworks?.length ?? 0}</p>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold text-lg mb-4">Последние задания</h2>
        {!data?.recentHomeworks?.length ? (
          <p className="text-slate-400">{t('empty')}</p>
        ) : (
          <ul className="space-y-3">
            {data.recentHomeworks.map((hw: any) => (
              <li key={hw.id} className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-700 last:border-0">
                <div>
                  <p className="font-medium">{hw.title}</p>
                  <p className="text-sm text-slate-500">{hw.subject?.name} · {hw.class?.name}</p>
                </div>
                <span className="text-sm text-slate-500">
                  {hw.submissions?.length || 0} сдано
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
