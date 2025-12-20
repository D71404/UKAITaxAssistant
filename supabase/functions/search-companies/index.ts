// search-companies - Supabase Edge Function
// Handles both "Search by Name" and "Get Company Profile"

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  query?: string;           // Used for searching
  company_number?: string;  // Used for fetching full profile
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

  try {
    const { query, company_number }: RequestBody = await req.json();
    const apiKey = Deno.env.get("COMPANIES_HOUSE_API_KEY");

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "API Key missing" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const authHeader = "Basic " + btoa(`${apiKey}:`);

    // MODE 1: GET FULL PROFILE (If company_number is provided)
    if (company_number) {
      console.log(`Fetching profile for: ${company_number}`);
      const profileUrl = `https://api.company-information.service.gov.uk/company/${company_number}`;
      
      const response = await fetch(profileUrl, {
        headers: { "Authorization": authHeader, "Accept": "application/json" }
      });

      if (!response.ok) throw new Error("Failed to fetch profile");
      
      const data = await response.json();
      
      return new Response(JSON.stringify({
        company_name: data.company_name,
        company_number: data.company_number,
        registered_office_address: data.registered_office_address,
        
        // FIX 1: Ensure this uses 'data', not 'fullProfile'
        date_of_creation: data.date_of_creation,
        
        // FIX 2: Redundant helper field (optional, but good for UI consistency)
        incorporationDate: data.date_of_creation || "N/A",

        sic_codes: data.sic_codes || [],
        primary_sic_code: (data.sic_codes && data.sic_codes[0]) || "N/A",
        accounts_next_due: data.accounts?.next_accounts?.due_on || null,
        confirmation_statement_next_due: data.confirmation_statement?.next_due || null,
        company_status: data.company_status
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }


    // MODE 2: SEARCH (If query is provided)
    if (query) {
      console.log(`Searching for: ${query}`);
      const searchUrl = `https://api.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(query)}&items_per_page=10`;
      
      const response = await fetch(searchUrl, {
        headers: { "Authorization": authHeader, "Accept": "application/json" }
      });

      if (!response.ok) throw new Error("Failed to search");
      
      const data = await response.json();
      
      // Return list for dropdown
      const items = (data.items || []).map((item: any) => ({
        company_name: item.title,
        company_number: item.company_number,
        address_snippet: item.address_snippet,
        description: item.description // e.g., "12345678 - Incorporated on..."
      }));

      return new Response(JSON.stringify({ items }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Invalid request" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});