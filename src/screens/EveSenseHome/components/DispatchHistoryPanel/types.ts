import type { ReactNode } from 'react';

export interface DispatchHistoryPanelProps {
  refreshKey: number;
  /** Set when the screen header owns the search box; the card then hides its own. */
  query?: string;
  onClearQuery?(): void;
  /** Activity owns its title and journal actions in the screen header. */
  hideHeader?: boolean;
  emptyIllustration?: ReactNode;
}

export type HistoryFilter = 'all' | 'attention' | 'pending' | 'completed' | 'local';
