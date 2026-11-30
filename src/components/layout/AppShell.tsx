import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { ClipboardList, Database, Menu, Shield, Users, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AppShellProps {
  children: ReactNode;
  onOpenBackup?: () => void;
  fullWidth?: boolean;
}

const navItems = [
  { to: '/', label: 'My Lineups', icon: ClipboardList, end: true },
  { to: '/squad', label: 'My Squad', icon: Users, end: false },
];

export function AppShell({ children, onOpenBackup, fullWidth = false }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh flex flex-col bg-bg text-text-primary">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <NavLink
            to="/"
            className="flex items-center gap-2 font-semibold text-text-primary hover:opacity-90"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-primary text-white">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-[15px] tracking-tight">Lineup Planner</span>
          </NavLink>

          {/* Desktop navigation */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-[38px] items-center gap-2 rounded-[8px] px-3 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-subtle text-primary'
                        : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
                    )
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            {onOpenBackup && (
              <button
                type="button"
                onClick={onOpenBackup}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-[8px] px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-secondary hover:text-text-primary cursor-pointer"
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                <span>Backup</span>
              </button>
            )}
          </nav>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] text-text-secondary hover:bg-surface-secondary hover:text-text-primary md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile dropdown navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-border bg-surface px-4 py-2 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-[44px] items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary-subtle text-primary'
                          : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              {onOpenBackup && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenBackup();
                  }}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-sm font-medium text-text-secondary hover:bg-surface-secondary hover:text-text-primary cursor-pointer"
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                  <span>Backup & Restore</span>
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      <main
        className={cn(
          'flex-1 w-full mx-auto px-4 py-4 sm:px-6 sm:py-6',
          fullWidth ? 'max-w-7xl' : 'max-w-5xl'
        )}
      >
        {children}
      </main>
    </div>
  );
}
