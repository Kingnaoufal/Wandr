import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const TRANSPORT_LABELS = {
  plane: '✈️ Avion', train: '🚂 Train', car: '🚗 Voiture',
  bike: '🚲 Vélo', boat: '⛵ Bateau', bus: '🚌 Bus', walking: '🚶 À pied',
};
const ACCOMMODATION_LABELS = {
  hotel: '🏨 Hôtel', hostel: '🛏️ Auberge', airbnb: '🏠 Airbnb',
  tent: '⛺ Camping', guesthouse: '🏡 Gîte', other: 'Autre',
};

export default function ProposalDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [showPayModal, setShowPayModal] = useState(false);
  const [paying, setPaying] = useState(false);
  const [activeTab, setActiveTab] = useState('itinerary');

  useEffect(() => {
    api.get(`/proposals/${id}`)
      .then(res => setProposal(res.data.proposal))
      .catch(() => { toast.error('Proposition introuvable'); navigate('/discover'); })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleBook = async () => {
    setPaying(true);
    try {
      if (paymentMethod === 'stripe') {
        const res = await api.post('/payments/stripe/create-payment-intent', {
          proposalId: id,
          currency: 'eur',
        });
        toast.success('Paiement initié — intégration Stripe à finaliser côté client');
        setShowPayModal(false);
      } else {
        const res = await api.post('/payments/paypal/create-order', { proposalId: id });
        if (res.data.approvalUrl) window.location.href = res.data.approvalUrl;
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur de paiement');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 pt-20 flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!proposal) return null;

  const isOwner = proposal.creator?._id === user?._id;
  const isOpen = proposal.status === 'open';
  const spotsLeft = proposal.maxGroupSize - (proposal.takenSpots || 0);

  return (
    <div className="min-h-screen bg-gray-950 pt-16">
      {/* Hero */}
      <div className="relative h-80 overflow-hidden">
        {proposal.coverImages?.[0] ? (
          <img src={proposal.coverImages[0]} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary-900 to-accent-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/50 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6">
          <div className="flex flex-wrap gap-2 mb-3">
            {proposal.categories?.map(cat => (
              <span key={cat} className="badge text-xs bg-white/20 text-white border-white/30 border backdrop-blur-sm">{cat}</span>
            ))}
            <span className={`badge text-xs border ${isOpen ? 'bg-green-500/30 text-green-300 border-green-500/40' : 'bg-gray-500/30 text-gray-300 border-gray-500/40'}`}>
              {isOpen ? '🟢 Ouvert' : '🔴 Fermé'}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white">{proposal.title}</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 pb-20 -mt-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Details */}
          <div className="lg:col-span-2">
            {/* Quick stats */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { icon: '📅', label: 'Départ', value: new Date(proposal.startDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) },
                { icon: '📍', label: 'Destination', value: proposal.destination || `${proposal.stops?.length} étapes` },
                { icon: '👥', label: 'Groupe', value: `${proposal.takenSpots || 0}/${proposal.maxGroupSize}` },
              ].map(s => (
                <div key={s.label} className="glass-card p-4 text-center">
                  <span className="text-2xl mb-1 block">{s.icon}</span>
                  <p className="text-xs text-gray-400 mb-0.5">{s.label}</p>
                  <p className="text-sm font-semibold text-white">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Creator */}
            <div className="glass-card p-4 mb-6 flex items-center gap-4">
              <div>
                {proposal.creator?.avatar ? (
                  <img src={proposal.creator.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center font-bold">
                    {proposal.creator?.firstName?.[0]}
                  </div>
                )}
              </div>
              <div>
                <p className="text-sm text-gray-400">Organisé par</p>
                <p className="font-semibold text-white">{proposal.creator?.firstName} {proposal.creator?.lastName}</p>
              </div>
              {proposal.creator?.verification?.idStatus === 'verified' && (
                <span className="ml-auto badge text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30">✓ Vérifié</span>
              )}
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-white/5 rounded-xl p-1 mb-6">
              {['itinerary', 'details', 'security'].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2 rounded-lg text-sm transition-colors ${activeTab === tab ? 'bg-primary-600 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  {tab === 'itinerary' ? '🗺️ Itinéraire' : tab === 'details' ? '📋 Détails' : '🔒 Sécurité'}
                </button>
              ))}
            </div>

            {activeTab === 'itinerary' && (
              <div className="space-y-6">
                <p className="text-gray-300 leading-relaxed">{proposal.description}</p>
                {proposal.stops?.map((stop, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    className="glass-card p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">{i + 1}</div>
                      <div>
                        <h3 className="font-semibold text-white">{stop.city}, {stop.country}</h3>
                        <p className="text-xs text-gray-400">{stop.duration} jour{stop.duration > 1 ? 's' : ''}</p>
                      </div>
                    </div>

                    {stop.transport && (
                      <div className="mb-3">
                        <p className="text-xs text-gray-500 mb-1">Transport</p>
                        <span className="badge text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          {TRANSPORT_LABELS[stop.transport.type] || stop.transport.type}
                        </span>
                        {stop.transport.details && <p className="text-sm text-gray-300 mt-1">{stop.transport.details}</p>}
                        {stop.transport.estimatedCost > 0 && (
                          <p className="text-xs text-accent-400 mt-0.5">~{stop.transport.estimatedCost} €</p>
                        )}
                      </div>
                    )}

                    {stop.accommodation && (
                      <div className="mb-3">
                        <p className="text-xs text-gray-500 mb-1">Hébergement</p>
                        <div className="flex items-start gap-2">
                          <span className="badge text-xs bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {ACCOMMODATION_LABELS[stop.accommodation.type] || stop.accommodation.type}
                          </span>
                        </div>
                        {stop.accommodation.name && <p className="text-sm text-gray-300 mt-1">{stop.accommodation.name}</p>}
                        {stop.accommodation.address && <p className="text-xs text-gray-400">{stop.accommodation.address}</p>}
                        {stop.accommodation.pricePerNight > 0 && (
                          <p className="text-xs text-accent-400">{stop.accommodation.pricePerNight} €/nuit</p>
                        )}
                      </div>
                    )}

                    {stop.activities?.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs text-gray-500 mb-2">Activités</p>
                        <div className="space-y-1">
                          {stop.activities.map((act, j) => (
                            <div key={j} className="flex items-center gap-2 text-sm text-gray-300">
                              <span className="text-green-400">•</span>
                              <span>{act.name}</span>
                              {act.cost > 0 && <span className="ml-auto text-xs text-accent-400">{act.cost} €</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {stop.foodNotes && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">🍽️ Gastronomie</p>
                        <p className="text-sm text-gray-300">{stop.foodNotes}</p>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}

            {activeTab === 'details' && (
              <div className="space-y-4">
                {proposal.minAge || proposal.maxAge ? (
                  <div className="glass-card p-4 flex items-center gap-3">
                    <span className="text-2xl">🎂</span>
                    <div>
                      <p className="text-sm text-gray-400">Tranche d'âge</p>
                      <p className="text-white">{proposal.minAge || '?'} – {proposal.maxAge || '?'} ans</p>
                    </div>
                  </div>
                ) : null}

                {proposal.languages?.length > 0 && (
                  <div className="glass-card p-4">
                    <p className="text-sm text-gray-400 mb-2">🗣️ Langues</p>
                    <div className="flex flex-wrap gap-2">
                      {proposal.languages.map(l => <span key={l} className="badge border border-white/20 text-gray-300">{l}</span>)}
                    </div>
                  </div>
                )}

                {proposal.dietOptions?.length > 0 && (
                  <div className="glass-card p-4">
                    <p className="text-sm text-gray-400 mb-2">🥗 Régimes alimentaires</p>
                    <div className="flex flex-wrap gap-2">
                      {proposal.dietOptions.map(d => <span key={d} className="badge border border-white/20 text-gray-300">{d}</span>)}
                    </div>
                  </div>
                )}

                {proposal.includes && (
                  <div className="glass-card p-4">
                    <p className="text-sm text-gray-400 mb-2">✅ Inclus</p>
                    <p className="text-sm text-gray-300 whitespace-pre-line">{proposal.includes}</p>
                  </div>
                )}

                {proposal.excludes && (
                  <div className="glass-card p-4">
                    <p className="text-sm text-gray-400 mb-2">❌ Non inclus</p>
                    <p className="text-sm text-gray-300 whitespace-pre-line">{proposal.excludes}</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <div className="glass-card p-4 flex items-center gap-3">
                  <span className="text-2xl">{proposal.requiresIdVerification ? '🔒' : '🔓'}</span>
                  <div>
                    <p className="text-sm text-gray-400">Vérification d'identité</p>
                    <p className="text-white">{proposal.requiresIdVerification ? 'Requise' : 'Non requise'}</p>
                  </div>
                </div>
                <div className="glass-card p-4 flex items-center gap-3">
                  <span className="text-2xl">📋</span>
                  <div>
                    <p className="text-sm text-gray-400">Politique d'annulation</p>
                    <p className="text-white capitalize">{proposal.cancellationPolicy || 'Modérée'}</p>
                  </div>
                </div>
                {proposal.refundPolicy && (
                  <div className="glass-card p-4">
                    <p className="text-sm text-gray-400 mb-2">💰 Politique de remboursement</p>
                    <p className="text-sm text-gray-300">{proposal.refundPolicy}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Booking card */}
          <div className="lg:col-span-1">
            <div className="sticky top-20 glass-card p-6">
              <div className="flex items-end gap-2 mb-4">
                <span className="text-3xl font-bold text-white">{proposal.pricePerPerson} €</span>
                <span className="text-gray-400 mb-1">/ personne</span>
              </div>

              <div className="space-y-3 mb-6 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Places restantes</span>
                  <span className={`font-semibold ${spotsLeft < 3 ? 'text-red-400' : 'text-green-400'}`}>{spotsLeft}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Date limite</span>
                  <span className="text-white">{proposal.registrationDeadline ? new Date(proposal.registrationDeadline).toLocaleDateString('fr-FR') : '–'}</span>
                </div>
              </div>

              {isOwner ? (
                <Link to={`/proposals/edit/${id}`} className="btn-secondary w-full text-center block">
                  ✏️ Modifier
                </Link>
              ) : isOpen && spotsLeft > 0 ? (
                <button onClick={() => setShowPayModal(true)} className="btn-primary w-full">
                  💳 Réserver ma place
                </button>
              ) : (
                <button disabled className="btn-primary w-full opacity-50 cursor-not-allowed">
                  {!isOpen ? 'Voyage fermé' : 'Complet'}
                </button>
              )}

              {proposal.community && (
                <Link to={`/community/${proposal.community}`} className="btn-secondary w-full text-center block mt-3">
                  💬 Rejoindre la communauté
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Payment modal */}
      {showPayModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="glass-card w-full max-w-md p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Choisir votre paiement</h2>

            <div className="space-y-3 mb-6">
              {[
                { id: 'stripe', label: '💳 Carte bancaire (Stripe)', desc: 'Visa, Mastercard, Amex…' },
                { id: 'paypal', label: '🅿️ PayPal', desc: 'Compte PayPal ou carte via PayPal' },
              ].map(m => (
                <label key={m.id} className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${paymentMethod === m.id ? 'border-primary-500 bg-primary-500/10' : 'border-white/10 hover:border-white/20'}`}>
                  <input type="radio" name="payment" value={m.id} checked={paymentMethod === m.id} onChange={() => setPaymentMethod(m.id)} className="text-primary-500" />
                  <div>
                    <p className="font-medium text-white">{m.label}</p>
                    <p className="text-xs text-gray-400">{m.desc}</p>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowPayModal(false)} className="btn-secondary flex-1">Annuler</button>
              <button onClick={handleBook} disabled={paying} className="btn-primary flex-1">
                {paying ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
                ) : `Payer ${proposal.pricePerPerson} €`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
