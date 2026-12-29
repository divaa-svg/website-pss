'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import AdminBeritaTab from './AdminBeritaTab';
import AdminGaleriTab from './AdminGaleriTab';
import AdminBannerTab from './AdminBannerTab';
import AdminBukuTamuTab from './AdminBukuTamuTab';
import AdminMitraTab from './AdminMitraTab';
import AdminStrukturTab from './AdminStrukturTab';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface ToastState {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [adminTab, setAdminTab] = useState<
    'berita' | 'galeri' | 'banner' | 'bukutamu' | 'mitra' | 'struktur'
  >('berita');

  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [confirmProcessing, setConfirmProcessing] = useState(false);

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    const id = Date.now();
    setToast({ id, type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    if (!confirmState) {
      setConfirmVisible(false);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setConfirmVisible(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [confirmState]);

  const closeConfirmModal = useCallback(() => {
    if (confirmProcessing) return;
    setConfirmVisible(false);
    window.setTimeout(() => {
      setConfirmState(null);
    }, 180);
  }, [confirmProcessing]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCheckingSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = 'Email atau kata sandi salah, atau terlalu banyak percobaan.';
      setAuthError(msg);
      showToast('error', msg);
    } else {
      showToast('success', 'Berhasil masuk ke Dashboard Admin PSS.');
    }
    setAuthLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    showToast('info', 'Anda telah keluar dari sesi admin.');
  };

  const renderFeedbackOverlays = () => (
    <>
      {confirmState && (
        <div
          onClick={closeConfirmModal}
          className={`fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-4 transition-opacity duration-200 ${
            confirmVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md bg-slate-900 text-slate-100 border border-yellow-400/80 p-6 shadow-2xl rounded-2xl transition-all duration-200 ease-out ${
              confirmVisible
                ? 'opacity-100 scale-100 translate-y-0'
                : 'opacity-0 scale-95 translate-y-2'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-400 mb-1">
              Konfirmasi Tindakan
            </div>
            <h3 className="text-lg font-extrabold text-yellow-400">{confirmState.title}</h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              {confirmState.message}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={confirmProcessing}
                onClick={closeConfirmModal}
                className="px-4 py-2 text-xs font-bold uppercase tracking-wider border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-50 rounded-lg transition"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={confirmProcessing}
                onClick={confirmState.onConfirm}
                className={`px-4 py-2 text-xs font-bold uppercase tracking-wider text-white disabled:opacity-50 rounded-lg transition ${
                  confirmState.danger
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-yellow-400 hover:bg-yellow-500 text-slate-950'
                }`}
              >
                {confirmProcessing
                  ? 'Memproses...'
                  : confirmState.confirmLabel ?? 'Ya, Lanjutkan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full px-4 sm:px-0">
          <div
            role="status"
            className={`border-l-4 border px-4 py-3 shadow-xl flex items-start justify-between gap-3 rounded-xl transition-all duration-200 ${
              toast.type === 'error'
                ? 'bg-red-950 border-red-500 text-red-100'
                : toast.type === 'info'
                ? 'bg-slate-900 border-sky-400 text-slate-100'
                : 'bg-slate-950 border-yellow-400 text-white'
            }`}
          >
            <p className="text-xs font-medium leading-relaxed">{toast.message}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="text-xs font-bold opacity-80 hover:opacity-100 px-1.5 py-0.5 rounded-md transition"
            >
              &times;
            </button>
          </div>
        </div>
      )}
    </>
  );

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-xs uppercase tracking-wider">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
          <div className="text-center space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-widest text-sky-400">
              Akses Terbatas
            </span>
            <h1 className="text-xl font-extrabold font-heading text-yellow-400">
              Login Admin PSS
            </h1>
            <p className="text-xs text-slate-400">
              Masuk menggunakan akun pengelola resmi PSS.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Admin"
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kata Sandi"
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-bold text-xs uppercase py-3 rounded-lg transition disabled:opacity-60"
            >
              {authLoading ? 'Memproses...' : 'Masuk ke Dashboard'}
            </button>
          </form>

          {authError && <p className="text-xs text-red-400 text-center">{authError}</p>}

          <div className="text-center pt-2 border-t border-slate-800">
            <Link href="/" className="text-xs text-slate-400 hover:text-yellow-400 transition">
              &larr; Kembali ke Beranda Publik
            </Link>
          </div>
        </div>
        {renderFeedbackOverlays()}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4">
      <div className="max-w-5xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold font-heading text-yellow-400">
              Dashboard Admin PSS
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">{session.user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAdminTab('berita')}
              className={
                adminTab === 'berita'
                  ? 'bg-yellow-400 text-slate-900 text-xs font-bold px-4 py-2 rounded-lg transition'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-lg transition'
              }
            >
              Kelola Berita
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('galeri')}
              className={
                adminTab === 'galeri'
                  ? 'bg-yellow-400 text-slate-900 text-xs font-bold px-4 py-2 rounded-lg transition'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-lg transition'
              }
            >
              Kelola Galeri
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('banner')}
              className={
                adminTab === 'banner'
                  ? 'bg-yellow-400 text-slate-900 text-xs font-bold px-4 py-2 rounded-lg transition'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-lg transition'
              }
            >
              Kelola Banner
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('bukutamu')}
              className={
                adminTab === 'bukutamu'
                  ? 'bg-yellow-400 text-slate-900 text-xs font-bold px-4 py-2 rounded-lg transition'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-lg transition'
              }
            >
              Buku Tamu
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('mitra')}
              className={
                adminTab === 'mitra'
                  ? 'bg-yellow-400 text-slate-900 text-xs font-bold px-4 py-2 rounded-lg transition'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-lg transition'
              }
            >
              Mitra &amp; Mapala
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('struktur')}
              className={
                adminTab === 'struktur'
                  ? 'bg-yellow-400 text-slate-900 text-xs font-bold px-4 py-2 rounded-lg transition'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-lg transition'
              }
            >
              Struktur
            </button>
            <Link
              href="/"
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3 py-2 rounded-lg transition"
            >
              Beranda
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-bold px-3 py-2 rounded-lg transition"
            >
              Keluar
            </button>
          </div>
        </div>

        {adminTab === 'berita' && (
          <AdminBeritaTab
            onNotify={showToast}
            onConfirm={setConfirmState}
            onSetConfirmProcessing={setConfirmProcessing}
            onClearConfirm={() => setConfirmState(null)}
          />
        )}

        {adminTab === 'galeri' && (
          <AdminGaleriTab
            onNotify={showToast}
            onConfirm={setConfirmState}
            onSetConfirmProcessing={setConfirmProcessing}
            onClearConfirm={() => setConfirmState(null)}
          />
        )}

        {adminTab === 'banner' && <AdminBannerTab onNotify={showToast} />}

        {adminTab === 'bukutamu' && (
          <AdminBukuTamuTab
            onNotify={showToast}
            onConfirm={setConfirmState}
            onSetConfirmProcessing={setConfirmProcessing}
            onClearConfirm={() => setConfirmState(null)}
          />
        )}

        {adminTab === 'mitra' && (
          <AdminMitraTab
            onNotify={showToast}
            onConfirm={setConfirmState}
            onSetConfirmProcessing={setConfirmProcessing}
            onClearConfirm={() => setConfirmState(null)}
          />
        )}

        {adminTab === 'struktur' && <AdminStrukturTab />}
      </div>

      {renderFeedbackOverlays()}
    </div>
  );
}
