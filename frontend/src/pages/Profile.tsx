import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../api/client';

export default function Profile() {
  const { t, i18n } = useTranslation();
  const { user, refresh } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const changePass = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await authApi.changePassword(current, next);
      setMsg('Пароль изменён');
      setCurrent('');
      setNext('');
      await refresh();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="max-w-lg space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t('profile')}</h1>

      <div className="card p-5 space-y-2">
        <p><span className="text-slate-500">ФИО:</span> {user?.lastName} {user?.firstName} {user?.middleName}</p>
        <p><span className="text-slate-500">Логин:</span> {user?.login}</p>
        <p><span className="text-slate-500">Роль:</span> {user?.role}</p>
        {user?.studentId && <p><span className="text-slate-500">Student ID:</span> {user.studentId}</p>}
        {user?.className && <p><span className="text-slate-500">Класс:</span> {user.className}</p>}
        {user?.schoolName && <p><span className="text-slate-500">Школа:</span> {user.schoolName}</p>}
      </div>

      {user?.mustChangePassword && (
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 text-sm">
          Необходимо сменить временный пароль
        </div>
      )}

      <div className="card p-5">
        <h2 className="font-semibold mb-3">{t('changePassword')}</h2>
        <form onSubmit={changePass} className="space-y-3">
          {msg && <p className="text-green-600 text-sm">{msg}</p>}
          {err && <p className="text-red-600 text-sm">{err}</p>}
          <input type="password" className="input" placeholder="Текущий пароль" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          <input type="password" className="input" placeholder="Новый пароль" value={next} onChange={(e) => setNext(e.target.value)} required minLength={6} />
          <button type="submit" className="btn-primary">{t('save')}</button>
        </form>
      </div>

      <div className="card p-5">
        <h2 className="font-semibold mb-3">Язык</h2>
        <div className="flex gap-2">
          <button
            className={`btn ${i18n.language === 'ru' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { i18n.changeLanguage('ru'); localStorage.setItem('lang', 'ru'); }}
          >
            Русский
          </button>
          <button
            className={`btn ${i18n.language === 'en' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { i18n.changeLanguage('en'); localStorage.setItem('lang', 'en'); }}
          >
            English
          </button>
        </div>
      </div>
    </div>
  );
}
