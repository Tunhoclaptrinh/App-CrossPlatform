export interface AppTypingIndicatorProps {
  /** Render inside an incoming-message bubble (true) or as bare dots (false). */
  bubble?: boolean;
  /** Dot diameter token; defaults to 6. */
  dotSize?: number;
  accessibilityLabel?: string;
}
