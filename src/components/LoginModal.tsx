import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import type { UserSession } from '../types';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onLoginSuccess: (user: UserSession) => void;
}

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@sekolah.sch.id', pass: 'admin123' },
  { label: 'Petugas', email: 'petugas@sekolah.sch.id', pass: 'petugas123' },
  { label: 'Guru', email: 'guru@sekolah.sch.id', pass: 'guru123' },
  { label: 'Siswa', email: 'siswa@sekolah.sch.id', pass: 'siswa123' },
];

export function LoginModal({ open, onClose, onLoginSuccess }: LoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function submitCredentials(targetEmail: string, targetPass: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(targetEmail, targetPass);
      setStoredToken(res.token);
      onLoginSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitCredentials(email, password);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C211C]/45 backdrop-blur-[2px] p-4 m3-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="bg-[#FCFDF9] border border-[#DDE4D7] rounded-3xl max-w-md w-full shadow-lg m3-modal-panel">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#DDE4D7]">
          <h2 id="login-modal-title" className="font-editorial text-lg font-semibold text-[#1C211C]">
            Masuk Akun Perpustakaan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog masuk"
            className="p-2 text-[#556055] hover:text-[#1C211C] rounded-xl hover:bg-[#E6ECE0] cursor-pointer m3-press"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 text-xs text-[#8A5A44] bg-[#8A5A44]/10 border border-[#8A5A44]/25 rounded-2xl">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-[#1C211C]">
              Email Sekolah
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@sekolah.sch.id"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl text-[#1C211C] focus:outline-none focus:bg-[#FCFDF9] focus:border-[#3A5A40] transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-[#1C211C]">
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl text-[#1C211C] focus:outline-none focus:bg-[#FCFDF9] focus:border-[#3A5A40] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] disabled:opacity-50 cursor-pointer m3-press"
          >
            {loading ? 'Memverifikasi...' : 'Masuk'}
          </button>

          <div className="pt-4 border-t border-[#DDE4D7] space-y-2.5">
            <p className="text-xs text-[#556055]">
              Akun uji coba (data dummy prototipe untuk verifikasi hak akses tiap peran):
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                    submitCredentials(acc.email, acc.pass);
                  }}
                  className="px-3 py-2 text-xs font-medium text-[#1C211C] bg-[#F0F3EB] border border-[#DDE4D7] rounded-2xl hover:bg-[#CFE1CF] hover:text-[#1B3120] hover:border-[#B9C8B6] cursor-pointer text-left m3-press"
                >
                  Masuk sebagai {acc.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
