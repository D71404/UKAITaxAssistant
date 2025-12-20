# TaxWhisper - UK Voice Accountant

A hackathon project combining ElevenLabs voice AI, Google Cloud Vertex AI, and Supabase for a UK tax assistant.

## Tech Stack

- **Frontend**: React + Tailwind CSS + Lucide Icons
- **Backend**: Supabase (Auth, Postgres DB, Edge Functions, pgvector)
- **AI**: Google Vertex AI (text-embedding-004 + Gemini 1.5 Flash)
- **Voice**: ElevenLabs Conversational AI

## Project Structure

```
/app
├── frontend/                 # React application
│   ├── src/
│   │   ├── components/
│   │   │   └── TaxDashboard.jsx   # Main dashboard component
│   │   ├── lib/
│   │   │   └── supabase.js        # Supabase client & API helpers
│   │   └── App.js
│   ├── .env.local              # Your credentials (gitignored)
│   └── .env.example            # Template for credentials
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql  # Database schema with RLS
│   │   └── 002_seed_data.sql       # UK tax deadlines & sample data
│   └── functions/
│       └── ask-accountant/
│           └── index.ts            # Deno Edge Function for RAG
└── docs/
    └── ELEVENLABS_SYSTEM_PROMPT.md  # Voice agent configuration
```

## Setup Instructions

### 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_seed_data.sql`
3. Copy your project URL and anon key from **Settings > API**

### 2. Frontend Configuration

```bash
cd frontend
cp .env.example .env.local
# Edit .env.local with your Supabase credentials
yarn install
yarn start
```

### 3. Edge Function Deployment

```bash
# Install Supabase CLI
npm install -g supabase

# Login and link project
supabase login
supabase link --project-ref your-project-ref

# Set secrets
supabase secrets set GOOGLE_SERVICE_ACCOUNT_JSON='{ your service account json }'
supabase secrets set GCP_PROJECT_ID='my-hackathon-project'
supabase secrets set GCP_REGION='us-central1'

# Deploy
supabase functions deploy ask-accountant
```

### 4. Google Cloud Setup

1. Create a GCP project
2. Enable Vertex AI API
3. Create a Service Account with Vertex AI User role
4. Download JSON key and set as `GOOGLE_SERVICE_ACCOUNT_JSON` secret

### 5. ElevenLabs Agent Setup

1. Go to [ElevenLabs Conversational AI](https://elevenlabs.io/app/conversational-ai)
2. Create a new agent
3. Paste the system prompt from `docs/ELEVENLABS_SYSTEM_PROMPT.md`
4. Configure the `askAccountant` function to call your Edge Function
5. Copy the Agent ID to your `.env.local`

## Features

- ✅ **Personal vs Business Toggle**: Switch between tax profiles
- ✅ **Deadline Countdown**: Color-coded urgency (red < 30 days)
- ✅ **Expense Tracking**: Deductible/non-deductible badges
- ✅ **AI Chat**: RAG-powered tax advice with HMRC citations
- ✅ **Voice Interface**: ElevenLabs conversational AI (when configured)

## Database Schema

- `profiles`: User tax profiles (personal/business)
- `expenses`: Tracked expenses with deductibility status
- `deadlines`: UK tax filing deadlines
- `hmrc_knowledge`: RAG knowledge base with vector embeddings
- `chat_history`: Conversation logs (optional)

## API Endpoints

### Edge Function: `ask-accountant`

```typescript
POST /functions/v1/ask-accountant
{
  "query": "Can I claim home office expenses?",
  "profile_id": "uuid-here"
}

// Response
{
  "answer": "According to BIM37000...",
  "profile_type": "personal",
  "sources": ["BIM37000"],
  "upcoming_deadlines": [...]
}
```

## License

MIT - Hackathon Project 2025
