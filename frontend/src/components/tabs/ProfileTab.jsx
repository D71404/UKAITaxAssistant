import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  User,
  Building2,
  MapPin,
  Calendar,
  Hash,
  LogOut,
  Loader2,
  Receipt,
  Users,
  Mail,
  ChevronRight,
  Briefcase,
  FileText,
  Clock,
  CheckCircle,
} from 'lucide-react';

const ProfileTab = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      if (user) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (data && !error) {
          setProfile(data);
        }
      }
    } catch (err) {
      console.error('Error loading profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      navigate('/');
    } catch (err) {
      console.error('Error signing out:', err);
    } finally {
      setSigningOut(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white" data-testid="profile-tab">
      {/* Header - Teal Gradient */}
      <div className="bg-gradient-to-br from-teal-400 via-teal-500 to-teal-600 p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <User className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Profile</h1>
            <p className="text-sm text-white/80">Manage your account</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {/* User Info */}
        <Card className="bg-white border-gray-100 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center">
                <span className="text-2xl font-bold text-white">
                  {user?.email?.[0]?.toUpperCase() || 'U'}
                </span>
              </div>
              <div className="flex-1">
                <h2 className="text-gray-800 font-medium">{profile?.business_name || 'Your Business'}</h2>
                <p className="text-gray-500 text-sm flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  {user?.email}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Company Details */}
        {profile && (
          <Card className="bg-white border-gray-100 shadow-sm">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-gray-800 font-medium flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-400" />
                Company Details
              </h3>

              {profile.company_number && (
                <div className="flex items-start gap-3">
                  <Hash className="w-4 h-4 text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Company Number</p>
                    <p className="text-white text-sm">{profile.company_number}</p>
                  </div>
                </div>
              )}

              {profile.company_status && (
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-4 h-4 text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Status</p>
                    <Badge className={profile.company_status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}>
                      {profile.company_status.charAt(0).toUpperCase() + profile.company_status.slice(1)}
                    </Badge>
                  </div>
                </div>
              )}

              {profile.registered_address && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Registered Address</p>
                    <p className="text-white text-sm">{profile.registered_address}</p>
                  </div>
                </div>
              )}

              {profile.incorporation_date && (
                <div className="flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Incorporation Date</p>
                    <p className="text-white text-sm">
                      {new Date(profile.incorporation_date).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              )}

              {(profile.sic_codes?.length > 0 || profile.primary_sic_code) && (
                <div className="flex items-start gap-3">
                  <Briefcase className="w-4 h-4 text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">
                      SIC Code{profile.sic_codes?.length > 1 ? 's' : ''}
                    </p>
                    <p className="text-white text-sm">
                      {profile.sic_codes?.length > 0 
                        ? profile.sic_codes.join(', ') 
                        : profile.primary_sic_code}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Filing Deadlines */}
        {profile && (profile.accounts_next_due || profile.confirmation_statement_next_due) && (
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-white font-medium flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                Filing Deadlines
              </h3>

              {profile.accounts_next_due && (
                <div className="flex items-start gap-3">
                  <FileText className="w-4 h-4 text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Next Accounts Due</p>
                    <p className="text-white text-sm">
                      {new Date(profile.accounts_next_due).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              )}

              {profile.confirmation_statement_next_due && (
                <div className="flex items-start gap-3">
                  <FileText className="w-4 h-4 text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-slate-500 text-xs">Confirmation Statement Due</p>
                    <p className="text-white text-sm">
                      {new Date(profile.confirmation_statement_next_due).toLocaleDateString('en-GB', {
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
        )}

        {/* Tax Settings */}
        {profile && (
          <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-4 space-y-4">
              <h3 className="text-white font-medium">Tax Settings</h3>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Receipt className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-white text-sm">VAT Registered</p>
                  </div>
                </div>
                <Badge className={profile.is_vat_registered ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-600 text-slate-400'}>
                  {profile.is_vat_registered ? 'Yes' : 'No'}
                </Badge>
              </div>

              {profile.is_vat_registered && profile.vat_stagger_group && (
                <div className="flex items-center justify-between pl-7">
                  <div>
                    <p className="text-slate-400 text-xs">VAT Period</p>
                    <p className="text-white text-sm">
                      {profile.vat_stagger_group === 'group1' && 'Mar / Jun / Sep / Dec'}
                      {profile.vat_stagger_group === 'group2' && 'Apr / Jul / Oct / Jan'}
                      {profile.vat_stagger_group === 'group3' && 'May / Aug / Nov / Feb'}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-white text-sm">PAYE Employer</p>
                  </div>
                </div>
                <Badge className={profile.has_paye ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-600 text-slate-400'}>
                  {profile.has_paye ? 'Yes' : 'No'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-2">
            <Button
              variant="ghost"
              className="w-full justify-between text-red-400 hover:text-red-300 hover:bg-red-500/10"
              onClick={handleSignOut}
              disabled={signingOut}
              data-testid="sign-out-button"
            >
              <span className="flex items-center gap-2">
                <LogOut className="w-4 h-4" />
                Sign Out
              </span>
              {signingOut ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProfileTab;
