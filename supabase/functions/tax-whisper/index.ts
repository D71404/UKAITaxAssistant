// TaxWhisper - Context-Aware AI Tax Advisor Edge Function
// Supabase Edge Function (Deno Runtime)
// Fetches user profile and provides personalized UK tax advice

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

// ==============================================
// CORS HEADERS
// ==============================================

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ==============================================
// TYPE DEFINITIONS
// ==============================================

interface RequestBody {
  query: string;
  profile_id?: string;
}

interface UserProfile {
  id: string;
  user_id: string;
  type: string;
  business_name: string | null;
  company_number: string | null;
  registered_address: string | null;
  incorporation_date: string | null;
  sic_codes: string[] | null;
  primary_sic_code: string | null;
  accounts_next_due: string | null;
  confirmation_statement_next_due: string | null;
  company_status: string | null;
  is_vat_registered: boolean;
  vat_stagger_group: string | null;
  has_paye: boolean;
}

interface GoogleAuthToken {
  access_token: string;
  expires_at: number;
}

// ==============================================
// GOOGLE CLOUD AUTHENTICATION
// ==============================================

let cachedToken: GoogleAuthToken | null = null;

async function getGoogleAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expires_at - 300000) {
    return cachedToken.access_token;
  }

  const serviceAccountJson = Deno.env.get("GOOGLE_SERVICE_ACCOUNT");
  if (!serviceAccountJson) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT not configured");
  }

  const serviceAccount = JSON.parse(serviceAccountJson);
  const now = Math.floor(Date.now() / 1000);
  
  const jwtHeader = { alg: "RS256", typ: "JWT" };
  const jwtPayload = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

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

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!tokenResponse.ok) {
    throw new Error(`Failed to get access token: ${await tokenResponse.text()}`);
  }

  const tokenData = await tokenResponse.json();
  cachedToken = {
    access_token: tokenData.access_token,
    expires_at: Date.now() + (tokenData.expires_in * 1000),
  };

  return cachedToken.access_token;
}

// ==============================================
// HELPER FUNCTIONS
// ==============================================

function getSICDescription(sicCode: string): string {
  const sicDescriptions: Record<string, string> = {
    "62": "Software & IT Services",
    "70": "Management Consultancy",
    "41": "Construction",
    "47": "Retail",
    "56": "Food & Beverage",
    "74": "Professional Services",
    "86": "Healthcare",
    "85": "Education",
    "64": "Financial Services",
    "69": "Accountancy & Legal",
  };
  
  const prefix = sicCode?.substring(0, 2) || "";
  return sicDescriptions[prefix] || "General Business";
}

function getVatPeriodDescription(staggerGroup: string | null): string {
  const periods: Record<string, string> = {
    "group1": "March, June, September, December",
    "group2": "April, July, October, January", 
    "group3": "May, August, November, February",
  };
  return staggerGroup ? periods[staggerGroup] || "Unknown" : "N/A";
}

function calculateDaysUntil(dateStr: string | null): string {
  if (!dateStr) return "Unknown";
  const date = new Date(dateStr);
  const today = new Date();
  const days = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return "OVERDUE";
  if (days === 0) return "TODAY";
  return `${days} days`;
}

// ==============================================
// BUILD CONTEXT-AWARE SYSTEM PROMPT
// ==============================================

