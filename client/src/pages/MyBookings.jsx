import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const STATUS_CONFIG = {
  pending_payment: { label: '⏳ En attente de paiement', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
  confirmed:       { label: '✓ Confirmé', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
  cancelled_by_user:    { label: '✕ Annulé', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  cancelled_by_creator: { label: '✕ Annulé', color: 'bg-red-500/20 text-red-400 border-red-500/30' },
  refunded:  { label: '↩ Remboursé', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  waitlisted: { label: '📋 Liste d\'attente', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  completed: { label: '✓ Terminé', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
};

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    api.get('/payments/bookings')
      .then(res => setBookings(res.data.bookings || []))
      .catch(() => toast.error('Erreur chargement réservations'))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async (bookingId) => {
    const booking = bookings.find(b => b._id === bookingId);
    if (!booking) return;

    const trip = booking.proposal;
    const startDate = trip?.startDate ? new Date(trip.startDate) : null;
    const daysLeft = startDate ? Math.floor((startDate - new Date()) / 86400000) : null;

    const policy = trip?.cancellationPolicy || 'moderate';
    let refundPct = 0;
    if (policy === 'flexible') refundPct = daysLeft > 7 ? 100 : daysLeft > 1 ? 50 : 0;
    else if (policy === 'moderate') refundPct = daysLeft > 14 ? 100 : daysLeft > 7 ? 50 : 0;
    else if (policy === 'strict') refundPct = daysLeft > 30 ? 50 : 0;

    const msg = `Annuler cette réservation ?\n\nPolitique : ${policy}\nRemboursement estimé : ${refundPct}% soit ~${Math.round(booking.amount * refundPct / 100)} €`;
    if (!window.confirm(msg)) return;

    setCancelling(bookingId);
    try {
      await api.post(`/payments/bookings/${bookingId}/cancel`);
      setBookings(bs => bs.map(b => b._id === bookingId ? { ...b, status: 'cancelled' } : b));
      toast.success(`Réservation annulée. Remboursement de ${refundPct}% en cours.`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur annulation');
    } finally {
      setCancelling(null);
    }
  };

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter);
  const upcoming = bookings.filter(b => b.status === 'confirmed' && b.proposal?.startDate && new Date(b.proposal.startDate) > new Date()).length;
  const totalSpent = bookings.filter(b => b.status === 'confirmed').reduce((sum, b) => sum + (b.amount || 0), 0);

  return (
    <div className="min-h-screen bg-gray-950 pt-20 pb-16">
      <div className="max-w-4xl mx-auto px-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-display text-3xl font-bold text-white mb-1">Mes réservations</h1>
          <p className="text-gray-400">Suivez vos voyages réservés</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { icon: '🎫', label: 'Total', value: bookings.length },
            { icon: '✈️', label: 'À venir', value: upcoming },
            { icon: '💰', label: 'Dépensé', value: `${totalSpent.toLocaleString('fr-FR')} €` },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="glass-card p-4 text-center">
              <span className="text-2xl block mb-1">{s.icon}</span>
              <p className="text-xl font-bold text-white">{s.value}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { id: 'all', label: 'Tout' },
            { id: 'confirmed', label: '✓ Confirmé' },
            { id: 'pending', label: '⏳ En attente' },
            { id: 'cancelled', label: '✕ Annulé' },
          ].map(f => (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${filter === f.id ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <span className="text-5xl block mb-4">🎫</span>
            <h2 className="text-xl font-semibold text-white mb-2">Aucune réservation</h2>
            <p className="text-gray-400 mb-6">Découvrez des voyages et réservez votre place !</p>
            <Link to="/discover" className="btn-primary">Découvrir →</Link>
          </div>
        ) : (
          <AnimatePresence>
            <div className="space-y-4">
              {filtered.map((b, i) => {
                const cfg = STATUS_CONFIG[b.status] || STATUS_CONFIG.pending;
                const tripStart = b.proposal?.startDate ? new Date(b.proposal.startDate) : null;
                const daysLeft = tripStart ? Math.ceil((tripStart - new Date()) / 86400000) : null;
                const canCancel = b.status === 'confirmed' && daysLeft !== null && daysLeft > 0;

                return (
                  <motion.div key={b._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ delay: i * 0.05 }} className="glass-card overflow-hidden">
                    <div className="flex gap-4 p-5">
                      {/* Cover */}
                      {b.proposal?.coverImages?.[0] ? (
                        <img src={b.proposal.coverImages[0]} alt="" className="w-24 h-24 rounded-xl object-cover flex-shrink-0 hidden sm:block" />
                      ) : (
                        <div className="w-24 h-24 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex-shrink-0 hidden sm:block" />
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <Link to={`/proposals/${b.proposal?._id}`}
                            className="font-semibold text-white hover:text-primary-300 transition-colors line-clamp-2 leading-tight">
                            {b.proposal?.title || 'Voyage'}
                          </Link>
                          <span className={`badge text-xs border flex-shrink-0 ${cfg.color}`}>{cfg.label}</span>
                        </div>

                        <div className="flex flex-wrap gap-3 text-sm text-gray-400 mb-3">
                          {tripStart && (
                            <span>📅 {tripStart.toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                          )}
                          {daysLeft !== null && daysLeft > 0 && b.status === 'confirmed' && (
                            <span className={`font-medium ${daysLeft < 7 ? 'text-accent-400' : 'text-green-400'}`}>
                              🕐 Dans {daysLeft} jour{daysLeft > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-lg font-bold text-white">{(b.totalAmount || 0).toLocaleString('fr-FR')} €</span>
                          {b.paymentMethod && (
                            <span className="text-xs text-gray-500">{b.paymentMethod === 'stripe' ? '💳 Stripe' : '🅿️ PayPal'}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="px-5 pb-4 flex flex-wrap gap-2 border-t border-white/5 pt-4">
                      <Link to={`/proposals/${b.proposal?._id}`}
                        className="px-3 py-1.5 rounded-lg border border-white/15 text-gray-400 hover:border-white/30 text-sm transition-colors">
                        🔍 Voir le voyage
                      </Link>
                      {b.proposal?.community && (
                        <Link to={`/community/${b.proposal.community}`}
                          className="px-3 py-1.5 rounded-lg border border-white/15 text-gray-400 hover:border-white/30 text-sm transition-colors">
                          💬 Chat du groupe
                        </Link>
                      )}
                      {canCancel && (
                        <button onClick={() => handleCancel(b._id)} disabled={cancelling === b._id}
                          className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-sm transition-colors disabled:opacity-50 ml-auto">
                          {cancelling === b._id ? '⏳ Annulation…' : '✕ Annuler ma place'}
                        </button>
                      )}
                    </div>

                    {/* Cancellation policy info */}
                    {canCancel && (
                      <div className="px-5 pb-4">
                        <p className="text-xs text-gray-500">
                          Politique d'annulation : <span className="text-gray-400 capitalize">{b.proposal?.cancellationPolicy || 'modérée'}</span>
                          {daysLeft > 14 ? ' · Remboursement complet possible' :
                           daysLeft > 7 ? ' · Remboursement partiel possible' :
                           ' · Remboursement limité selon la politique'}
                        </p>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
