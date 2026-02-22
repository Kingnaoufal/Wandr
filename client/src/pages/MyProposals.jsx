import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const STATUS_CONFIG = {
  draft:     { label: 'Brouillon', color: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
  open:      { label: '🟢 Ouvert', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  full:      { label: '🔴 Complet', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30' },
  closed:    { label: '⛔ Fermé', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  cancelled: { label: '✕ Annulé', color: 'bg-red-900/20 text-red-500 border-red-900/30' },
  completed: { label: '✓ Terminé', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
};

export default function MyProposals() {
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);

  useEffect(() => {
    api.get('/proposals/mine')
      .then(res => setProposals(res.data.proposals || []))
      .catch(() => toast.error('Erreur chargement'))
      .finally(() => setLoading(false));
  }, []);

  const loadBookings = async (proposalId) => {
    if (selected === proposalId) { setSelected(null); return; }
    setSelected(proposalId);
    setLoadingBookings(true);
    try {
      const res = await api.get(`/proposals/${proposalId}/bookings`);
      setBookings(res.data.bookings || []);
    } catch {
      toast.error('Erreur chargement réservations');
    } finally {
      setLoadingBookings(false);
    }
  };

  const handleClose = async (id) => {
    if (!window.confirm('Fermer les inscriptions pour ce voyage ?')) return;
    try {
      await api.post(`/proposals/${id}/close`);
      setProposals(ps => ps.map(p => p._id === id ? { ...p, status: 'closed' } : p));
      toast.success('Voyage fermé aux nouvelles inscriptions');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Annuler ce voyage ? Tous les participants seront remboursés.')) return;
    try {
      await api.post(`/proposals/${id}/cancel`);
      setProposals(ps => ps.map(p => p._id === id ? { ...p, status: 'cancelled' } : p));
      toast.success('Voyage annulé, remboursements en cours');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 pt-20 pb-16">
      <div className="max-w-4xl mx-auto px-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-white mb-1">Mes propositions</h1>
            <p className="text-gray-400">Gérez vos voyages organisés</p>
          </div>
          <Link to="/proposals/create" className="btn-primary">+ Créer</Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : proposals.length === 0 ? (
          <div className="text-center py-20">
            <span className="text-5xl block mb-4">✈️</span>
            <h2 className="text-xl font-semibold text-white mb-2">Aucune proposition</h2>
            <p className="text-gray-400 mb-6">Créez votre premier voyage pour commencer !</p>
            <Link to="/proposals/create" className="btn-primary">Créer une proposition</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {proposals.map((p, i) => {
              const cfg = STATUS_CONFIG[p.status] || STATUS_CONFIG.draft;
              const isSelected = selected === p._id;
              return (
                <motion.div key={p._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <div className="glass-card overflow-hidden">
                    <div className="p-5 flex gap-4">
                      {p.coverImages?.[0] && (
                        <img src={p.coverImages[0]} alt="" className="w-20 h-20 rounded-xl object-cover flex-shrink-0 hidden sm:block" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link to={`/proposals/${p._id}`} className="font-semibold text-white hover:text-primary-300 transition-colors leading-tight line-clamp-2">
                            {p.title}
                          </Link>
                          <span className={`badge text-xs border flex-shrink-0 ${cfg.color}`}>{cfg.label}</span>
                        </div>
                        <p className="text-sm text-gray-400 mt-1">
                          📅 {p.startDate && new Date(p.startDate).toLocaleDateString('fr-FR')} · 
                          👥 {p.takenSpots || 0}/{p.maxGroupSize} · 
                          💰 {p.pricePerPerson} €/pers
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="px-5 pb-4 flex flex-wrap gap-2">
                      <button onClick={() => loadBookings(p._id)}
                        className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${isSelected ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
                        🎫 Réservations ({p.takenSpots || 0})
                      </button>
                      {p.status === 'draft' && (
                        <Link to={`/proposals/edit/${p._id}`} className="px-3 py-1.5 rounded-lg border border-white/15 text-gray-400 hover:border-white/30 text-sm transition-colors">✏️ Modifier</Link>
                      )}
                      {p.status === 'open' && (
                        <>
                          <Link to={`/proposals/edit/${p._id}`} className="px-3 py-1.5 rounded-lg border border-white/15 text-gray-400 hover:border-white/30 text-sm transition-colors">✏️ Modifier</Link>
                          <button onClick={() => handleClose(p._id)} className="px-3 py-1.5 rounded-lg border border-orange-500/30 text-orange-400 hover:bg-orange-500/10 text-sm transition-colors">⛔ Fermer</button>
                        </>
                      )}
                      {(p.status === 'open' || p.status === 'closed') && (
                        <button onClick={() => handleCancel(p._id)} className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-sm transition-colors">✕ Annuler</button>
                      )}
                      {p.community && (
                        <Link to={`/community/${p.community}`} className="px-3 py-1.5 rounded-lg border border-white/15 text-gray-400 hover:border-white/30 text-sm transition-colors">💬 Chat</Link>
                      )}
                    </div>

                    {/* Bookings list */}
                    {isSelected && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                        className="border-t border-white/5">
                        {loadingBookings ? (
                          <div className="p-4 text-center text-sm text-gray-400">Chargement…</div>
                        ) : bookings.length === 0 ? (
                          <div className="p-4 text-center text-sm text-gray-500">Aucune réservation pour l'instant</div>
                        ) : (
                          <div className="p-4 space-y-2">
                            <p className="text-xs text-gray-500 mb-3 uppercase tracking-wider">{bookings.length} réservation{bookings.length > 1 ? 's' : ''}</p>
                            {bookings.map(b => (
                              <div key={b._id} className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xs font-bold flex-shrink-0">
                                  {b.user?.firstName?.[0]}
                                </div>
                                <div className="flex-1">
                                  <p className="text-sm text-white">{b.user?.firstName} {b.user?.lastName}</p>
                                  <p className="text-xs text-gray-400">{b.user?.email}</p>
                                </div>
                                <span className={`badge text-xs border ${
                                  b.status === 'confirmed' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                                  b.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                                  'bg-red-500/20 text-red-400 border-red-500/30'
                                }`}>
                                  {b.status === 'confirmed' ? '✓ Payé' : b.status === 'pending' ? '⏳ En attente' : '✕ Annulé'}
                                </span>
                                <span className="text-sm text-accent-400 font-medium">{b.totalAmount || b.pricePerPerson} €</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
