
import React from 'react';
import { useAppState } from '../hooks/useAppState';

const Notification: React.FC = () => {
  const { notification } = useAppState();

  if (!notification) return null;

  const baseClasses = "fixed bottom-5 right-5 px-6 py-3 rounded-lg shadow-lg text-white font-semibold transition-opacity duration-300";
  const typeClasses = notification.type === 'success' 
    ? "bg-gradient-to-r from-green-500 to-emerald-500" 
    : "bg-gradient-to-r from-red-500 to-rose-500";
  
  return (
    <div className={`${baseClasses} ${typeClasses}`}>
      {notification.message}
    </div>
  );
};

export default Notification;
