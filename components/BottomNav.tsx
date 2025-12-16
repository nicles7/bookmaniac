import React from 'react';
import { Home, Heart, Shield, FileText, User as UserIcon } from 'lucide-react';

interface Props {
  currentView: string;
  onNavigate: (view: any) => void;
}

const BottomNav: React.FC<Props> = ({ currentView, onNavigate }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'donate', label: 'Donate', icon: Heart },
    { id: 'privacy', label: 'Privacy', icon: Shield },
  ];

  return (
    <div className="fixed bottom-0 left-0 w-full bg-white/90 backdrop-blur-md border-t border-stone-200 z-[90] pb-safe">
      <div className="flex justify-around items-center max-w-md mx-auto h-16 px-2">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors duration-200 
                ${isActive ? 'text-orange-600' : 'text-stone-400 hover:text-stone-600'}`}
            >
              <div className={`p-1 rounded-full transition-all ${isActive ? 'bg-orange-50 translate-y-[-2px]' : ''}`}>
                <Icon size={20} className={isActive ? 'fill-current' : ''} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;