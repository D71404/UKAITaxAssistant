import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PoundSterling, Mic, Shield, Clock, ArrowRight, Sparkles } from 'lucide-react';

const SplashScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white flex flex-col overflow-hidden" data-testid="splash-screen">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 -left-20 w-72 h-72 bg-[#00723f]/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-40 -right-20 w-96 h-96 bg-[#00723f]/5 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-[#00723f]/5 to-transparent rounded-full blur-3xl" />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative z-10">
        {/* Logo with Animation */}
        <div className="mb-8 animate-[bounce_2s_ease-in-out_infinite]">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#00723f] to-[#00562f] flex items-center justify-center shadow-2xl shadow-[#00723f]/30 relative">
            <PoundSterling className="w-14 h-14 text-white" />
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg animate-pulse">
              <Sparkles className="w-4 h-4 text-[#00723f]" />
            </div>
          </div>
        </div>

        {/* App Name with Fade In */}
        <h1 className="text-4xl font-bold text-[#0f0f10] mb-3 tracking-tight animate-[fadeInUp_0.6s_ease-out]">
          TaxWhisper
        </h1>

        {/* Tagline */}
        <p className="text-xl text-gray-500 mb-12 text-center animate-[fadeInUp_0.6s_ease-out_0.1s_both]">
          UK Tax Advice, Simplified
        </p>

        {/* Features with Staggered Animation */}
        <div className="w-full max-w-sm space-y-4 mb-12">
          <div 
            className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-gray-200 shadow-sm hover:shadow-md hover:border-[#00723f]/30 transition-all duration-300 animate-[fadeInUp_0.5s_ease-out_0.2s_both] hover:-translate-y-1"
          >
            <div className="w-12 h-12 rounded-xl bg-[#00723f]/10 flex items-center justify-center">
              <Mic className="w-6 h-6 text-[#00723f]" />
            </div>
            <div>
              <h3 className="text-[#0f0f10] font-semibold">Voice-Powered</h3>
              <p className="text-gray-500 text-sm">Just ask, get instant answers</p>
            </div>
          </div>

          <div 
            className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-gray-200 shadow-sm hover:shadow-md hover:border-[#00723f]/30 transition-all duration-300 animate-[fadeInUp_0.5s_ease-out_0.3s_both] hover:-translate-y-1"
          >
            <div className="w-12 h-12 rounded-xl bg-[#00723f]/10 flex items-center justify-center">
              <Shield className="w-6 h-6 text-[#00723f]" />
            </div>
            <div>
              <h3 className="text-[#0f0f10] font-semibold">HMRC Expert</h3>
              <p className="text-gray-500 text-sm">Trusted UK tax guidance</p>
            </div>
          </div>

          <div 
            className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-gray-200 shadow-sm hover:shadow-md hover:border-[#00723f]/30 transition-all duration-300 animate-[fadeInUp_0.5s_ease-out_0.4s_both] hover:-translate-y-1"
          >
            <div className="w-12 h-12 rounded-xl bg-[#00723f]/10 flex items-center justify-center">
              <Clock className="w-6 h-6 text-[#00723f]" />
            </div>
            <div>
              <h3 className="text-[#0f0f10] font-semibold">Never Miss a Deadline</h3>
              <p className="text-gray-500 text-sm">Smart tax calendar reminders</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="p-6 pb-10 relative z-10 animate-[fadeInUp_0.5s_ease-out_0.5s_both]">
        <Button
          onClick={() => navigate('/auth')}
          size="lg"
          className="w-full py-6 text-lg font-semibold rounded-2xl bg-[#00723f] hover:bg-[#005c32] text-white shadow-lg shadow-[#00723f]/30 transition-all duration-300 hover:shadow-xl hover:shadow-[#00723f]/40 hover:-translate-y-0.5 group"
          data-testid="get-started-button"
        >
          Get Started
          <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
        </Button>
        <p className="text-center text-gray-400 text-sm mt-4">
          Free to use • No credit card required
        </p>
      </div>

      {/* Custom Animations */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;
