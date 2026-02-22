import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../services/api';

const TRAVEL_STYLES = ['Aventure', 'Culture', 'Gastronomie', 'Nature', 'Plage', 'Bien-être', 'Urbain', 'Road trip', 'Nomade digital', 'Luxe'];
const TRANSPORT_TYPES = ['plane', 'train', 'car', 'bus', 'bike', 'boat', 'walking'];
const TRANSPORT_LABELS = { plane: '✈️ Avion', train: '🚂 Train', car: '🚗 Voiture', bus: '🚌 Bus', bike: '🚲 Vélo', boat: '⛵ Bateau', walking: '🚶 À pied' };
const ACCOMMODATION_TYPES = ['hotel', 'hostel', 'airbnb', 'tent', 'guesthouse', 'other'];
const ACCOMMODATION_LABELS = { hotel: '🏨 Hôtel', hostel: '🛏️ Auberge', airbnb: '🏠 Airbnb', tent: '⛺ Camping', guesthouse: '🏡 Gîte', other: 'Autre' };

const StarRating = ({ value, onChange, label }) => (
  <div className="flex items-center gap-3">
    <span className="text-sm text-gray-400 w-24">{label}</span>
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(star => (
        <button key={star} type="button" onClick={() => onChange(star)}
          className={`w-6 h-6 text-lg transition-transform hover:scale-110 ${star <= value ? 'text-accent-400' : 'text-gray-600'}`}>
          ★
        </button>
      ))}
    </div>
    <span className="text-sm text-white">{value > 0 ? `${value}/5` : '–'}</span>
  </div>
);

const emptyStop = () => ({
  city: '', country: '', duration: 1,
  transport: { type: 'plane', details: '', rating: 0 },
  accommodation: { type: 'hotel', name: '', rating: 0, review: '' },
  highlights: [''], mustEat: [''],
  activities: [{ name: '', rating: 0, tip: '' }],
  images: [],
});

