import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const travelStyles = ['adventure', 'cultural', 'relaxation', 'gastronomy', 'sport', 'eco', 'luxury', 'backpacking', 'family'];
const styleLabels = { adventure: '🧗 Aventure', cultural: '🎭 Culture', relaxation: '🏖️ Détente', gastronomy: '🍽️ Gastronomie', sport: '⛷️ Sport', eco: '🌿 Éco', luxury: '✨ Luxe', backpacking: '🎒 Backpacking', family: '👨‍👩‍👧 Famille' };
const budgets = [{ value: 'budget', label: '💰 Budget < 50€/j' }, { value: 'mid-range', label: '💳 Mid-range 50-200€/j' }, { value: 'luxury', label: '💎 Luxe 200€+/j' }];
const diets = [{ value: 'omnivore', label: '🍖 Omnivore' }, { value: 'vegetarian', label: '🥗 Végétarien' }, { value: 'vegan', label: '🌱 Vegan' }, { value: 'halal', label: '☪️ Halal' }, { value: 'kosher', label: '✡️ Casher' }, { value: 'gluten_free', label: '🌾 Sans gluten' }];
const genders = [{ value: 'male', label: '👨 Homme' }, { value: 'female', label: '👩 Femme' }, { value: 'non-binary', label: '🏳️‍🌈 Non-binaire' }, { value: 'prefer_not_to_say', label: '🤐 Préfère ne pas dire' }];
const languages = ['Français', 'English', 'Español', 'Deutsch', 'Italiano', 'Português', '中文', '日本語', 'العربية', 'हिन्दी'];

const STEPS = ['Infos personnelles', 'Style de voyage', 'Vérification d\'identité'];

