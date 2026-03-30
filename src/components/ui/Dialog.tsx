import React, { createContext, useContext, useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle2, XCircle, Info, X } from 'lucide-react';

type DialogType = 'alert' | 'confirm' | 'prompt';

interface DialogOptions {
  title: string;
  message: string;
  type?: DialogType;
  confirmText?: string;
  cancelText?: string;
  defaultValue?: string;
  placeholder?: string;
}

interface DialogContextType {
  alert: (title: string, message: string) => Promise<void>;
  confirm: (title: string, message: string) => Promise<boolean>;
  prompt: (title: string, message: string, defaultValue?: string) => Promise<string | null>;
}

const DialogContext = createContext<DialogContextType | undefined>(undefined);

export const useDialog = () => {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('useDialog must be used within a DialogProvider');
  }
  return context;
};

export const DialogProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<DialogOptions | null>(null);
  const [resolvePromise, setResolvePromise] = useState<((value: any) => void) | null>(null);
  const [inputValue, setInputValue] = useState('');

  const showAlert = (title: string, message: string) => {
    return new Promise<void>((resolve) => {
      setOptions({ title, message, type: 'alert' });
      setResolvePromise(() => resolve);
      setIsOpen(true);
    });
  };

  const showConfirm = (title: string, message: string) => {
    return new Promise<boolean>((resolve) => {
      setOptions({ title, message, type: 'confirm' });
      setResolvePromise(() => resolve);
      setIsOpen(true);
    });
  };

  const showPrompt = (title: string, message: string, defaultValue = '') => {
    return new Promise<string | null>((resolve) => {
      setOptions({ title, message, type: 'prompt', defaultValue });
      setInputValue(defaultValue);
      setResolvePromise(() => resolve);
      setIsOpen(true);
    });
  };

  const handleConfirm = () => {
    if (options?.type === 'prompt') {
      resolvePromise?.(inputValue);
    } else {
      resolvePromise?.(true);
    }
    setIsOpen(false);
  };

  const handleCancel = () => {
    if (options?.type === 'confirm' || options?.type === 'prompt') {
      resolvePromise?.(options.type === 'confirm' ? false : null);
    } else {
      resolvePromise?.(undefined);
    }
    setIsOpen(false);
  };

  return (
    <DialogContext.Provider value={{ alert: showAlert, confirm: showConfirm, prompt: showPrompt }}>
      {children}
      <AnimatePresence>
        {isOpen && options && (
          <div 
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby="dialog-description"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  {options.type === 'alert' && <Info className="w-5 h-5 text-blue-500" />}
                  {options.type === 'confirm' && <AlertCircle className="w-5 h-5 text-amber-500" />}
                  {options.type === 'prompt' && <Info className="w-5 h-5 text-emerald-500" />}
                  <h3 id="dialog-title" className="text-lg font-bold text-zinc-100">{options.title}</h3>
                </div>
                <button 
                  onClick={handleCancel}
                  className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-zinc-200 transition-colors"
                  aria-label="Close dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 space-y-4">
                <p id="dialog-description" className="text-zinc-400 text-sm leading-relaxed">{options.message}</p>
                
                {options.type === 'prompt' && (
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    autoFocus
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
                  />
                )}
                
                <div className="flex gap-3 pt-2">
                  {(options.type === 'confirm' || options.type === 'prompt') && (
                    <button 
                      onClick={handleCancel}
                      className="flex-1 px-4 py-2.5 rounded-xl font-bold text-zinc-400 hover:bg-zinc-800 transition-all"
                    >
                      {options.cancelText || 'Cancel'}
                    </button>
                  )}
                  <button 
                    onClick={handleConfirm}
                    className={`flex-1 px-4 py-2.5 rounded-xl font-bold transition-all ${
                      options.type === 'confirm' ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                    }`}
                  >
                    {options.confirmText || (options.type === 'alert' ? 'OK' : 'Confirm')}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DialogContext.Provider>
  );
};
