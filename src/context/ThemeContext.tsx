import {createContext, ReactNode, useCallback, useContext, useEffect, useState} from 'react';
import {ItsmPreferences, TableDensity, ThemeMode} from '../types/itsm';
import {loadPreferences, savePreferences} from '../services/storage';

interface ThemeContextValue {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  tableDensity: TableDensity;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setTableDensity: (density: TableDensity) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({children}: {children: ReactNode}) {
  const [prefs, setPrefs] = useState<ItsmPreferences>(() => loadPreferences());

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences(prefs);
  }, [prefs]);

  const setTheme = useCallback((theme: ThemeMode) => {
    setPrefs((prev) => ({...prev, theme}));
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs((prev) => ({...prev, theme: prev.theme === 'dark' ? 'light' : 'dark'}));
  }, []);

  const toggleSidebar = useCallback(() => {
    setPrefs((prev) => ({...prev, sidebarCollapsed: !prev.sidebarCollapsed}));
  }, []);

  const setSidebarCollapsed = useCallback((sidebarCollapsed: boolean) => {
    setPrefs((prev) => ({...prev, sidebarCollapsed}));
  }, []);

  const setTableDensity = useCallback((tableDensity: TableDensity) => {
    setPrefs((prev) => ({...prev, tableDensity}));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: prefs.theme,
        sidebarCollapsed: prefs.sidebarCollapsed,
        tableDensity: prefs.tableDensity,
        toggleTheme,
        setTheme,
        toggleSidebar,
        setSidebarCollapsed,
        setTableDensity,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
