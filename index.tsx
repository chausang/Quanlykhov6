
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Mock electronAPI for web preview (Google AI Studio / Browser)
if (typeof window !== 'undefined' && !window.electronAPI) {
  console.log('Running in web mode - Mocking electronAPI with localStorage');
  (window as any).electronAPI = {
    saveData: async (table: string, items: any[]) => {
      localStorage.setItem(`db_${table}`, JSON.stringify(items));
      return { success: true };
    },
    loadData: async (table: string) => {
      const data = localStorage.getItem(`db_${table}`);
      return data ? JSON.parse(data) : [];
    },
    saveSettings: async (settings: any) => {
      localStorage.setItem('app_settings', JSON.stringify(settings));
      return true;
    },
    loadSettings: async () => {
      const data = localStorage.getItem('app_settings');
      return data ? JSON.parse(data) : null;
    }
  };
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
