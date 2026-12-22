import {
  ArchiveRestore,
  FileSignature,
  Globe,
  KeyRound,
  Lock,
  Send,
  Smartphone,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

export interface SecurityFact {
  id: string;
  icon: LucideIcon;
  titleKey: string;
  /** Relative to `evesense.`, like the title. */
  bodyKey: string;
  /** One line shown while the item is folded. */
  summaryKey: string;
}

const fact = (
  id: string,
  icon: LucideIcon,
  section: 'items' | 'ios' = 'items',
): SecurityFact => ({
  id,
  icon,
  titleKey: `security.items.${id}.title`,
  bodyKey:
    section === 'ios' ? `security.ios.${id}` : `security.items.${id}.body`,
  summaryKey:
    section === 'ios' ? `security.iosSummary.${id}` : `security.summary.${id}`,
});

/**
 * What the code really does, per platform. Change the text together with the
 * code: signing, Gateway encryption, the key vault and encrypted backup all use
 * the Android-only `EveSenseCrypto` module and fail closed elsewhere.
 */
export function securityFacts(os: string): SecurityFact[] {
  if (os === 'android') {
    return [
      fact('storage', Smartphone),
      fact('sending', Send),
      fact('https', Globe),
      fact('signing', FileSignature),
      fact('e2ee', Lock),
      fact('secrets', KeyRound),
      fact('backup', ArchiveRestore),
    ];
  }
  return [
    fact('storage', Smartphone, 'ios'),
    fact('sending', Send, 'ios'),
    fact('https', Globe, 'ios'),
    fact('secrets', KeyRound, 'ios'),
    fact('backup', ArchiveRestore, 'ios'),
  ];
}
