export type JourneyStage = 'awareness' | 'consideration' | 'decision';

export type ContentStatus = 'pending' | 'processing' | 'processed' | 'live' | 'ignored' | 'failed';

export interface CTA {
  id: string;
  headline: string;
  sub_headline: string;
  button_text: string;
  link: string;
}

export interface Question {
  id: string;
  position: number;
  stage: JourneyStage;
  question: string;
  answer: string;
  cta: CTA;
}

export interface AIResult {
  meta: {
    id: string;
    content_type: string;
    overall_stage: JourneyStage;
    primary_goal: string;
    brand_voice: string;
  };
  summary: {
    id: string;
    content: string;
  };
  questions: Question[];
}
