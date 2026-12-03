import type { Response } from 'express';
import type { SSEEventType } from '@traceosint/types';
import { logger } from '../utils/logger.js';

interface SSEClient {
  searchId: string;
  res: Response;
  connectedAt: number;
}

interface BufferedEvent {
  event: SSEEventType;
  data: unknown;
  timestamp: string;
}

const clients = new Map<string, Set<SSEClient>>();
const eventBuffers = new Map<string, BufferedEvent[]>();

export function addSSEClient(searchId: string, res: Response): void {
  const client: SSEClient = { searchId, res, connectedAt: Date.now() };

  if (!clients.has(searchId)) {
    clients.set(searchId, new Set());
  }
  clients.get(searchId)!.add(client);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Send initial connection heartbeat
  sendRaw(client, 'heartbeat', { message: 'connected', searchId }, new Date().toISOString());

  // Replay any already-emitted events so there is zero race condition
  const buffer = eventBuffers.get(searchId);
  if (buffer && buffer.length > 0) {
    for (const item of buffer) {
      sendRaw(client, item.event, item.data, item.timestamp);
    }
  }

  res.on('close', () => {
    removeSSEClient(searchId, client);
  });
}

export function removeSSEClient(searchId: string, client: SSEClient): void {
  const searchClients = clients.get(searchId);
  if (searchClients) {
    searchClients.delete(client);
    if (searchClients.size === 0) {
      clients.delete(searchId);
    }
  }
}

export function broadcastToSearch(searchId: string, event: SSEEventType, data: unknown): void {
  const timestamp = new Date().toISOString();

  // Save to buffer for replay to late-connecting clients
  if (!eventBuffers.has(searchId)) {
    eventBuffers.set(searchId, []);
  }
  const buffer = eventBuffers.get(searchId)!;
  buffer.push({ event, data, timestamp });

  // Clean up buffer after 5 minutes
  if (event === 'search_completed' || event === 'search_cancelled' || event === 'search_timeout') {
    setTimeout(() => {
      eventBuffers.delete(searchId);
    }, 5 * 60 * 1000);
  }

  const searchClients = clients.get(searchId);
  if (!searchClients || searchClients.size === 0) return;

  for (const client of searchClients) {
    sendRaw(client, event, data, timestamp);
  }
}

function sendRaw(client: SSEClient, event: SSEEventType | 'heartbeat', data: unknown, timestamp: string): void {
  try {
    const payload = JSON.stringify({
      type: event,
      data,
      timestamp,
    });
    client.res.write(`event: ${event}\ndata: ${payload}\n\n`);
  } catch (err) {
    logger.debug('Failed to send SSE event to client', {
      searchId: client.searchId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export function startHeartbeat(): void {
  setInterval(() => {
    for (const [searchId, searchClients] of clients.entries()) {
      for (const client of searchClients) {
        try {
          client.res.write(':keepalive\n\n');
        } catch {
          searchClients.delete(client);
        }
      }
      if (searchClients.size === 0) {
        clients.delete(searchId);
      }
    }
  }, 15000);
}