export default function CreateReview() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    title: '', description: '',
    startDate: '', endDate: '',
    categories: [],
    coverImages: [],
    stops: [emptyStop()],
    overallRating: 0,
    safetyRating: 0,
    valueRating: 0,
    conclusion: '',
    travelTips: '',
  });

  const setField = (path, value) =>
    setForm(prev => {
      const copy = structuredClone(prev);
      const parts = path.split('.');
      let obj = copy;
      for (let i = 0; i < parts.length - 1; i++) {
        obj = obj[parts[i]];
      }
      obj[parts[parts.length - 1]] = value;
      return copy;
    });

  const setStopField = (si, path, value) =>
    setForm(prev => {
      const copy = structuredClone(prev);
      const parts = path.split('.');
      let obj = copy.stops[si];
      for (let i = 0; i < parts.length - 1; i++) {
        obj = obj[parts[i]];
      }
      obj[parts[parts.length - 1]] = value;
      return copy;
    });

  const addStop = () => setForm(prev => ({ ...prev, stops: [...prev.stops, emptyStop()] }));
  const removeStop = i => setForm(prev => ({ ...prev, stops: prev.stops.filter((_, idx) => idx !== i) }));

  const toggleCategory = cat =>
    setForm(prev => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter(c => c !== cat)
        : [...prev.categories, cat],
    }));

  const uploadCover = async (file) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/upload/image', fd);
      setForm(prev => ({ ...prev, coverImages: [...prev.coverImages, res.data.url] }));
    } catch {
      toast.error('Erreur upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title || !form.description) return toast.error('Titre et description requis');
    if (form.overallRating === 0) return toast.error('Note globale requise');
    setIsSubmitting(true);
    try {
      const res = await api.post('/reviews', form);
      toast.success('Avis publié avec succès !');
      navigate(`/reviews/${res.data.review._id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur lors de la publication');
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = ['Infos de base', 'Étapes du voyage', 'Bilan & notes'];
  const canNext0 = form.title && form.description && form.startDate && form.endDate;

  return (
    <div className="min-h-screen bg-gray-950 pt-20 pb-16">
      <div className="max-w-3xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="font-display text-4xl font-bold text-white mb-2">✍️ Partager mon expérience</h1>
          <p className="text-gray-400">Raconte ton voyage pour inspirer les autres voyageurs</p>
        </div>

        {/* Progress bar */}
        <div className="flex gap-2 mb-10">
          {steps.map((s, i) => (
            <div key={i} className="flex-1">
              <div className={`h-1.5 rounded-full transition-all ${i <= step ? 'bg-primary-500' : 'bg-white/10'}`} />
              <p className={`text-xs mt-1.5 text-center ${i <= step ? 'text-primary-400' : 'text-gray-600'}`}>{s}</p>
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 0 — Basic info */}
          {step === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
              className="space-y-6">
              {/* Cover image */}
              <div className="glass-card p-6">
                <label className="block text-sm font-medium text-white mb-3">📸 Photo de couverture</label>
                {form.coverImages.length > 0 ? (
                  <div className="relative aspect-video rounded-xl overflow-hidden">
                    <img src={form.coverImages[0]} alt="" className="w-full h-full object-cover" />
                    <button onClick={() => setForm(p => ({...p, coverImages: p.coverImages.slice(1)}))}
                      className="absolute top-2 right-2 w-7 h-7 bg-red-500 rounded-full text-white text-xs hover:bg-red-600">✕</button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center aspect-video border-2 border-dashed border-white/20 rounded-xl cursor-pointer hover:border-primary-500/50 transition-colors">
                    <span className="text-3xl mb-2">🌄</span>
                    <span className="text-sm text-gray-400">{uploading ? 'Envoi…' : 'Choisir une photo'}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => e.target.files[0] && uploadCover(e.target.files[0])} />
                  </label>
                )}
              </div>

              <div className="glass-card p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-1.5">Titre de l'expérience *</label>
                  <input value={form.title} onChange={e => setField('title', e.target.value)}
                    className="input-field w-full" placeholder="Ex : 3 semaines au Japon, une aventure inoubliable !" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white mb-1.5">Introduction *</label>
                  <textarea value={form.description} onChange={e => setField('description', e.target.value)}
                    rows={4} className="input-field w-full resize-none"
                    placeholder="Résumé de ton voyage, tes impressions générales…" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-white mb-1.5">Date de départ *</label>
                    <input type="date" value={form.startDate} onChange={e => setField('startDate', e.target.value)} className="input-field w-full" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-white mb-1.5">Date de retour *</label>
                    <input type="date" value={form.endDate} onChange={e => setField('endDate', e.target.value)} className="input-field w-full" />
                  </div>
                </div>
              </div>

              <div className="glass-card p-6">
                <label className="block text-sm font-medium text-white mb-3">Style de voyage</label>
                <div className="flex flex-wrap gap-2">
                  {TRAVEL_STYLES.map(s => (
                    <button key={s} type="button" onClick={() => toggleCategory(s)}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-all ${form.categories.includes(s) ? 'bg-primary-500/20 text-primary-300 border-primary-500/50' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 1 — Stops */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
              className="space-y-6">
              {form.stops.map((stop, si) => (
                <div key={si} className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-white">Étape {si + 1}</h3>
                    {form.stops.length > 1 && (
                      <button onClick={() => removeStop(si)} className="text-red-400 hover:text-red-300 text-sm">Supprimer</button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-400 mb-1">Ville</label>
                      <input value={stop.city} onChange={e => setStopField(si, 'city', e.target.value)} className="input-field w-full" placeholder="Paris" />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Pays</label>
                      <input value={stop.country} onChange={e => setStopField(si, 'country', e.target.value)} className="input-field w-full" placeholder="France" />
                    </div>
                  </div>

                  {/* Transport */}
                  <div className="mb-4">
                    <p className="text-xs text-gray-400 mb-2">Transport utilisé</p>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {TRANSPORT_TYPES.map(t => (
                        <button key={t} type="button" onClick={() => setStopField(si, 'transport.type', t)}
                          className={`px-2.5 py-1 rounded-lg text-xs transition-all ${stop.transport.type === t ? 'bg-primary-500/20 text-primary-300 border border-primary-500/50' : 'border border-white/15 text-gray-400 hover:border-white/30'}`}>
                          {TRANSPORT_LABELS[t]}
                        </button>
                      ))}
                    </div>
                    <StarRating value={stop.transport.rating} onChange={v => setStopField(si, 'transport.rating', v)} label="Note" />
                  </div>

                  {/* Accommodation */}
                  <div className="mb-4">
                    <p className="text-xs text-gray-400 mb-2">Hébergement</p>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {ACCOMMODATION_TYPES.map(a => (
                        <button key={a} type="button" onClick={() => setStopField(si, 'accommodation.type', a)}
                          className={`px-2.5 py-1 rounded-lg text-xs transition-all ${stop.accommodation.type === a ? 'bg-purple-500/20 text-purple-300 border border-purple-500/50' : 'border border-white/15 text-gray-400 hover:border-white/30'}`}>
                          {ACCOMMODATION_LABELS[a]}
                        </button>
                      ))}
                    </div>
                    <input value={stop.accommodation.name} onChange={e => setStopField(si, 'accommodation.name', e.target.value)}
                      className="input-field w-full mb-2" placeholder="Nom de l'hôtel / Airbnb…" />
                    <StarRating value={stop.accommodation.rating} onChange={v => setStopField(si, 'accommodation.rating', v)} label="Note" />
                    <textarea value={stop.accommodation.review} onChange={e => setStopField(si, 'accommodation.review', e.target.value)}
                      rows={2} className="input-field w-full mt-2 resize-none text-sm" placeholder="Avis sur l'hébergement…" />
                  </div>

                  {/* Activities */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-gray-400">Activités</p>
                      <button type="button" onClick={() => setForm(prev => {
                        const c = structuredClone(prev);
                        c.stops[si].activities.push({ name: '', rating: 0, tip: '' });
                        return c;
                      })} className="text-xs text-primary-400 hover:text-primary-300">+ Ajouter</button>
                    </div>
                    {stop.activities.map((act, ai) => (
                      <div key={ai} className="flex gap-2 mb-2 items-start">
                        <input value={act.name} onChange={e => {
                          const c = structuredClone(form);
                          c.stops[si].activities[ai].name = e.target.value;
                          setForm(c);
                        }} className="input-field flex-1 text-sm" placeholder="Nom de l'activité" />
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(s => (
                            <button key={s} type="button" onClick={() => {
                              const c = structuredClone(form);
                              c.stops[si].activities[ai].rating = s;
                              setForm(c);
                            }} className={`text-base ${s <= act.rating ? 'text-accent-400' : 'text-gray-600'}`}>★</button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Must eat */}
                  <div>
                    <p className="text-xs text-gray-400 mb-2">🍽️ À goûter absolument</p>
                    {stop.mustEat.map((m, mi) => (
                      <div key={mi} className="flex gap-2 mb-2">
                        <input value={m} onChange={e => {
                          const c = structuredClone(form);
                          c.stops[si].mustEat[mi] = e.target.value;
                          setForm(c);
                        }} className="input-field flex-1 text-sm" placeholder="Ex : Ramen de chez Ichiran" />
                      </div>
                    ))}
                    <button type="button" onClick={() => {
                      const c = structuredClone(form);
                      c.stops[si].mustEat.push('');
                      setForm(c);
                    }} className="text-xs text-accent-400 hover:text-accent-300">+ Ajouter</button>
                  </div>
                </div>
              ))}

              <button type="button" onClick={addStop}
                className="w-full py-4 border-2 border-dashed border-white/20 rounded-2xl text-gray-400 hover:border-primary-500/40 hover:text-primary-400 transition-all">
                + Ajouter une étape
              </button>
            </motion.div>
          )}

          {/* STEP 2 — Ratings & conclusion */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
              className="space-y-6">
              <div className="glass-card p-6">
                <h3 className="font-semibold text-white mb-4">⭐ Notes globales</h3>
                <div className="space-y-4">
                  <StarRating value={form.overallRating} onChange={v => setField('overallRating', v)} label="Global" />
                  <StarRating value={form.safetyRating} onChange={v => setField('safetyRating', v)} label="Sécurité" />
                  <StarRating value={form.valueRating} onChange={v => setField('valueRating', v)} label="Rapport Q/P" />
                </div>
              </div>

              <div className="glass-card p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-2">Conclusion *</label>
                  <textarea value={form.conclusion} onChange={e => setField('conclusion', e.target.value)}
                    rows={5} className="input-field w-full resize-none"
                    placeholder="Tes impressions finales, ce que tu retiens, conseils aux futurs voyageurs…" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white mb-2">💡 Conseils pratiques</label>
                  <textarea value={form.travelTips} onChange={e => setField('travelTips', e.target.value)}
                    rows={3} className="input-field w-full resize-none"
                    placeholder="Budget, meilleure période, erreurs à éviter, astuces locales…" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between mt-8">
          {step > 0 ? (
            <button onClick={() => setStep(s => s - 1)} className="btn-secondary">← Précédent</button>
          ) : <div />}

          {step < 2 ? (
            <button onClick={() => setStep(s => s + 1)} disabled={step === 0 && !canNext0}
              className="btn-primary disabled:opacity-50">
              Suivant →
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={isSubmitting || form.overallRating === 0} className="btn-primary disabled:opacity-50">
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Publication…
                </span>
              ) : '🌟 Publier mon avis'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
