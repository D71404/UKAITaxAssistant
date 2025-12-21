import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

  try {
    const { query, company_number, action } = await req.json();
    const apiKey = Deno.env.get("COMPANIES_HOUSE_API_KEY");
    const authHeader = "Basic " + btoa(`${apiKey}:`);

    // MODE 1: GET FILING HISTORY (New Feature)
    if (action === "filing_history" && company_number) {
      console.log(`Fetching filing history for: ${company_number}`);
      const url = `https://api.company-information.service.gov.uk/company/${company_number}/filing-history?items_per_page=5`;
      
      const response = await fetch(url, { headers: { "Authorization": authHeader } });
      if (!response.ok) throw new Error("Failed to fetch filing history");
      
      const data = await response.json();
      return new Response(JSON.stringify({ items: data.items || [] }), { 
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }

    // MODE 2: GET FULL PROFILE
    if (company_number && !action) {
      const profileUrl = `https://api.company-information.service.gov.uk/company/${company_number}`;
      const response = await fetch(profileUrl, { headers: { "Authorization": authHeader } });
      const data = await response.json();
      
      return new Response(JSON.stringify({
        company_name: data.company_name,
        company_number: data.company_number,
        registered_office_address: data.registered_office_address,
        date_of_creation: data.date_of_creation,
        incorporationDate: data.date_of_creation || "N/A",
        sic_codes: data.sic_codes || [],
        accounts_next_due: data.accounts?.next_accounts?.due_on || null,
        confirmation_statement_next_due: data.confirmation_statement?.next_due || null,
        company_status: data.company_status
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // MODE 3: SEARCH
    if (query) {
      const searchUrl = `https://api.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(query)}&items_per_page=10`;
      const response = await fetch(searchUrl, { headers: { "Authorization": authHeader } });
      const data = await response.json();
      const items = (data.items || []).map((item: any) => ({
        company_name: item.title,
        company_number: item.company_number,
        address_snippet: item.address_snippet,
        description: item.description 
      }));
      return new Response(JSON.stringify({ items }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Invalid parameters" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
