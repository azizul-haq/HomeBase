import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { BuildingScopeProvider } from '@/context/BuildingScopeContext';
import { WorkspaceLangProvider } from '@/context/WorkspaceLangContext';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import AppRoutes from '@/routes/AppRoutes';

import { Toaster } from 'sonner';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WorkspaceLangProvider>
          <BuildingScopeProvider>
            <BrowserRouter>
              <ErrorBoundary>
                <AppRoutes />
              </ErrorBoundary>
              <Toaster richColors position="top-right" />
            </BrowserRouter>
          </BuildingScopeProvider>
        </WorkspaceLangProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
