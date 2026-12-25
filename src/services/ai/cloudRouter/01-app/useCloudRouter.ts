import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RouterFailureReason } from './keyCheck';
import { routeWithCloud } from '../03-graph';
import { routerCacheKey, ROUTER_MAX_TURNS, type RouterRequestInput, type RouterTurn } from '../05-route/2-request';
import { readRouterKey } from './routerKey';
import type { RouterDecision } from '../05-route/4-validate';

/** Committed content settles for this long before the router is asked. */
export const CLOUD_ROUTER_DELAY_MS = 600;
/** Written into the conversation when the user skips a question, so it is not asked again. */
export const SKIPPED_ANSWER = 'skipped';

export interface CloudRouterParams {
  /** Mode and setting allow it; the key is checked here. */
  allowed: boolean;
  /** The request without the conversation, or undefined while there is nothing committed to read. */
  input?: Omit<RouterRequestInput, 'conversation'>;
  onDecision: (decision: RouterDecision) => void;
  onFailure: (reason: RouterFailureReason) => void;
  delayMs?: number;
}

/**
 * Asks the cloud router about committed content only (debounced, cached per
 * capture, cancellable). It reports decisions and failures; applying them is
 * up to the chat, and nothing here ever sends a capture.
 */
export function useCloudRouter({ allowed, input, onDecision, onFailure, delayMs = CLOUD_ROUTER_DELAY_MS }: CloudRouterParams) {
  const [hasKey, setHasKey] = useState(false);
  const key = useRef<string | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [conversation, setConversation] = useState<RouterTurn[]>([]);
  const [failedFor, setFailedFor] = useState<string>();
  const cache = useRef(new Map<string, RouterDecision>());
  const applied = useRef<string | undefined>(undefined);
  const run = useRef<AbortController | undefined>(undefined);
  const callbacks = useRef({ onDecision, onFailure });
  callbacks.current = { onDecision, onFailure };

  useEffect(() => {
    if (!allowed) {
      key.current = undefined;
      setHasKey(false);
      return;
    }
    let alive = true;
    readRouterKey().then(value => {
      if (!alive) return;
      key.current = value;
      setHasKey(Boolean(value));
    });
    return () => {
      alive = false;
    };
  }, [allowed]);

  const active = allowed && hasKey;
  const request = useMemo<RouterRequestInput | undefined>(
    () => (input ? { ...input, conversation } : undefined),
    [input, conversation],
  );
  const requestKey = request ? routerCacheKey(request) : undefined;
  const requestRef = useRef(request);
  requestRef.current = request;

  const stop = useCallback(() => {
    run.current?.abort();
    run.current = undefined;
    setRunning(false);
  }, []);

  useEffect(() => {
    if (!active || !requestKey) return;
    if (applied.current === requestKey) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const current = requestRef.current;
      if (!current) return;
      const cached = cache.current.get(requestKey);
      if (cached) {
        applied.current = requestKey;
        callbacks.current.onDecision(cached);
        return;
      }
      run.current?.abort();
      run.current = controller;
      setRunning(true);
      routeWithCloud(current, { apiKey: key.current, signal: controller.signal })
        .then(outcome => {
          if (controller.signal.aborted) return;
          applied.current = requestKey;
          if (outcome.ok) {
            cache.current.set(requestKey, outcome.decision);
            callbacks.current.onDecision(outcome.decision);
          } else if (outcome.reason !== 'cancelled') {
            setFailedFor(requestKey);
            // A refused key is not tried again until the chat opens anew.
            if (outcome.reason === 'invalid_key') {
              key.current = undefined;
              setHasKey(false);
            }
            callbacks.current.onFailure(outcome.reason);
          }
        })
        .finally(() => {
          if (run.current !== controller) return;
          run.current = undefined;
          setRunning(false);
        });
    }, delayMs);
    return () => {
      clearTimeout(timer);
      controller.abort();
      if (run.current === controller) {
        run.current = undefined;
        setRunning(false);
      }
    };
  }, [active, requestKey, delayMs]);

  /** A question and what the user answered (or skipped); the next call reads it. */
  const addTurn = useCallback((question: string, answer: string) => {
    setConversation(list => [...list, { role: 'assistant' as const, text: question }, { role: 'user' as const, text: answer }].slice(-ROUTER_MAX_TURNS));
  }, []);

  /** A new capture: forget the conversation, the cache and any call in flight. */
  const reset = useCallback(() => {
    run.current?.abort();
    run.current = undefined;
    cache.current = new Map();
    applied.current = undefined;
    setConversation([]);
    setFailedFor(undefined);
    setRunning(false);
  }, []);

  return {
    active,
    running,
    /** The last call for exactly this content failed: the on-device reading takes over. */
    failed: Boolean(requestKey && failedFor === requestKey),
    conversation,
    addTurn,
    stop,
    reset,
  };
}
