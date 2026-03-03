/**
 * ScrollPrompt Component
 * Toast-style notification showing AI summary on first scroll
 * Dismisses via close button, Escape key, or swipe-left gesture (mobile)
 */

import { useState, useRef, useEffect } from 'preact/hooks';
import { stripHtmlTags } from '../utils/sanitize';

interface ScrollPromptProps {
  isVisible: boolean;
  content: string;
  onExpandSummary: () => void;
  onDismiss: () => void;
}

/**
 * Truncate text to a maximum length
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
}

export function ScrollPrompt({
  isVisible,
  content,
  onExpandSummary,
  onDismiss,
}: ScrollPromptProps) {
  const [touchOffset, setTouchOffset] = useState<number>(0);
  const [isDismissing, setIsDismissing] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const currentOffsetRef = useRef<number>(0);

  // Keyboard dismiss (Escape key)
  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onDismiss]);

  // Touch handlers for swipe-to-dismiss
  const handleTouchStart = (e: TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    currentOffsetRef.current = 0;
    setTouchOffset(0);
    setIsDismissing(false);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (touchStartX.current === null) return;

    const currentTouch = e.touches[0].clientX;
    const diff = currentTouch - touchStartX.current;

    // Only allow left swipe (negative diff)
    if (diff < 0) {
      currentOffsetRef.current = diff;
      setTouchOffset(diff);
    }
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null) return;

    // Dismiss if swiped left more than 100px (read from ref for latest value)
    if (currentOffsetRef.current < -100) {
      setIsDismissing(true);
      setTimeout(() => {
        onDismiss();
      }, 200); // Wait for animation
    } else {
      // Snap back to original position
      setTouchOffset(0);
    }

    touchStartX.current = null;
    currentOffsetRef.current = 0;
  };

  // Don't render if not visible
  if (!isVisible) {
    return null;
  }

  const displayText = truncateText(stripHtmlTags(content), 100);

  return (
    <div
      className="askito-toast"
      role="alert"
      aria-live="polite"
      aria-label="AI Summary notification"
      onClick={onExpandSummary}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        '--askito-touch-x': `${touchOffset}px`,
        opacity: isDismissing ? 0 : undefined,
        transition: touchStartX.current === null ? undefined : 'none',
      } as Record<string, string | undefined>}
    >
      <button
        className="askito-toast-close"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        aria-label="Dismiss notification"
        type="button"
      >
        &#215;
      </button>
      <div className="askito-toast-content">
        <div className="askito-toast-badge">AI Summary</div>
        <p className="askito-toast-text">{displayText}</p>
        <div className="askito-toast-cta">Click to read more →</div>
      </div>
    </div>
  );
}
