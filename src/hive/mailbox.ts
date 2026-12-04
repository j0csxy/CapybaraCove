export type MessageKind = 'assign' | 'handoff' | 'question' | 'done';

export interface Message {
  id: number;
  from: string;
  to: string;
  kind: MessageKind;
  body: string;
  at: number;
}

type Listener = (m: Message) => void;

/** In-memory mailbox. The on-disk version (plain files per agent) comes with the real runtime. */
export class Mailbox {
  private inboxes = new Map<string, Message[]>();
  private listeners = new Set<Listener>();
  private next = 1;

  send(from: string, to: string, kind: MessageKind, body: string): Message {
    const m: Message = { id: this.next++, from, to, kind, body, at: Date.now() };
    const box = this.inboxes.get(to) ?? [];
    box.push(m);
    this.inboxes.set(to, box);
    this.listeners.forEach((l) => l(m));
    return m;
  }

  /** Return and clear an agent's unread messages. */
  drain(agentId: string): Message[] {
    const box = this.inboxes.get(agentId) ?? [];
    this.inboxes.set(agentId, []);
    return box;
  }

  peek(agentId: string): readonly Message[] { return this.inboxes.get(agentId) ?? []; }

  /** Subscribe to every message sent. Returns an unsubscribe function. */
  onSend(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}
