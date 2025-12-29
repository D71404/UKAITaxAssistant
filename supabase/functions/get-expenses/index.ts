import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { profile_id, category, date_from, date_to } = await req.json();

    if (!profile_id) {
      throw new Error("Missing profile_id - user must be authenticated");
    }

    // Setup Supabase Client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Build query
    let query = supabase
      .from('expenses')
      .select('*')
      .eq('user_id', profile_id)
      .order('created_at', { ascending: false });

    // Optional filters
    if (category) {
      query = query.eq('category', category);
    }
    if (date_from) {
      query = query.gte('created_at', date_from);
    }
    if (date_to) {
      query = query.lte('created_at', date_to);
    }

    const { data: expenses, error } = await query;

    if (error) throw error;

    // Calculate totals
    const total = expenses?.reduce((sum, exp) => sum + (exp.amount_gross || 0), 0) || 0;
    const count = expenses?.length || 0;

    // Group by category
    const byCategory: Record<string, number> = {};
    expenses?.forEach((exp) => {
      const cat = exp.category || 'Uncategorized';
      byCategory[cat] = (byCategory[cat] || 0) + (exp.amount_gross || 0);
    });

    // Recent expenses (last 5)
    const recent = expenses?.slice(0, 5).map((exp) => ({
      description: exp.description,
      amount: exp.amount_gross,
      category: exp.category,
      date: exp.created_at,
    }));

    return new Response(JSON.stringify({
      success: true,
      total_spent: total,
      expense_count: count,
      by_category: byCategory,
      recent_expenses: recent,
      currency: "GBP"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("get-expenses error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
