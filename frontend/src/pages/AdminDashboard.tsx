import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/admin/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="skeleton h-40 w-full" />;

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">Admin · {user?.firstName}</h1>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {[
          { label: 'Schools', value: data?.schools },
          { label: 'Users', value: data?.users },
          { label: 'Students', value: data?.students },
          { label: 'Teachers', value: data?.teachers },
          { label: 'Directors', value: data?.directors },
          { label: 'Active Users', value: data?.activeUsers },
          { label: 'Server', value: data?.serverStatus },
          { label: 'Database', value: data?.databaseStatus },
        ].map((item) => (
          <div key={item.label} className="card p-5">
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="text-2xl font-bold mt-1">{item.value ?? '—'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
