// TaxWhisper - Ask Accountant Edge Function
// Supabase Edge Function (Deno Runtime)
// Uses Vertex AI REST API for embeddings and chat

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

// ==============================================
// TYPE DEFINITIONS
// ==============================================

interface RequestBody {
  query: string;
  profile_id: string;
}

interface GoogleAuthToken {
  access_token: string;
  expires_at: number;
}

interface HMRCDocument {
  id: number;
  content: string;
  hmrc_manual_ref: string;
  similarity: number;
}

interface Deadline {
  title: string;
  due_date: string;
  profile_type: string;
  description: string;
}

// ==============================================
// GOOGLE CLOUD AUTHENTICATION
// ==============================================

let cachedToken: GoogleAuthToken | null = null;

async function getGoogleAccessToken(): Promise<string> {
  // Return cached token if still valid (with 5 min buffer)
  if (cachedToken && Date.now() < cachedToken.expires_at - 300000) {
    return cachedToken.access_token;
  }

const serviceAccountJson = Deno.env.get("GOOGLE_SERVICE_ACCOUNT");
  if (!serviceAccountJson) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON not configured");
  }

  const serviceAccount = JSON.parse(serviceAccountJson);
  
  // Create JWT for Google OAuth
  const now = Math.floor(Date.now() / 1000);
  const jwtHeader = {
    alg: "RS256",
    typ: "JWT",
  };

  const jwtPayload = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  // Base64URL encode
  const encoder = new TextEncoder();
  const base64UrlEncode = (data: Uint8Array): string => {
    return btoa(String.fromCharCode(...data))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  };

  const headerB64 = base64UrlEncode(encoder.encode(JSON.stringify(jwtHeader)));
  const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(jwtPayload)));
  const signInput = `${headerB64}.${payloadB64}`;

  // Import private key and sign
  const pemContent = serviceAccount.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\n/g, "");
  
  const binaryKey = Uint8Array.from(atob(pemContent), (c) => c.charCodeAt(0));
  
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    encoder.encode(signInput)
  );

  const signatureB64 = base64UrlEncode(new Uint8Array(signature));
  const jwt = `${signInput}.${signatureB64}`;

  // Exchange JWT for access token
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenResponse.ok) {
    const errorText = await tokenResponse.text();
    throw new Error(`Failed to get access token: ${errorText}`);
  }

  const tokenData = await tokenResponse.json();
  
  cachedToken = {
    access_token: tokenData.access_token,
    expires_at: Date.now() + (tokenData.expires_in * 1000),
  };

  return cachedToken.access_token;
}

// ==============================================
// VERTEX AI API CALLS
// ==============================================

async function generateEmbedding(text: string): Promise<number[]> {
  const accessToken = await getGoogleAccessToken();
  const projectId = Deno.env.get("GCP_PROJECT_ID") || "my-hackathon-project";
  const region = Deno.env.get("GCP_REGION") || "us-central1";
  
  const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/text-embedding-004:predict`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      instances: [{ content: text }],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Embedding API error: ${errorText}`);
  }

  const data = await response.json();
  return data.predictions[0].embeddings.values;
}

async function generateChatResponse(prompt: string, systemInstruction: string): Promise<string> {
  const accessToken = await getGoogleAccessToken();
  const projectId = Deno.env.get("GCP_PROJECT_ID") || "my-hackathon-project";
  const region = Deno.env.get("GCP_REGION") || "us-central1";
  
  // Using Gemini 3.0 Flash for low latency
// Update this line in your code:
const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/gemini-3-flash:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 500,
        topP: 0.8,
        topK: 40,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Chat API error: ${errorText}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

// ==============================================
// MAIN HANDLER
// ==============================================

serve(async (req: Request) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  try {
    // Parse request body
    const { query, profile_id }: RequestBody = await req.json();

    if (!query || !profile_id) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: query, profile_id" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Step 1: Get user profile type
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("type, business_name")
      .eq("id", profile_id)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "Profile not found" }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    // Step 2: Generate embedding for the query
    console.log("Generating embedding for query...");
    const queryEmbedding = await generateEmbedding(query);

    // Step 3: Vector similarity search on hmrc_knowledge
    console.log("Searching HMRC knowledge base...");
    const { data: relevantDocs, error: searchError } = await supabase.rpc(
      "match_hmrc_documents",
      {
        query_embedding: queryEmbedding,
        match_count: 3,
        match_threshold: 0.5,
      }
    );

    const hmrcDocs: HMRCDocument[] = relevantDocs || [];

    // Step 4: Fetch upcoming deadlines
    console.log("Fetching upcoming deadlines...");
    const today = new Date().toISOString().split("T")[0];
    const { data: deadlines } = await supabase
      .from("deadlines")
      .select("title, due_date, profile_type, description")
      .or(`profile_type.eq.${profile.type},profile_type.eq.both`)
      .gte("due_date", today)
      .order("due_date", { ascending: true })
      .limit(3);

    const upcomingDeadlines: Deadline[] = deadlines || [];

    // Step 5: Construct the prompt
    const contextualPrompt = `
## User Query
${query}

## User Profile
- Profile Type: ${profile.type.toUpperCase()}
${profile.business_name ? `- Business Name: ${profile.business_name}` : ""}

## Relevant HMRC Tax Rules
${hmrcDocs.length > 0 
  ? hmrcDocs.map((doc, i) => `${i + 1}. [${doc.hmrc_manual_ref || "HMRC"}] ${doc.content}`).join("\n\n")
  : "No specific rules found. Provide general guidance."}

## Upcoming Tax Deadlines
${upcomingDeadlines.length > 0
  ? upcomingDeadlines.map(d => `- ${d.title}: ${d.due_date}`).join("\n")
  : "No upcoming deadlines found."}

## Instructions
Provide a helpful, concise answer suitable for voice output (under 3 sentences). Always cite HMRC manual references when available.
`;

    const systemInstruction = `You are TaxWhisper, an expert UK tax advisor specializing in HMRC regulations.

CRITICAL RULES:
1. ALWAYS check the user's profile type before answering:
   - For BUSINESS profiles: Focus on Corporation Tax, VAT, PAYE, allowable business expenses
   - For PERSONAL profiles: Focus on Income Tax, Self Assessment, personal allowances, CGT
2. ALWAYS cite the specific HMRC manual reference (e.g., "According to BIM47000...") when giving advice
3. Keep answers CONCISE (under 3 sentences) - this will be read aloud
4. If unsure, say "I recommend checking HMRC.gov.uk or consulting an accountant"
5. Never give advice outside UK tax jurisdiction
6. Mention relevant upcoming deadlines if they apply to the query`;

    // Step 6: Generate response using Gemini
    console.log("Generating AI response...");
    const answer = await generateChatResponse(contextualPrompt, systemInstruction);

    return new Response(
      JSON.stringify({
        answer,
        profile_type: profile.type,
        sources: hmrcDocs.map(d => d.hmrc_manual_ref).filter(Boolean),
        upcoming_deadlines: upcomingDeadlines,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ 
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error"
      }),
      { 
        status: 500, 
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        } 
      }
    );
  }
});
