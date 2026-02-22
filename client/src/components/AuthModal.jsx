import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const backdrop = { hidden: { opacity: 0 }, show: { opacity: 1 } };
const modal = { hidden: { opacity: 0, y: 40, scale: 0.95 }, show: { opacity: 1, y: 0, scale: 1 } };

export default function AuthModal({ mode, onClose, onSwitch }) {
  const { t } = useTranslation();
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handle = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'register' && form.password !== form.confirmPassword) {
      return setError('Les mots de passe ne correspondent pas');
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await login(form.email, form.password);
        toast.success(`Bienvenue ${user.firstName} !`);
        onClose();
        navigate(user.isOnboardingComplete ? '/discover' : '/onboarding');
      } else {
        const user = await register({ email: form.email, password: form.password, firstName: form.firstName, lastName: form.lastName });
        toast.success(`Bienvenue ${user.firstName} ! Configurez votre profil.`);
        onClose();
        navigate('/onboarding');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      variants={backdrop}
      initial="hidden"
      animate="show"
      exit="hidden"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
    >
      <motion.div
        variants={modal}
        initial="hidden"
        animate="show"
        exit="hidden"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md glass-card p-8 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">🌍</span>
              <span className="font-display font-bold text-primary-400">Wandr</span>
            </div>
            <h2 className="text-2xl font-bold text-white">
              {mode === 'login' ? t('auth.loginTitle') : t('auth.signupTitle')}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-400 mb-1 block">{t('auth.firstName')}</label>
                <input name="firstName" value={form.firstName} onChange={handle} required
                  placeholder="Jean" className="input-field" />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">{t('auth.lastName')}</label>
                <input name="lastName" value={form.lastName} onChange={handle} required
                  placeholder="Dupont" className="input-field" />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs text-gray-400 mb-1 block">{t('auth.email')}</label>
            <input name="email" type="email" value={form.email} onChange={handle} required
              placeholder={t('auth.emailPlaceholder')} className="input-field" />
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1 block">{t('auth.password')}</label>
            <input name="password" type="password" value={form.password} onChange={handle} required
              placeholder={t('auth.passwordPlaceholder')} className="input-field" />
          </div>

          {mode === 'register' && (
            <div>
              <label className="text-xs text-gray-400 mb-1 block">{t('auth.confirmPassword')}</label>
              <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={handle} required
                placeholder={t('auth.passwordPlaceholder')} className="input-field" />
            </div>
          )}

          {mode === 'login' && (
            <div className="text-right">
              <button type="button" className="text-xs text-primary-400 hover:text-primary-300 transition-colors">
                {t('auth.forgotPassword')}
              </button>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full !py-3.5 text-base mt-2">
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {t('common.loading')}
              </span>
            ) : mode === 'login' ? t('auth.loginBtn') : t('auth.signupBtn')}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-400">
          {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
          <button
            onClick={() => onSwitch(mode === 'login' ? 'register' : 'login')}
            className="text-primary-400 hover:text-primary-300 font-medium transition-colors"
          >
            {mode === 'login' ? t('auth.signupBtn') : t('auth.loginBtn')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
