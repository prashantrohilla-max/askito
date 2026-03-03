// =============================================================================
// Cloudflare Workflow: Process Content with AI
// =============================================================================
// Orchestrates the AI content processing pipeline:
// 1. Fetch HTML from R2
// 2. Process HTML with Google Gemini AI
// 3. Store results in database (status='processed')
// 4. Queue email notification
//
// Note: Status is set to 'processing' by queue consumer (worker.ts) BEFORE
// this workflow is triggered. KV caching happens on approval, not here.

import { WorkflowEntrypoint, WorkflowStep, WorkflowEvent } from 'cloudflare:workers';
import { GoogleGenAI, Type } from '@google/genai';
import { Client } from 'pg';
import type { JourneyStage } from '@askito/types';

type WorkflowParams = {
  contentId: string;
  widgetId: string;
  organizationId: string;
  url: string;
  htmlPath: string;
};

type AIResult = {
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
  questions: Array<{
    id: string;
    position: number;
    stage: JourneyStage;
    question: string;
    answer: string;
    cta: {
      id: string;
      headline: string;
      sub_headline: string;
      button_text: string;
      link: string;
    };
  }>;
};

type CloudflareEnv = {
  CONTENT_STORAGE: R2Bucket;
  CONTENT_CACHE: KVNamespace;
  EMAIL_QUEUE?: Queue;
  DATABASE: Hyperdrive;
  GOOGLE_GEMINI_API_KEY?: string;
};

export class ContentProcessingWorkflow extends WorkflowEntrypoint<
  CloudflareEnv,
  WorkflowParams
> {
  async run(event: WorkflowEvent<WorkflowParams>, step: WorkflowStep) {
    const { contentId, widgetId, organizationId, url, htmlPath } = event.payload;

    console.log(`[Workflow] Processing content: ${contentId}`);

    try {
      // Note: Status is already set to 'processing' by the queue consumer (worker.ts)
      // before the workflow is triggered. No need to update it again here.

      // Step 1: Fetch HTML from R2 and process with Google Gemini
      // (combined into one step to avoid persisting large HTML in workflow state)
      const aiResult = await step.do('process-with-ai',
        {
          retries: {
            limit: 3,
            delay: '10 seconds',
            backoff: 'exponential',
          },
          timeout: '5 minutes',
        },
        async () => {
          const object = await this.env.CONTENT_STORAGE.get(htmlPath);
          if (!object) {
            throw new Error('HTML content not found in R2');
          }

          const html = await object.text();
          // TODO(security): Enforce a size limit (e.g. 500KB) before passing to Gemini.
          // Unbounded HTML can exceed the model's context window, waste tokens, and
          // consume excessive worker memory/CPU.
          console.log(`[Workflow] HTML fetched from R2: ${htmlPath}, length: ${html.length}`);

          const result = await processWithGemini(html, url, this.env);
          console.log(`[Workflow] AI processing completed: ${contentId}`);
          return result;
        }
      );

      // Step 3: Store results in database (status = 'processed', awaiting user approval)
      await step.do('store-results', async () => {
        const client = new Client({
          connectionString: this.env.DATABASE.connectionString,
          connectionTimeoutMillis: 5000,
          query_timeout: 10000,
        });
        await client.connect();

        try {
          await client.query(
            'UPDATE content SET result = $1, status = $2, processed_at = NOW(), updated_at = NOW() WHERE id = $3',
            [JSON.stringify(aiResult), 'processed', contentId]
          );
        } finally {
          await client.end();
        }

        console.log(`[Workflow] Results stored in database (awaiting approval): ${contentId}`);
      });

      // Note: KV caching happens when content is approved (goes live), not here

      // Step 4: Send completion notification (queued)
      await step.do('queue-notification', async () => {
        if (this.env.EMAIL_QUEUE) {
          try {
            await this.env.EMAIL_QUEUE.send({
              type: 'content_completed',
              contentId,
              widgetId,
              organizationId,
              url,
            });

            console.log(`[Workflow] Email notification queued: ${contentId}`);
          } catch (error) {
            console.error(`[Workflow] Failed to queue email:`, error);
            // Don't fail workflow if email fails
          }
        }
      });

      console.log(`[Workflow] Processing completed successfully: ${contentId}`);

      return {
        success: true,
        contentId,
        status: 'processed',
      };

    } catch (error) {
      // Mark content as failed in database
      await step.do('mark-as-failed', async () => {
        const client = new Client({
          connectionString: this.env.DATABASE.connectionString,
          connectionTimeoutMillis: 5000,
          query_timeout: 10000,
        });
        await client.connect();

        try {
          const rawMessage = error instanceof Error ? error.message : 'Unknown error';
          const safeMessage = rawMessage.slice(0, 200);
          await client.query(
            'UPDATE content SET status = $1, error_message = $2, processed_at = NOW() WHERE id = $3',
            ['failed', safeMessage, contentId]
          );
        } finally {
          await client.end();
        }

        console.log(`[Workflow] Marked content as failed in database: ${contentId}`);
      });

      // Re-throw to mark workflow as failed
      throw error;
    }
  }
}

