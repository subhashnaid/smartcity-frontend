import { authWsUrl } from '@/lib/auth';

export interface WsCallbacks<T> {
  onMessage: (data: T) => void;
  onError?: (err: Event) => void;
  onClose?: (e: CloseEvent) => void;
  onOpen?: () => void;
}

export interface WsOptions {
  reconnect?: boolean;
  reconnectIntervalMs?: number;
  initialPayload?: any;
}

export class WsManager<T> {
  private ws: WebSocket | null = null;
  private url: string;
  private callbacks: WsCallbacks<T>;
  private options: WsOptions;
  private retryTimeout: ReturnType<typeof setTimeout> | null = null;
  private isDestroyed = false;
  private retryCount = 0;

  constructor(url: string, callbacks: WsCallbacks<T>, options: WsOptions = {}) {
    this.url = url;
    this.callbacks = callbacks;
    this.options = { reconnect: false, reconnectIntervalMs: 5000, ...options };
  }

  connect() {
    if (this.isDestroyed) return;

    // Safely clear any previous socket before creating a new one
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch (_) {}
      this.ws = null;
    }

    try {
      this.ws = new WebSocket(authWsUrl(this.url));
    } catch (e) {
      this.callbacks.onError?.(e as Event);
      this.handleReconnect();
      return;
    }
    
    this.ws.onopen = () => {
      this.retryCount = 0;
      if (this.options.initialPayload) {
        this.ws?.send(JSON.stringify(this.options.initialPayload));
      }
      this.callbacks.onOpen?.();
    };

    this.ws.onmessage = (event) => {
      try {
         const data = JSON.parse(event.data);
         this.callbacks.onMessage(data);
      } catch (e) {
         console.error('[WsManager] Parse error on message:', e);
      }
    };

    this.ws.onerror = (e) => {
      this.callbacks.onError?.(e);
      // Reconnect is handled by onclose to avoid duplicate triggers
    };

    this.ws.onclose = (e) => {
      this.callbacks.onClose?.(e);
      this.handleReconnect();
    };
  }

  private handleReconnect() {
    if (this.options.reconnect && !this.isDestroyed) {
      if (this.retryTimeout) clearTimeout(this.retryTimeout);
      this.retryCount++;
      const baseDelay = this.options.reconnectIntervalMs || 5000;
      const delay = Math.min(baseDelay * Math.pow(1.5, Math.min(this.retryCount - 1, 4)), 30000);
      this.retryTimeout = setTimeout(() => this.connect(), delay);
    }
  }

  send(data: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    this.isDestroyed = true;
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onerror = null;
        this.ws.onclose = null;
        this.ws.close();
      } catch (_) {}
      this.ws = null;
    }
  }
}
