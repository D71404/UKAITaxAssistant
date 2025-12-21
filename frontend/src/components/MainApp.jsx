import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import ChatTab from '@/components/tabs/ChatTab';
import DeadlinesTab from '@/components/tabs/DeadlinesTab';
import VoiceTab from '@/components/tabs/VoiceTab';
import ProfileTab from '@/components/tabs/ProfileTab';
import SmartExpenseButton from '@/components/SmartExpenseButton';
import { Dock, DockIcon } from '@/components/ui/dock';
import { MessageSquare, Calendar, Mic, User, Plus } from 'lucide-react';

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

  const currentTab = pathToTab[location.pathname] || 'chat';

  const dockItems = [
    { id: 'chat', icon: MessageSquare, name: 'Chat', path: '/app' },
    { id: 'deadlines', icon: Calendar, name: 'Deadlines', path: '/app/deadlines' },
    { id: 'add', icon: Plus, name: 'Add Expense', isAction: true },
    { id: 'voice', icon: Mic, name: 'Voice', path: '/app/voice' },
    { id: 'profile', icon: User, name: 'Profile', path: '/app/profile' },
  ];

  const handleDockClick = (item) => {
    if (item.isAction) {
      setFabOpen(true);
    } else if (item.path) {
      navigate(item.path);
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
      <div className="fixed bottom-4 left-0 right-0 z-30 flex justify-center safe-area-bottom">
        <Dock iconSize={48}>
          {dockItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <DockIcon
                key={item.id}
                name={item.name}
                onClick={() => handleDockClick(item)}
                isActive={currentTab === item.id}
              >
                <IconComponent className={`w-5 h-5 ${item.isAction ? 'text-teal-600' : ''}`} />
              </DockIcon>
            );
          })}
        </Dock>
      </div>
    </div>
  );
};

export default MainApp;
