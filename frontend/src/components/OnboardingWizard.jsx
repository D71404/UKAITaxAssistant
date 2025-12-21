import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  PoundSterling,
  Search,
  Building2,
  MapPin,
  Calendar,
  Hash,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Briefcase,
} from 'lucide-react';

const OnboardingWizard = ({ onComplete }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [isVatRegistered, setIsVatRegistered] = useState(false);
  const [vatStaggerGroup, setVatStaggerGroup] = useState('');
  const [hasPaye, setHasPaye] = useState(false);

  // VAT Stagger Group options (HMRC standard groupings)
  const vatStaggerOptions = [
    { value: 'group1', label: 'March / June / September / December' },
    { value: 'group2', label: 'April / July / October / January' },
    { value: 'group3', label: 'May / August / November / February' },
  ];

  // Search Companies House API via Edge Function
  const handleSearch = async (query) => {
    setSearchQuery(query);
    setSearchError('');
    
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    
    try {
      // Call the Supabase Edge Function
      const { data, error } = await supabase.functions.invoke('search-companies', {
        body: { query: query.trim() },
      });

      if (error) {
        console.error('Search error:', error);
        setSearchError('Failed to search. Please try again.');
        setSearchResults([]);
        return;
      }

      // Transform results for display
      const companies = (data?.items || []).map((item) => ({
        company_number: item.company_number,
        company_name: item.company_name,
        company_status: item.company_status,
        company_type: item.company_type,
        date_of_creation: item.date_of_creation,
        registered_office_address: typeof item.registered_office_address === 'string' 
          ? item.registered_office_address 
          : formatAddress(item.registered_office_address),
        sic_codes: item.sic_codes || [],
      }));

      setSearchResults(companies);
    } catch (err) {
      console.error('Search error:', err);
      setSearchError('Search failed. Please try again.');
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  // Format address object to string
  const formatAddress = (address) => {
    if (!address) return '';
    if (typeof address === 'string') return address;
    
    const parts = [
      address.address_line_1,
      address.address_line_2,
      address.locality,
      address.postal_code,
      address.country,
    ].filter(Boolean);
    
    return parts.join(', ');
  };

  // Handle company selection - fetch full profile with SIC codes and deadlines
  const handleSelectCompany = async (company) => {
    setSearchResults([]);
    setSearchQuery(company.company_name);
    setLoading(true);

    try {
      // Fetch the FULL profile using the company number
      const { data, error } = await supabase.functions.invoke('search-companies', {
        body: { company_number: company.company_number }
      });

      console.log('Full company profile response:', data);

      if (error) {
        console.error('Failed to fetch company profile:', error);
        // Fallback to basic search result data
        setSelectedCompany(company);
        return;
      }

      // Use the full profile data with SIC codes and deadlines
      // Map all fields explicitly, checking for alternative field names
      const fullProfile = {
        company_number: data.company_number,
        company_name: data.company_name,
        company_status: data.company_status,
        company_type: data.company_type,
        // Check multiple possible field names for date of creation
        date_of_creation: data.date_of_creation || data.dateOfCreation || data.incorporation_date || data.incorporationDate || null,
        incorporationDate: data.date_of_creation || data.dateOfCreation || data.incorporation_date || data.incorporationDate || null,
        registered_office_address: data.registered_office_address,
        sic_codes: data.sic_codes || [],
        primary_sic_code: data.primary_sic_code || (data.sic_codes && data.sic_codes[0]) || null,
        accounts_next_due: data.accounts_next_due || data.accounts?.next_due || null,
        confirmation_statement_next_due: data.confirmation_statement_next_due || data.confirmation_statement?.next_due || null,
      };

      console.log('API Response data:', data);
      console.log('Mapped fullProfile:', fullProfile);

      setSelectedCompany(fullProfile);
    } catch (err) {
      console.error('Failed to fetch full company profile:', err);
      // Fallback to basic search result data
      setSelectedCompany(company);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmYes = () => {
    setStep(3);
  };

  const handleConfirmNo = () => {
    setSelectedCompany(null);
    setSearchQuery('');
    setStep(1);
  };

  const handleComplete = async () => {
    // Validate VAT stagger group if VAT registered
    if (isVatRegistered && !vatStaggerGroup) {
      alert('Please select your VAT stagger group before continuing.');
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create profile in Supabase with all company details
      const { error } = await supabase.from('profiles').insert({
        user_id: user.id,
        type: 'business',
        business_name: selectedCompany?.company_name,
        company_number: selectedCompany?.company_number,
        registered_address: typeof selectedCompany?.registered_office_address === 'string' 
          ? selectedCompany.registered_office_address 
          : formatAddress(selectedCompany?.registered_office_address),
        incorporation_date: selectedCompany?.date_of_creation || null,
        sic_codes: selectedCompany?.sic_codes || [],
        primary_sic_code: selectedCompany?.sic_codes?.[0] || selectedCompany?.primary_sic_code || null,
        accounts_next_due: selectedCompany?.accounts_next_due || null,
        confirmation_statement_next_due: selectedCompany?.confirmation_statement_next_due || null,
        company_status: selectedCompany?.company_status || null,
        is_vat_registered: isVatRegistered,
        vat_stagger_group: isVatRegistered ? vatStaggerGroup : null,
        has_paye: hasPaye,
      });

      if (error) throw error;
      
      // Update state and navigate to main app
      onComplete();
      navigate('/app');
    } catch (err) {
      console.error('Error saving profile:', err);
      alert('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col" data-testid="onboarding-wizard">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center">
              <PoundSterling className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Setup Your Profile</h1>
              <p className="text-xs text-slate-400">Step {step} of 3</p>
            </div>
          </div>
        </div>
        {/* Progress Bar */}
        <div className="mt-4 flex gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                s <= step ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6 overflow-y-auto">
        {/* Step 1: Company Search */}
        {step === 1 && (
          <div className="space-y-6" data-testid="step-1">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-purple-500/20 flex items-center justify-center mx-auto mb-4">
                <Building2 className="w-8 h-8 text-purple-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">
                Find Your Company
              </h2>
              <p className="text-slate-400">
                Enter your company name or number to get started
              </p>
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <Input
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search by company name or number..."
                className="pl-12 py-6 text-lg bg-slate-800/50 border-slate-600 text-white rounded-2xl"
                data-testid="company-search-input"
              />
              {searching && (
                <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 animate-spin" />
              )}
            </div>

            {/* Search Results */}
            {searchError && (
              <p className="text-red-400 text-sm text-center">{searchError}</p>
            )}
            
            {searchResults.length > 0 && (
              <div className="space-y-3" data-testid="search-results">
                {searchResults.map((company) => (
                  <Card
                    key={company.company_number}
                    className="bg-slate-800/50 border-slate-700 cursor-pointer hover:border-emerald-500/50 transition-colors"
                    onClick={() => handleSelectCompany(company)}
                    data-testid={`company-result-${company.company_number}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-white font-medium">{company.company_name}</h3>
                          <p className="text-slate-400 text-sm mt-1">
                            Company No: {company.company_number}
                          </p>
                          {company.company_status && (
                            <p className="text-slate-500 text-xs mt-1 capitalize">
                              Status: {company.company_status.replace(/-/g, ' ')}
                            </p>
                          )}
                        </div>
                        <ArrowRight className="w-5 h-5 text-slate-500" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {searchQuery.length >= 2 && searchResults.length === 0 && !searching && !loading && (
              <p className="text-center text-slate-500">No companies found</p>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-8">
                <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-3" />
                <p className="text-slate-400 text-sm">Fetching company details...</p>
              </div>
            )}

            {selectedCompany && !loading && (
              <Button
                onClick={() => setStep(2)}
                className="w-full py-6 text-lg rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500"
                data-testid="continue-to-step-2"
              >
                Continue
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            )}
          </div>
        )}

        {/* Step 2: Confirmation */}
        {step === 2 && selectedCompany && (
          <div className="space-y-6" data-testid="step-2">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-cyan-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">
                Is This Your Company?
              </h2>
              <p className="text-slate-400">
                Please confirm these details are correct
              </p>
            </div>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-emerald-400 mt-0.5" />
                  <div>
                    <p className="text-slate-400 text-sm">Company Name</p>
                    <p className="text-white font-medium">{selectedCompany.company_name}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Hash className="w-5 h-5 text-emerald-400 mt-0.5" />
                  <div>
                    <p className="text-slate-400 text-sm">Company Number</p>
                    <p className="text-white font-medium">{selectedCompany.company_number}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-emerald-400 mt-0.5" />
                  <div>
                    <p className="text-slate-400 text-sm">Registered Address</p>
                    <p className="text-white font-medium">
                      {typeof selectedCompany.registered_office_address === 'string'
                        ? selectedCompany.registered_office_address
                        : formatAddress(selectedCompany.registered_office_address)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-emerald-400 mt-0.5" />
                  <div>
                    <p className="text-slate-400 text-sm">Incorporation Date</p>
                    <p className="text-white font-medium">
                      {(selectedCompany.date_of_creation || selectedCompany.incorporationDate)
                        ? new Date(selectedCompany.date_of_creation || selectedCompany.incorporationDate).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Briefcase className="w-5 h-5 text-emerald-400 mt-0.5" />
                  <div>
                    <p className="text-slate-400 text-sm">SIC Code{selectedCompany.sic_codes?.length > 1 ? 's' : ''}</p>
                    <p className="text-white font-medium">
                      {selectedCompany.sic_codes?.length > 0 
                        ? selectedCompany.sic_codes.join(', ') 
                        : (selectedCompany.primary_sic_code || 'N/A')}
                    </p>
                  </div>
                </div>

                {selectedCompany.accounts_next_due && (
                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-amber-400 mt-0.5" />
                    <div>
                      <p className="text-slate-400 text-sm">Next Accounts Due</p>
                      <p className="text-white font-medium">
                        {new Date(selectedCompany.accounts_next_due).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                )}

                {selectedCompany.confirmation_statement_next_due && (
                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-cyan-400 mt-0.5" />
                    <div>
                      <p className="text-slate-400 text-sm">Confirmation Statement Due</p>
                      <p className="text-white font-medium">
                        {new Date(selectedCompany.confirmation_statement_next_due).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={handleConfirmNo}
                variant="outline"
                className="py-6 text-lg rounded-2xl border-slate-600 text-slate-300 hover:bg-slate-800"
                data-testid="confirm-no"
              >
                <XCircle className="w-5 h-5 mr-2" />
                No, Go Back
              </Button>
              <Button
                onClick={handleConfirmYes}
                className="py-6 text-lg rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500"
                data-testid="confirm-yes"
              >
                <CheckCircle2 className="w-5 h-5 mr-2" />
                Yes, Continue
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Tax Specifics */}
        {step === 3 && (
          <div className="space-y-6" data-testid="step-3">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <PoundSterling className="w-8 h-8 text-emerald-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">
                Tax Details
              </h2>
              <p className="text-slate-400">
                Help us tailor your experience
              </p>
            </div>

            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Label className="text-white font-medium">VAT Registered?</Label>
                    <p className="text-slate-400 text-sm mt-1">
                      Are you registered for Value Added Tax?
                    </p>
                  </div>
                  <Switch
                    checked={isVatRegistered}
                    onCheckedChange={(checked) => {
                      setIsVatRegistered(checked);
                      if (!checked) setVatStaggerGroup(''); // Reset stagger group when VAT is turned off
                    }}
                    className="data-[state=checked]:bg-emerald-500"
                    data-testid="vat-toggle"
                  />
                </div>

                {/* Conditional VAT Stagger Group Dropdown */}
                {isVatRegistered && (
                  <div className="pl-4 border-l-2 border-emerald-500/30 space-y-2">
                    <Label className="text-white font-medium">
                      When does your current VAT period end?
                      <span className="text-red-400 ml-1">*</span>
                    </Label>
                    <p className="text-slate-400 text-sm">
                      Select your VAT stagger group
                    </p>
                    <select
                      value={vatStaggerGroup}
                      onChange={(e) => setVatStaggerGroup(e.target.value)}
                      className="w-full p-3 rounded-xl bg-slate-700/50 border border-slate-600 text-white focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400/50"
                      data-testid="vat-stagger-select"
                    >
                      <option value="" disabled className="bg-slate-800 text-slate-400">
                        Select your VAT stagger group
                      </option>
                      {vatStaggerOptions.map((option) => (
                        <option key={option.value} value={option.value} className="bg-slate-800">
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="border-t border-slate-700" />

                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <Label className="text-white font-medium">PAYE Employer?</Label>
                    <p className="text-slate-400 text-sm mt-1">
                      Do you have employees on payroll?
                    </p>
                  </div>
                  <Switch
                    checked={hasPaye}
                    onCheckedChange={setHasPaye}
                    className="data-[state=checked]:bg-emerald-500"
                    data-testid="paye-toggle"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={() => setStep(2)}
                variant="outline"
                className="py-6 text-lg rounded-2xl border-slate-600 text-slate-300 hover:bg-slate-800"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back
              </Button>
              <Button
                onClick={handleComplete}
                disabled={loading}
                className="py-6 text-lg rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500"
                data-testid="complete-onboarding"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Complete
                    <CheckCircle2 className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OnboardingWizard;
