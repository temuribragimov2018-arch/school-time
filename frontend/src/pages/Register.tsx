import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authApi, setToken } from '../api/client';

export default function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    className: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register(form);
      setToken(res.token);
      navigate('/app');
    } catch (err: any) {
      setError(err.message || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 px-4 py-8">
      <div className="card w-full max-w-md p-8 animate-fade-in">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold">Регистрация ученика</h1>
          <p className="text-slate-500 text-sm mt-1">Роль будет назначена автоматически</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm" role="alert">{error}</div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Фамилия</label>
              <input className="input" value={form.lastName} onChange={set('lastName')} required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Имя</label>
              <input className="input" value={form.firstName} onChange={set('firstName')} required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Отчество</label>
            <input className="input" value={form.middleName} onChange={set('middleName')} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Класс</label>
            <input className="input" value={form.className} onChange={set('className')} required placeholder="8-А" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Пароль</label>
            <input type="password" className="input" value={form.password} onChange={set('password')} required minLength={6} />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Подтверждение пароля</label>
            <input type="password" className="input" value={form.confirmPassword} onChange={set('confirmPassword')} required />
          </div>
          <button type="submit" className="btn-primary w-full py-2.5" disabled={loading}>
            {loading ? t('loading') : t('register')}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          Уже есть аккаунт?{' '}
          <Link to="/login" className="text-primary-600 hover:underline">{t('login')}</Link>
        </p>
      </div>
    </div>
  );
}
