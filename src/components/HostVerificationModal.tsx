import React, { useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  IdCard,
  Shield,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const HostVerificationModal: React.FC = () => {
  const {
    user,
    showHostVerificationModal,
    setShowHostVerificationModal,
    submitHostVerification,
    showToast,
  } = useApp();

  const [realName, setRealName] = useState('');
  const [cnicOrId, setCnicOrId] = useState('');
  const [cnicPhotoUrl, setCnicPhotoUrl] = useState('');
  const [selfiePhotoUrl, setSelfiePhotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!showHostVerificationModal) return null;

  const currentStatus = user.hostVerification?.status || 'none';

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size should be less than 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!realName.trim()) {
      showToast('Please enter your full real name');
      return;
    }
    if (cnicOrId.trim().length < 5) {
      showToast('Please enter a valid CNIC or ID Card number');
      return;
    }
    if (!cnicPhotoUrl) {
      showToast('Please attach your CNIC / ID Card photo');
      return;
    }
    if (!selfiePhotoUrl) {
      showToast('Please attach a clear live selfie photo');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await submitHostVerification(
        realName.trim(),
        cnicOrId.trim(),
        cnicPhotoUrl,
        selfiePhotoUrl
      );
      if (ok) {
        showToast('Host Verification submitted! Awaiting Admin approval.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={() => setShowHostVerificationModal(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-teal-100 overflow-hidden my-6"
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-teal-700 via-teal-800 to-slate-900 text-white p-5">
          <button
            onClick={() => setShowHostVerificationModal(false)}
            aria-label="Close"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-5 h-5 text-amber-300" />
            <span className="text-xs font-bold text-teal-200 uppercase tracking-wider">
              Official Host System
            </span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold">
            Become an Official Verified Host
          </h2>
          <p className="text-xs text-teal-100/90 mt-1">
            Host live audio rooms, connect with fans, and receive 70% live gift earnings!
          </p>
        </div>

        {/* Content based on status */}
        <div className="p-5 sm:p-6 space-y-4">
          {currentStatus === 'approved' ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                You are an Approved Official Host!
              </h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Your Host Verification has been verified and approved by Mehfil Life Admin. You can go live and host rooms anytime!
              </p>
              <button
                type="button"
                onClick={() => setShowHostVerificationModal(false)}
                className="mt-3 px-6 h-11 rounded-xl bg-teal-600 text-white text-xs font-bold"
              >
                Start Going Live Now
              </button>
            </div>
          ) : currentStatus === 'pending' ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                <Clock className="w-8 h-8 animate-spin" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Verification Request In Review
              </h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                Your Host Verification request was submitted on{' '}
                <strong>{user.hostVerification?.appliedAt || 'recently'}</strong>. The Admin is reviewing your CNIC and Selfie. You will be notified once approved!
              </p>
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 max-w-xs mx-auto text-left space-y-1">
                <div>Name: <strong>{user.hostVerification?.realName || user.nickname}</strong></div>
                <div>ID/CNIC: <strong>{user.hostVerification?.cnicOrId}</strong></div>
                <div className="text-amber-700 font-semibold flex items-center gap-1 mt-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Status: Pending Admin Approval</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHostVerificationModal(false)}
                className="px-6 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Close &amp; Check Later
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {currentStatus === 'rejected' && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Previous Verification Rejected:</strong>{' '}
                    {user.hostVerification?.adminNotes || 'Please ensure photos are clear and legible.'}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-teal-600" />
                  <span>Real Full Name (شناختی کارڈ والا اصل نام)</span>
                </label>
                <input
                  type="text"
                  required
                  value={realName}
                  onChange={(e) => setRealName(e.target.value)}
                  placeholder="e.g. Muhammad Ali"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <IdCard className="w-3.5 h-3.5 text-teal-600" />
                  <span>CNIC / National ID Card Number (شناختی کارڈ نمبر)</span>
                </label>
                <input
                  type="text"
                  required
                  value={cnicOrId}
                  onChange={(e) => setCnicOrId(e.target.value)}
                  placeholder="e.g. 35201-1234567-1 or ID Number"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-teal-600"
                />
              </div>

              {/* Photo Uploads Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* CNIC Photo */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    CNIC / ID Card Photo (Front)
                  </label>
                  <div className="relative border-2 border-dashed border-slate-200 rounded-2xl p-3 text-center hover:border-teal-400 transition-colors bg-slate-50/60 min-h-[110px] flex flex-col items-center justify-center">
                    {cnicPhotoUrl ? (
                      <div className="relative w-full h-24 rounded-xl overflow-hidden">
                        <img
                          src={cnicPhotoUrl}
                          alt="CNIC Preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setCnicPhotoUrl('')}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center">
                        <Upload className="w-6 h-6 text-slate-400 mb-1" />
                        <span className="text-[11px] font-bold text-teal-700">Upload CNIC Photo</span>
                        <span className="text-[9px] text-slate-400 mt-0.5">JPG / PNG up to 5MB</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setCnicPhotoUrl)}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Selfie Photo */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Live Selfie Photo (واضح سیلفی)
                  </label>
                  <div className="relative border-2 border-dashed border-slate-200 rounded-2xl p-3 text-center hover:border-teal-400 transition-colors bg-slate-50/60 min-h-[110px] flex flex-col items-center justify-center">
                    {selfiePhotoUrl ? (
                      <div className="relative w-full h-24 rounded-xl overflow-hidden">
                        <img
                          src={selfiePhotoUrl}
                          alt="Selfie Preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setSelfiePhotoUrl('')}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center">
                        <Camera className="w-6 h-6 text-slate-400 mb-1" />
                        <span className="text-[11px] font-bold text-teal-700">Upload Face Selfie</span>
                        <span className="text-[9px] text-slate-400 mt-0.5">Take clear camera selfie</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, setSelfiePhotoUrl)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-[11px] text-teal-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-teal-600" />
                  <span>Verification Policy</span>
                </div>
                <p className="leading-relaxed">
                  Only Approved Hosts can go Live. Your verification documents are reviewed securely by the Mehfil Life Admin to maintain platform quality.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-extrabold shadow-md transition-all flex items-center justify-center gap-2"
              >
                {submitting ? 'Submitting Application...' : 'Submit Host Verification Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
