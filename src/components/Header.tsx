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
    { id: 'circulation', label: user?.role === 'admin' || user?.role === 'petugas' ? 'Sirkulasi' : 'Pinjaman Saya' },
    { id: 'admin', label: 'Administrasi' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E5E0D8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="font-editorial text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A]"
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
                className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] ${
                  isActive
                    ? 'text-[#1E3A8A] border-[#1E3A8A]'
                    : 'text-[#57534E] border-transparent hover:text-[#1C1917] hover:border-[#D6CEBE]'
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
              className="px-4 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A]"
            >
              {user.fullName.split(',')[0]} · {ROLE_LABEL[user.role] ?? user.role} (Keluar)
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E3A8A]"
            >
              Masuk Akun
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary nav strip (compact, within 15% sticky height cap) */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden border-t border-[#E5E0D8] px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'bg-[#1E3A8A] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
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
