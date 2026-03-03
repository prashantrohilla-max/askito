/**
 * Streaming Text Hook
 * Creates typewriter effect for AI-generated content
 * HTML-aware: animates text characters while keeping HTML tags intact
 */

import { useState, useEffect, useRef } from 'preact/hooks';

interface UseStreamingOptions {
  text: string;
  speed?: number; // characters per frame
  delay?: number; // initial delay in ms
  onComplete?: () => void;
}

const VOID_TAGS = new Set(['br', 'img', 'hr', 'input', 'meta', 'link']);

/**
 * Parse HTML and build a mapping from text-character index to
 * the HTML position to slice to. Tags are skipped (not counted as text),
 * HTML entities (&amp; etc.) count as one text character.
 *
 * Also pre-computes closing tags for each slice point so the animation
 * loop doesn't need to re-scan with regex every frame.
 */
function buildHtmlSliceMap(html: string): { slicePoints: number[]; closingTags: string[] } {
  const slicePoints: number[] = [0];
  const closingTags: string[] = [''];
  const openTags: string[] = [];
  let currentClosing = '';
  let tagsChanged = false;
  let i = 0;

  while (i < html.length) {
    if (html[i] === '<') {
      const closeIdx = html.indexOf('>', i);
      if (closeIdx === -1) break;

      const isClosing = html[i + 1] === '/';
      const nameStart = isClosing ? i + 2 : i + 1;
      let nameEnd = nameStart;
      while (nameEnd < closeIdx && html[nameEnd] !== ' ' && html[nameEnd] !== '/' && html[nameEnd] !== '>') nameEnd++;
      const tagName = html.slice(nameStart, nameEnd).toLowerCase();

      if (isClosing) {
        const idx = openTags.lastIndexOf(tagName);
        if (idx !== -1) { openTags.splice(idx, 1); tagsChanged = true; }
      } else if (!VOID_TAGS.has(tagName)) {
        openTags.push(tagName);
        tagsChanged = true;
      }

      // Only rebuild closing string when tag stack actually changed
      if (tagsChanged) {
        currentClosing = openTags.length > 0
          ? [...openTags].reverse().map(t => `</${t}>`).join('')
          : '';
        tagsChanged = false;
      }
      i = closeIdx + 1;
    } else if (html[i] === '&') {
      const semiIdx = html.indexOf(';', i);
      if (semiIdx !== -1 && semiIdx - i < 10) {
        i = semiIdx + 1;
      } else {
        i++;
      }
      slicePoints.push(i);
      closingTags.push(currentClosing);
    } else {
      i++;
      slicePoints.push(i);
      closingTags.push(currentClosing);
    }
  }

  return { slicePoints, closingTags };
}

export function useStreaming({ text, speed = 1, delay = 0, onComplete }: UseStreamingOptions) {
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const frameRef = useRef<number>();
  const startTimeRef = useRef<number>();
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const textIndexRef = useRef(0);
  const totalTextCharsRef = useRef(0);

  useEffect(() => {
    setDisplayedText('');
    setIsComplete(false);
    startTimeRef.current = undefined;
    textIndexRef.current = 0;

    if (!text) return;

    const { slicePoints, closingTags } = buildHtmlSliceMap(text);
    const totalTextChars = slicePoints.length - 1;
    totalTextCharsRef.current = totalTextChars;
    let currentTextIndex = 0;

    // Target ~3 seconds for full text, min 3 chars/frame
    const charsPerFrame = Math.max(3, Math.ceil(totalTextChars / (3 * 60)));

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp + delay;
      }

      if (timestamp < startTimeRef.current) {
        frameRef.current = requestAnimationFrame(animate);
        return;
      }

      if (currentTextIndex < totalTextChars) {
        const nextTextIndex = Math.min(currentTextIndex + charsPerFrame * speed, totalTextChars);
        const htmlEndPos = slicePoints[nextTextIndex];
        setDisplayedText(text.slice(0, htmlEndPos) + closingTags[nextTextIndex]);
        currentTextIndex = nextTextIndex;
        textIndexRef.current = nextTextIndex;
        frameRef.current = requestAnimationFrame(animate);
      } else {
        setDisplayedText(text);
        setIsComplete(true);
        onCompleteRef.current?.();
      }
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [text, speed, delay]);

  return {
    displayedText,
    isComplete,
    progress: totalTextCharsRef.current > 0
      ? (textIndexRef.current / totalTextCharsRef.current) * 100
      : 0,
  };
}
