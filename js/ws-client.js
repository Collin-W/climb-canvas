/**
 * WebSocket client for live climb data.
 * Connects to the Go server and receives styled climbs in real-time.
 */
export class ClimbSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.reconnectDelay = 1000;
    this.maxReconnectDelay = 10000;
    this.handlers = {
      climb_styled: [],
      session_state: [],
      session_reset: [],
    };

    this.connect();
  }

  connect() {
    this.ws = new WebSocket(this.wsUrl);

    this.ws.onopen = () => {
      console.log('[ws] connected');
      this.reconnectDelay = 1000;
    };

    this.ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      const handlers = this.handlers[msg.type];
      if (handlers) {
        for (const fn of handlers) {
          fn(msg.payload);
        }
      }
    };

    this.ws.onclose = () => {
      console.log(`[ws] disconnected, reconnecting in ${this.reconnectDelay}ms`);
      setTimeout(() => this.connect(), this.reconnectDelay);
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxReconnectDelay);
    };

    this.ws.onerror = (err) => {
      console.warn('[ws] error', err);
      this.ws.close();
    };
  }

  onClimbStyled(callback) {
    this.handlers.climb_styled.push(callback);
  }

  onSessionState(callback) {
    this.handlers.session_state.push(callback);
  }

  onSessionReset(callback) {
    this.handlers.session_reset.push(callback);
  }

  resetSession() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'reset_session' }));
    }
  }
}
