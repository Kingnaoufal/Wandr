import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const Stars = ({ n, total = 5 }) => (
  <span>
    {[...Array(total)].map((_, i) => (
      <span key={i} className={i < n ? 'text-accent-400' : 'text-gray-600'}>★</span>
    ))}
    <span className="text-gray-400 text-xs ml-1">{n}/{total}</span>
  </span>
);

export default function ReviewDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [review, setReview] = useState(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeStop, setActiveStop] = useState(0);

  useEffect(() => {
    api.get(`/reviews/${id}`)
      .then(res => {
        const r = res.data.review;
        setReview(r);
        setLikeCount(r.likes?.length || 0);
        setLiked(r.likes?.includes(user?._id));
      })
      .catch(() => { toast.error('Avis introuvable'); navigate('/discover'); })
      .finally(() => setLoading(false));
  }, [id, user?._id, navigate]);

  const handleLike = async () => {
    try {
      await api.post(`/reviews/${id}/like`);
      setLiked(l => !l);
      setLikeCount(c => liked ? c - 1 : c + 1);
    } catch (err) {
      toast.error('Connectez-vous pour aimer cet avis');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 pt-20 flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!review) return null;

  const durationDays = review.startDate && review.endDate
    ? Math.round((new Date(review.endDate) - new Date(review.startDate)) / 86400000) : null;

  return (
    <div className="min-h-screen bg-gray-950 pt-16">
      {/* Hero */}
      <div className="relative h-72 overflow-hidden">
        {review.coverImages?.[0] ? (
          <img src={review.coverImages[0]} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-900 to-primary-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6">
          <div className="flex flex-wrap gap-2 mb-3">
            {review.categories?.map(cat => (
              <span key={cat} className="badge text-xs bg-white/20 text-white border-white/30 border backdrop-blur-sm">{cat}</span>
            ))}
          </div>
          <h1 className="font-display text-3xl font-bold text-white leading-tight">{review.title}</h1>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 pb-20 -mt-4">
        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-4 mb-8 py-4 border-b border-white/5">
          {/* Author */}
          <div className="flex items-center gap-2">
            {review.author?.avatar ? (
              <img src={review.author.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xs font-bold">
                {review.author?.firstName?.[0]}
              </div>
            )}
            <span className="text-sm text-gray-300">{review.author?.firstName} {review.author?.lastName}</span>
          </div>

          {durationDays && <span className="text-sm text-gray-400">📅 {durationDays} jours</span>}

          <div className="ml-auto flex gap-3">
            <motion.button onClick={handleLike} whileTap={{ scale: 0.9 }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border transition-all text-sm ${liked ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'border-white/15 text-gray-400 hover:border-white/30'}`}>
              {liked ? '❤️' : '🤍'} {likeCount}
            </motion.button>
            {review.community && (
              <Link to={`/community/${review.community}`} className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/15 text-gray-400 hover:border-primary-500/50 hover:text-primary-400 transition-all text-sm">
                💬 Communauté
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main */}
          <div className="lg:col-span-2">
            {/* Introduction */}
            <div className="mb-8">
              <p className="text-gray-300 leading-relaxed text-lg">{review.description}</p>
            </div>

            {/* Stops */}
            {review.stops?.length > 0 && (
              <div>
                <h2 className="section-title mb-4">🗺️ Carnet de voyage</h2>

                {/* Stop tabs */}
                <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
                  {review.stops.map((s, i) => (
                    <button key={i} onClick={() => setActiveStop(i)}
                      className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm transition-all border ${i === activeStop ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'border-white/10 text-gray-400 hover:border-white/20'}`}>
                      {s.city || `Étape ${i + 1}`}
                    </button>
                  ))}
                </div>

                {review.stops[activeStop] && (() => {
                  const stop = review.stops[activeStop];
                  return (
                    <motion.div key={activeStop} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      className="space-y-4">
                      <div className="glass-card p-5">
                        <h3 className="font-semibold text-xl text-white mb-1">{stop.city}, {stop.country}</h3>
                        <p className="text-sm text-gray-400 mb-4">{stop.duration} jour{stop.duration > 1 ? 's' : ''}</p>

                        {stop.accommodation?.name && (
                          <div className="mb-4">
                            <p className="text-xs text-gray-500 mb-1">🏠 Hébergement</p>
                            <div className="flex items-center gap-3">
                              <span className="text-sm text-white">{stop.accommodation.name}</span>
                              {stop.accommodation.rating > 0 && <Stars n={stop.accommodation.rating} />}
                            </div>
                            {stop.accommodation.review && <p className="text-sm text-gray-300 mt-1">{stop.accommodation.review}</p>}
                          </div>
                        )}

                        {stop.activities?.filter(a => a.name).length > 0 && (
                          <div className="mb-4">
                            <p className="text-xs text-gray-500 mb-2">🎯 Activités</p>
                            <div className="space-y-2">
                              {stop.activities.filter(a => a.name).map((act, i) => (
                                <div key={i} className="flex items-center gap-3">
                                  <span className="text-sm text-white">• {act.name}</span>
                                  {act.rating > 0 && <Stars n={act.rating} />}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {stop.mustEat?.filter(Boolean).length > 0 && (
                          <div>
                            <p className="text-xs text-gray-500 mb-2">🍽️ À goûter absolument</p>
                            <div className="flex flex-wrap gap-2">
                              {stop.mustEat.filter(Boolean).map((m, i) => (
                                <span key={i} className="badge border border-accent-500/30 bg-accent-500/10 text-accent-300 text-xs">{m}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })()}
              </div>
            )}

            {/* Conclusion */}
            {review.conclusion && (
              <div className="mt-8">
                <h2 className="section-title mb-3">📝 Conclusion</h2>
                <div className="glass-card p-5">
                  <p className="text-gray-300 leading-relaxed">{review.conclusion}</p>
                </div>
              </div>
            )}

            {/* Tips */}
            {review.travelTips && (
              <div className="mt-6">
                <h2 className="section-title mb-3">💡 Conseils pratiques</h2>
                <div className="glass-card p-5">
                  <p className="text-gray-300 leading-relaxed whitespace-pre-line">{review.travelTips}</p>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar: ratings */}
          <div className="lg:col-span-1">
            <div className="sticky top-20 glass-card p-5">
              <h3 className="font-semibold text-white mb-4">⭐ Notes</h3>
              <div className="space-y-3">
                {[
                  { label: 'Expérience globale', value: review.overallRating },
                  { label: 'Sécurité', value: review.safetyRating },
                  { label: 'Rapport qualité/prix', value: review.valueRating },
                ].map(({ label, value }) => value > 0 && (
                  <div key={label}>
                    <p className="text-xs text-gray-400 mb-1">{label}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full" style={{ width: `${(value / 5) * 100}%` }} />
                      </div>
                      <span className="text-sm font-semibold text-white">{value}</span>
                    </div>
                  </div>
                ))}
              </div>

              <button onClick={handleLike}
                className={`mt-6 w-full py-2.5 rounded-xl border text-sm transition-all ${liked ? 'bg-primary-500/20 border-primary-500/50 text-primary-300' : 'border-white/15 text-gray-400 hover:border-white/30 hover:text-white'}`}>
                {liked ? '❤️ Aimé !' : '🤍 Aimer cet avis'} · {likeCount}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
