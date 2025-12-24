import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Parse the incoming JSON from ElevenLabs
    const { text_input, profile_id } = await req.json();

    if (!text_input || !profile_id) {
      throw new Error("Missing text_input or profile_id");
    }

    // 2. Setup Supabase Client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 3. Basic Extraction Logic (Regex)
    // We extract the number for 'amount' and guess the category based on keywords.
    let amount = 0;
    let category = "General";
    let merchant = "Unknown";
    
    // Extract number (e.g. "50.00" or "50")
    const amountMatch = text_input.match(/(\d+(?:\.\d{1,2})?)/);
    if (amountMatch) {
      amount = parseFloat(amountMatch[0]);
    }

    const lowerText = text_input.toLowerCase();
    
    if (lowerText.includes("coffee") || lowerText.includes("lunch") || lowerText.includes("meal")) {
      category = "Meals";
      merchant = "Restaurant";
    } else if (lowerText.includes("laptop") || lowerText.includes("keyboard") || lowerText.includes("screen")) {
      category = "Equipment";
      merchant = "Tech Store";
    } else if (lowerText.includes("taxi") || lowerText.includes("uber") || lowerText.includes("train")) {
      category = "Travel";
      merchant = "Transport";
    }

    // 4. Insert into the Database
    const { data, error } = await supabase
      .from('expenses')
      .insert([
        {
          user_id: profile_id,
          description: text_input,
          amount_gross: amount,
          category: category,
          merchant_name: merchant,
          is_deductible: true,
          date: new Date().toISOString()
        }
      ])
      .select();

    if (error) throw error;

    // 5. Return a spoken response for the AI
    const responseText = `I have logged that expense. £${amount} for ${category} has been saved to your dashboard.`;

    return new Response(JSON.stringify({ message: responseText }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
