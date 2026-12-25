import React from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LANGUAGES_LIST } from '../../data/mehfilData';
import { SubPageHeader } from './SubPageHeader';

export const LanguagePage: React.FC = () => {
  const { user, setLanguage } = useApp();

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Language" />

      <div className="px-4 sm:px-6 pt-4">
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden max-w-2xl">
          {LANGUAGES_LIST.map((lang) => {
            const selected = user.language === lang.name;
            return (
              <button
                key={lang.name}
                onClick={() => setLanguage(lang.name)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors min-h-[56px] text-left"
              >
                <div>
                  <div className={`text-sm font-semibold ${selected ? 'text-teal-700' : 'text-slate-900'}`}>
                    {lang.name}
                  </div>
                  <div className="text-xs text-slate-500">{lang.native}</div>
                </div>
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                    selected
                      ? 'bg-teal-600 border-teal-600 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
