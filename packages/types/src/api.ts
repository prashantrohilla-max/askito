import type { AIResult } from './content';

export interface CheckContentRequest {
  widgetId: string;
  url: string;
}

export interface CheckContentResponse {
  status: 'live' | 'not_found' | 'pending' | 'processing' | 'processed' | 'excluded';
  cached?: boolean;
  data?: ContentData;
  message?: string;
  contentId?: string;
}

export interface ContentData {
  contentId: string;
  url: string;
  title: string;
  wordCount?: number;
  result: AIResult;
  processedAt?: string;
}

export interface ProcessContentRequest {
  widgetId: string;
  url: string;
  html: string;
  title?: string;
}

export interface ProcessContentResponse {
  success: boolean;
  contentId: string;
  status: 'completed' | 'queued' | 'processing';
  message: string;
}

export interface AnalyticsEventPayload {
  widgetId: string;
  contentId?: string;
  eventType: 'widget_loaded' | 'widget_interaction' | 'widget_conversion';
  sessionId: string;
  userId?: string;
  eventData?: Record<string, unknown>;
}

export interface ContentQueueMessage {
  contentId: string;
  widgetId: string;
  organizationId: string;
  url: string;
  urlHash: string;
  html: string;
  title: string;
  requestId?: string;
}
