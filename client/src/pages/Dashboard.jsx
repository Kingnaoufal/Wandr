import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const StatCard = ({ icon, label, value, to, delay }) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
    className="glass-card p-5 card-hover cursor-pointer" onClick={() => to && (window.location.href = to)}>
    <span className="text-3xl block mb-2">{icon}</span>
    <p className="text-2xl font-bold text-white mb-0.5">{value}</p>
    <p className="text-sm text-gray-400">{label}</p>
  </motion.div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [stats, setStats] = useState({ communities: 0, upcomingTrips: 0, bookings: 0, proposals: 0 });
  const [recentCommunities, setRecentCommunities] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/users/me/communities').catch(() => ({ data: { communities: [] } })),
      api.get('/payments/bookings').catch(() => ({ data: { bookings: [] } })),
      api.get('/proposals/mine').catch(() => ({ data: { proposals: [] } })),
    ]).then(([commRes, bookRes, propRes]) => {
      const communities = commRes.data.communities || [];
      const bookings = bookRes.data.bookings || [];
      const proposals = propRes.data.proposals || [];

      setRecentCommunities(communities.slice(0, 4));
      setRecentBookings(bookings.slice(0, 3));
      setStats({
        communities: communities.length,
        bookings: bookings.length,
        proposals: proposals.length,
        upcomingTrips: bookings.filter(b => b.status === 'confirmed' && b.proposal?.startDate && new Date(b.proposal.startDate) > new Date()).length,
      });
    }).finally(() => setLoading(false));
  }, []);

  const verificationStatus = user?.verification?.idStatus;

  return (
    <div className="min-h-screen bg-gray-950 pt-20 pb-16">
      <div className="max-w-6xl mx-auto px-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="font-display text-3xl font-bold text-white mb-1">
            Bonjour, {user?.firstName} 👋
          </h1>
          <p className="text-gray-400">Que prépares-tu comme aventure aujourd'hui ?</p>
        </motion.div>

        {/* Verification banner */}
        {verificationStatus !== 'verified' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
            className="glass-card p-4 border border-yellow-500/30 bg-yellow-500/5 flex items-center gap-3 mb-8">
            <span className="text-2xl">⚠️</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-yellow-300">Vérification d'identité en attente</p>
              <p className="text-xs text-gray-400">Vérifiez votre identité pour accéder à tous les voyages sécurisés.</p>
            </div>
            <Link to="/profile" className="text-xs text-yellow-300 hover:text-yellow-200 underline whitespace-nowrap">Compléter →</Link>
          </motion.div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <StatCard icon="🌐" label="Communautés rejointes" value={stats.communities} to="/discover" delay={0.1} />
          <StatCard icon="✈️" label="Voyages à venir" value={stats.upcomingTrips} to="/my-bookings" delay={0.15} />
          <StatCard icon="🎫" label="Réservations" value={stats.bookings} to="/my-bookings" delay={0.2} />
          <StatCard icon="📝" label="Mes propositions" value={stats.proposals} to="/my-proposals" delay={0.25} />
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
          {[
            { to: '/proposals/create', icon: '✈️', label: 'Créer une proposition', desc: 'Organise ton prochain voyage' },
            { to: '/reviews/create', icon: '📖', label: 'Partager une expérience', desc: 'Raconte ton dernier périple' },
            { to: '/discover', icon: '🔍', label: 'Découvrir', desc: 'Swipe des propositions & avis' },
          ].map((a, i) => (
            <motion.div key={a.to} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.05 }}>
              <Link to={a.to} className="glass-card p-5 flex items-center gap-4 card-hover block group">
                <span className="text-3xl group-hover:scale-110 transition-transform">{a.icon}</span>
                <div>
                  <p className="font-medium text-white">{a.label}</p>
                  <p className="text-xs text-gray-400">{a.desc}</p>
                </div>
                <span className="ml-auto text-gray-500 group-hover:text-primary-400 transition-colors">→</span>
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent communities */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">Mes communautés</h2>
              <Link to="/discover" className="text-sm text-primary-400 hover:text-primary-300">Voir tout →</Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => <div key={i} className="h-16 glass-card animate-pulse" />)}
              </div>
            ) : recentCommunities.length === 0 ? (
              <div className="glass-card p-6 text-center">
                <span className="text-3xl mb-2 block">🌍</span>
                <p className="text-gray-400 text-sm">Rejoins une communauté en swipant !</p>
                <Link to="/discover" className="btn-primary text-sm mt-3 inline-block">Découvrir →</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentCommunities.map(c => (
                  <Link key={c._id} to={`/community/${c._id}`}
                    className="glass-card p-4 flex items-center gap-3 card-hover block">
                    {c.coverImage ? (
                      <img src={c.coverImage} alt="" className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex-shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{c.name}</p>
                      <p className="text-xs text-gray-400">{c.members?.length} membres</p>
                    </div>
                    <span className="text-gray-500">→</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent bookings */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">Mes réservations</h2>
              <Link to="/my-bookings" className="text-sm text-primary-400 hover:text-primary-300">Voir tout →</Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => <div key={i} className="h-16 glass-card animate-pulse" />)}
              </div>
            ) : recentBookings.length === 0 ? (
              <div className="glass-card p-6 text-center">
                <span className="text-3xl mb-2 block">🎫</span>
                <p className="text-gray-400 text-sm">Aucune réservation pour l'instant</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentBookings.map(b => (
                  <div key={b._id} className="glass-card p-4 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-white truncate">{b.proposal?.title || 'Voyage'}</p>
                      <p className="text-xs text-gray-400">
                        {b.proposal?.startDate && new Date(b.proposal.startDate).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <span className={`badge text-xs border ${
                      b.status === 'confirmed' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                      b.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                      'bg-red-500/20 text-red-400 border-red-500/30'
                    }`}>
                      {b.status === 'confirmed' ? '✓ Confirmé' : b.status === 'pending' ? '⏳ En attente' : '✕ Annulé'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
