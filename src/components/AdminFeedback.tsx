'use client';

import React from 'react';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

export interface ToastData {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function AdminToast({
  toast,
  onClose,
}: {
  toast: ToastData | null;
  onClose: () => void;
}) {
  if (!toast) return null;

  const toneClass =
    toast.type === 'error'
      ? 'bg-red-950 border-red-500 text-red-100'
      : toast.type === 'info'
      ? 'bg-slate-900 border-sky-400 text-slate-100'
      : 'bg-slate-950 border-amber-400 text-white';

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full px-4 sm:px-0">
      <div
        role="status"
        className={`border-l-4 border px-4 py-3 shadow-xl flex items-start justify-between gap-3 ${toneClass}`}
      >
        <p className="text-xs font-medium leading-relaxed">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="text-xs font-bold opacity-80 hover:opacity-100 px-1"
        >
          &times;
        </button>
      </div>
    </div>
  );
}

export function AdminConfirmModal({
  dialog,
  loading = false,
  onCancel,
}: {
  dialog: ConfirmDialogData | null;
  loading?: boolean;
  onCancel: () => void;
}) {
  if (!dialog) return null;

  return (
    <div
      onClick={loading ? undefined : onCancel}
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white text-slate-900 border-2 border-slate-950 p-5 shadow-2xl"
      >
        <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-700 mb-1">
          Konfirmasi Tindakan
        </div>
        <h3 className="text-lg font-extrabold text-slate-950">{dialog.title}</h3>
        <p className="text-xs sm:text-sm text-slate-700 mt-2 leading-relaxed">
          {dialog.message}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider border border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={dialog.onConfirm}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50 ${
              dialog.danger
                ? 'bg-red-700 hover:bg-red-800'
                : 'bg-slate-950 hover:bg-slate-800'
            }`}
          >
            {loading ? 'Memproses...' : dialog.confirmLabel ?? 'Ya, Lanjutkan'}
          </button>
        </div>
      </div>
    </div>
  );
}
