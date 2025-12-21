import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import ChatTab from '@/components/tabs/ChatTab';
import DeadlinesTab from '@/components/tabs/DeadlinesTab';
import VoiceTab from '@/components/tabs/VoiceTab';
import ProfileTab from '@/components/tabs/ProfileTab';
import SmartExpenseButton from '@/components/SmartExpenseButton';
import { Dock, DockIcon } from '@/components/ui/dock';
import { MessageSquare, Calendar, Plus, Mic, User } from 'lucide-react';

const MainApp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [fabOpen, setFabOpen] = useState(false);
  
  const dockItems = [
    { id: 'chat', label: 'Chat', icon: MessageSquare, path: '/app' },
    { id: 'deadlines', label: 'Deadlines', icon: Calendar, path: '/app/deadlines' },
    { id: 'add', label: 'Add Expense', icon: Plus, isAddButton: true },
    { id: 'voice', label: 'Voice', icon: Mic, path: '/app/voice' },
    { id: 'profile', label: 'Profile', icon: User, path: '/app/profile' },
  ];

  const currentTab = dockItems.find(t => t.path === location.pathname)?.id || 'chat';

  const handleDockClick = (item) => {
    if (item.id === 'add') {
      setFabOpen(true);
    } else if (item.path) {
      navigate(item.path);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" data-testid="main-app">
      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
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
      <div className="fixed bottom-4 left-0 right-0 z-30 flex justify-center safe-area-bottom" data-testid="bottom-nav">
        <Dock iconSize={48}>
          {dockItems.map((item) => (
            <DockIcon
              key={item.id}
              icon={item.icon}
              name={item.label}
              isActive={currentTab === item.id}
              isAddButton={item.isAddButton}
              onClick={() => handleDockClick(item)}
            />
          ))}
        </Dock>
      </div>
    </div>
  );
};

export default MainApp;
