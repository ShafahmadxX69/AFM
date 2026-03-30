/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import Sidebar from './components/Sidebar.tsx';
import Dashboard from './components/Dashboard.tsx';
import AssetBrowser from './components/AssetBrowser.tsx';
import CalendarView from './components/CalendarView.tsx';
import MaintenanceTable from './components/MaintenanceTable.tsx';
import BookingHistory from './components/BookingHistory.tsx';
import BookingForm from './components/BookingForm.tsx';
import { motion, AnimatePresence } from 'motion/react';
import { DialogProvider } from './components/ui/Dialog.tsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedAsset, setSelectedAsset] = useState<any>(null);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'assets':
        return <AssetBrowser onBook={(asset) => setSelectedAsset(asset)} />;
      case 'bookings':
        return <CalendarView />;
      case 'maintenance':
        return <MaintenanceTable />;
      case 'history':
        return <BookingHistory />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <DialogProvider>
      <div className="flex h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        
        <main className="flex-1 overflow-y-auto scrollbar-hide">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>

        <AnimatePresence>
          {selectedAsset && (
            <BookingForm 
              asset={selectedAsset} 
              onClose={() => setSelectedAsset(null)} 
              onSuccess={() => {
                setSelectedAsset(null);
                setActiveTab('bookings');
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </DialogProvider>
  );
}
