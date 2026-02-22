import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const STEPS = ['Infos générales', 'Itinéraire', 'Groupe & Budget', 'Sécurité & Publication'];

const accommodationTypes = ['hotel', 'hostel', 'airbnb', 'guesthouse', 'camping', 'couchsurfing', 'other'];
const accommodationLabels = { hotel: '🏨 Hôtel', hostel: '🏚️ Auberge', airbnb: '🏠 Airbnb', guesthouse: '🏡 Guest house', camping: '⛺ Camping', couchsurfing: '🛋️ Couchsurfing', other: '🏢 Autre' };
const transportTypes = ['plane', 'train', 'bus', 'car', 'boat', 'taxi', 'rideshare', 'cycling', 'walking', 'other'];
const transportLabels = { plane: '✈️ Avion', train: '🚂 Train', bus: '🚌 Bus', car: '🚗 Voiture', boat: '⛵ Bateau', taxi: '🚕 Taxi', rideshare: '🚗 Covoiturage', cycling: '🚲 Vélo', walking: '🚶 Marche', other: '🚀 Autre' };
const activityTypes = ['sightseeing', 'adventure', 'culture', 'gastronomy', 'sport', 'nightlife', 'wellness', 'shopping', 'other'];
const activityLabels = { sightseeing: '🏛️ Visite', adventure: '🧗 Aventure', culture: '🎭 Culture', gastronomy: '🍽️ Gastro', sport: '⛷️ Sport', nightlife: '🎉 Soirée', wellness: '🧘 Bien-être', shopping: '🛍️ Shopping', other: '🎯 Autre' };
const dietOptions = ['omnivore', 'vegetarian', 'vegan', 'halal', 'kosher', 'gluten_free'];
const dietLabels = { omnivore: '🍖 Omnivore', vegetarian: '🥗 Végétarien', vegan: '🌱 Vegan', halal: '☪️ Halal', kosher: '✡️ Casher', gluten_free: '🌾 Sans gluten' };

const emptyStop = {
  order: 1, city: '', country: '', arrivalDate: '', departureDate: '', duration: '', description: '',
  accommodation: { type: '', name: '', address: '', stars: '', pricePerNight: '', includes: [], link: '', notes: '' },
  transport: { type: '', company: '', departurePoint: '', arrivalPoint: '', departureTime: '', arrivalTime: '', duration: '', estimatedCost: '', notes: '' },
  activities: [],
  foodNotes: '', images: [],
};

const emptyActivity = { name: '', description: '', type: '', estimatedCost: '', duration: '', link: '' };

