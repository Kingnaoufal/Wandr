import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

const SWIPE_THRESHOLD = 120;
const categoryBadges = {
  adventure: { label: '🧗 Aventure', color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
  cultural: { label: '🎭 Culture', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  relaxation: { label: '🏖️ Détente', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  gastronomy: { label: '🍽️ Gastro', color: 'bg-red-500/20 text-red-300 border-red-500/30' },
  sport: { label: '⛷️ Sport', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
  eco: { label: '🌿 Éco', color: 'bg-green-500/20 text-green-300 border-green-500/30' },
  luxury: { label: '✨ Luxe', color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
};

function SwipeCard({ item, onSwipe, isTop }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-25, 0, 25]);
  const opacity = useTransform(x, [-300, -150, 0, 150, 300], [0, 1, 1, 1, 0]);
  const likeOpacity = useTransform(x, [0, 80], [0, 1]);
  const passOpacity = useTransform(x, [-80, 0], [1, 0]);
  const [imageIndex, setImageIndex] = useState(0);
  const images = item.coverImages?.length ? item.coverImages : ['https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80'];
  const isDragging = useRef(false);

  const handleDragEnd = (_, info) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    if (Math.abs(offset) > SWIPE_THRESHOLD || Math.abs(velocity) > 500) {
      const dir = offset > 0 ? 'right' : 'left';
      animate(x, dir === 'right' ? 600 : -600, { duration: 0.3 });
      onSwipe(dir, item);
    } else {
      animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 });
    }
  };

  if (!isTop) {
    return (
      <motion.div className="absolute inset-0 rounded-3xl overflow-hidden"
        style={{ scale: 0.95, y: 12, zIndex: 1 }}
      >
        <img src={images[0]} alt="" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
      </motion.div>
    );
  }

  return (
    <motion.div
      className="absolute inset-0 rounded-3xl overflow-hidden cursor-grab active:cursor-grabbing shadow-2xl"
      style={{ x, rotate, opacity, zIndex: 10 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragStart={() => { isDragging.current = true; }}
      onDragEnd={handleDragEnd}
      whileDrag={{ scale: 1.02 }}
    >
      {/* Images */}
      <div className="relative w-full h-full">
        <img src={images[imageIndex]} alt={item.title} className="w-full h-full object-cover select-none" draggable={false} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

        {/* Image dots */}
        {images.length > 1 && (
          <div className="absolute top-4 left-0 right-0 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <button key={i} onPointerDown={e => { e.stopPropagation(); setImageIndex(i); }}
                className={`h-1 rounded-full transition-all ${i === imageIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/40'}`}
              />
            ))}
          </div>
        )}

        {/* Like / Pass indicators */}
        <motion.div style={{ opacity: likeOpacity }} className="absolute top-8 left-8 rotate-[-20deg] border-4 border-green-400 rounded-xl px-4 py-2">
          <span className="text-green-400 text-2xl font-black">REJOINDRE</span>
        </motion.div>
        <motion.div style={{ opacity: passOpacity }} className="absolute top-8 right-8 rotate-[20deg] border-4 border-red-400 rounded-xl px-4 py-2">
          <span className="text-red-400 text-2xl font-black">PASSER</span>
        </motion.div>

        {/* Type badge */}
        <div className="absolute top-4 right-4">
          <span className={`badge text-xs ${item.itemType === 'proposal' ? 'bg-primary-500/30 text-primary-300 border border-primary-500/40' : 'bg-purple-500/30 text-purple-300 border border-purple-500/40'}`}>
            {item.itemType === 'proposal' ? '✈️ Proposition' : '📖 Expérience'}
          </span>
        </div>

        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-6">
          {/* Categories */}
          <div className="flex flex-wrap gap-2 mb-3">
            {(item.category || []).slice(0, 3).map(cat => {
              const b = categoryBadges[cat];
              return b ? <span key={cat} className={`badge text-xs border ${b.color}`}>{b.label}</span> : null;
            })}
          </div>

          <h2 className="text-2xl font-display font-bold text-white mb-1">{item.title}</h2>
          <p className="text-gray-300 text-sm mb-3 line-clamp-2">{item.description || item.summary}</p>

          {/* Meta info */}
          <div className="flex items-center gap-4 text-sm text-gray-300 mb-4">
            {item.itemType === 'proposal' ? (
              <>
                <span>📅 {new Date(item.startDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                <span>👥 {item.totalSpots - item.takenSpots} places</span>
                <span className="ml-auto text-white font-bold text-base">{item.pricePerPerson}€</span>
              </>
            ) : (
              <>
                <span>⭐ {item.overallRating}/5</span>
                <span>❤️ {item.likes?.length || 0} j'aime</span>
              </>
            )}
          </div>

          {/* Creator */}
          <div className="flex items-center gap-2">
            {(item.creator || item.author)?.avatar ? (
              <img src={(item.creator || item.author).avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xs font-bold">
                {(item.creator || item.author)?.firstName?.[0]}
              </div>
            )}
            <span className="text-sm text-gray-300">
              {(item.creator || item.author)?.firstName} {(item.creator || item.author)?.lastName}
              {(item.creator || item.author)?.verification?.isVerified && <span className="ml-1 text-primary-400">✓</span>}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Discovery() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [lastAction, setLastAction] = useState(null);

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/users/feed?type=${filter}&limit=15`);
      setItems(data.items);
    } catch (err) {
      toast.error('Erreur lors du chargement du feed');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchFeed(); }, [fetchFeed]);

  const handleSwipe = async (direction, item) => {
    setLastAction({ direction, item });
    setItems(prev => prev.filter(i => i._id !== item._id));

    try {
      await api.post('/users/swipe', { itemId: item._id, direction, itemType: item.itemType });

      if (direction === 'right') {
        toast.success(`❤️ ${t('discovery.liked')}`, { duration: 2000 });
        setTimeout(() => navigate(`/community/${item.community}`), 800);
      }
    } catch {
      // silent fail
    }
  };

  const handleButtonSwipe = (direction) => {
    if (items.length === 0) return;
    const top = items[items.length - 1];
    handleSwipe(direction, top);
  };

  const handleViewDetail = () => {
    if (items.length === 0) return;
    const top = items[items.length - 1];
    navigate(`/${top.itemType === 'proposal' ? 'proposals' : 'reviews'}/${top._id}`);
  };

  return (
    <div className="min-h-screen bg-gray-950 pt-20 pb-8">
      <div className="max-w-md mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-display font-bold text-white">{t('discovery.title')}</h1>
          <p className="text-sm text-gray-400 mt-1">{t('discovery.swipeHint')}</p>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6 bg-white/5 rounded-xl p-1">
          {[
            { value: 'all', label: t('discovery.all') },
            { value: 'proposal', label: t('discovery.proposals') },
            { value: 'review', label: t('discovery.reviews') },
          ].map(f => (
            <button key={f.value} onClick={() => setFilter(f.value)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${filter === f.value ? 'bg-primary-500 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Card stack */}
        <div className="relative" style={{ height: '520px' }}>
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center glass-card rounded-3xl p-8 text-center">
              <span className="text-5xl mb-4">🌍</span>
              <p className="text-white font-semibold text-lg mb-2">{t('discovery.noMore')}</p>
              <button onClick={fetchFeed} className="btn-secondary mt-4 text-sm">
                Recharger le feed
              </button>
            </div>
          ) : (
            items.slice(-2).map((item, i, arr) => (
              <SwipeCard
                key={item._id}
                item={item}
                isTop={i === arr.length - 1}
                onSwipe={handleSwipe}
              />
            ))
          )}
        </div>

        {/* Action buttons */}
        {items.length > 0 && !loading && (
          <div className="flex items-center justify-center gap-4 mt-6">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => handleButtonSwipe('left')}
              className="w-14 h-14 rounded-full bg-gray-800 border border-white/10 flex items-center justify-center text-red-400 text-xl hover:bg-red-500/10 hover:border-red-500/40 transition-all shadow-lg"
            >✕</motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleViewDetail}
              className="w-11 h-11 rounded-full bg-gray-800 border border-white/10 flex items-center justify-center text-gray-300 text-base hover:bg-white/10 transition-all"
            >ℹ️</motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => handleButtonSwipe('right')}
              className="w-14 h-14 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white text-xl hover:from-rose-600 hover:to-pink-700 transition-all shadow-lg shadow-rose-500/30"
            >❤️</motion.button>
          </div>
        )}

        {/* Counter */}
        {items.length > 0 && (
          <p className="text-center text-xs text-gray-500 mt-4">{items.length} voyage{items.length > 1 ? 's' : ''} restant{items.length > 1 ? 's' : ''}</p>
        )}
      </div>
    </div>
  );
}
