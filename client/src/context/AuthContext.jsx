import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '@/api/axios';
import { supabase } from '@/lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ams-user');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      localStorage.removeItem('ams-user');
      localStorage.removeItem('ams-token');
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('ams-token') || null);
  const [loading, setLoading] = useState(true);

  // Hydrate user profile on initial mount
  useEffect(() => {
    async function loadUser() {
      const storedToken = localStorage.getItem('ams-token');
      if (
        storedToken &&
        storedToken !== 'null' &&
        storedToken !== 'undefined' &&
        storedToken.trim().length > 10
      ) {
        try {
          const res = await api.get('/auth/me');
          if (res.data) {
            setUser(res.data);
            localStorage.setItem('ams-user', JSON.stringify(res.data));
          }
        } catch (err) {
          console.warn('Failed to hydrate session:', err);
          setUser(null);
          setToken(null);
          localStorage.removeItem('ams-user');
          localStorage.removeItem('ams-token');
        }
      }
      setLoading(false);
    }

    loadUser();

    // Listen to Supabase Auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setToken(null);
        localStorage.removeItem('ams-user');
        localStorage.removeItem('ams-token');
      } else if (session?.access_token) {
        setToken(session.access_token);
        localStorage.setItem('ams-token', session.access_token);
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.success && res.data) {
      const { user: userData, session } = res.data;
      const accessToken = session?.access_token;
      setUser(userData);
      setToken(accessToken);
      localStorage.setItem('ams-user', JSON.stringify(userData));
      if (accessToken) {
        localStorage.setItem('ams-token', accessToken);
      }
      if (session?.access_token && session?.refresh_token) {
        try {
          await supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          });
        } catch (e) {
          console.warn('Failed to sync Supabase client session:', e);
        }
      }
      return userData;
    }
    throw new Error(res.message || 'Login failed');
  };

  const register = async ({ name, email, password, phone }) => {
    const res = await api.post('/auth/register', { name, email, password, phone });
    if (res.success && res.data) {
      const { user: userData, session } = res.data;
      const accessToken = session?.access_token;
      setUser(userData);
      setToken(accessToken);
      localStorage.setItem('ams-user', JSON.stringify(userData));
      if (accessToken) {
        localStorage.setItem('ams-token', accessToken);
      }
      if (session?.access_token && session?.refresh_token) {
        try {
          await supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          });
        } catch (e) {
          console.warn('Failed to sync Supabase client session:', e);
        }
      }
      return userData;
    }
    throw new Error(res.message || 'Registration failed');
  };

  const registerTenant = async ({ name, email, password, phone }) => {
    const res = await api.post('/auth/register-tenant', { name, email, password, phone });
    if (res.success && res.data) {
      const { user: userData, session } = res.data;
      const accessToken = session?.access_token;
      setUser(userData);
      setToken(accessToken);
      localStorage.setItem('ams-user', JSON.stringify(userData));
      if (accessToken) {
        localStorage.setItem('ams-token', accessToken);
      }
      if (session?.access_token && session?.refresh_token) {
        try {
          await supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          });
        } catch (e) {
          console.warn('Failed to sync Supabase client session:', e);
        }
      }
      return userData;
    }
    throw new Error(res.message || 'Tenant registration failed');
  };

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data) {
        setUser(res.data);
        localStorage.setItem('ams-user', JSON.stringify(res.data));
        return res.data;
      }
    } catch (e) {
      console.warn('Failed to refresh user:', e);
    }
    return null;
  };

  const acceptInvite = async ({ token: inviteToken, name, password, phone, permanent_address }) => {
    const res = await api.post('/auth/accept-invite', {
      token: inviteToken,
      name,
      password,
      phone,
      permanent_address,
    });
    if (res.success && res.data) {
      const { user: userData, session } = res.data;
      const accessToken = session?.access_token;
      setUser(userData);
      setToken(accessToken);
      localStorage.setItem('ams-user', JSON.stringify(userData));
      if (accessToken) {
        localStorage.setItem('ams-token', accessToken);
      }
      if (session?.access_token && session?.refresh_token) {
        try {
          await supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          });
        } catch (e) {
          console.warn('Failed to sync Supabase client session:', e);
        }
      }
      return userData;
    }
    throw new Error(res.message || 'Failed to complete onboarding');
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('ams-user');
    localStorage.removeItem('ams-token');
    try {
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('sb-')) {
          localStorage.removeItem(key);
        }
      });
    } catch (_) {
      // ignore storage errors
    }
  };

  const changePassword = async (current_password, new_password) => {
    const res = await api.post('/auth/change-password', { current_password, new_password });
    return res;
  };

  const hasPermission = (permCode) => {
    if (!user) return false;
    if (user.role === 'OWNER') return true;
    if (user.role === 'MANAGER' && user.permissions) {
      return user.permissions.includes(permCode);
    }
    return false;
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user && !!token,
    login,
    register,
    registerTenant,
    refreshUser,
    acceptInvite,
    logout,
    changePassword,
    hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