export default function CreateProposal() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = !!id;

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    coverImages: [],
    category: [],
    startDate: '',
    endDate: '',
    departureCity: '',
    departureCountry: '',
    groupType: 'small_group',
    totalSpots: 8,
    minAge: '',
    maxAge: '',
    languagesSpoken: [],
    levelRequired: 'any',
    pricePerPerson: '',
    currency: 'EUR',
    priceIncludes: [],
    priceExcludes: [],
    dietOptions: [],
    healthRequirements: '',
    requiresIdVerification: true,
    cancellationPolicy: 'moderate',
    refundPolicy: '',
    insuranceRecommended: true,
    itinerary: [{ ...emptyStop }],
    registrationDeadline: '',
    tags: [],
  });

  useEffect(() => {
    if (isEdit) {
      api.get(`/proposals/${id}`).then(({ data }) => setForm({ ...data.proposal })).catch(() => toast.error('Proposition introuvable'));
    }
  }, [id, isEdit]);

  const updateField = (path, value) => {
    const parts = path.split('.');
    setForm(prev => {
      const copy = { ...prev };
      let cur = copy;
      for (let i = 0; i < parts.length - 1; i++) {
        cur[parts[i]] = { ...cur[parts[i]] };
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = value;
      return copy;
    });
  };

  const toggleArray = (field, value) => {
    setForm(prev => ({
      ...prev,
      [field]: prev[field].includes(value) ? prev[field].filter(v => v !== value) : [...prev[field], value],
    }));
  };

  // Itinerary helpers
  const addStop = () => setForm(p => ({ ...p, itinerary: [...p.itinerary, { ...emptyStop, order: p.itinerary.length + 1 }] }));
  const removeStop = (i) => setForm(p => ({ ...p, itinerary: p.itinerary.filter((_, idx) => idx !== i) }));

  const updateStop = (i, path, value) => {
    setForm(prev => {
      const stops = [...prev.itinerary];
      const stop = { ...stops[i] };
      const parts = path.split('.');
      let cur = stop;
      for (let j = 0; j < parts.length - 1; j++) {
        cur[parts[j]] = { ...cur[parts[j]] };
        cur = cur[parts[j]];
      }
      cur[parts[parts.length - 1]] = value;
      stops[i] = stop;
      return { ...prev, itinerary: stops };
    });
  };

  const addActivity = (stopIdx) => {
    setForm(prev => {
      const stops = [...prev.itinerary];
      stops[stopIdx] = { ...stops[stopIdx], activities: [...(stops[stopIdx].activities || []), { ...emptyActivity }] };
      return { ...prev, itinerary: stops };
    });
  };

  const updateActivity = (stopIdx, actIdx, field, value) => {
    setForm(prev => {
      const stops = [...prev.itinerary];
      const acts = [...(stops[stopIdx].activities || [])];
      acts[actIdx] = { ...acts[actIdx], [field]: value };
      stops[stopIdx] = { ...stops[stopIdx], activities: acts };
      return { ...prev, itinerary: stops };
    });
  };

  const removeActivity = (stopIdx, actIdx) => {
    setForm(prev => {
      const stops = [...prev.itinerary];
      stops[stopIdx] = { ...stops[stopIdx], activities: stops[stopIdx].activities.filter((_, i) => i !== actIdx) };
      return { ...prev, itinerary: stops };
    });
  };

  // Image upload
  const uploadCoverImages = async (files) => {
    setUploadingImages(true);
    try {
      const formData = new FormData();
      Array.from(files).forEach(f => formData.append('images', f));
      const { data } = await api.post('/upload/images', formData);
      setForm(p => ({ ...p, coverImages: [...p.coverImages, ...data.urls] }));
      toast.success(`${data.urls.length} image(s) uploadée(s)`);
    } catch {
      toast.error('Erreur lors de l\'upload');
    } finally {
      setUploadingImages(false);
    }
  };

  const saveDraft = async () => {
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/proposals/${id}`, form);
        toast.success('Brouillon mis à jour');
      } else {
        const { data } = await api.post('/proposals', form);
        toast.success('Brouillon enregistré');
        navigate(`/proposals/edit/${data.proposal._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  const publish = async () => {
    if (!form.title || !form.description || !form.startDate || !form.pricePerPerson) {
      return toast.error('Veuillez remplir tous les champs obligatoires');
    }
    if (form.coverImages.length === 0) return toast.error('Ajoutez au moins une photo de couverture');
    if (form.itinerary.length === 0 || !form.itinerary[0].city) return toast.error('Ajoutez au moins une étape');

    setLoading(true);
    try {
      let proposalId = id;
      if (!isEdit) {
        const { data } = await api.post('/proposals', form);
        proposalId = data.proposal._id;
      } else {
        await api.put(`/proposals/${id}`, form);
      }
      await api.post(`/proposals/${proposalId}/publish`);
      toast.success('🚀 Voyage publié ! La communauté est créée.');
      navigate(`/proposals/${proposalId}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur lors de la publication');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['adventure', 'cultural', 'relaxation', 'gastronomy', 'sport', 'eco', 'luxury', 'backpacking', 'family'];
  const catLabels = { adventure: '🧗 Aventure', cultural: '🎭 Culture', relaxation: '🏖️ Détente', gastronomy: '🍽️ Gastro', sport: '⛷️ Sport', eco: '🌿 Éco', luxury: '✨ Luxe', backpacking: '🎒 Backpacking', family: '👨‍👩‍👧 Famille' };
  const langs = ['Français', 'English', 'Español', 'Deutsch', 'Italiano', 'Português', '中文', '日本語', 'العربية'];

  return (
    <div className="min-h-screen bg-gray-950 pt-20 pb-12">
      <div className="max-w-3xl mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-white">
            {isEdit ? t('proposal.editTitle') : t('proposal.createTitle')}
          </h1>
          <p className="text-gray-400 mt-2">Décrivez votre voyage dans les moindres détails pour attirer les voyageurs idéaux.</p>
        </div>

        {/* Step tabs */}
        <div className="flex gap-1 bg-white/5 rounded-xl p-1 mb-8 overflow-x-auto scrollbar-hide">
          {STEPS.map((s, i) => (
            <button key={s} onClick={() => setStep(i)}
              className={`flex-1 min-w-max py-2 px-3 rounded-lg text-xs md:text-sm font-medium transition-all whitespace-nowrap ${step === i ? 'bg-primary-500 text-white' : 'text-gray-400 hover:text-white'}`}
            >
              <span className="mr-1 opacity-60">{i + 1}.</span>{s}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25 }}
          >
            {/* ── STEP 0: General info ── */}
            {step === 0 && (
              <div className="space-y-6">
                {/* Cover images */}
                <div className="glass-card p-6">
                  <h3 className="font-semibold text-white mb-4">📸 Photos de couverture</h3>
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    {form.coverImages.map((url, i) => (
                      <div key={url} className="relative aspect-video rounded-xl overflow-hidden">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                        <button onClick={() => setForm(p => ({ ...p, coverImages: p.coverImages.filter((_, idx) => idx !== i) }))}
                          className="absolute top-1 right-1 w-6 h-6 bg-black/60 rounded-full text-white text-xs flex items-center justify-center hover:bg-red-500"
                        >✕</button>
                      </div>
                    ))}
                    <label className={`aspect-video rounded-xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center cursor-pointer hover:border-primary-500/50 transition-colors ${uploadingImages ? 'opacity-50' : ''}`}>
                      <input type="file" multiple accept="image/*" className="hidden" onChange={e => uploadCoverImages(e.target.files)} disabled={uploadingImages} />
                      {uploadingImages ? <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /> : <><span className="text-2xl">+</span><span className="text-xs text-gray-400 mt-1">Ajouter</span></>}
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">Les photos sont le premier critère de décision pour les voyageurs. Ajoutez des photos attractives !</p>
                </div>

                {/* Basic info */}
                <div className="glass-card p-6 space-y-4">
                  <h3 className="font-semibold text-white mb-2">📋 Informations de base</h3>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Titre du voyage *</label>
                    <input value={form.title} onChange={e => updateField('title', e.target.value)} placeholder="ex: Road trip en Islande - 14 jours d'aventure" className="input-field" maxLength={120} />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Description *</label>
                    <textarea value={form.description} onChange={e => updateField('description', e.target.value)} placeholder="Décrivez votre voyage : l'ambiance, ce que les participants vivront, ce qui rend ce voyage unique..." rows={5} className="input-field resize-none" maxLength={2000} />
                    <p className="text-xs text-gray-500 mt-1 text-right">{form.description.length}/2000</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Ville de départ *</label>
                      <input value={form.departureCity} onChange={e => updateField('departureCity', e.target.value)} placeholder="Paris" className="input-field" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Pays de départ</label>
                      <input value={form.departureCountry} onChange={e => updateField('departureCountry', e.target.value)} placeholder="France" className="input-field" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Date de départ *</label>
                      <input type="date" value={form.startDate} onChange={e => updateField('startDate', e.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Date de retour *</label>
                      <input type="date" value={form.endDate} onChange={e => updateField('endDate', e.target.value)} className="input-field" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Catégories</label>
                    <div className="flex flex-wrap gap-2">
                      {categories.map(cat => (
                        <button key={cat} type="button" onClick={() => toggleArray('category', cat)}
                          className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${form.category.includes(cat) ? 'border-primary-500 bg-primary-500/20 text-primary-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >{catLabels[cat]}</button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 1: Itinerary ── */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-white">Étapes du voyage</h3>
                  <button onClick={addStop} className="btn-secondary !py-2 !px-4 text-sm">+ Ajouter une étape</button>
                </div>

                {form.itinerary.map((stop, i) => (
                  <div key={i} className="glass-card overflow-hidden">
                    <div className="bg-white/5 px-5 py-3 flex items-center justify-between">
                      <span className="font-medium text-white flex items-center gap-2">
                        <span className="w-6 h-6 bg-primary-500 rounded-full text-xs flex items-center justify-center font-bold">{i + 1}</span>
                        {stop.city || `Étape ${i + 1}`}
                        {stop.country && <span className="text-gray-400">· {stop.country}</span>}
                      </span>
                      {form.itinerary.length > 1 && (
                        <button onClick={() => removeStop(i)} className="text-red-400 hover:text-red-300 text-sm transition-colors">Supprimer</button>
                      )}
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-400 mb-1.5 block">Ville *</label>
                          <input value={stop.city} onChange={e => updateStop(i, 'city', e.target.value)} placeholder="Reykjavik" className="input-field" />
                        </div>
                        <div>
                          <label className="text-xs text-gray-400 mb-1.5 block">Pays *</label>
                          <input value={stop.country} onChange={e => updateStop(i, 'country', e.target.value)} placeholder="Islande" className="input-field" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-400 mb-1.5 block">Arrivée</label>
                          <input type="date" value={stop.arrivalDate} onChange={e => updateStop(i, 'arrivalDate', e.target.value)} className="input-field" />
                        </div>
                        <div>
                          <label className="text-xs text-gray-400 mb-1.5 block">Départ</label>
                          <input type="date" value={stop.departureDate} onChange={e => updateStop(i, 'departureDate', e.target.value)} className="input-field" />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs text-gray-400 mb-1.5 block">Description de l'étape</label>
                        <textarea value={stop.description} onChange={e => updateStop(i, 'description', e.target.value)} placeholder="Que va-t-on faire à cette étape ? Quelle est l'ambiance ?" rows={2} className="input-field resize-none" />
                      </div>

                      {/* Transport */}
                      <div className="bg-white/5 rounded-xl p-4">
                        <h4 className="text-sm font-medium text-gray-300 mb-3">🚀 Transport vers cette étape</h4>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {transportTypes.map(type => (
                            <button key={type} type="button" onClick={() => updateStop(i, 'transport.type', stop.transport?.type === type ? '' : type)}
                              className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${stop.transport?.type === type ? 'border-primary-500 bg-primary-500/20 text-primary-300' : 'border-white/10 bg-transparent text-gray-400 hover:bg-white/10'}`}
                            >{transportLabels[type]}</button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Compagnie</label>
                            <input value={stop.transport?.company || ''} onChange={e => updateStop(i, 'transport.company', e.target.value)} placeholder="ex: Air France" className="input-field !py-2 text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Coût estimé (€)</label>
                            <input type="number" value={stop.transport?.estimatedCost || ''} onChange={e => updateStop(i, 'transport.estimatedCost', e.target.value)} placeholder="150" className="input-field !py-2 text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Point de départ</label>
                            <input value={stop.transport?.departurePoint || ''} onChange={e => updateStop(i, 'transport.departurePoint', e.target.value)} placeholder="CDG Terminal 2E" className="input-field !py-2 text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Point d'arrivée</label>
                            <input value={stop.transport?.arrivalPoint || ''} onChange={e => updateStop(i, 'transport.arrivalPoint', e.target.value)} placeholder="KEF Keflavik" className="input-field !py-2 text-sm" />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs text-gray-400 mb-1 block mt-3">Notes transport</label>
                          <input value={stop.transport?.notes || ''} onChange={e => updateStop(i, 'transport.notes', e.target.value)} placeholder="Bagages inclus, réservation groupée..." className="input-field !py-2 text-sm" />
                        </div>
                      </div>

                      {/* Accommodation */}
                      <div className="bg-white/5 rounded-xl p-4">
                        <h4 className="text-sm font-medium text-gray-300 mb-3">🏨 Hébergement</h4>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {accommodationTypes.map(type => (
                            <button key={type} type="button" onClick={() => updateStop(i, 'accommodation.type', stop.accommodation?.type === type ? '' : type)}
                              className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${stop.accommodation?.type === type ? 'border-accent-500 bg-accent-500/20 text-accent-300' : 'border-white/10 bg-transparent text-gray-400 hover:bg-white/10'}`}
                            >{accommodationLabels[type]}</button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Nom</label>
                            <input value={stop.accommodation?.name || ''} onChange={e => updateStop(i, 'accommodation.name', e.target.value)} placeholder="Hotel Aurora" className="input-field !py-2 text-sm" />
                          </div>
                          <div>
                            <label className="text-xs text-gray-400 mb-1 block">Prix/nuit (€)</label>
                            <input type="number" value={stop.accommodation?.pricePerNight || ''} onChange={e => updateStop(i, 'accommodation.pricePerNight', e.target.value)} placeholder="80" className="input-field !py-2 text-sm" />
                          </div>
                          <div className="col-span-2">
                            <label className="text-xs text-gray-400 mb-1 block">Adresse</label>
                            <input value={stop.accommodation?.address || ''} onChange={e => updateStop(i, 'accommodation.address', e.target.value)} placeholder="123 Rue de la Lune, Reykjavik" className="input-field !py-2 text-sm" />
                          </div>
                          <div className="col-span-2">
                            <label className="text-xs text-gray-400 mb-1 block">Lien de réservation</label>
                            <input type="url" value={stop.accommodation?.link || ''} onChange={e => updateStop(i, 'accommodation.link', e.target.value)} placeholder="https://booking.com/..." className="input-field !py-2 text-sm" />
                          </div>
                          <div className="col-span-2">
                            <label className="text-xs text-gray-400 mb-1 block">Notes</label>
                            <input value={stop.accommodation?.notes || ''} onChange={e => updateStop(i, 'accommodation.notes', e.target.value)} placeholder="Petit déjeuner inclus, 2 personnes par chambre..." className="input-field !py-2 text-sm" />
                          </div>
                        </div>
                      </div>

                      {/* Activities */}
                      <div className="bg-white/5 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-medium text-gray-300">🎯 Activités</h4>
                          <button type="button" onClick={() => addActivity(i)} className="text-xs text-primary-400 hover:text-primary-300 transition-colors">+ Ajouter</button>
                        </div>
                        {(stop.activities || []).map((act, ai) => (
                          <div key={ai} className="bg-white/5 rounded-xl p-3 mb-3 space-y-2">
                            <div className="flex items-start justify-between">
                              <input value={act.name} onChange={e => updateActivity(i, ai, 'name', e.target.value)} placeholder="Nom de l'activité" className="input-field !py-2 text-sm flex-1 mr-2" />
                              <button type="button" onClick={() => removeActivity(i, ai)} className="text-red-400 hover:text-red-300 mt-2 text-xs">✕</button>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {activityTypes.map(type => (
                                <button key={type} type="button" onClick={() => updateActivity(i, ai, 'type', type)}
                                  className={`px-2 py-1 rounded text-xs border transition-all ${act.type === type ? 'border-green-500 bg-green-500/20 text-green-300' : 'border-white/10 text-gray-400 hover:bg-white/10'}`}
                                >{activityLabels[type]}</button>
                              ))}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input type="number" value={act.estimatedCost || ''} onChange={e => updateActivity(i, ai, 'estimatedCost', e.target.value)} placeholder="Coût (€)" className="input-field !py-1.5 text-xs" />
                              <input value={act.duration || ''} onChange={e => updateActivity(i, ai, 'duration', e.target.value)} placeholder="Durée ex: 3h" className="input-field !py-1.5 text-xs" />
                            </div>
                            <textarea value={act.description || ''} onChange={e => updateActivity(i, ai, 'description', e.target.value)} placeholder="Description, conseils, lien de réservation..." rows={2} className="input-field !py-1.5 text-xs resize-none w-full" />
                          </div>
                        ))}
                        {(!stop.activities || stop.activities.length === 0) && (
                          <p className="text-xs text-gray-500 text-center py-3">Aucune activité ajoutée. Cliquez sur + Ajouter.</p>
                        )}
                      </div>

                      {/* Food notes */}
                      <div>
                        <label className="text-xs text-gray-400 mb-1.5 block">🍽️ Notes gastronomiques & restaurants recommandés</label>
                        <textarea value={stop.foodNotes || ''} onChange={e => updateStop(i, 'foodNotes', e.target.value)} placeholder="Restaurants incontournables, spécialités locales, marchés..." rows={2} className="input-field resize-none" />
                      </div>
                    </div>
                  </div>
                ))}

                <button onClick={addStop} className="w-full py-4 rounded-2xl border-2 border-dashed border-white/20 text-gray-400 hover:border-primary-500/50 hover:text-primary-400 transition-all flex items-center justify-center gap-2">
                  + Ajouter une étape
                </button>
              </div>
            )}

            {/* ── STEP 2: Group & Budget ── */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="glass-card p-6 space-y-5">
                  <h3 className="font-semibold text-white">👥 Groupe</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Nombre de places *</label>
                      <input type="number" min={1} max={100} value={form.totalSpots} onChange={e => updateField('totalSpots', +e.target.value)} className="input-field" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Type de groupe</label>
                      <select value={form.groupType} onChange={e => updateField('groupType', e.target.value)} className="select-field">
                        <option value="solo">Solo</option>
                        <option value="duo">Duo</option>
                        <option value="small_group">Petit groupe (3-10)</option>
                        <option value="large_group">Grand groupe (10+)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Âge minimum</label>
                      <input type="number" min={18} max={99} value={form.minAge} onChange={e => updateField('minAge', e.target.value)} placeholder="ex: 18" className="input-field" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Âge maximum</label>
                      <input type="number" min={18} max={99} value={form.maxAge} onChange={e => updateField('maxAge', e.target.value)} placeholder="ex: 45" className="input-field" />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">🌍 Langues parlées dans le groupe</label>
                    <div className="flex flex-wrap gap-2">
                      {langs.map(l => (
                        <button key={l} type="button" onClick={() => toggleArray('languagesSpoken', l)}
                          className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${form.languagesSpoken.includes(l) ? 'border-primary-500 bg-primary-500/20 text-primary-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >{l}</button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">🍽️ Régimes alimentaires pris en charge</label>
                    <div className="flex flex-wrap gap-2">
                      {dietOptions.map(d => (
                        <button key={d} type="button" onClick={() => toggleArray('dietOptions', d)}
                          className={`px-3 py-1.5 rounded-xl text-xs border transition-all ${form.dietOptions.includes(d) ? 'border-accent-500 bg-accent-500/20 text-accent-300' : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >{dietLabels[d]}</button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Conditions de santé / prérequis</label>
                    <textarea value={form.healthRequirements} onChange={e => updateField('healthRequirements', e.target.value)} placeholder="Bonne condition physique requise, pas de restrictions particulières..." rows={2} className="input-field resize-none" />
                  </div>
                </div>

                <div className="glass-card p-6 space-y-5">
                  <h3 className="font-semibold text-white">💶 Tarifs</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Prix par personne * (€)</label>
                      <input type="number" min={0} value={form.pricePerPerson} onChange={e => updateField('pricePerPerson', e.target.value)} placeholder="1200" className="input-field" />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1.5 block">Devise</label>
                      <select value={form.currency} onChange={e => updateField('currency', e.target.value)} className="select-field">
                        <option value="EUR">EUR €</option>
                        <option value="USD">USD $</option>
                        <option value="GBP">GBP £</option>
                        <option value="CHF">CHF</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Ce qui est inclus dans le prix</label>
                    <textarea
                      value={form.priceIncludes.join('\n')}
                      onChange={e => updateField('priceIncludes', e.target.value.split('\n').filter(Boolean))}
                      placeholder={"Vols\nHébergement\nTransports locaux\nActivités listées\n..."}
                      rows={4}
                      className="input-field resize-none text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">Un élément par ligne</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Ce qui n'est pas inclus</label>
                    <textarea
                      value={form.priceExcludes.join('\n')}
                      onChange={e => updateField('priceExcludes', e.target.value.split('\n').filter(Boolean))}
                      placeholder={"Repas non mentionnés\nDépenses personnelles\nAssurance voyage\n..."}
                      rows={4}
                      className="input-field resize-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Date limite d'inscription</label>
                    <input type="date" value={form.registrationDeadline} onChange={e => updateField('registrationDeadline', e.target.value)} className="input-field" />
                  </div>
                </div>
              </div>
            )}

            {/* ── STEP 3: Security & Publish ── */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="glass-card p-6 space-y-5">
                  <h3 className="font-semibold text-white">🛡️ Sécurité</h3>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <p className="text-sm font-medium text-white">Vérification d'identité requise</p>
                      <p className="text-xs text-gray-400 mt-0.5">Les participants devront soumettre une pièce d'identité</p>
                    </div>
                    <button type="button" onClick={() => updateField('requiresIdVerification', !form.requiresIdVerification)}
                      className={`w-12 h-6 rounded-full transition-all relative ${form.requiresIdVerification ? 'bg-primary-500' : 'bg-white/20'}`}
                    >
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${form.requiresIdVerification ? 'left-6' : 'left-0.5'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl">
                    <div>
                      <p className="text-sm font-medium text-white">Assurance voyage recommandée</p>
                      <p className="text-xs text-gray-400 mt-0.5">Recommander aux participants de prendre une assurance</p>
                    </div>
                    <button type="button" onClick={() => updateField('insuranceRecommended', !form.insuranceRecommended)}
                      className={`w-12 h-6 rounded-full transition-all relative ${form.insuranceRecommended ? 'bg-primary-500' : 'bg-white/20'}`}
                    >
                      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all ${form.insuranceRecommended ? 'left-6' : 'left-0.5'}`} />
                    </button>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Politique d'annulation</label>
                    <div className="space-y-2">
                      {[
                        { value: 'flexible', label: '🟢 Flexible', desc: '100% remboursé jusqu\'à 7j avant, 50% jusqu\'à 24h' },
                        { value: 'moderate', label: '🟡 Modéré', desc: '100% remboursé jusqu\'à 14j avant, 50% jusqu\'à 7j' },
                        { value: 'strict', label: '🔴 Strict', desc: '50% remboursé jusqu\'à 30j avant, 0% après' },
                      ].map(policy => (
                        <button key={policy.value} type="button" onClick={() => updateField('cancellationPolicy', policy.value)}
                          className={`w-full px-4 py-3 rounded-xl text-left border transition-all ${form.cancellationPolicy === policy.value ? 'border-primary-500 bg-primary-500/20' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                        >
                          <p className="text-sm font-medium text-white">{policy.label}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{policy.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1.5 block">Note sur les remboursements (optionnel)</label>
                    <textarea value={form.refundPolicy} onChange={e => updateField('refundPolicy', e.target.value)} placeholder="Précisions sur votre politique de remboursement..." rows={3} className="input-field resize-none" />
                  </div>
                </div>

                {/* Summary */}
                <div className="glass-card p-6">
                  <h3 className="font-semibold text-white mb-4">📋 Récapitulatif</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span className="text-gray-400">Titre</span><span className="text-white font-medium truncate ml-4">{form.title || '—'}</span></div>
                    <div className="flex justify-between"><span className="text-gray-400">Dates</span><span className="text-white">{form.startDate && form.endDate ? `${new Date(form.startDate).toLocaleDateString('fr-FR')} → ${new Date(form.endDate).toLocaleDateString('fr-FR')}` : '—'}</span></div>
                    <div className="flex justify-between"><span className="text-gray-400">Places</span><span className="text-white">{form.totalSpots}</span></div>
                    <div className="flex justify-between"><span className="text-gray-400">Prix / personne</span><span className="text-white font-bold">{form.pricePerPerson ? `${form.pricePerPerson} ${form.currency}` : '—'}</span></div>
                    <div className="flex justify-between"><span className="text-gray-400">Étapes</span><span className="text-white">{form.itinerary.filter(s => s.city).length} villes</span></div>
                    <div className="flex justify-between"><span className="text-gray-400">Photos</span><span className={form.coverImages.length > 0 ? 'text-green-400' : 'text-red-400'}>{form.coverImages.length} photo(s)</span></div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3">
                  <button onClick={saveDraft} disabled={loading} className="btn-secondary flex-1">
                    💾 Enregistrer brouillon
                  </button>
                  <button onClick={publish} disabled={loading} className="btn-primary flex-1">
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Publication...
                      </span>
                    ) : '🚀 Publier le voyage'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Step navigation */}
        {step < 3 && (
          <div className="flex gap-3 mt-8">
            {step > 0 && (
              <button onClick={() => setStep(p => p - 1)} className="btn-secondary">← Retour</button>
            )}
            <button onClick={() => setStep(p => p + 1)} className="btn-primary flex-1">
              Suivant →
            </button>
            <button onClick={saveDraft} disabled={loading} className="btn-secondary !py-2 !px-4 text-sm">
              💾 Enregistrer
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
