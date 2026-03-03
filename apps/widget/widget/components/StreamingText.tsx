/**
 * StreamingText Component
 * Displays text with typewriter effect
 */

import { useStreaming } from '../hooks/useStreaming';
import { sanitizeText } from '../utils/sanitize';

interface StreamingTextProps {
  text: string;
  speed?: number;
  delay?: number;
  onComplete?: () => void;
  className?: string;
}

export function StreamingText({ text, speed = 1, delay = 0, onComplete, className = '' }: StreamingTextProps) {
  const { displayedText, isComplete } = useStreaming({
    text: sanitizeText(text),
    speed,
    delay,
    onComplete,
  });

  return (
    <div className={className}>
      <div className="askito-streaming-content" dangerouslySetInnerHTML={{ __html: displayedText }} />
      {!isComplete && <span className="askito-typing-cursor">|</span>}
    </div>
  );
}
