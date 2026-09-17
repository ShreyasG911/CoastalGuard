'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from 'next-themes';
import { Shield, Menu, X, LogOut, Map as MapIcon, FileText, LayoutDashboard, Sun, Moon, User as UserIcon, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <nav className="sticky top-0 z-50 border-b border-zinc-100 bg-white/80 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 text-xl font-bold text-zinc-900 dark:text-zinc-50">
          <Shield className="h-6 w-6 text-blue-600" />
          Coastal<span className="text-blue-600">Guard</span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden items-center gap-5 md:flex">
          <Link href="/map" className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-blue-600 transition-colors dark:text-zinc-400">
            <MapIcon className="h-4 w-4" />
            Hazard Map
          </Link>
          {user && (
            <>
              <Link href="/report" className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-blue-600 transition-colors dark:text-zinc-400">
                <FileText className="h-4 w-4" />
                Report
              </Link>
              {user.role.toLowerCase() === 'admin' && (
                <Link href="/admin" className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-blue-600 transition-colors dark:text-zinc-400">
                  <LayoutDashboard className="h-4 w-4" />
                  Admin
                </Link>
              )}
              {(user.role.toLowerCase() === 'analyst' || user.role.toLowerCase() === 'admin') && (
                <Link href="/analyst" className="flex items-center gap-1.5 text-sm font-medium text-teal-600 hover:text-teal-700 transition-colors dark:text-teal-400">
                  <Activity className="h-4 w-4" />
                  INCOIS Research
                </Link>
              )}
            </>
          )}

          {/* Dark Mode Toggle */}
          {mounted && (
            <button
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 hover:bg-zinc-50 transition-colors dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
              aria-label="Toggle dark mode"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href="/profile"
                className="flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-blue-600 transition-colors dark:text-zinc-400"
              >
                <UserIcon className="h-4 w-4" />
                {user.name}
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 rounded-full border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-50 transition-colors dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login" className="text-sm font-medium text-zinc-600 hover:text-blue-600 transition-colors dark:text-zinc-400">
                Login
              </Link>
              <Link href="/register" className="rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors">
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Buttons */}
        <div className="flex items-center gap-2 md:hidden">
          {mounted && (
            <button
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
              aria-label="Toggle dark mode"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          )}
          <button onClick={() => setMenuOpen(!menuOpen)} className="text-zinc-600 dark:text-zinc-400">
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="border-t border-zinc-100 bg-white px-4 py-4 md:hidden dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-col gap-3">
            <Link href="/map" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Hazard Map
            </Link>
            {user && (
              <>
                <Link href="/report" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                  Report Hazard
                </Link>
                <Link href="/profile" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                  My Profile
                </Link>
                {user.role.toLowerCase() === 'admin' && (
                  <Link href="/admin" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                    Admin Panel
                  </Link>
                )}
                {(user.role.toLowerCase() === 'analyst' || user.role.toLowerCase() === 'admin') && (
                  <Link href="/analyst" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-teal-600 dark:text-teal-400">
                    INCOIS Research
                  </Link>
                )}
              </>
            )}
            {user ? (
              <button onClick={() => { logout(); setMenuOpen(false); }} className="text-left text-sm font-medium text-red-500">
                Logout
              </button>
            ) : (
              <>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                  Login
                </Link>
                <Link href="/register" onClick={() => setMenuOpen(false)} className="text-sm font-medium text-blue-600">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
