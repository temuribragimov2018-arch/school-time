import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, ClipboardList, BarChart3, Calendar, MessageSquare, School } from 'lucide-react';

export default function Landing() {
  const { t } = useTranslation();

  const features = [
    { icon: BookOpen, key: 'notebooks' },
    { icon: ClipboardList, key: 'homework' },
    { icon: BarChart3, key: 'grades' },
    { icon: Calendar, key: 'schedule' },
    { icon: MessageSquare, key: 'messages' },
    { icon: School, key: 'management' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-800">
      <header className="max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center font-bold text-lg">
            S
          </div>
          <span className="text-xl font-bold text-slate-900 dark:text-white">School Time</span>
        </div>
        <div className="flex gap-3">
          <Link to="/login" className="btn-secondary">{t('login')}</Link>
          <Link to="/register" className="btn-primary">{t('register')}</Link>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 pt-16 pb-20 text-center animate-fade-in">
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">
          School Time
        </h1>
        <p className="text-xl md:text-2xl text-primary-600 dark:text-primary-400 font-medium mb-3">
          {t('slogan')}
        </p>
        <p className="text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-8 text-lg">
          Единая цифровая система для учеников, учителей и администрации.
        </p>
        <p className="text-slate-500 dark:text-slate-400 mb-10">{t('tagline')}</p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/login" className="btn-primary text-lg px-8 py-3">{t('login')}</Link>
          <a href="#features" className="btn-secondary text-lg px-8 py-3">{t('about')}</a>
        </div>
      </section>

      <section id="features" className="max-w-6xl mx-auto px-4 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <div
              key={f.key}
              className="card p-6 hover:shadow-md transition-shadow animate-slide-up"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className="w-12 h-12 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 flex items-center justify-center mb-4">
                <f.icon size={24} />
              </div>
              <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
                {t(`features.${f.key}`)}
              </h3>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 dark:border-slate-700 py-8 text-center text-slate-500 text-sm">
        © {new Date().getFullYear()} School Time
      </footer>
    </div>
  );
}