export default function Onboarding() {
  const { t } = useTranslation();
  const { updateUser } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [idFile, setIdFile] = useState(null);

  const [form, setForm] = useState({
    dateOfBirth: '',
    gender: '',
    nationality: '',
    languages: [],
    bio: '',
    travelPreferences: {
      styles: [],
      budget: '',
      diet: [],
    },
  });

  const toggleList = (field, value) => {
    const current = field.includes('.') ? form.travelPreferences[field.split('.')[1]] : form[field];
    const updated = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
    if (field.includes('.')) {
      setForm(p => ({ ...p, travelPreferences: { ...p.travelPreferences, [field.split('.')[1]]: updated } }));
    } else {
      setForm(p => ({ ...p, [field]: updated }));
    }
  };

  const nextStep = () => setStep(p => Math.min(p + 1, STEPS.length - 1));
  const prevStep = () => setStep(p => Math.max(p - 1, 0));

  const handleFinish = async () => {
    setLoading(true);
    try {
      let idDocumentUrl = null;
      if (idFile) {
        const formData = new FormData();
        formData.append('document', idFile);
        const { data } = await api.post('/upload/document', formData);
        idDocumentUrl = data.url;
      }

      const { data } = await api.post('/users/me/onboarding', form);
      updateUser(data.user);

      if (idDocumentUrl) {
        await api.post('/users/me/verify-id', { idDocumentType: 'national_id', idDocumentUrl });
      }

      toast.success('Profil configuré ! Bienvenue sur Wandr 🌍');
      navigate('/discover');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur lors de la configuration');
    } finally {
      setLoading(false);
    }
  };

  const slideVariants = {
    enter: (dir) => ({ x: dir > 0 ? 100 : -100, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir) => ({ x: dir < 0 ? 100 : -100, opacity: 0 }),
  };
  const [dir, setDir] = useState(1);
  const goNext = () => { setDir(1); nextStep(); };
  const goPrev = () => { setDir(-1); prevStep(); };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-6">
      {/* Background decorative */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-accent-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-xl">
        {/* Logo */}
        <div className="text-center mb-8">
          <span className="text-4xl block mb-2">🌍</span>
          <h1 className="text-2xl font-display font-bold bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
            {t('onboarding.title')}
          </h1>
          <p className="text-gray-400 mt-2 text-sm">{t('onboarding.subtitle')}</p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center flex-1">
              <div className={`flex-1 h-1 rounded-full transition-all duration-500 ${i <= step ? 'bg-primary-500' : 'bg-white/10'}`} />
              {i < STEPS.length - 1 && <div className={`w-2 h-2 rounded-full mx-1 ${i < step ? 'bg-primary-500' : 'bg-white/10'}`} />}
            </div>
          ))}
        </div>
        <p className="text-center text-sm text-gray-400 mb-6">{STEPS[step]} — Étape {step + 1}/{STEPS.length}</p>

        {/* Steps */}
        <div className="glass-card overflow-hidden">
          <AnimatePresence custom={dir} mode="wait">
            <motion.div
              key={step}
              custom={dir}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3 }}
              className="p-8"
            >
              {/* ── STEP 0: Personal info ── */}
              {step === 0 && (
                <div className="space-y-5">
                  <h2 className="text-xl font-semibold text-white mb-6">👤 {t('onboarding.step1')}</h2>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">{t('onboarding.age')}</label>
                    <input
                      type="date"
                      value={form.dateOfBirth}
                      onChange={e => setForm(p => ({ ...p, dateOfBirth: e.target.value }))}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">{t('onboarding.gender')}</label>
                    <div className="grid grid-cols-2 gap-2">
                      {genders.map(g => (
                        <button key={g.value} type="button"
                          onClick={() => setForm(p => ({ ...p, gender: g.value }))}
                          className={`px-3 py-2.5 rounded-xl text-sm border transition-all ${form.gender === g.value ? 'border-primary-500 bg-primary-500/20 text-primary-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">{t('onboarding.nationality')}</label>
                    <input
                      value={form.nationality}
                      onChange={e => setForm(p => ({ ...p, nationality: e.target.value }))}
                      placeholder="ex: Française"
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">{t('onboarding.languages')}</label>
                    <div className="flex flex-wrap gap-2">
                      {languages.map(lang => (
                        <button key={lang} type="button"
                          onClick={() => toggleList('languages', lang)}
                          className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${form.languages.includes(lang) ? 'border-primary-500 bg-primary-500/20 text-primary-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">{t('onboarding.bio')}</label>
                    <textarea
                      value={form.bio}
                      onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
                      placeholder={t('onboarding.bioPlaceholder')}
                      rows={3}
                      maxLength={500}
                      className="input-field resize-none"
                    />
                    <p className="text-xs text-gray-500 mt-1 text-right">{form.bio.length}/500</p>
                  </div>
                </div>
              )}

              {/* ── STEP 1: Travel preferences ── */}
              {step === 1 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-white mb-6">✈️ {t('onboarding.step2')}</h2>

                  <div>
                    <label className="text-xs text-gray-400 mb-2 block">{t('onboarding.travelStyle')}</label>
                    <div className="flex flex-wrap gap-2">
                      {travelStyles.map(style => (
                        <button key={style} type="button"
                          onClick={() => toggleList('travelPreferences.styles', style)}
                          className={`px-3 py-2 rounded-xl text-sm border transition-all ${form.travelPreferences.styles.includes(style) ? 'border-primary-500 bg-primary-500/20 text-primary-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >
                          {styleLabels[style]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-2 block">{t('onboarding.budget')}</label>
                    <div className="space-y-2">
                      {budgets.map(b => (
                        <button key={b.value} type="button"
                          onClick={() => setForm(p => ({ ...p, travelPreferences: { ...p.travelPreferences, budget: b.value } }))}
                          className={`w-full px-4 py-3 rounded-xl text-sm border text-left transition-all ${form.travelPreferences.budget === b.value ? 'border-primary-500 bg-primary-500/20 text-primary-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-2 block">{t('onboarding.dietLabel')}</label>
                    <div className="grid grid-cols-2 gap-2">
                      {diets.map(d => (
                        <button key={d.value} type="button"
                          onClick={() => toggleList('travelPreferences.diet', d.value)}
                          className={`px-3 py-2.5 rounded-xl text-sm border transition-all ${form.travelPreferences.diet.includes(d.value) ? 'border-accent-500 bg-accent-500/20 text-accent-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── STEP 2: Identity verification ── */}
              {step === 2 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-white mb-6">🪪 {t('onboarding.step3')}</h2>

                  <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-sm leading-relaxed">
                    ℹ️ La vérification d'identité est requise pour créer des propositions de voyage. 
                    Vos données sont chiffrées et ne sont pas partagées avec les autres utilisateurs.
                  </div>

                  <div className="border-2 border-dashed border-white/20 rounded-2xl p-8 text-center hover:border-primary-500/50 transition-colors cursor-pointer"
                    onClick={() => document.getElementById('id-upload').click()}
                  >
                    <input
                      id="id-upload"
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={e => setIdFile(e.target.files?.[0])}
                    />
                    {idFile ? (
                      <div>
                        <span className="text-3xl block mb-3">✅</span>
                        <p className="text-green-400 font-medium">{idFile.name}</p>
                        <p className="text-gray-500 text-xs mt-1">Cliquez pour changer</p>
                      </div>
                    ) : (
                      <div>
                        <span className="text-3xl block mb-3">📄</span>
                        <p className="text-gray-300 font-medium">Glissez ou cliquez pour ajouter</p>
                        <p className="text-gray-500 text-xs mt-2">Carte d'identité, passeport ou permis de conduire</p>
                        <p className="text-gray-600 text-xs mt-1">JPG, PNG ou PDF — max 10 MB</p>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-gray-500 text-center">
                    Vous pouvez sauter cette étape et la compléter plus tard depuis votre profil.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation buttons */}
          <div className="px-8 pb-8 flex gap-3">
            {step > 0 && (
              <button onClick={goPrev} className="btn-secondary flex-1">
                ← {t('common.previous')}
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button onClick={goNext} className="btn-primary flex-1">
                {t('onboarding.continueBtn')} →
              </button>
            ) : (
              <button onClick={handleFinish} disabled={loading} className="btn-primary flex-1">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Enregistrement...
                  </span>
                ) : '🚀 ' + t('onboarding.finishBtn')}
              </button>
            )}
          </div>
        </div>

        {/* Skip */}
        {step < STEPS.length - 1 && (
          <div className="text-center mt-4">
            <button onClick={() => navigate('/discover')} className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
              {t('onboarding.skipBtn')} →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
