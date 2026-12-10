import { useEffect, useState, useCallback, useRef } from 'react';
import { getSocket } from './socketClient';

/**
 * Custom React hook for live dashboard updates via Socket.IO
 * Automatically connects to backend socket server, joins role/tenant room,
 * and feeds live telemetry updates directly to dashboard state.
 */
export const useSocketDashboard = ({ role, shopId, userId, onUpdate }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastLiveUpdate, setLastLiveUpdate] = useState(null);
  const onUpdateRef = useRef(onUpdate);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    const socket = getSocket();

    const handleConnect = () => {
      setIsConnected(true);
      socket.emit('join_dashboard', { role, shopId, userId });
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleSuperAdminUpdate = (data) => {
      if (role === 'super_admin' && data?.metrics) {
        setLastLiveUpdate(data.timestamp || new Date().toISOString());
        if (onUpdateRef.current) onUpdateRef.current(data.metrics);
      }
    };

    const handleShopUpdate = (data) => {
      if (data?.metrics && (!shopId || data.shopId === shopId)) {
        setLastLiveUpdate(data.timestamp || new Date().toISOString());
        if (onUpdateRef.current) onUpdateRef.current(data.metrics);
      }
    };

    const handleUserUpdate = (data) => {
      if (data?.analytics && (!userId || data.userId === userId)) {
        setLastLiveUpdate(data.timestamp || new Date().toISOString());
        if (onUpdateRef.current) onUpdateRef.current(data.analytics);
      }
    };

    if (socket.connected) {
      setIsConnected(true);
      socket.emit('join_dashboard', { role, shopId, userId });
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('super_admin_metrics_updated', handleSuperAdminUpdate);
    socket.on('shop_metrics_updated', handleShopUpdate);
    socket.on('user_analytics_updated', handleUserUpdate);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('super_admin_metrics_updated', handleSuperAdminUpdate);
      socket.off('shop_metrics_updated', handleShopUpdate);
      socket.off('user_analytics_updated', handleUserUpdate);
    };
  }, [role, shopId, userId]);

  const requestRefresh = useCallback(() => {
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit('request_metrics_refresh', { role, shopId, userId });
    }
  }, [role, shopId, userId]);

  return { isConnected, lastLiveUpdate, requestRefresh };
};

export default useSocketDashboard;