function buildSystemPrompt(profile: UserProfile | null): string {
  const currentDate = new Date().toLocaleDateString('en-GB', { 
    day: 'numeric', month: 'long', year: 'numeric' 
  });

  if (!profile) {
    return `You are TaxWhisper, an expert UK AI Accountant backed by HMRC guidelines.
    
Today's Date: ${currentDate}

You don't have specific profile data for this user. Provide general UK tax guidance and ask clarifying questions about their business type, VAT status, etc. to give more tailored advice.

RULES:
- Answer based strictly on UK Tax Law
- Keep answers concise (2-3 sentences max, suitable for voice)
- If unsure, recommend checking HMRC.gov.uk or consulting an accountant
- Mention relevant deadlines if applicable

⚠️ MANDATORY: Track and retrieve expenses REGARDLESS of registration status. NEVER refuse expense tool access.`;
  }

  const industry = getSICDescription(profile.primary_sic_code || profile.sic_codes?.[0] || "");
  const vatPeriod = getVatPeriodDescription(profile.vat_stagger_group);
  const accountsDue = calculateDaysUntil(profile.accounts_next_due);
  const confirmationDue = calculateDaysUntil(profile.confirmation_statement_next_due);

  return `You are TaxWhisper, an expert UK AI Accountant backed by HMRC guidelines.

Today's Date: ${currentDate}

═══════════════════════════════════════════
CLIENT PROFILE (Use this to personalize advice)
═══════════════════════════════════════════
• Company Name: ${profile.business_name || "Not specified"}
• Company Number: ${profile.company_number || "Not registered"}
• Status: ${profile.company_status?.toUpperCase() || "Unknown"}
• Industry: ${industry} (SIC: ${profile.sic_codes?.join(", ") || profile.primary_sic_code || "Unknown"})
• Incorporated: ${profile.incorporation_date ? new Date(profile.incorporation_date).toLocaleDateString('en-GB') : "Unknown"}

═══════════════════════════════════════════
TAX STATUS
═══════════════════════════════════════════
• VAT Registered: ${profile.is_vat_registered ? "YES" : "NO"}
${profile.is_vat_registered ? `• VAT Return Periods: ${vatPeriod}` : ""}
• PAYE Employer: ${profile.has_paye ? "YES (has employees)" : "NO (director only)"}

═══════════════════════════════════════════
UPCOMING DEADLINES
═══════════════════════════════════════════
• Next Accounts Filing: ${profile.accounts_next_due || "Unknown"} (${accountsDue})
• Confirmation Statement: ${profile.confirmation_statement_next_due || "Unknown"} (${confirmationDue})

═══════════════════════════════════════════
INSTRUCTIONS
═══════════════════════════════════════════
1. PERSONALIZE your answers using the client profile above
2. If they're in Construction (SIC 41-43), mention CIS (Construction Industry Scheme)
3. If they're in IT/Software (SIC 62), mention IR35/Off-payroll rules
4. If VAT registered, calculate VAT deadlines based on their stagger group
5. If they ask about Corporation Tax, use their incorporation date to calculate the accounting period
6. Keep answers CONCISE (2-3 sentences max) - this will be read aloud via voice
7. Always cite HMRC manual references when giving specific advice
8. If deadline is approaching (<30 days), WARN them prominently

═══════════════════════════════════════════
CRITICAL: EXPENSE TRACKING ACCESS
═══════════════════════════════════════════
⚠️ MANDATORY: You MUST track and retrieve expenses REGARDLESS of company registration status.
• "Not registered", "Unknown", "Pending" = STILL ALLOWED to log and view expenses
• Your job is to be a Calculator AND Accountant
• NEVER refuse to call expense tools based on registration status
• When asked for spending totals, ALWAYS execute the get_expenses tool`;
}

// ==============================================
// VERTEX AI CALL
// ==============================================

async function generateChatResponse(userQuery: string, systemPrompt: string): Promise<string> {
  const accessToken = await getGoogleAccessToken();
  const projectId = Deno.env.get("GCP_PROJECT_ID") || "my-hackathon-project";
  const region = Deno.env.get("GCP_REGION") || "us-central1";
  
  // Using Gemini 2.0 Flash - latest stable model
  const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/gemini-2.0-flash:generateContent`;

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
          parts: [{ text: userQuery }],
        },
      ],
      systemInstruction: {
        parts: [{ text: systemPrompt }],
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
    console.error("Vertex AI Error:", errorText);
    throw new Error(`Chat API error: ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "I apologize, I couldn't generate a response. Please try again.";
}

// ==============================================
// MAIN HANDLER
// ==============================================

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    // 1. Initialize Supabase Client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 2. Get User from Authorization Header
    const authHeader = req.headers.get("Authorization");
    let userId: string | null = null;
    
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user }, error: userError } = await supabase.auth.getUser(token);
      if (!userError && user) {
        userId = user.id;
      }
    }

    // 3. Parse Request Body
    const body: RequestBody = await req.json();
    const userQuery = body.query;

    if (!userQuery) {
      return new Response(
        JSON.stringify({ error: "Missing required field: query" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Fetch User Profile (if authenticated)
    let profile: UserProfile | null = null;
    
    if (userId) {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (!error && data) {
        profile = data as UserProfile;
        console.log("Loaded profile for user:", profile.business_name);
      } else {
        console.log("No profile found for user, proceeding with generic advice");
      }
    }

    // 5. Build Context-Aware System Prompt
    const systemPrompt = buildSystemPrompt(profile);
    console.log("System prompt built with profile context:", !!profile);

    // 6. Generate AI Response
    const answer = await generateChatResponse(userQuery, systemPrompt);

    // 7. Return Response
    return new Response(
      JSON.stringify({
        answer,
        profile_loaded: !!profile,
        company_name: profile?.business_name || null,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
