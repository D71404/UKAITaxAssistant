import React from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import ChatTab from '@/components/tabs/ChatTab';
import DeadlinesTab from '@/components/tabs/DeadlinesTab';
import VoiceTab from '@/components/tabs/VoiceTab';
import ProfileTab from '@/components/tabs/ProfileTab';
import SmartExpenseButton from '@/components/SmartExpenseButton';
import { MessageSquare, Calendar, Mic, User } from 'lucide-react';

const MainApp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const leftTabs = [
    { id: 'chat', label: 'Chat', icon: MessageSquare, path: '/app' },
    { id: 'deadlines', label: 'Deadlines', icon: Calendar, path: '/app/deadlines' },
  ];

  const rightTabs = [
    { id: 'voice', label: 'Voice', icon: Mic, path: '/app/voice' },
    { id: 'profile', label: 'Profile', icon: User, path: '/app/profile' },
  ];

  const allTabs = [...leftTabs, ...rightTabs];
  const currentTab = allTabs.find(t => t.path === location.pathname)?.id || 'chat';

  const renderTab = (tab) => {
    const Icon = tab.icon;
    const isActive = currentTab === tab.id;
    return (
      <button
        key={tab.id}
        onClick={() => navigate(tab.path)}
        className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
          isActive ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'
        }`}
        data-testid={`tab-${tab.id}`}
      >
        <Icon className={`w-6 h-6 ${isActive ? 'scale-110' : ''} transition-transform`} />
        <span className={`text-xs mt-1 ${isActive ? 'font-medium' : ''}`}>
          {tab.label}
        </span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col" data-testid="main-app">
      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <Routes>
          <Route path="/" element={<ChatTab />} />
          <Route path="/deadlines" element={<DeadlinesTab />} />
          <Route path="/voice" element={<VoiceTab />} />
          <Route path="/profile" element={<ProfileTab />} />
        </Routes>
      </div>

      {/* Bottom Navigation with Center FAB */}
      <nav className="bg-slate-900/95 backdrop-blur-lg border-t border-slate-700 safe-area-bottom relative" data-testid="bottom-nav">
        <div className="flex items-center h-16 max-w-md mx-auto">
          {/* Left Tabs */}
          {leftTabs.map(renderTab)}
          
          {/* Center FAB Spacer */}
          <div className="flex-1 flex items-center justify-center relative">
            <SmartExpenseButton isInline={true} />
          </div>
          
          {/* Right Tabs */}
          {rightTabs.map(renderTab)}
        </div>
      </nav>
    </div>
  );
};

export default MainApp;
