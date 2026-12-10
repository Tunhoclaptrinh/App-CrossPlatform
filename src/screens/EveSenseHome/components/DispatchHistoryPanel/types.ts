export interface DispatchHistoryPanelProps {
  refreshKey: number;
  /** Set when the screen header owns the search box; the card then hides its own. */
  query?: string;
  onClearQuery?(): void;
}

export type HistoryFilter = 'all' | 'attention' | 'pending' | 'completed' | 'local';
