# Askito Content Processing Worker

A Cloudflare Workers-based AI content processing engine that analyzes webpage HTML using Google Gemini AI.

## Overview

This worker:
1. **Consumes Queue Messages** - Listens to the `content-processing` queue for content processing requests
2. **Orchestrates Workflows** - Triggers the `ContentProcessingWorkflow` to process each content item
3. **AI-Powered Analysis** - Uses Google Gemini to analyze webpage HTML and generate:
   - Strategic metadata (content type, journey stage, primary goal, brand voice)
   - Concise 250-word summary
   - 3 contextual FAQs (one per customer journey stage: Awareness, Consideration, Decision)
   - CTAs (Call-to-Actions) tailored to each stage
4. **Database Integration** - Stores results in PostgreSQL via Hyperdrive
5. **Notifications** - Queues email notifications upon completion

## Architecture

```
Queue Message (contentId)
        ↓
worker.ts (Queue Consumer)
├─ Fetch content from Postgres
├─ Validate status = 'pending'
├─ Update status to 'processing'
└─ Trigger ContentProcessingWorkflow
        ↓
processContent.ts (Workflow)
├─ Step 1: Fetch HTML from R2
├─ Step 2: Process with Google Gemini AI
├─ Step 3: Store results in DB (status='processed')
└─ Step 4: Queue email notification
```

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Secrets

```bash
wrangler secret put GOOGLE_GEMINI_API_KEY
```

### 3. Deploy

```bash
npm run deploy
```

## Development

```bash
npm run dev
```

## Cloudflare Bindings

| Binding | Type | Description |
|---------|------|-------------|
| `DATABASE` | Hyperdrive | PostgreSQL connection via Neon |
| `CONTENT_STORAGE` | R2 | HTML file storage |
| `CONTENT_CACHE` | KV | Content caching |
| `EMAIL_QUEUE` | Queue | Email notification queue |
| `CONTENT_WORKFLOW` | Workflow | AI processing workflow |

## Queue Configuration

- **Consumer**: `content-processing` queue
  - Max batch size: 10 messages
  - Max batch timeout: 30 seconds
  - Max retries: 3 (exponential backoff)
  - Dead-letter queue: `content-processing-dlq`

## Content Status Lifecycle

```
pending → processing → processed → live
                    ↘ failed
                    ↘ ignored
```

## Project Structure

```
askito-content-processing/
├── src/
│   ├── worker.ts         # Queue consumer entry point
│   ├── processContent.ts # AI workflow implementation
│   └── schema.ts         # Drizzle database schema
├── wrangler.jsonc        # Cloudflare Workers config
├── package.json          # Dependencies
├── tsconfig.json         # TypeScript config
└── README.md             # This file
```
