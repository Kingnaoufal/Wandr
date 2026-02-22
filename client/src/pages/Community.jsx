import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Community() {
  const { id } = useParams();
  const { user } = useAuth();
  const { joinCommunity, leaveCommunity, sendTyping, stopTyping, on, off } = useSocket();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [community, setCommunity] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('chat');
  const messagesEndRef = useRef(null);
  const typingTimer = useRef(null);

  const isMember = community?.members?.some(m => m.user?._id === user?._id);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  const loadData = useCallback(async () => {
    try {
      const [commRes, msgRes] = await Promise.all([
        api.get(`/communities/${id}`),
        api.get(`/communities/${id}/messages`),
      ]);
      setCommunity(commRes.data.community);
      setMessages(msgRes.data.messages);
    } catch (err) {
      toast.error('Communauté introuvable ou accès refusé');
      navigate('/discover');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!isMember) return;
    joinCommunity(id);

    const handleNewMessage = (msg) => {
      setMessages(prev => [...prev, msg]);
      scrollToBottom();
    };
    const handleTypingStart = ({ userId, name }) => {
      if (userId !== user._id) setTypingUsers(p => [...new Set([...p, name])]);
    };
    const handleTypingStop = ({ userId }) => {
      if (userId !== user._id) setTypingUsers(p => p.filter((_, i) => i > 0));
    };

    on('new_message', handleNewMessage);
    on('user_typing', handleTypingStart);
    on('user_stopped_typing', handleTypingStop);

    return () => {
      leaveCommunity(id);
      off('new_message', handleNewMessage);
      off('user_typing', handleTypingStart);
      off('user_stopped_typing', handleTypingStop);
    };
  }, [id, isMember, user?._id, joinCommunity, leaveCommunity, on, off]);

  useEffect(() => { scrollToBottom(); }, [messages]);

  const handleJoin = async () => {
    try {
      await api.post(`/communities/${id}/join`);
      toast.success('Vous avez rejoint la communauté !');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sendingMsg) return;
    setSendingMsg(true);
    try {
      await api.post(`/communities/${id}/messages`, { content: newMessage.trim() });
      setNewMessage('');
      stopTyping(id);
    } catch (err) {
      toast.error('Erreur lors de l\'envoi');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleTypingInput = (e) => {
    setNewMessage(e.target.value);
    sendTyping(id);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => stopTyping(id), 2000);
  };

  const formatTime = (date) => new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const formatDate = (date) => new Date(date).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 pt-20 flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isProposal = community?.type === 'proposal';
  const refPath = `/${isProposal ? 'proposals' : 'reviews'}/${community?.refId?._id || community?.refId}`;

  return (
    <div className="min-h-screen bg-gray-950 pt-16 flex flex-col">
      <div className="flex-1 flex max-w-6xl mx-auto w-full">
        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col w-72 border-r border-white/5 p-6 overflow-y-auto">
          {/* Back to proposal/review */}
          <Link to={refPath} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-6">
            ← Voir {isProposal ? 'la proposition' : 'l\'expérience'}
          </Link>

          {/* Community info */}
          {community?.coverImage && (
            <div className="aspect-video rounded-2xl overflow-hidden mb-4">
              <img src={community.coverImage} alt="" className="w-full h-full object-cover" />
            </div>
          )}

          <h2 className="font-display font-bold text-lg text-white mb-1 line-clamp-2">{community?.name}</h2>
          <span className={`badge text-xs mb-4 ${isProposal ? 'bg-primary-500/20 text-primary-300 border-primary-500/30' : 'bg-purple-500/20 text-purple-300 border-purple-500/30'} border`}>
            {isProposal ? '✈️ Proposition' : '📖 Expérience'}
          </span>

          <p className="text-sm text-gray-400 mb-6 line-clamp-3">{community?.description}</p>

          <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-3">{community?.members?.length} {t('community.members')}</h3>
          <div className="space-y-2">
            {community?.members?.map(m => (
              <div key={m.user?._id} className="flex items-center gap-2">
                {m.user?.avatar ? (
                  <img src={m.user.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xs font-bold flex-shrink-0">
                    {m.user?.firstName?.[0]}{m.user?.lastName?.[0]}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white truncate">{m.user?.firstName} {m.user?.lastName}</p>
                  <p className="text-xs text-gray-500">{m.role === 'creator' ? '👑 Créateur' : '🧳 Membre'}</p>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-white/5 flex items-center gap-4">
            <Link to={refPath} className="lg:hidden text-gray-400 hover:text-white">←</Link>
            <div className="flex-1">
              <h1 className="font-semibold text-white truncate">{community?.name}</h1>
              <p className="text-xs text-gray-400">{community?.members?.length} {t('community.members')}</p>
            </div>
            <div className="flex gap-2">
              {['chat', 'members'].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${activeTab === tab ? 'bg-primary-500/20 text-primary-400' : 'text-gray-400 hover:text-white'}`}
                >
                  {tab === 'chat' ? '💬 Chat' : '👥 Membres'}
                </button>
              ))}
            </div>
          </div>

          {!isMember ? (
            /* Join prompt */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <span className="text-5xl mb-4">🔒</span>
              <h2 className="text-xl font-semibold text-white mb-2">{t('community.joinFirst')}</h2>
              <p className="text-gray-400 text-sm mb-6 max-w-sm">
                Rejoignez cette communauté pour accéder au chat et aux informations privées du groupe.
              </p>
              <button onClick={handleJoin} className="btn-primary">
                ❤️ {t('community.join')}
              </button>
            </div>
          ) : activeTab === 'chat' ? (
            <>
              {/* Messages area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
                {messages.length === 0 && (
                  <div className="text-center py-8">
                    <span className="text-3xl block mb-3">👋</span>
                    <p className="text-gray-400">Soyez le premier à écrire dans ce chat !</p>
                  </div>
                )}

                {messages.map((msg, i) => {
                  const isMe = msg.sender?._id === user?._id;
                  const isSystem = msg.type === 'system';
                  const prevMsg = messages[i - 1];
                  const showDate = !prevMsg || formatDate(msg.createdAt) !== formatDate(prevMsg.createdAt);

                  return (
                    <div key={msg._id}>
                      {showDate && (
                        <div className="flex items-center gap-3 my-4">
                          <div className="flex-1 h-px bg-white/10" />
                          <span className="text-xs text-gray-500 bg-gray-900 px-3">{formatDate(msg.createdAt)}</span>
                          <div className="flex-1 h-px bg-white/10" />
                        </div>
                      )}

                      {isSystem ? (
                        <p className="text-center text-xs text-gray-500 py-1">{msg.content}</p>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}
                        >
                          {!isMe && (
                            <div className="flex-shrink-0">
                              {msg.sender?.avatar ? (
                                <img src={msg.sender.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xs font-bold">
                                  {msg.sender?.firstName?.[0]}
                                </div>
                              )}
                            </div>
                          )}

                          <div className={`max-w-xs lg:max-w-md ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                            {!isMe && (
                              <span className="text-xs text-gray-400 mb-1 ml-1">{msg.sender?.firstName}</span>
                            )}
                            <div className={`px-4 py-2 rounded-2xl text-sm ${isMe ? 'bg-primary-600 text-white rounded-br-sm' : 'bg-white/10 text-gray-100 rounded-bl-sm'}`}>
                              {msg.content}
                            </div>
                            <span className="text-xs text-gray-500 mt-1 mx-1">{formatTime(msg.createdAt)}</span>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  );
                })}

                {/* Typing indicator */}
                {typingUsers.length > 0 && (
                  <div className="flex gap-3">
                    <div className="flex items-center gap-1.5 px-4 py-2.5 bg-white/10 rounded-2xl rounded-bl-sm">
                      <span className="text-xs text-gray-400">{typingUsers.join(', ')} est en train d'écrire</span>
                      <div className="flex gap-1">
                        {[0, 1, 2].map(i => (
                          <div key={i} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Message input */}
              <form onSubmit={handleSend} className="p-4 border-t border-white/5">
                <div className="flex gap-3">
                  <input
                    value={newMessage}
                    onChange={handleTypingInput}
                    placeholder={t('community.sendMessage')}
                    className="input-field flex-1"
                    disabled={sendingMsg}
                  />
                  <motion.button
                    type="submit"
                    disabled={!newMessage.trim() || sendingMsg}
                    whileTap={{ scale: 0.95 }}
                    className="btn-primary !py-3 !px-5 disabled:opacity-50"
                  >
                    {sendingMsg ? (
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin block" />
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    )}
                  </motion.button>
                </div>
              </form>
            </>
          ) : (
            /* Members tab */
            <div className="flex-1 overflow-y-auto p-6">
              <h3 className="font-semibold text-white mb-4">{community?.members?.length} {t('community.members')}</h3>
              <div className="space-y-3">
                {community?.members?.map(m => (
                  <div key={m.user?._id} className="glass-card p-4 flex items-center gap-3">
                    {m.user?.avatar ? (
                      <img src={m.user.avatar} alt="" className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-sm font-bold flex-shrink-0">
                        {m.user?.firstName?.[0]}{m.user?.lastName?.[0]}
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-medium text-white">{m.user?.firstName} {m.user?.lastName}</p>
                      <p className="text-xs text-gray-400">{m.role === 'creator' ? '👑 Organisateur' : '🧳 Participant'}</p>
                    </div>
                    <span className={`badge text-xs border ${m.status === 'confirmed' ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'}`}>
                      {m.status === 'confirmed' ? '✓ Confirmé' : '⏳ En attente'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
