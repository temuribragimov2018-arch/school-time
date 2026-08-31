import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';

export default function DirectorDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/director/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="skeleton h-40 w-full" />;

  const s = data?.stats || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t('welcome')}, {user?.firstName}!</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Ученики', value: s.students },
          { label: 'Учителя', value: s.teachers },
          { label: 'Классы', value: s.classes },
          { label: 'Средний балл', value: s.averageGrade ?? '—' },
        ].map((item) => (
          <div key={item.label} className="card p-5">
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="text-3xl font-bold mt-1 text-primary-600">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
