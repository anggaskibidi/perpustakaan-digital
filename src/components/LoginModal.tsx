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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="bg-white border border-[#E5E0D8] rounded-xl max-w-md w-full shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E0D8]">
          <h2 id="login-modal-title" className="font-editorial text-lg font-semibold text-[#1C1917]">
            Masuk Akun Perpustakaan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog masuk"
            className="p-1.5 text-[#57534E] hover:text-[#1C1917] rounded-lg hover:bg-[#F3EFE8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs text-[#B91C1C] bg-[#B91C1C]/8 border border-[#B91C1C]/20 rounded-lg">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-[#292524]">
              Email Sekolah
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@sekolah.sch.id"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-[#292524]">
              Kata Sandi
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? 'Memverifikasi...' : 'Masuk'}
          </button>

          <div className="pt-4 border-t border-[#E5E0D8] space-y-2.5">
            <p className="text-xs text-[#78716C]">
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
                  className="px-3 py-2 text-xs font-medium text-[#1C1917] bg-[#FBF9F5] border border-[#E5E0D8] rounded-lg hover:border-[#1E3A8A] hover:text-[#1E3A8A] transition-colors cursor-pointer text-left"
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
