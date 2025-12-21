// search-companies - Supabase Edge Function
// Handles "Search by Name", "Get Company Profile", and "Get Filing History"

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  query?: string;           // Used for searching
  company_number?: string;  // Used for fetching full profile
  get_filing_history?: boolean; // Used to fetch filing history
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

  try {
    const { query, company_number, get_filing_history }: RequestBody = await req.json();
    const apiKey = Deno.env.get("COMPANIES_HOUSE_API_KEY");

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "API Key missing" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const authHeader = "Basic " + btoa(`${apiKey}:`);

    // MODE 3: GET FILING HISTORY (If company_number and get_filing_history are provided)
    if (company_number && get_filing_history) {
      console.log(`Fetching filing history for: ${company_number}`);
      const filingUrl = `https://api.company-information.service.gov.uk/company/${company_number}/filing-history?items_per_page=20`;
      
      const response = await fetch(filingUrl, {
        headers: { "Authorization": authHeader, "Accept": "application/json" }
      });

      if (!response.ok) throw new Error("Failed to fetch filing history");
      
      const data = await response.json();
      
      // Map filing history to a cleaner format
      const filings = (data.items || []).map((item: any) => ({
        date: item.date,
        type: item.type,
        description: item.description,
        category: item.category,
        action_date: item.action_date,
        paper_filed: item.paper_filed || false,
      }));

      return new Response(JSON.stringify({ 
        filings,
        total_count: data.total_count || filings.length
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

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