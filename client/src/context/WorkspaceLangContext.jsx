import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const STORAGE_KEY = 'homebase-workspace-lang';

const WorkspaceLangContext = createContext({
  lang: 'en',
  isBn: false,
  setLang: () => {},
  toggleLang: () => {},
  t: (en, bn) => en,
});

export function WorkspaceLangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next) => {
    const normalized = next === 'bn' ? 'bn' : 'en';
    setLangState(normalized);
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next = prev === 'bn' ? 'en' : 'bn';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (en, bn) => (lang === 'bn' && bn ? bn : en),
    [lang]
  );

  const value = useMemo(
    () => ({
      lang,
      isBn: lang === 'bn',
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, toggleLang, t]
  );

  return (
    <WorkspaceLangContext.Provider value={value}>
      {children}
    </WorkspaceLangContext.Provider>
  );
}

export function useWorkspaceLang() {
  return useContext(WorkspaceLangContext);
}
