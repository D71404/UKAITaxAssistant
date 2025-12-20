import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PoundSterling, Mic, Shield, Clock } from 'lucide-react';

const SplashScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col" data-testid="splash-screen">
      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Logo */}
        <div className="mb-8">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center shadow-2xl shadow-emerald-500/30">
            <PoundSterling className="w-14 h-14 text-white" />
          </div>
        </div>

        {/* App Name */}
        <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">
          TaxWhisper
        </h1>

        {/* Tagline */}
        <p className="text-xl text-slate-400 mb-12 text-center">
          UK Tax Advice, Simplified
        </p>

        {/* Features */}
        <div className="w-full max-w-sm space-y-4 mb-12">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <Mic className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h3 className="text-white font-medium">Voice-Powered</h3>
              <p className="text-slate-400 text-sm">Just ask, get instant answers</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-white font-medium">HMRC Expert</h3>
              <p className="text-slate-400 text-sm">Trusted UK tax guidance</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center">
              <Clock className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-white font-medium">Never Miss a Deadline</h3>
              <p className="text-slate-400 text-sm">Smart tax calendar reminders</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="p-6 pb-10">
        <Button
          onClick={() => navigate('/auth')}
          size="lg"
          className="w-full py-6 text-lg font-semibold rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 shadow-lg shadow-emerald-500/30"
          data-testid="get-started-button"
        >
          Get Started
        </Button>
        <p className="text-center text-slate-500 text-sm mt-4">
          Free to use • No credit card required
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
