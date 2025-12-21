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
        className="flex flex-col items-center justify-center flex-1 py-2 transition-all"
        data-testid={`tab-${tab.id}`}
      >
        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
          isActive 
            ? 'bg-[#1e6fb8] shadow-lg shadow-[#1e6fb8]/30' 
            : 'bg-slate-100 hover:bg-slate-200'
        }`}>
          <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-600'}`} />
        </div>
        <span className={`text-xs mt-1.5 font-medium ${
          isActive ? 'text-[#1e6fb8]' : 'text-slate-500'
        }`}>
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

      {/* Bottom Navigation - Apple Maps Style */}
      <nav className="bg-white/95 backdrop-blur-xl rounded-t-3xl shadow-2xl shadow-black/20 safe-area-bottom" data-testid="bottom-nav">
        <div className="flex items-end justify-around h-24 max-w-lg mx-auto px-2 pb-2">
          {/* Left Tabs */}
          {leftTabs.map(renderTab)}
          
          {/* Center FAB */}
          <div className="flex flex-col items-center justify-center flex-1 py-2">
            <SmartExpenseButton isInline={true} />
            <span className="text-xs mt-1.5 font-medium text-[#066c3a]">Add</span>
          </div>
          
          {/* Right Tabs */}
          {rightTabs.map(renderTab)}
        </div>
      </nav>
    </div>
  );
};

export default MainApp;
