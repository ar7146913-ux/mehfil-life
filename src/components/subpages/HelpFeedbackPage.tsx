import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  MessageSquarePlus,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HELP_CATEGORIES, HELP_QUESTIONS } from '../../data/mehfilData';
import { HelpQuestion } from '../../types/app';
import { SubPageHeader } from './SubPageHeader';

export const HelpFeedbackPage: React.FC = () => {
  const { user, setActiveTab, submitFeedback } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | HelpQuestion['category']>('All');
  const [expandedId, setExpandedId] = useState<string | null>(HELP_QUESTIONS[0].id);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [fbCategory, setFbCategory] = useState('Room');
  const [fbMessage, setFbMessage] = useState('');

  const filtered = HELP_QUESTIONS.filter((q) => {
    const matchCat = category === 'All' ? true : q.category === category;
    const matchSearch =
      !search.trim() ||
      q.question.toLowerCase().includes(search.toLowerCase()) ||
      q.answer.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    submitFeedback(fbCategory, fbMessage);
    setFbMessage('');
    setShowFeedbackModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <SubPageHeader title="Help & Feedback" />

      <div className="px-4 sm:px-6 pt-4 space-y-5">
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help questions..."
            aria-label="Search help questions"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
          />
        </div>

        {/* Question Categories */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setCategory('All')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
              category === 'All'
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            All
          </button>
          {HELP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                category === cat
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Questions Accordion */}
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No matching help questions found.
            </div>
          ) : (
            filtered.map((q) => {
              const isOpen = expandedId === q.id;
              return (
                <div key={q.id}>
                  <button
                    onClick={() => setExpandedId(isOpen ? null : q.id)}
                    className="w-full px-4 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 min-h-[56px]"
                  >
                    <div>
                      <span className="text-[11px] font-semibold text-teal-600 block">
                        {q.category}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{q.question}</span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-slate-600 leading-relaxed bg-slate-50/50 pt-2 border-t border-slate-100">
                      {q.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Customer Service & My Feedback Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => setActiveTab('message')}
            className="min-h-[48px] px-4 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Headphones className="w-4 h-4" />
            <span>Customer Service</span>
          </button>
          <button
            onClick={() => setShowFeedbackModal(true)}
            className="min-h-[48px] px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4 text-teal-600" />
            <span>My Feedback ({user.feedbackHistory.length})</span>
          </button>
        </div>
      </div>

      {/* My Feedback Modal */}
      {showFeedbackModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">My Feedback</h3>
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmitFeedback} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Category</label>
                <select
                  value={fbCategory}
                  onChange={(e) => setFbCategory(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {HELP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Details</label>
                <textarea
                  rows={3}
                  required
                  value={fbMessage}
                  onChange={(e) => setFbMessage(e.target.value)}
                  placeholder="Describe your issue or suggestion..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
              >
                Submit Feedback
              </button>
            </form>

            {user.feedbackHistory.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="text-xs font-bold text-slate-700">Submitted Tickets</div>
                {user.feedbackHistory.map((item) => (
                  <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex justify-between font-semibold text-teal-700">
                      <span>{item.category}</span>
                      <span>{item.status}</span>
                    </div>
                    <p className="text-slate-700 mt-1">{item.message}</p>
                    <div className="text-[11px] text-slate-400 mt-1">{item.date}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