// =============================================================================
// Google Gemini AI Processing (using @google/genai SDK)
// =============================================================================

// Module-level cache for GoogleGenAI client (persists across requests within the same isolate)
let _cachedAI: GoogleGenAI | undefined;
let _cachedApiKey: string | undefined;

function getAIClient(apiKey: string): GoogleGenAI {
  if (_cachedAI && _cachedApiKey === apiKey) return _cachedAI;
  _cachedAI = new GoogleGenAI({ apiKey });
  _cachedApiKey = apiKey;
  return _cachedAI;
}

async function processWithGemini(
  html: string,
  url: string,
  env: CloudflareEnv
): Promise<AIResult> {
  const apiKey = env.GOOGLE_GEMINI_API_KEY;

  if (!apiKey) {
    console.warn('GOOGLE_GEMINI_API_KEY not configured, using mock data');
    return generateMockResult(url);
  }

  const ai = getAIClient(apiKey);

const prompt = `
You are an expert at content marketing and content analysis.
You are going to analyze given webpage HTML and generate a conversion-focused content for an engagement and conversion widget.

PART 1: STRATEGIC ANALYSIS
Analyze the provided HTML to identify:
1. Content Type & Goal: What is this page trying to communicate and achieve?
2. Brand Voice: What is the specific tone, style, and language used?
3. Overall Stage: What is the overall Customer Journey Stage that the content is targeting (awareness, consideration, decision, retention, advocacy)?

PART 2: CONTENT GENERATION
Based on the analysis, generate the following:

1. SUMMARY (Max 250 words)
- Concise overview distilling contents core, featuring a compelling Introduction/Context, clearly stated Problem/Opportunity, proposed solution, key findings/benefits, and specific recommendations/call to Action.
- Constraint: Do NOT include any <a> tags or links in the summary text. Summary should match brand voice.

2. 3 FAQs (The Mini-Funnel)**
You must generate exactly 3 questions, one for each stage of the Customer Journey, regardless of the page's overall intent.
An ideal FAQ question should be phrased from the user's perspective, using clear, jargon-free language that mirrors their natural search intent for the content of the page.
The accompanying answer must be direct and concise, utilizing an "inverted pyramid" structure that prioritizes the most critical information or a definitive "yes/no" at the very beginning.
- FAQ 1 (Awareness Stage): (Educational).
- FAQ 2 (Consideration Stage): (Evaluation).
- FAQ 3 (Decision Stage): (Objection handling/Closing).
- Constraint:** Answers must match Brand Voice. Do NOT include any <a> tags or links in the answer text.

3. CONTEXTUAL CTAs (One per FAQ)
For EACH of the 3 FAQs, generate a specific CTA Object tailored to that stage:
- Awareness CTA: Soft action (e.g., "Learn More").
- Consideration CTA: Medium action (e.g., "See Features").
- Decision CTA: Hard action (e.g., "Get Started").
- Note: If links are limited, use the same URL but change the Headline/Button Text to match the stage.*

**FORMATTING RULES**
- Output must be valid JSON.
- Use ONLY these tags for text: <p>, <br>, <strong>, <em>, <b>, <ul>, <ol>, <li>, <dl>, <dt>, <dd>, <i>, <small>, <mark>.

**HTML CONTENT:**
${html}
`;
// TODO(perf): Strip non-visible content (script, style, nav, footer, header, svg tags
// and their contents, plus HTML attributes) before interpolating. Visible text is
// typically 5-15% of raw HTML — stripping the rest cuts token cost and latency by 80-90%.
// TODO(security): Prompt injection — raw HTML is interpolated directly into the prompt.
// A malicious page can embed adversarial instructions (e.g. in HTML comments) to
// manipulate AI output (phishing links in CTAs, offensive content in summaries).
// Mitigations: strip comments/script/style tags, extract visible text only, and
// validate that CTA links belong to the original page's domain.

try {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt, // Single prompt string
    config: {
      temperature: 0.2,
      maxOutputTokens: 10000,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          meta: {
            type: Type.OBJECT,
            description: 'Strategic analysis of the page context.',
            properties: {
              content_type: {
                type: Type.STRING,
                description: 'The type of content (e.g., Blog Post, Landing Page).',
              },
              overall_stage: {
                type: Type.STRING,
                enum: ['Awareness', 'Consideration', 'Decision'],
                description: 'The overall customer journey stage of the page itself.',
              },
              primary_goal: {
                type: Type.STRING,
                description: 'What the page is trying to communicate and achieve.',
              },
              brand_voice: {
                type: Type.STRING,
                description: 'Brief description of the detected voice.',
              },
            },
          },
          summary: {
            type: Type.STRING,
            description: 'A concise, actionable summary (max 250 words) matching page voice. HTML tags allowed (except <a>).',
          },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: {
                  type: Type.STRING,
                  enum: ['Awareness', 'Consideration', 'Decision'],
                  description: 'The journey stage this specific question targets.',
                },
                question: {
                  type: Type.STRING,
                  description: 'A short, single-topic question.',
                },
                answer: {
                  type: Type.STRING,
                  description: 'A helpful answer matching page voice. HTML tags allowed (except <a>).',
                },
                cta: {
                  type: Type.OBJECT,
                  description: 'The specific conversion action for this FAQ stage.',
                  properties: {
                    headline: {
                      type: Type.STRING,
                      description: 'Action-oriented headline matching the stage.',
                    },
                    sub_headline: {
                      type: Type.STRING,
                      description: 'Persuasive supporting text.',
                    },
                    button_text: {
                      type: Type.STRING,
                      description: 'The text for the button.',
                    },
                    link: {
                      type: Type.STRING,
                      description: 'The exact destination URL found in the HTML.',
                    },
                  },
                  propertyOrdering: ['headline', 'sub_headline', 'button_text', 'link'],
                },
              },
              propertyOrdering: ['stage', 'question', 'answer', 'cta'],
            },
            description: 'Exactly 3 FAQs (awareness, consideration, decision), each with a nested CTA.',
          },
        },
        propertyOrdering: ['meta', 'summary', 'questions'],
      },
    },
  });

    // With responseSchema, response.text is guaranteed valid JSON
    const text = response.text;
    if (!text) {
      throw new Error('Gemini returned empty response');
    }
    const result = JSON.parse(text);

    // TODO(security): Validate AI output before storage.
    // 1. Stored XSS — sanitize HTML in summary/answer fields with an allowlist
    //    (e.g. DOMPurify). The prompt permits <p>, <strong>, etc. but the model
    //    may return <script>, <img onerror=...>, or <a href="javascript:...">.
    // 2. Schema validation — enforce expected shape, max string lengths, and
    //    verify CTA link fields are valid URLs.
    return enrichAIResult(result);
  } catch (error) {
    console.error('Gemini API error:', error);
    throw error;
  }
}

