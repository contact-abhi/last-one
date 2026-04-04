import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutDashboard, List, Moon, Sun, LogOut, Shield } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

import { ThemeToggle } from './ThemeToggle';

export function Navbar() {
  const { user, profile, signOut } = useAuth();
  const location = useLocation();

  const navItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: List, label: 'Quizzes', path: '/quizzes' },
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  ];

  if (profile?.role === 'admin') {
    navItems.push({ icon: Shield, label: 'Admin', path: '/admin' });
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border px-4 py-2 md:top-0 md:bottom-auto md:border-t-0 md:border-b">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="hidden md:flex items-center gap-2 font-bold text-xl text-primary">
          <span className="bg-primary text-primary-foreground p-1 rounded">QM</span>
          QuizMaster
        </div>

        <div className="flex flex-1 justify-around md:justify-center md:gap-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-lg transition-colors md:flex-row md:gap-2",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon size={20} />
                <span className="text-[10px] md:text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user && (
            <button
              onClick={() => signOut()}
              className="p-2 rounded-full hover:bg-accent text-red-500 transition-colors"
              aria-label="Sign out"
            >
              <LogOut size={20} />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
