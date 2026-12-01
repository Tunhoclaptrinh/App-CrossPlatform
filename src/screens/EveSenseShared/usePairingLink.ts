import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { PairingLinkError, parsePairingLink } from '@/services/evesense';
import type { PairingPayload } from '@/services/evesense';

/** Pairing state shared by the QR scanner and `evesense://pair` links. */
export function usePairingState() {
  const [payload, setPayload] = useState<PairingPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const open = useCallback((raw: string) => {
    try {
      setPayload(parsePairingLink(raw));
      setError(null);
    } catch (failure) {
      setPayload(null);
      setError(failure instanceof PairingLinkError ? failure.code : 'invalidPayload');
    }
  }, []);
  const close = useCallback(() => {
    setPayload(null);
    setError(null);
  }, []);
  return { payload, error, open, close };
}

/** Opens the pairing sheet when the app is launched or resumed by a pairing link. */
export function usePairingLinks(open: (raw: string) => void) {
  useEffect(() => {
    const handle = (url?: string | null) => {
      if (url && url.toLowerCase().startsWith('evesense://pair')) open(url);
    };
    Linking.getInitialURL().then(handle).catch(() => undefined);
    const subscription = Linking.addEventListener('url', event => handle(event.url));
    return () => subscription.remove();
  }, [open]);
}
