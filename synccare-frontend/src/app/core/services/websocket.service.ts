import { Injectable } from '@angular/core';
import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Subject, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * WebSocket service using STOMP over SockJS.
 * Provides real-time notifications for request status changes.
 */
@Injectable({ providedIn: 'root' })
export class WebSocketService {
  private client!: Client;
  private connected = false;
  private subscriptions: StompSubscription[] = [];
  private messageSubject = new Subject<any>();

  // ─── Connect ─────────────────────────────────────────────

  connect(userEmail: string): void {
    this.client = new Client({
      webSocketFactory: () => new SockJS(`${environment.wsUrl}/ws`),
      reconnectDelay: 5000,
      debug: (msg) => console.debug('[STOMP]', msg),

      onConnect: () => {
        this.connected = true;
        console.log('[SyncCare WS] Connected');
        this.subscribeToPersonalQueue(userEmail);
      },

      onStompError: (frame) => {
        console.error('[STOMP Error]', frame);
      },

      onDisconnect: () => {
        this.connected = false;
        console.log('[SyncCare WS] Disconnected');
      }
    });

    this.client.activate();
  }

  // ─── Subscriptions ────────────────────────────────────────

  private subscribeToPersonalQueue(userEmail: string): void {
    const sub = this.client.subscribe(
      `/user/${userEmail}/queue/updates`,
      (message) => {
        try {
          const payload = JSON.parse(message.body);
          this.messageSubject.next(payload);
        } catch (e) {
          console.error('Failed to parse WS message', e);
        }
      }
    );
    this.subscriptions.push(sub);
  }

  subscribeToPayerNewRequests(): Observable<any> {
    const subject = new Subject<any>();
    if (this.connected) {
      const sub = this.client.subscribe('/topic/payer/new-requests', (message) => {
        subject.next(JSON.parse(message.body));
      });
      this.subscriptions.push(sub);
    }
    return subject.asObservable();
  }

  // ─── Events stream ────────────────────────────────────────

  get messages$(): Observable<any> {
    return this.messageSubject.asObservable();
  }

  // ─── Disconnect ───────────────────────────────────────────

  disconnect(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.subscriptions = [];
    if (this.client?.active) {
      this.client.deactivate();
    }
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }
}
