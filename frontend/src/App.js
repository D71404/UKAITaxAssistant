import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { PoundSterling } from "lucide-react";
import SplashScreen from "@/components/SplashScreen";
import AuthPage from "@/components/AuthPage";
import OnboardingWizard from "@/components/OnboardingWizard";
import MainApp from "@/components/MainApp";

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  useEffect(() => {
    // Check current session
    supabase?.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        checkOnboardingStatus(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase?.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        checkOnboardingStatus(session.user.id);
      } else {
        setHasCompletedOnboarding(false);
        setLoading(false);
      }
    }) || { data: { subscription: null } };

    return () => subscription?.unsubscribe();
  }, []);

  const checkOnboardingStatus = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      setHasCompletedOnboarding(!!data && !error);
    } catch (err) {
      setHasCompletedOnboarding(false);
    } finally {
      setLoading(false);
    }
  };

  const handleOnboardingComplete = () => {
    setHasCompletedOnboarding(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#00723f] flex items-center justify-center animate-pulse">
            <PoundSterling className="w-7 h-7 text-white" />
          </div>
          <div className="w-8 h-8 border-2 border-[#00723f] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route 
            path="/" 
            element={
              session 
                ? (hasCompletedOnboarding ? <Navigate to="/app" /> : <Navigate to="/onboarding" />)
                : <SplashScreen />
            } 
          />
          <Route 
            path="/auth" 
            element={
              session 
                ? (hasCompletedOnboarding ? <Navigate to="/app" /> : <Navigate to="/onboarding" />)
                : <AuthPage />
            } 
          />
          <Route 
            path="/onboarding" 
            element={
              session 
                ? (hasCompletedOnboarding ? <Navigate to="/app" /> : <OnboardingWizard onComplete={handleOnboardingComplete} />)
                : <Navigate to="/auth" />
            } 
          />
          <Route 
            path="/app/*" 
            element={
              session 
                ? (hasCompletedOnboarding ? <MainApp /> : <Navigate to="/onboarding" />)
                : <Navigate to="/auth" />
            } 
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
