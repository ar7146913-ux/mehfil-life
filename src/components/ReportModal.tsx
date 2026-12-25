import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ReportModalProps {
  targetId: string;
  targetName: string;
  roomTitle?: string;
  isOpen: boolean;
  onClose: () => void;
}

const REPORT_REASONS = [
  { id: 'Bad Language', label: 'Bad Language (گالی گلوچ / نامناسب زبان)' },
  { id: 'Fake', label: 'Fake Account (جعلی یا نقلی پروفائل)' },
  { id: 'Harassment', label: 'Harassment / Bullying (ہراساں کرنا)' },
  { id: 'Inappropriate Content', label: 'Inappropriate Content (غیر اخلاقی مواد)' },
  { id: 'Spam / Scam', label: 'Spam / Scam / Fraud (اسپام یا فراڈ)' },
];

export const ReportModal: React.FC<ReportModalProps> = ({
  targetId,
  targetName,
  roomTitle,
  isOpen,
  onClose,
}) => {
  const { submitUserReport, showToast } = useApp();
  const [selectedReason, setSelectedReason] = useState<string>('Bad Language');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReason) {
      showToast('Please select a report category');
      return;
    }
    setSubmitting(true);
    try {
      const ok = await submitUserReport(
        targetId,
        targetName,
        selectedReason,
        details.trim(),
        roomTitle
      );
      if (ok) {
        showToast('Report submitted! Admin will investigate and take moderation action.');
        setDetails('');
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-rose-700 via-rose-800 to-slate-900 text-white p-5 relative">
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-5 h-5 text-rose-300" />
            <span className="text-xs font-bold text-rose-200 uppercase tracking-wider">
              Safety &amp; Moderation
            </span>
          </div>
          <h2 className="font-display text-lg font-bold">Report User or Room</h2>
          <p className="text-xs text-rose-100/90 mt-0.5">
            Reporting: <strong>{targetName || `User ${targetId}`}</strong> (ID: {targetId})
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">
              Reason for Report (رپورٹ کی وجہ منتخب کریں)
            </label>
            <div className="space-y-1.5">
              {REPORT_REASONS.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setSelectedReason(r.id)}
                  className={`w-full p-2.5 rounded-xl text-left text-xs font-semibold border transition-all flex items-center justify-between ${
                    selectedReason === r.id
                      ? 'bg-rose-50 border-rose-500 text-rose-950 ring-1 ring-rose-400'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span>{r.label}</span>
                  {selectedReason === r.id && (
                    <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">
              Additional Details (اختیاری تفصیلات)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide more context (what happened, time, words used)..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-rose-500 resize-none"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <div className="font-bold text-slate-800 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <span>Admin Action Guarantee</span>
            </div>
            <p>
              Reports go straight to the Owner Admin Panel. The Owner can immediately Warn, Mute from voice &amp; chat, or Ban the offender.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
