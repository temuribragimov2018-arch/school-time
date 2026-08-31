import { useTranslation } from 'react-i18next';

export default function GenericPage({ title }: { title: string }) {
  const { t } = useTranslation();
  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-bold mb-4">{title}</h1>
      <div className="card p-8 text-center text-slate-400">
        <p>{t('empty')}</p>
        <p className="text-sm mt-2">Раздел готов к наполнению данными через API</p>
      </div>
    </div>
  );
}
