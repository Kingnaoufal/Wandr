import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const TRAVEL_STYLES = ['Aventure', 'Culture', 'Gastronomie', 'Nature', 'Plage', 'Bien-être', 'Urbain', 'Road trip', 'Nomade digital', 'Luxe'];
const BUDGET_OPTIONS = ['low', 'medium', 'high', 'luxury'];
const BUDGET_LABELS = { low: '💰 Petit budget', medium: '💰💰 Moyen', high: '💰💰💰 Confort', luxury: '💎 Luxe' };
const DIET_OPTIONS = ['vegetarian', 'vegan', 'halal', 'kosher', 'glutenFree', 'none'];
const DIET_LABELS = { vegetarian: '🥦 Végétarien', vegan: '🌱 Vegan', halal: '☪️ Halal', kosher: '✡️ Casher', glutenFree: '🌾 Sans gluten', none: 'Aucun' };
const ID_TYPES = ['passport', 'national_id', 'driver_license'];
const ID_LABELS = { passport: '🛂 Passeport', national_id: '🪪 CNI', driver_license: "🚗 Permis de conduire" };

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { t } = useTranslation();
  const [tab, setTab] = useState('personal');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingId, setUploadingId] = useState(false);
  const avatarRef = useRef();
  const idRef = useRef();

  const [personal, setPersonal] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    bio: user?.bio || '',
    nationality: user?.nationality || '',
    languages: (user?.languages || []).join(', '),
  });

  const [prefs, setPrefs] = useState({
    travelStyles: user?.travelPreferences?.styles || [],
    budget: user?.travelPreferences?.budget || 'medium',
    diet: user?.travelPreferences?.diet || [],
  });

  const [idForm, setIdForm] = useState({
    docType: user?.verification?.idDocumentType || 'passport',
    docUrl: user?.verification?.idDocumentUrl || '',
  });

  const toggleStyle = s => setPrefs(p => ({
    ...p,
    travelStyles: p.travelStyles.includes(s) ? p.travelStyles.filter(x => x !== s) : [...p.travelStyles, s],
  }));
  const toggleDiet = d => setPrefs(p => ({
    ...p,
    diet: p.diet.includes(d) ? p.diet.filter(x => x !== d) : [...p.diet, d],
  }));

  const handleAvatarUpload = async (file) => {
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/upload/image', fd);
      await api.post('/users/me/avatar', { avatarUrl: res.data.url });
      updateUser({ avatar: res.data.url });
      toast.success('Avatar mis à jour !');
    } catch {
      toast.error('Erreur upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleIdUpload = async (file) => {
    setUploadingId(true);
    try {
      const fd = new FormData();
      fd.append('document', file);
      const res = await api.post('/upload/document', fd);
      setIdForm(f => ({ ...f, docUrl: res.data.url }));
      toast.success('Document téléchargé !');
    } catch {
      toast.error('Erreur upload document');
    } finally {
      setUploadingId(false);
    }
  };

  const savePersonal = async () => {
    setSaving(true);
    try {
      const res = await api.put('/users/me', {
        ...personal,
        languages: personal.languages.split(',').map(l => l.trim()).filter(Boolean),
      });
      updateUser(res.data.user);
      toast.success('Profil mis à jour !');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const savePrefs = async () => {
    setSaving(true);
    try {
      const res = await api.put('/users/me', {
        travelPreferences: {
          styles: prefs.travelStyles,
          budget: prefs.budget,
          diet: prefs.diet,
        },
      });
      updateUser(res.data.user);
      toast.success('Préférences mises à jour !');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const submitVerification = async () => {
    if (!idForm.docUrl) return toast.error('Uploadez votre document d\'abord');
    setSaving(true);
    try {
      await api.post('/users/me/verify-id', {
        idDocumentType: idForm.docType,
        idDocumentUrl: idForm.docUrl,
      });
      toast.success('Document soumis pour vérification !');
      updateUser({ verification: { idStatus: 'pending', idDocumentType: idForm.docType } });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'personal', label: '👤 Profil' },
    { id: 'prefs', label: '✈️ Préférences' },
    { id: 'security', label: '🔒 Vérification' },
  ];

  return (
    <div className="min-h-screen bg-gray-950 pt-20 pb-16">
      <div className="max-w-2xl mx-auto px-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white mb-1">Mon profil</h1>
          <p className="text-gray-400">Gère tes informations et préférences de voyage</p>
        </motion.div>

        {/* Avatar */}
        <div className="glass-card p-6 mb-6 flex items-center gap-5">
          <div className="relative flex-shrink-0">
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-20 h-20 rounded-full object-cover" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-2xl font-bold text-white">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </div>
            )}
            <button onClick={() => avatarRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary-600 hover:bg-primary-500 rounded-full flex items-center justify-center transition-colors">
              {uploadingAvatar ? (
                <span className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />
              ) : <span className="text-xs">📷</span>}
            </button>
            <input ref={avatarRef} type="file" accept="image/*" className="hidden"
              onChange={e => e.target.files[0] && handleAvatarUpload(e.target.files[0])} />
          </div>
          <div>
            <p className="font-semibold text-white">{user?.firstName} {user?.lastName}</p>
            <p className="text-sm text-gray-400">{user?.email}</p>
            <div className="flex items-center gap-2 mt-1.5">
              {user?.verification?.idStatus === 'verified' ? (
                <span className="badge text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">✓ Identité vérifiée</span>
              ) : user?.verification?.idStatus === 'pending' ? (
                <span className="badge text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">⏳ Vérification en cours</span>
              ) : (
                <span className="badge text-xs bg-gray-500/20 text-gray-400 border border-gray-500/30">Non vérifié</span>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white/5 rounded-xl p-1 mb-6">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-lg text-sm transition-colors ${tab === t.id ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Personal */}
        {tab === 'personal' && (
          <motion.div key="personal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Prénom</label>
                <input value={personal.firstName} onChange={e => setPersonal(p => ({ ...p, firstName: e.target.value }))}
                  className="input-field w-full" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Nom</label>
                <input value={personal.lastName} onChange={e => setPersonal(p => ({ ...p, lastName: e.target.value }))}
                  className="input-field w-full" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Bio</label>
              <textarea value={personal.bio} onChange={e => setPersonal(p => ({ ...p, bio: e.target.value }))}
                rows={3} className="input-field w-full resize-none" placeholder="Parle-nous de toi…" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Nationalité</label>
              <input value={personal.nationality} onChange={e => setPersonal(p => ({ ...p, nationality: e.target.value }))}
                className="input-field w-full" placeholder="Française" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Langues parlées (séparées par des virgules)</label>
              <input value={personal.languages} onChange={e => setPersonal(p => ({ ...p, languages: e.target.value }))}
                className="input-field w-full" placeholder="Français, Anglais, Espagnol" />
            </div>
            <button onClick={savePersonal} disabled={saving} className="btn-primary w-full">
              {saving ? 'Enregistrement…' : '💾 Sauvegarder'}
            </button>
          </motion.div>
        )}

        {/* Preferences */}
        {tab === 'prefs' && (
          <motion.div key="prefs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="glass-card p-6">
              <p className="text-sm font-medium text-white mb-3">Styles de voyage</p>
              <div className="flex flex-wrap gap-2">
                {TRAVEL_STYLES.map(s => (
                  <button key={s} type="button" onClick={() => toggleStyle(s)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-all ${prefs.travelStyles.includes(s) ? 'bg-primary-500/20 text-primary-300 border-primary-500/50' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-card p-6">
              <p className="text-sm font-medium text-white mb-3">Budget habituel</p>
              <div className="grid grid-cols-2 gap-2">
                {BUDGET_OPTIONS.map(b => (
                  <button key={b} type="button" onClick={() => setPrefs(p => ({ ...p, budget: b }))}
                    className={`py-2.5 rounded-xl border text-sm transition-all ${prefs.budget === b ? 'bg-accent-500/20 text-accent-300 border-accent-500/50' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
                    {BUDGET_LABELS[b]}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-card p-6">
              <p className="text-sm font-medium text-white mb-3">Régimes alimentaires</p>
              <div className="flex flex-wrap gap-2">
                {DIET_OPTIONS.map(d => (
                  <button key={d} type="button" onClick={() => toggleDiet(d)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-all ${prefs.diet.includes(d) ? 'bg-green-500/20 text-green-300 border-green-500/50' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
                    {DIET_LABELS[d]}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={savePrefs} disabled={saving} className="btn-primary w-full">
              {saving ? 'Enregistrement…' : '💾 Sauvegarder'}
            </button>
          </motion.div>
        )}

        {/* Security / Verification */}
        {tab === 'security' && (
          <motion.div key="security" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="glass-card p-6">
              <h3 className="font-semibold text-white mb-1">🪪 Vérification d'identité</h3>
              <p className="text-sm text-gray-400 mb-4">
                Une pièce d'identité est nécessaire pour rejoindre certains voyages sécurisés. Tes données sont chiffrées.
              </p>

              {user?.verification?.idStatus === 'verified' ? (
                <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
                  <span className="text-2xl">✅</span>
                  <div>
                    <p className="font-medium text-green-300">Identité vérifiée</p>
                    <p className="text-xs text-gray-400">Document : {ID_LABELS[user.verification.idDocumentType] || 'Non renseigné'}</p>
                  </div>
                </div>
              ) : user?.verification?.idStatus === 'pending' ? (
                <div className="flex items-center gap-3 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
                  <span className="text-2xl">⏳</span>
                  <div>
                    <p className="font-medium text-yellow-300">Vérification en cours</p>
                    <p className="text-xs text-gray-400">Nous l'examinerons dans les 24h.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-gray-400 mb-2">Type de document</label>
                    <div className="grid grid-cols-3 gap-2">
                      {ID_TYPES.map(type => (
                        <button key={type} type="button" onClick={() => setIdForm(f => ({ ...f, docType: type }))}
                          className={`py-2 rounded-xl border text-xs transition-all text-center ${idForm.docType === type ? 'bg-primary-500/20 text-primary-300 border-primary-500/50' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
                          {ID_LABELS[type]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-400 mb-2">Document</label>
                    {idForm.docUrl ? (
                      <div className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/30 rounded-xl">
                        <span className="text-green-400">✓</span>
                        <span className="text-sm text-green-300">Document uploadé</span>
                        <button onClick={() => setIdForm(f => ({ ...f, docUrl: '' }))} className="ml-auto text-xs text-gray-400 hover:text-red-400">Supprimer</button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-white/20 rounded-xl cursor-pointer hover:border-primary-500/40 transition-colors">
                        <span className="text-2xl mb-1">{uploadingId ? '⏳' : '📄'}</span>
                        <span className="text-sm text-gray-400">{uploadingId ? 'Envoi en cours…' : 'Uploader votre document'}</span>
                        <span className="text-xs text-gray-600 mt-0.5">JPG, PNG, PDF (max 5Mo)</span>
                        <input ref={idRef} type="file" accept="image/*,.pdf" className="hidden"
                          onChange={e => e.target.files[0] && handleIdUpload(e.target.files[0])} />
                      </label>
                    )}
                  </div>

                  <button onClick={submitVerification} disabled={!idForm.docUrl || saving} className="btn-primary w-full disabled:opacity-50">
                    {saving ? 'Envoi…' : '🔒 Soumettre pour vérification'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
