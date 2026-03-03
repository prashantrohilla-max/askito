/**
 * BottomSheet Component
 * Full-screen modal overlay with slide-up animation
 * Displays summary or FAQ with contextual CTA after streaming completes
 * Supports drag-to-close gesture, keyboard navigation, and focus trapping
 */

import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { StreamingText } from './StreamingText';
import { sanitizeText, sanitizeUrl, stripHtmlTags } from '../utils/sanitize';
import { trackCTAClicked } from '../utils/analytics';

type JourneyStage = 'awareness' | 'discovery' | 'consideration' | 'decision';
type ToastType = 'summary' | 'question';

interface CTA {
  id: string;
  headline: string;
  sub_headline: string;
  button_text: string;
  link: string;
}

interface Question {
  id: string;
  position: number;
  stage: JourneyStage;
  question: string;
  answer: string;
  cta: CTA;
}

type BottomSheetContentType =
  | { type: 'summary' }
  | { type: 'faq'; questionIndex: number };

interface BottomSheetProps {
  widgetId: string;
  contentId: string;
  content: BottomSheetContentType;
  summaryId: string;
  summary: string;
  questions: Question[];
  toastType: ToastType;
  journeyStage: JourneyStage;
  onClose: () => void;
  onExpandFAQ: (questionIndex: number) => void;
}

