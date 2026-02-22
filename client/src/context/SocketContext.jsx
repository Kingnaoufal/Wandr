import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!user) {
      if (socketRef.current) { socketRef.current.disconnect(); socketRef.current = null; }
      return;
    }

    const token = localStorage.getItem('wandr_token');
    const socket = io('/', { auth: { token }, transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    return () => { socket.disconnect(); socketRef.current = null; };
  }, [user]);

  const joinCommunity = (communityId) => socketRef.current?.emit('join_community', communityId);
  const leaveCommunity = (communityId) => socketRef.current?.emit('leave_community', communityId);
  const sendTyping = (communityId) => socketRef.current?.emit('typing_start', { communityId });
  const stopTyping = (communityId) => socketRef.current?.emit('typing_stop', { communityId });

  const on = (event, cb) => { socketRef.current?.on(event, cb); };
  const off = (event, cb) => { socketRef.current?.off(event, cb); };

  return (
    <SocketContext.Provider value={{ connected, joinCommunity, leaveCommunity, sendTyping, stopTyping, on, off, socket: socketRef }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
