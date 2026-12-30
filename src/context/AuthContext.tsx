import {createContext, ReactNode, useCallback, useContext, useMemo, useState} from 'react';
import {User, UserAccountStatus} from '../types/itsm';
import {clearSession, loadSession, saveSession} from '../services/storage';
import {useItsm} from './ItsmContext';

interface LoginResult {
  ok: boolean;
  error?: string;
  user?: User;
}

interface AuthContextValue {
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (username: string, password: string, rememberMe: boolean) => LoginResult;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
  const {users} = useItsm();
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => {
    const existing = loadSession();
    return existing?.userId ?? null;
  });

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    const found = users.find((u) => u.id === sessionUserId);
    if (!found || found.status !== UserAccountStatus.Active) return null;
    return found;
  }, [sessionUserId, users]);

  const login = useCallback(
    (username: string, password: string, rememberMe: boolean): LoginResult => {
      const normalized = username.trim().toLowerCase();
      if (!normalized || !password) {
        return {ok: false, error: 'Please enter both username and password.'};
      }
      const user = users.find((u) => u.username.toLowerCase() === normalized);
      if (!user || user.password !== password) {
        return {ok: false, error: 'Invalid username or password. Please verify your credentials.'};
      }
      if (user.status !== UserAccountStatus.Active) {
        return {
          ok: false,
          error: 'This account has been deactivated. Contact your IT Administrator.',
        };
      }
      saveSession({
        userId: user.id,
        rememberMe,
        loggedInAt: new Date().toISOString(),
      });
      setSessionUserId(user.id);
      return {ok: true, user};
    },
    [users]
  );

  const logout = useCallback(() => {
    clearSession();
    setSessionUserId(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: Boolean(currentUser),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
