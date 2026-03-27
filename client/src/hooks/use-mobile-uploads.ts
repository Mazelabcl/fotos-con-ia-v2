import { useState, useEffect, useRef } from 'react';

interface MobileUpload {
  id: string;
  imageData: string;
  timestamp: number;
  deviceInfo: string;
}

export function useMobileUploads(shouldConnect: boolean = true) {
  const [uploads, setUploads] = useState<MobileUpload[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!shouldConnect) {
      return;
    }
    
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    console.log('🔌 Connecting to WebSocket:', wsUrl);
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('📡 WebSocket connected');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log('📨 WebSocket message:', message.type);

        switch (message.type) {
          case 'mobile-uploads':
            // Initial load of all uploads
            setUploads(message.data || []);
            break;
          case 'new-mobile-upload':
            // New upload added
            setUploads(prev => [message.data, ...prev.slice(0, 19)]); // Keep max 20
            break;
          case 'mobile-upload-deleted':
            // Upload deleted
            setUploads(prev => prev.filter(upload => upload.id !== message.data.id));
            break;
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = () => {
      console.log('📡 WebSocket disconnected');
      setIsConnected(false);
    };

    ws.onerror = (error) => {
      console.error('📡 WebSocket error:', error);
      setIsConnected(false);
    };

    // Cleanup on unmount
    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [shouldConnect]);

  const deleteUpload = async (uploadId: string) => {
    try {
      const response = await fetch(`/api/mobile-uploads/${uploadId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete upload');
      }
      
      // The WebSocket will handle updating the state
    } catch (error) {
      console.error('Error deleting upload:', error);
    }
  };

  return {
    uploads,
    isConnected,
    deleteUpload,
  };
}