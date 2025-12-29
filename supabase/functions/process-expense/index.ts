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
    // 1. Parse and LOG the incoming JSON (Critical for debugging)
    const body = await req.json();
    console.log("INCOMING REQUEST BODY:", JSON.stringify(body));

    // 2. Flexible Extraction: Check for multiple common field names
    const text_input = body.text_input || body.message || body.query || body.content || body.text;
    
    // Fallback: If no profile_id is sent, use a placeholder or handle explicitly
    const profile_id = body.profile_id || body.user_id || body.userId;

    if (!text_input) {
      console.error("Missing text input. Body received:", body);
      throw new Error(`Missing text input. I received keys: ${Object.keys(body).join(", ")}`);
    }
    
    if (!profile_id) {
       console.error("Missing profile_id. Body received:", body);
       throw new Error("Missing profile_id. Please ensure the user is logged in or an ID is passed.");
    }

    // 3. Setup Supabase Client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 4. Extraction Logic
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

    // 5. Insert into the Database
    const { data, error } = await supabase
      .from('expenses')
      .insert([
        {
          user_id: profile_id,
          profile_id: profile_id,
          description: text_input,
          amount: amount,
          category: category,
          date: new Date().toISOString().split('T')[0], // Format as YYYY-MM-DD for DATE column
          tax_deductible_status: true
        }
      ])
      .select();

    if (error) {
        console.error("Supabase Insert Error:", error);
        throw error;
    }

    // 6. Success Response
    const responseText = `I have logged that expense. £${amount} for ${category} has been saved to your dashboard.`;

    return new Response(JSON.stringify({ message: responseText, success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Function Error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});