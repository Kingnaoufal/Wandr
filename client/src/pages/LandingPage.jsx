import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import AuthModal from '../components/AuthModal';

// Beautiful travel destination images from Unsplash (free to use)
const heroImages = [
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1920&q=80', // general travel
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1920&q=80', // mountains
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1920&q=80', // road trip
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1920&q=80', // beach sunset
  'https://images.unsplash.com/photo-1530521954074-e64f6810b32d?w=1920&q=80', // cityscape
];

const destinations = [
  { name: 'Santorini', country: 'Grèce', image: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?w=600&q=80', tag: 'adventure' },
  { name: 'Kyoto', country: 'Japon', image: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=600&q=80', tag: 'culture' },
  { name: 'Marrakech', country: 'Maroc', image: 'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?w=600&q=80', tag: 'gastronomy' },
  { name: 'Patagonie', country: 'Argentine', image: 'https://images.unsplash.com/photo-1508193638397-1c4234db14d8?w=600&q=80', tag: 'nature' },
  { name: 'Bali', country: 'Indonésie', image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&q=80', tag: 'relaxation' },
  { name: 'Iceland', country: 'Islande', image: 'https://images.unsplash.com/photo-1531168556467-80aace0d0144?w=600&q=80', tag: 'adventure' },
];

const features = [
  { icon: '✈️', key: 'f1Title', descKey: 'f1Desc', color: 'from-blue-500 to-cyan-500' },
  { icon: '📖', key: 'f2Title', descKey: 'f2Desc', color: 'from-purple-500 to-pink-500' },
  { icon: '💬', key: 'f3Title', descKey: 'f3Desc', color: 'from-green-500 to-emerald-500' },
  { icon: '🛡️', key: 'f4Title', descKey: 'f4Desc', color: 'from-orange-500 to-amber-500' },
  { icon: '❤️', key: 'f5Title', descKey: 'f5Desc', color: 'from-rose-500 to-red-500' },
  { icon: '🌍', key: 'f6Title', descKey: 'f6Desc', color: 'from-teal-500 to-cyan-500' },
];

const steps = [
  { num: '01', icon: '👤', key: 's1Title', descKey: 's1Desc' },
  { num: '02', icon: '🃏', key: 's2Title', descKey: 's2Desc' },
  { num: '03', icon: '🚀', key: 's3Title', descKey: 's3Desc' },
];

const tagColors = {
  adventure: 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  culture: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  gastronomy: 'bg-red-500/20 text-red-300 border border-red-500/30',
  nature: 'bg-green-500/20 text-green-300 border border-green-500/30',
  relaxation: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
};

const fadeUp = { hidden: { opacity: 0, y: 40 }, show: { opacity: 1, y: 0, transition: { duration: 0.7 } } };
const stagger = { show: { transition: { staggerChildren: 0.12 } } };

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const [authModal, setAuthModal] = useState(null); // 'login' | 'register'
  const [heroIndex, setHeroIndex] = useState(0);
  const [lang, setLang] = useState(i18n.language?.startsWith('fr') ? 'fr' : 'en');

  useEffect(() => {
    const interval = setInterval(() => setHeroIndex(i => (i + 1) % heroImages.length), 5000);
    return () => clearInterval(interval);
  }, []);

  const switchLang = () => {
    const next = lang === 'fr' ? 'en' : 'fr';
    i18n.changeLanguage(next);
    setLang(next);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white overflow-x-hidden">
      {/* ── NAV ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-12 py-4 bg-gray-950/80 backdrop-blur-xl border-b border-white/5">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2">
          <span className="text-2xl">🌍</span>
          <span className="text-xl font-display font-bold bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">Wandr</span>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
          <button
            onClick={switchLang}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium transition-colors"
          >
            {lang === 'fr' ? '🇬🇧 EN' : '🇫🇷 FR'}
          </button>
          <button onClick={() => setAuthModal('login')} className="btn-secondary !py-2 !px-4 text-sm">
            {t('nav.login')}
          </button>
          <button onClick={() => setAuthModal('register')} className="btn-primary !py-2 !px-4 text-sm">
            {t('nav.signup')}
          </button>
        </motion.div>
      </nav>

      {/* ── HERO ── */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        {/* Background images slideshow */}
        <AnimatePresence mode="wait">
          <motion.div
            key={heroIndex}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
          >
            <img src={heroImages[heroIndex]} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-hero-gradient" />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-gray-950/30" />
          </motion.div>
        </AnimatePresence>

        {/* Hero content */}
        <div className="relative z-10 text-center px-6 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/20 border border-primary-500/40 text-primary-300 text-sm font-medium mb-6 backdrop-blur-sm"
          >
            <span className="w-2 h-2 bg-primary-400 rounded-full animate-pulse" />
            {t('hero.badge')}
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-5xl md:text-7xl lg:text-8xl font-display font-bold leading-tight mb-6"
          >
            {t('hero.title')}
            <br />
            <span className="bg-gradient-to-r from-primary-400 via-accent-400 to-rose-400 bg-clip-text text-transparent">
              {t('hero.titleAccent')}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            {t('hero.subtitle')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <button onClick={() => setAuthModal('register')} className="btn-primary text-lg !px-8 !py-4">
              {t('hero.cta')} →
            </button>
            <button
              onClick={() => document.getElementById('destinations').scrollIntoView({ behavior: 'smooth' })}
              className="btn-secondary text-lg !px-8 !py-4"
            >
              {t('hero.ctaSecondary')}
            </button>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0 }}
            className="mt-16 grid grid-cols-3 gap-8 max-w-md mx-auto"
          >
            {[
              { value: '12K+', label: t('hero.stat1') },
              { value: '180+', label: t('hero.stat2') },
              { value: '4.2K', label: t('hero.stat3') },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-white">{stat.value}</div>
                <div className="text-xs text-gray-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <div className="w-px h-12 bg-gradient-to-b from-transparent to-white/40" />
          <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" />
        </motion.div>

        {/* Hero image dots */}
        <div className="absolute bottom-8 right-8 flex gap-2">
          {heroImages.map((_, i) => (
            <button key={i} onClick={() => setHeroIndex(i)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${i === heroIndex ? 'bg-white scale-125' : 'bg-white/30'}`}
            />
          ))}
        </div>
      </section>

      {/* ── DESTINATIONS SHOWCASE ── */}
      <section id="destinations" className="py-24 px-6">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="max-w-7xl mx-auto"
        >
          <motion.div variants={fadeUp} className="text-center mb-16">
            <h2 className="section-title mb-4">
              <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">
                {t('features.title')}
              </span>
              <br />
              {t('features.titleAccent')}
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">{t('features.subtitle')}</p>
          </motion.div>

          <motion.div variants={stagger} className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {destinations.map((dest, i) => (
              <motion.div
                key={dest.name}
                variants={fadeUp}
                whileHover={{ scale: 1.02, y: -4 }}
                className={`relative overflow-hidden rounded-2xl cursor-pointer group ${i === 0 ? 'md:col-span-2 md:row-span-2' : ''}`}
                style={{ aspectRatio: i === 0 ? '16/10' : '4/3' }}
              >
                <img src={dest.image} alt={dest.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 p-4 md:p-6">
                  <span className={`badge text-xs mb-2 ${tagColors[dest.tag] || 'bg-white/10 text-white/70'}`}>{dest.tag}</span>
                  <h3 className={`font-display font-bold text-white ${i === 0 ? 'text-2xl md:text-3xl' : 'text-lg md:text-xl'}`}>{dest.name}</h3>
                  <p className="text-gray-300 text-sm">{dest.country}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── FEATURES GRID ── */}
      <section className="py-24 px-6 bg-gray-900/50">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="max-w-7xl mx-auto"
        >
          <motion.div variants={fadeUp} className="text-center mb-16">
            <h2 className="section-title mb-4">Tout ce dont vous avez besoin</h2>
            <p className="text-gray-400 text-lg">Une plateforme complète pour vivre le voyage autrement</p>
          </motion.div>

          <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <motion.div
                key={f.key}
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="glass-card p-8 group cursor-pointer"
              >
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${f.color} flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform`}>
                  {f.icon}
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">{t(`features.${f.key}`)}</h3>
                <p className="text-gray-400 leading-relaxed">{t(`features.${f.descKey}`)}</p>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-24 px-6">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="max-w-5xl mx-auto"
        >
          <motion.div variants={fadeUp} className="text-center mb-16">
            <h2 className="section-title mb-4">{t('howItWorks.title')}</h2>
          </motion.div>

          <div className="relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary-500/50 to-transparent -translate-y-1/2" />

            <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-3 gap-12">
              {steps.map((step) => (
                <motion.div key={step.num} variants={fadeUp} className="relative text-center">
                  <div className="relative inline-flex mb-6">
                    <div className="w-20 h-20 rounded-full bg-gray-800 border-2 border-primary-500/50 flex items-center justify-center text-3xl z-10 relative">
                      {step.icon}
                    </div>
                    <span className="absolute -top-2 -right-2 w-7 h-7 bg-primary-500 rounded-full text-xs font-bold flex items-center justify-center">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold mb-3">{t(`howItWorks.${step.key}`)}</h3>
                  <p className="text-gray-400 leading-relaxed">{t(`howItWorks.${step.descKey}`)}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ── TINDER SWIPE PREVIEW ── */}
      <section className="py-24 px-6 bg-gray-900/50 overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex-1"
          >
            <div className="badge bg-rose-500/20 text-rose-300 border border-rose-500/30 mb-6 text-sm">
              ❤️ Découverte style Tinder
            </div>
            <h2 className="section-title mb-6">
              Swipez et{' '}
              <span className="bg-gradient-to-r from-rose-400 to-pink-400 bg-clip-text text-transparent">rejoignez l'aventure</span>
            </h2>
            <p className="text-gray-400 text-lg mb-8 leading-relaxed">
              Parcourez les propositions de voyage et les retours d'expérience comme un feed Tinder. 
              Swipez à droite pour rejoindre une communauté, à gauche pour passer. Simple, rapide, efficace.
            </p>
            <ul className="space-y-4 mb-8">
              {['Série d\'images immersives des voyages', 'Rejoignez instantanément la communauté', 'Chattez avec les voyageurs confirmés', 'Réservez votre place en quelques clics'].map(item => (
                <li key={item} className="flex items-center gap-3 text-gray-300">
                  <span className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center text-xs flex-shrink-0">✓</span>
                  {item}
                </li>
              ))}
            </ul>
            <button onClick={() => setAuthModal('register')} className="btn-primary text-lg">
              Commencer à swiper →
            </button>
          </motion.div>

          {/* Swipe card mockup */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="flex-1 flex justify-center"
          >
            <div className="relative w-72 h-96">
              {/* Stack of cards */}
              {[2, 1, 0].map((offset) => (
                <motion.div
                  key={offset}
                  className="absolute inset-0 rounded-3xl overflow-hidden shadow-2xl"
                  style={{
                    transform: `rotate(${[-3, 1, 0][offset]}deg) translateY(${[8, 4, 0][offset]}px)`,
                    zIndex: offset === 0 ? 3 : 3 - offset,
                  }}
                  animate={offset === 0 ? { rotate: [0, 3, 0], y: [0, -5, 0] } : {}}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <img
                    src={destinations[offset].image}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  {offset === 0 && (
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      <h3 className="text-2xl font-display font-bold">{destinations[0].name}</h3>
                      <p className="text-gray-300">{destinations[0].country}</p>
                      <div className="mt-3 flex items-center gap-2 text-sm text-gray-400">
                        <span>✈️ 12 places · 14 jours</span>
                      </div>
                      <div className="mt-4 flex gap-3">
                        <button className="flex-1 bg-white/10 backdrop-blur border border-white/20 rounded-xl py-2 text-sm font-medium hover:bg-white/20 transition-colors">
                          ✕ Passer
                        </button>
                        <button className="flex-1 bg-rose-500 rounded-xl py-2 text-sm font-medium hover:bg-rose-600 transition-colors">
                          ❤️ Rejoindre
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── SECURITY SECTION ── */}
      <section className="py-24 px-6">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-5xl mx-auto"
        >
          <div className="glass-card p-12 md:p-16 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 to-accent-500/10" />
            <div className="relative z-10 text-center">
              <span className="text-4xl mb-6 block">🛡️</span>
              <h2 className="section-title mb-6">
                Sécurité & Confiance{' '}
                <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">avant tout</span>
              </h2>
              <p className="text-gray-400 text-lg max-w-3xl mx-auto mb-12 leading-relaxed">
                Wandr prend la sécurité au sérieux. Chaque organisateur de voyage est vérifié par pièce d'identité. 
                Tous les paiements transitent par notre plateforme sécurisée et sont remboursables selon notre politique claire.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  { icon: '🪪', title: 'Vérification d\'identité', desc: 'Tous les organisateurs sont vérifiés par carte d\'identité ou passeport.' },
                  { icon: '💳', title: 'Paiements sécurisés', desc: 'Paiements via Stripe ou PayPal. Votre argent est protégé jusqu\'au départ.' },
                  { icon: '↩️', title: 'Politique de remboursement', desc: 'En cas d\'annulation, nos conditions claires garantissent votre remboursement.' },
                ].map(item => (
                  <div key={item.title} className="text-center p-6 rounded-2xl bg-white/5 border border-white/10">
                    <span className="text-3xl block mb-4">{item.icon}</span>
                    <h3 className="font-semibold text-white mb-2">{item.title}</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1501854140801-50d01698950b?w=1920&q=80"
            alt=""
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/80 to-gray-950" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative z-10 max-w-3xl mx-auto text-center"
        >
          <h2 className="section-title mb-6">
            Prêt à partir à l'aventure ?
          </h2>
          <p className="text-gray-400 text-xl mb-10">
            Rejoignez des milliers de voyageurs qui vivent des expériences uniques grâce à Wandr.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => setAuthModal('register')} className="btn-primary text-lg !px-10 !py-5">
              🌍 Rejoindre Wandr gratuitement
            </button>
            <button onClick={() => setAuthModal('login')} className="btn-secondary text-lg !px-10 !py-5">
              Se connecter
            </button>
          </div>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-12 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌍</span>
            <span className="font-display font-bold text-lg bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">Wandr</span>
          </div>
          <p className="text-gray-500 text-sm">© 2026 Wandr. Made with ❤️ for travelers worldwide.</p>
          <div className="flex gap-6 text-sm text-gray-500">
            <a href="#" className="hover:text-gray-300 transition-colors">Privacy</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Terms</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Contact</a>
          </div>
        </div>
      </footer>

      {/* Auth modal */}
      <AnimatePresence>
        {authModal && (
          <AuthModal
            mode={authModal}
            onClose={() => setAuthModal(null)}
            onSwitch={(mode) => setAuthModal(mode)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
