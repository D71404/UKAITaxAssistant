import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import ChatTab from '@/components/tabs/ChatTab';
import DeadlinesTab from '@/components/tabs/DeadlinesTab';
import VoiceTab from '@/components/tabs/VoiceTab';
import ProfileTab from '@/components/tabs/ProfileTab';
import SmartExpenseButton from '@/components/SmartExpenseButton';
import { Dock } from '@/components/ui/dock';

const MainApp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [fabOpen, setFabOpen] = useState(false);
  
  const pathToTab = {
    '/app': 'chat',
    '/app/deadlines': 'deadlines',
    '/app/voice': 'voice',
    '/app/profile': 'profile',
  };

  const tabToPath = {
    chat: '/app',
    deadlines: '/app/deadlines',
    voice: '/app/voice',
    profile: '/app/profile',
  };

  const currentTab = pathToTab[location.pathname] || 'chat';

  const handleTabChange = (tabId) => {
    const path = tabToPath[tabId];
    if (path) {
      navigate(path);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" data-testid="main-app">
      {/* Main Content */}
      <div className="flex-1 overflow-hidden pb-24">
        <Routes>
          <Route path="/" element={<ChatTab />} />
          <Route path="/deadlines" element={<DeadlinesTab />} />
          <Route path="/voice" element={<VoiceTab />} />
          <Route path="/profile" element={<ProfileTab />} />
        </Routes>
      </div>

      {/* Smart Expense Modal */}
      <SmartExpenseButton isOpen={fabOpen} setIsOpen={setFabOpen} />

      {/* macOS-style Dock */}
      <Dock 
        activeTab={currentTab} 
        onTabChange={handleTabChange} 
        onOpenExpense={() => setFabOpen(true)} 
      />
    </div>
  );
};

export default MainApp;
