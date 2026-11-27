import { useEffect, useState } from 'react';
import { AiAssistantView } from './components/AiAssistantView';
import { AdminConsoleView } from './components/AdminConsoleView';
import { BookDetailModal } from './components/BookDetailModal';
import { CatalogView } from './components/CatalogView';
import { CirculationView } from './components/CirculationView';
import { Header, type ActiveView } from './components/Header';
import { LoginModal } from './components/LoginModal';
import { api, getStoredToken, setStoredToken } from './lib/api';
import type { Category, UserSession } from './types';

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('catalog');
  const [user, setUser] = useState<UserSession | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [preselectedBorrowBookId, setPreselectedBorrowBookId] = useState<string | null>(null);
  const [catalogFallbackQuery, setCatalogFallbackQuery] = useState('');
  const [loginOpen, setLoginOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    api
      .getCategories()
      .then((res) => setCategories(res.categories))
      .catch(() => {
        // Categories fallback handled gracefully in UI
      });

    if (getStoredToken()) {
      api
        .me()
        .then((res) => setUser(res.user))
        .catch(() => {
          setStoredToken(null);
          setUser(null);
        });
    }
  }, []);

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    if (activeView === 'admin' || activeView === 'circulation') {
      setActiveView('catalog');
    }
  }

  function handleBorrowFromModal(bookId: string) {
    setSelectedBookId(null);
    setPreselectedBorrowBookId(bookId);
    setActiveView('circulation');
  }

  function handleFallbackToStandardSearch(query: string) {
    setCatalogFallbackQuery(query);
    setActiveView('catalog');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        user={user}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeView === 'catalog' && (
          <CatalogView
            categories={categories}
            initialSearchQuery={catalogFallbackQuery}
            onSelectBook={(id) => setSelectedBookId(id)}
            onOpenAiAssistant={() => setActiveView('ai')}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeView === 'ai' && (
          <AiAssistantView
            onSelectBook={(id) => setSelectedBookId(id)}
            onFallbackToStandardSearch={handleFallbackToStandardSearch}
          />
        )}

        {activeView === 'circulation' && (
          <CirculationView
            user={user}
            preselectedBookId={preselectedBorrowBookId}
            onClearPreselectedBook={() => setPreselectedBorrowBookId(null)}
            onOpenLogin={() => setLoginOpen(true)}
            onDataMutated={() => setRefreshTrigger((n) => n + 1)}
          />
        )}

        {activeView === 'admin' && (
          <AdminConsoleView
            user={user}
            categories={categories}
            onOpenLogin={() => setLoginOpen(true)}
            onDataMutated={() => setRefreshTrigger((n) => n + 1)}
          />
        )}
      </main>

      <footer className="border-t border-[#E5E0D8] py-6 px-4 sm:px-6 lg:px-8 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#78716C]">
          <span>Perpustakaan Digital Sekolah · Prototipe MVP Katalog &amp; Sirkulasi</span>
          <span>Data contoh digunakan untuk pengujian sistem</span>
        </div>
      </footer>

      <BookDetailModal
        bookId={selectedBookId}
        user={user}
        onClose={() => setSelectedBookId(null)}
        onBorrowBook={handleBorrowFromModal}
      />

      <LoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        onLoginSuccess={(loggedInUser) => setUser(loggedInUser)}
      />
    </div>
  );
}

export default App;
