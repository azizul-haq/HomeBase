import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { HomeBaseLogo } from '@/components/common/HomeBaseLogo';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-muted/40 dark:bg-background">
      <header className="flex justify-between items-center px-6 py-4 border-b bg-card">
        <Link to="/" className="flex items-center">
          <HomeBaseLogo className="h-8" />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-lg">
          <Outlet />
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-muted-foreground border-t bg-card">
        HomeBase &bull; Enterprise Property Management Platform
      </footer>
    </div>
  );
}