/**
 * Generate a short unique ID
 */
function generateId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return `${prefix}_${Array.from(bytes, b => chars[b % chars.length]).join('')}`;
}

/**
 * Enrich raw Gemini response with IDs and positions
 */
function enrichAIResult(rawResult: {
  meta?: {
    content_type?: string;
    overall_stage?: string;
    primary_goal?: string;
    brand_voice?: string;
  };
  summary?: string;
  questions?: Array<{
    stage?: string;
    question: string;
    answer: string;
    cta?: { headline?: string; sub_headline?: string; button_text?: string; link?: string };
  }>;
}): AIResult {
  return {
    meta: {
      id: generateId('meta'),
      content_type: rawResult.meta?.content_type || '',
      overall_stage: (rawResult.meta?.overall_stage as JourneyStage) || 'awareness',
      primary_goal: rawResult.meta?.primary_goal || '',
      brand_voice: rawResult.meta?.brand_voice || '',
    },
    summary: {
      id: generateId('sum'),
      content: rawResult.summary || '',
    },
    questions: (rawResult.questions || []).map((q, index) => ({
      id: generateId('faq'),
      position: index,
      stage: (q.stage as JourneyStage) || 'awareness',
      question: q.question,
      answer: q.answer,
      cta: {
        id: generateId('cta'),
        headline: q.cta?.headline || '',
        sub_headline: q.cta?.sub_headline || '',
        button_text: q.cta?.button_text || '',
        link: q.cta?.link || '',
      },
    })),
  };
}

/**
 * Generate mock AI result for development/fallback
 */
function generateMockResult(url: string): AIResult {
  return enrichAIResult({
    meta: {
      content_type: 'Article',
      overall_stage: 'awareness',
      primary_goal: 'Educate readers about key concepts and provide valuable information.',
      brand_voice: 'Professional and informative',
    },
    summary: `This page provides valuable insights and information. The content covers key topics that readers will find engaging and useful. Learn more by exploring the full article.`,
    questions: [
      {
        stage: 'awareness',
        question: 'What is this page about?',
        answer: 'This page discusses important concepts and provides detailed information on the subject matter.',
        cta: {
          headline: 'Curious to Learn More?',
          sub_headline: 'Explore our knowledge base for deeper insights.',
          button_text: 'Learn More',
          link: url,
        },
      },
      {
        stage: 'consideration',
        question: 'How does this compare to alternatives?',
        answer: 'This solution offers unique advantages including ease of use, comprehensive features, and reliable support.',
        cta: {
          headline: 'See How It Works',
          sub_headline: 'Discover the features that set us apart.',
          button_text: 'View Features',
          link: url,
        },
      },
      {
        stage: 'decision',
        question: 'How do I get started?',
        answer: 'Getting started is easy. Sign up for a free account and you can begin exploring immediately.',
        cta: {
          headline: 'Ready to Get Started?',
          sub_headline: 'Join thousands of satisfied users today.',
          button_text: 'Start Free Trial',
          link: url,
        },
      },
    ],
  });
}
