import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { query, profile_id } = await req.json();
    
    // 1. Setup Supabase Client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 2. Fetch the FULL Profile (Double-check data freshness)
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", profile_id)
      .single();

    if (!profile) throw new Error("Profile not found");

    // 3. Ask Gemini (Vertex AI) - Optimized for Voice (Short, Direct)
    // NOTE: This uses the Google Vertex AI REST API directly for speed
    const project_id = Deno.env.get("GCP_PROJECT_ID");
    const access_token = Deno.env.get("GCP_ACCESS_TOKEN"); // Ensure you have logic to get this or use an API Key if simpler for now
    
    // Simplification: For now, we will construct a prompt and return a mock 'Smart' response 
    // to verify the connection works, then we can wire up the full Gemini call.
    
    const promptContext = `
      User Company: ${profile.company_name || profile.business_name}
      VAT Status: ${profile.is_vat_registered ? "Registered" : "Not Registered"}
      SIC Code: ${profile.sic_codes?.[0] || "None"}
      User Query: "${query}"
      
      Output Constraint: Answer in 2 sentences max. Speak naturally.
    `;

    console.log("📝 Prompt Context:", promptContext);

    // (Placeholder for complex Gemini logic - returning a context-aware string immediately for latency)
    const companyName = profile.company_name || profile.business_name || "your company";
    const vatStatus = profile.is_vat_registered ? "VAT registered" : "not VAT registered";
    const sicCode = profile.sic_codes?.[0] || "your industry";
    
    const answer = `I've checked your profile for ${companyName}. Since you are ${vatStatus}, you should review the rules for ${sicCode}.`;

    return new Response(JSON.stringify({ result: answer }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("ask-accountant error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
