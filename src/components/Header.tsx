import type { UserSession } from '../types';

export type ActiveView = 'catalog' | 'ai' | 'circulation' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  user: UserSession | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const ROLE_LABEL: Record<string, string> = {
  admin: 'Admin',
  petugas: 'Petugas',
  guru: 'Guru',
  siswa: 'Siswa',
};

export function Header({ activeView, onNavigate, user, onOpenLogin, onLogout }: HeaderProps) {
  const navItems: Array<{ id: ActiveView; label: string }> = [
    { id: 'catalog', label: 'Katalog' },
    { id: 'ai', label: 'Asisten AI' },
    {
      id: 'circulation',
      label: user?.role === 'admin' || user?.role === 'petugas' ? 'Sirkulasi' : 'Pinjaman Saya',
    },
    { id: 'admin', label: 'Administrasi' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#F7F8F3]/95 backdrop-blur-sm border-b border-[#DDE4D7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="font-editorial text-xl font-semibold tracking-tight text-[#1C211C] hover:text-[#3A5A40] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3A5A40] m3-press"
        >
          Perpustakaan Digital
        </button>

        {/* Zone 2: 4 single-line text nav links */}
        <nav aria-label="Navigasi utama" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-[#3A5A40] m3-press ${
                  isActive
                    ? 'text-[#3A5A40] border-[#3A5A40]'
                    : 'text-[#556055] border-transparent hover:text-[#1C211C] hover:border-[#B9C8B6]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onLogout}
              title="Klik untuk keluar dari akun"
              className="px-4 py-2 text-xs font-medium text-[#1B3120] bg-[#E6ECE0] border border-[#DDE4D7] rounded-2xl hover:bg-[#DCE5D4] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3A5A40] m3-press"
            >
              {user.fullName.split(',')[0]} · {ROLE_LABEL[user.role] ?? user.role} (Keluar)
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-4 py-2 text-xs font-medium text-white bg-[#3A5A40] rounded-2xl hover:bg-[#2E4933] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3A5A40] m3-press"
            >
              Masuk Akun
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary nav strip (compact, within 15% sticky height cap) */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden border-t border-[#DDE4D7] px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 cursor-pointer m3-press ${
                isActive
                  ? 'bg-[#3A5A40] text-white'
                  : 'text-[#556055] hover:text-[#1C211C] hover:bg-[#E6ECE0]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
