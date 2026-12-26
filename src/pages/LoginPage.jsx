import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Dumbbell, Lock, ArrowRight, Sun, Moon } from 'lucide-react';
import { GYM_CONFIG } from '../config/gymConfig';
import {
  applyTheme,
  getInitialTheme,
  getSavedTheme,
  saveThemePreference,
} from '../utils/themeUtils';

export default function LoginPage() {
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [theme, setTheme] = useState(() => getInitialTheme());

  useEffect(() => {
    if (sessionStorage.getItem('saro_owner_auth') === 'true') {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      if (!getSavedTheme()) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    saveThemePreference(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pin.trim() === String(GYM_CONFIG.OWNER_PIN)) {
      sessionStorage.setItem('saro_owner_auth', 'true');
      navigate('/dashboard', { replace: true });
    } else {
      setError('Invalid Owner PIN. Please try again.');
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-white px-4 py-10 text-slate-900 transition-colors duration-200 dark:bg-black dark:text-white">
      <button
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="click-3d fixed top-4 right-4 flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/35 bg-white text-orange-600 shadow-sm hover:bg-orange-50 dark:bg-zinc-900 dark:text-orange-400 dark:hover:bg-zinc-800"
      >
        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      </button>

      <div className="card-3d w-full max-w-sm rounded-3xl p-7">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-950/30 ring-1 ring-orange-400/50">
            <Dumbbell className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {GYM_CONFIG.GYM_NAME}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{GYM_CONFIG.TAGLINE}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-300">
              <Lock className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
              Owner Access PIN
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError('');
              }}
              placeholder="Enter Owner PIN"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-lg font-bold tracking-widest text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:placeholder-zinc-500"
              autoFocus
              required
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="click-3d flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-orange-500 to-orange-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-orange-950/30 hover:from-orange-400 hover:to-orange-500"
          >
            Unlock Dashboard
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-4 text-center dark:border-zinc-800">
          <Link
            to="/register"
            className="text-xs font-semibold text-orange-600 hover:text-orange-500 dark:text-orange-400 dark:hover:text-orange-300"
          >
            New Member? Open Public Registration Form →
          </Link>
        </div>
      </div>
    </div>
  );
}

