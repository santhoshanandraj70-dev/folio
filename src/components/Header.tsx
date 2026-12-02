import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, PenSquare, User as UserIcon } from 'lucide-react';
import type { User } from '../types.ts';

interface HeaderProps {
  user: User | null;
  activeSection: string;
  onNavigateHome: (section?: string) => void;
  onOpenEditor: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onViewMyPosts: () => void;
  onLogout: () => void;
}

export function Header({
  user,
  activeSection,
  onNavigateHome,
  onOpenEditor,
  onOpenAuth,
  onOpenProfile,
  onViewMyPosts,
  onLogout,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const navItems = [
    { label: 'Front Page', value: 'All' },
    { label: 'Architecture', value: 'Architecture' },
    { label: 'Craft & Print', value: 'Craft & Print' },
    { label: 'Field Notes', value: 'Field Notes' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigateHome('All')}
          className="font-serif text-2xl font-semibold tracking-tight text-stone-900 hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] rounded-sm"
        >
          Folio
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onNavigateHome(item.value)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] ${
                  isActive
                    ? 'border-[#1E40AF] text-stone-900'
                    : 'border-transparent hover:text-stone-900 hover:border-stone-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {user ? (
            <button
              type="button"
              onClick={onViewMyPosts}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] ${
                activeSection === 'mine'
                  ? 'border-[#1E40AF] text-stone-900'
                  : 'border-transparent hover:text-stone-900 hover:border-stone-300'
              }`}
            >
              My Essays
            </button>
          ) : null}
        </nav>

        {/* Zone 3: Single primary action (+ account menu when signed in) */}
        <div className="flex items-center gap-4 shrink-0">
          {user ? (
            <>
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-stone-700 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 px-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]"
                >
                  <span className="max-w-[140px] truncate">{user.name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                </button>
                {menuOpen ? (
                  <div className="absolute right-0 mt-2 w-52 bg-white border border-stone-200 rounded-lg shadow-lg py-1.5 z-40">
                    <div className="px-3.5 py-2 border-b border-stone-100">
                      <p className="text-xs font-semibold text-stone-900 truncate">{user.name}</p>
                      <p className="text-xs text-stone-500 truncate">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onViewMyPosts();
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-stone-700 hover:bg-stone-50 flex items-center gap-2 cursor-pointer"
                    >
                      <PenSquare className="w-4 h-4 text-stone-400" aria-hidden="true" />
                      <span>My Essays</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenProfile();
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-stone-700 hover:bg-stone-50 flex items-center gap-2 cursor-pointer"
                    >
                      <UserIcon className="w-4 h-4 text-stone-400" aria-hidden="true" />
                      <span>Author Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-red-700 hover:bg-red-50 flex items-center gap-2 cursor-pointer border-t border-stone-100 mt-1 pt-2"
                    >
                      <LogOut className="w-4 h-4 text-red-500" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onOpenEditor}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]"
              >
                <PenSquare className="w-4 h-4" aria-hidden="true" />
                <span>Write Essay</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
