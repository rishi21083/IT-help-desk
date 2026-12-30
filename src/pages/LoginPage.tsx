import {FormEvent, useState} from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Headset,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {useItsm} from '../context/ItsmContext';
import {useTheme} from '../context/ThemeContext';
import {useToast} from '../context/ToastContext';
import {User, UserRole} from '../types/itsm';
import {Modal} from '../components/Modal';

const LOGIN_HERO_IMAGE = '/src/assets/images/login_it_ops_visual_1798628657239.jpg';

export function LoginPage() {
  const {login} = useAuth();
  const {users} = useItsm();
  const {theme, toggleTheme} = useTheme();
  const toast = useToast();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetSubmitted, setResetSubmitted] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const demoAccounts = users.filter((u) =>
    ['admin', 'user', 'rishi', 'ravi', 'vijay'].includes(u.username)
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = login(username, password, rememberMe);
    if (!result.ok) {
      setError(result.error ?? 'Authentication failed.');
      return;
    }
    toast.success(`Welcome back, ${result.user!.name}`, `Signed in as ${result.user!.role}.`);
  };

  const handleDemoSelect = (acc: User) => {
    setUsername(acc.username);
    setPassword(acc.password);
    setError(null);
  };

  const handleForgotSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!resetIdentifier.trim()) return;
    setResetSubmitted(true);
    toast.info('Reset request logged', 'In production, a reset link would be emailed to you.');
  };

  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-slate-50 lg:grid-cols-12 dark:bg-slate-950">
      {/* Left Split Visual Panel */}
      <div className="relative hidden overflow-hidden bg-[#0F172A] lg:col-span-6 lg:flex lg:flex-col lg:justify-between xl:col-span-6">
        {!imgFailed ? (
          <img
            src={LOGIN_HERO_IMAGE}
            alt="Enterprise IT operations workspace"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-[#0F172A] to-blue-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0F172A]/65 to-[#0F172A]/45" />

        <div className="relative z-10 flex items-center gap-3 p-10">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white shadow-md">
            <Headset className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-white">
            IT Service Desk
          </span>
        </div>

        <div className="relative z-10 max-w-lg px-10 pb-12">
          <h1
            className="text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl"
            style={{textWrap: 'balance'}}
          >
            Enterprise IT support, streamlined from intake to resolution.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Track support incidents, enforce SLA response targets, manage engineer workloads, and maintain locked audit histories across your entire organization.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <div>
              <p className="text-xl font-semibold text-white tabular-nums">12</p>
              <p className="mt-0.5 text-xs text-slate-300">Support categories</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-white tabular-nums">4 Tiers</p>
              <p className="mt-0.5 text-xs text-slate-300">Configurable SLAs</p>
            </div>
            <div>
              <p className="text-xl font-semibold text-white tabular-nums">3 Roles</p>
              <p className="mt-0.5 text-xs text-slate-300">RBAC workspaces</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Split Form Panel */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-6 lg:px-14 xl:px-20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Headset className="h-5 w-5" />
            </div>
            <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              IT Service Desk
            </span>
          </div>
          <div className="ml-auto">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-md">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Sign in to your account
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Enter your corporate credentials to access your role-based support portal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin, user, rishi"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetSubmitted(false);
                  setResetIdentifier(username);
                  setForgotOpen(true);
                }}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Sign In
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Demo Account Selector */}
          <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>Demo accounts for testing (click to autofill)</span>
            </div>

            <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {demoAccounts.map((acc) => {
                  const selected = username.toLowerCase() === acc.username;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleDemoSelect(acc)}
                      className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors ${
                        selected
                          ? 'bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {acc.name}
                        </span>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {acc.username}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-mono text-[11px] text-slate-400">
                          {acc.password}
                        </span>
                        <span className="w-12 text-right font-medium text-blue-700 dark:text-blue-400">
                          {acc.role === UserRole.User ? 'Employee' : acc.role}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Demo credentials are strictly for frontend evaluation.</span>
          <span className="inline-flex items-center gap-1">
            <Lock className="h-3 w-3" /> Local session
          </span>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        title="Reset password"
        subtitle="Enter your username or corporate email to request a password reset."
        onClose={() => setForgotOpen(false)}
        maxWidth="max-w-md"
      >
        {resetSubmitted ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              A password reset request has been logged for{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {resetIdentifier}
              </span>
              . Because this demo runs locally without an email server, please use the demo credentials shown on the Sign In screen.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Username or Email Address
              </label>
              <input
                type="text"
                required
                value={resetIdentifier}
                onChange={(e) => setResetIdentifier(e.target.value)}
                placeholder="name@enterpriseit.local"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Send Reset Request
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
