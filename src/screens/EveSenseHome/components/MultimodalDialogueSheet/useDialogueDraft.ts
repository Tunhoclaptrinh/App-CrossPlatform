import { useCallback, useMemo, useRef, useState } from 'react';
import type { DraftMessage } from './types';
import type { ArchiveMessage } from '@/services/evesense/evidenceArchive';

/** A chat-shaped draft, never a record of delivered messages. */
export function useDialogueDraft() {
  const [messages, setMessages] = useState<DraftMessage[]>([]);
  const [composer, setComposer] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const parkedComposer = useRef('');
  const sequence = useRef(0);

  const note = useMemo(
    () =>
      [
        ...messages.map(message =>
          message.id === editingId ? composer.trim() : message.text,
        ),
        editingId === null ? composer.trim() : parkedComposer.current.trim(),
      ]
        .filter(Boolean)
        .join('\n'),
    [messages, composer, editingId],
  );

  const submit = () => {
    const text = composer.trim();
    if (!text) return false;
    if (editingId !== null) {
      setMessages(previous =>
        previous.map(message =>
          message.id === editingId ? { ...message, text } : message,
        ),
      );
      setComposer(parkedComposer.current);
      parkedComposer.current = '';
      setEditingId(null);
    } else {
      const id = `draft-${sequence.current++}`;
      setMessages(previous => [...previous, { id, text, timestamp: new Date().toISOString() }]);
      setComposer('');
    }
    return true;
  };

  /** A tapped answer becomes a message of its own. */
  const append = (text: string) => {
    const id = `draft-${sequence.current++}`;
    const message = { id, text, timestamp: new Date().toISOString() };
    setMessages(previous => [...previous, message]);
    return message;
  };

  const edit = (id: string) => {
    if (editingId !== null) return;
    const message = messages.find(item => item.id === id);
    if (!message) return;
    parkedComposer.current = composer;
    setComposer(message.text);
    setEditingId(id);
  };
  const cancelEdit = () => {
    if (editingId === null) return;
    setComposer(parkedComposer.current);
    parkedComposer.current = '';
    setEditingId(null);
  };
  const remove = (id: string) => {
    if (editingId !== null) return;
    setMessages(previous => previous.filter(message => message.id !== id));
  };
  const reset = useCallback(() => {
    setMessages([]);
    setComposer('');
    parkedComposer.current = '';
    setEditingId(null);
  }, []);

  const conversation = useMemo<ArchiveMessage[]>(() => {
    const pending = editingId === null ? composer.trim() : parkedComposer.current.trim();
    return [
      ...messages.map(message => ({ ...message, role: 'user' as const,
        text: message.id === editingId ? composer.trim() : message.text })),
      ...(pending ? [{ id: 'composer', role: 'user' as const, text: pending, timestamp: new Date().toISOString() }] : []),
    ].filter(message => message.text);
  }, [messages, composer, editingId]);
  return {
    conversation,
    messages,
    composer,
    setComposer,
    editingId,
    note,
    submit,
    append,
    edit,
    cancelEdit,
    remove,
    reset,
  };
}
