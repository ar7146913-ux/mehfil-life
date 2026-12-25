import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const SubPageHeader: React.FC<{
  title: string;
  rightAction?: React.ReactNode;
}> = ({ title, rightAction }) => {
  const { goBack } = useApp();
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={goBack}
          aria-label="Go back"
          className="w-11 h-11 rounded-xl hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5 text-slate-800" />
        </button>
        <h1 className="font-display font-bold text-base sm:text-lg text-slate-900 truncate">
          {title}
        </h1>
      </div>
      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </header>
  );
};