export function BottomSheet({
  widgetId,
  contentId,
  content,
  summaryId,
  summary,
  questions,
  toastType,
  journeyStage,
  onClose,
  onExpandFAQ,
}: BottomSheetProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [streamingComplete, setStreamingComplete] = useState(false);

  // Drag-to-close state
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragDismissing, setIsDragDismissing] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const dragCurrentOffset = useRef(0);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  // Disable page scroll when modal is open
  useEffect(() => {
    const savedBodyOverflow = document.body.style.overflow;
    const savedHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    setStreamingComplete(false);
    setDragOffset(0);
    setIsDragDismissing(false);

    return () => {
      document.body.style.overflow = savedBodyOverflow;
      document.documentElement.style.overflow = savedHtmlOverflow;
    };
  }, [content]);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [handleClose]);

  // Focus trap
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;

    sheet.setAttribute('tabindex', '-1');
    sheet.focus();

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      const focusableSelectors = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, select, textarea';
      const focusableElements = Array.from(sheet.querySelectorAll(focusableSelectors)) as HTMLElement[];

      if (focusableElements.length === 0) return;

      const firstEl = focusableElements[0];
      const lastEl = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl || document.activeElement === sheet) {
          e.preventDefault();
          lastEl.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    document.addEventListener('keydown', handleTab);
    return () => document.removeEventListener('keydown', handleTab);
  }, [content, streamingComplete]);

  const handleStreamingComplete = useCallback(() => {
    setStreamingComplete(true);
  }, []);

  const handleCTAClick = (cta: CTA) => {
    const itemId = content.type === 'summary'
      ? summaryId
      : questions[content.questionIndex]?.id;

    if (itemId) {
      trackCTAClicked(widgetId, contentId, cta.id, toastType, journeyStage, itemId);
    }

    onClose();
    window.location.href = sanitizeUrl(cta.link);
  };

  // Drag-to-close handlers
  const handleSheetTouchStart = (e: TouchEvent) => {
    const contentEl = contentRef.current;
    if (contentEl && contentEl.scrollTop > 0) return;

    dragStartY.current = e.touches[0].clientY;
    dragCurrentOffset.current = 0;
    setDragOffset(0);
  };

  const handleSheetTouchMove = (e: TouchEvent) => {
    if (dragStartY.current === null) return;

    const currentTouch = e.touches[0].clientY;
    const diff = currentTouch - dragStartY.current;

    if (diff > 0) {
      dragCurrentOffset.current = diff;
      setDragOffset(diff);
      e.preventDefault();
    }
  };

  const handleSheetTouchEnd = () => {
    if (dragStartY.current === null) return;

    if (dragCurrentOffset.current > 150) {
      setIsDragDismissing(true);
      setTimeout(() => {
        onClose();
      }, 200);
    } else {
      setDragOffset(0);
    }

    dragStartY.current = null;
    dragCurrentOffset.current = 0;
  };

  const sheetStyle = {
    transform: dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined,
    transition: dragStartY.current === null ? 'transform 0.2s ease-out, opacity 0.2s ease-out' : 'none',
    opacity: isDragDismissing ? 0 : undefined,
  };

  const ariaLabel = content.type === 'summary'
    ? 'AI-Generated Summary'
    : stripHtmlTags(questions[content.type === 'faq' ? content.questionIndex : 0]?.question || '');

  // Render summary view with FAQs after streaming completes
  if (content.type === 'summary') {
    return (
      <div
        className="askito-modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        onClick={handleClose}
      >
        <div
          className="askito-modal-sheet"
          ref={sheetRef}
          onClick={(e) => e.stopPropagation()}
          onTouchStart={handleSheetTouchStart}
          onTouchMove={handleSheetTouchMove}
          onTouchEnd={handleSheetTouchEnd}
          style={sheetStyle}
        >
          <div className="askito-modal-handle"></div>
          <button
            className="askito-modal-close"
            onClick={handleClose}
            aria-label="Close"
            type="button"
          >
            &#215;
          </button>

          <div className="askito-modal-content" ref={contentRef}>
            <h2 className="askito-modal-title">AI-Generated Summary</h2>

            <div className="askito-summary-full">
              <StreamingText
                text={summary}
                speed={1}
                delay={200}
                onComplete={handleStreamingComplete}
              />
            </div>

            {/* FAQs appear after summary streaming completes */}
            {streamingComplete && questions.length > 0 && (
              <div className="askito-questions-preview askito-questions-in-sheet">
                <strong>Popular questions:</strong>
                <ul>
                  {questions.slice(0, 3).map((q, i) => (
                    <li
                      key={q.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onExpandFAQ(i)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onExpandFAQ(i);
                        }
                      }}
                      dangerouslySetInnerHTML={{ __html: sanitizeText(q.question) }}
                    />
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="askito-footer">
            <small>
              Powered by <a href="https://askito.ai" target="_blank" rel="noopener noreferrer">Askito AI</a>
            </small>
          </div>
        </div>
      </div>
    );
  }

  // Render FAQ view with contextual CTA
  const faqItem = questions[content.questionIndex];

  return (
    <div
      className="askito-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onClick={handleClose}
    >
      <div
        className="askito-modal-sheet"
        ref={sheetRef}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleSheetTouchStart}
        onTouchMove={handleSheetTouchMove}
        onTouchEnd={handleSheetTouchEnd}
        style={sheetStyle}
      >
        <div className="askito-modal-handle"></div>
        <button
          className="askito-modal-close"
          onClick={handleClose}
          aria-label="Close"
          type="button"
        >
          &#215;
        </button>

        <div className="askito-modal-content" ref={contentRef}>
          <h2 className="askito-modal-title" dangerouslySetInnerHTML={{ __html: sanitizeText(faqItem.question) }} />

          <div className="askito-summary-full">
            <StreamingText
              text={faqItem.answer}
              speed={1}
              delay={200}
              onComplete={handleStreamingComplete}
            />
          </div>

          {/* CTA appears after streaming completes */}
          {streamingComplete && faqItem.cta && faqItem.cta.link && (
            <div className="askito-cta">
              <h3 className="askito-cta-headline">{faqItem.cta.headline}</h3>
              <p className="askito-cta-subheadline">{faqItem.cta.sub_headline}</p>
              <button
                className="askito-cta-button"
                onClick={() => handleCTAClick(faqItem.cta)}
                type="button"
              >
                {faqItem.cta.button_text}
              </button>
            </div>
          )}
        </div>

        <div className="askito-footer">
          <small>
            Powered by <a href="https://askito.ai" target="_blank" rel="noopener noreferrer">Askito AI</a>
          </small>
        </div>
      </div>
    </div>
  );
}
