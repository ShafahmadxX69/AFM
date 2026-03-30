import React, { useState, useEffect } from 'react';
import { format, startOfWeek, addDays, isSameDay } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, User, Download, FileText, Table, X, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { useDialog } from './ui/Dialog.tsx';

interface Booking {
  id: number;
  applicant_name: string;
  department: string;
  asset_name: string;
  asset_category: string;
  date: string;
  start_time: string;
  end_time: string;
  purpose: string;
  remark?: string;
  status: string;
}

const CalendarView: React.FC = () => {
  const dialog = useDialog();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [history, setHistory] = useState<Booking[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeView, setActiveView] = useState<'schedule' | 'history'>('schedule');
  const [finishingBooking, setFinishingBooking] = useState<Booking | null>(null);
  const [remark, setRemark] = useState('');

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = () => {
    fetch(`/api/bookings`)
      .then(res => res.json())
      .then(data => setBookings(data));
      
    fetch(`/api/bookings/history`)
      .then(res => res.json())
      .then(data => setHistory(data));
  };

  const handleFinish = async () => {
    if (!finishingBooking) return;
    
    const confirmed = await dialog.confirm("Finish Usage", "Are you sure you want to finish this usage? This will move it to history.");
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/bookings/${finishingBooking.id}/finish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remark })
      });
      
      if (res.ok) {
        dialog.alert("Success", "Usage finished and recorded in history.");
        setFinishingBooking(null);
        setRemark('');
        fetchBookings();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleAbort = async () => {
    if (!finishingBooking) return;

    if (!remark.trim()) {
      dialog.alert("Missing Remark", "Please enter a remark for cancellation.");
      return;
    }

    const confirmed = await dialog.confirm("Cancel Booking", "Are you sure you want to cancel this booking?");
    if(confirmed) {
      try {
        const res = await fetch(`/api/bookings/${finishingBooking.id}/abort`, { 
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ remark })
        });
        if (res.ok) {
          dialog.alert("Success", "Booking cancelled successfully.");
          setFinishingBooking(null);
          setRemark('');
          fetchBookings();
        } else {
          const err = await res.json();
          dialog.alert("Error", `Error: ${err.error || 'Failed to cancel'}`);
        }
      } catch (error) {
        console.error(error);
        dialog.alert("Error", "Network error occurred.");
      }
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = await dialog.confirm("Delete Record", 'Are you sure you want to delete this booking record from history?');
    if (!confirmed) return;
    const res = await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchBookings();
    }
  };

  const handleDownloadExcel = () => {
    const dataToExport = activeView === 'schedule' ? bookings : history;
    const data = dataToExport.map(b => ({
      'Applicant': b.applicant_name,
      'Department': b.department,
      'Asset': b.asset_name,
      'Category': b.asset_category,
      'Date': b.date,
      'Time': `${b.start_time} - ${b.end_time}`,
      'Purpose': b.purpose,
      'Remark': b.remark || ''
    }));
    exportToExcel(data, `${activeView === 'schedule' ? 'Bookings' : 'Booking_History'}_Report_${format(new Date(), 'yyyy-MM-dd')}`);
  };

  const handleDownloadPDF = () => {
    const dataToExport = activeView === 'schedule' ? bookings : history;
    const headers = ['Applicant', 'Asset', 'Category', 'Date', 'Time', 'Purpose', 'Remark'];
    const data = dataToExport.map(b => [
      b.applicant_name,
      b.asset_name,
      b.asset_category,
      b.date,
      `${b.start_time} - ${b.end_time}`,
      b.purpose,
      b.remark || ''
    ]);
    exportToPDF(headers, data, `${activeView === 'schedule' ? 'Bookings' : 'Booking_History'}_Report_${format(new Date(), 'yyyy-MM-dd')}`, `Asset ${activeView === 'schedule' ? 'Booking' : 'History'} Report`);
  };

  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = [...Array(7)].map((_, i) => addDays(startDate, i));

  const getBookingsForDay = (day: Date) => {
    return bookings.filter(b => isSameDay(new Date(b.date), day));
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">
            {activeView === 'schedule' ? 'Booking Schedule' : 'Booking History'}
          </h2>
          <p className="text-zinc-500 mt-1">
            {activeView === 'schedule' ? 'Weekly overview of asset utilization.' : 'Log of completed asset usages.'}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-1 rounded-xl mr-4">
            <button 
              onClick={() => setActiveView('schedule')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeView === 'schedule' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              Schedule
            </button>
            <button 
              onClick={() => setActiveView('history')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeView === 'history' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              History
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={handleDownloadExcel}
              className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-xs font-bold text-zinc-400 hover:text-emerald-500 hover:border-emerald-500/50 transition-all"
            >
              <Table className="w-3.5 h-3.5" />
              Excel
            </button>
            <button 
              onClick={handleDownloadPDF}
              className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-xs font-bold text-zinc-400 hover:text-emerald-500 hover:border-emerald-500/50 transition-all"
            >
              <FileText className="w-3.5 h-3.5" />
              PDF
            </button>
          </div>

          {activeView === 'schedule' && (
            <div className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 p-1 rounded-xl">
              <button 
                onClick={() => setCurrentDate(addDays(currentDate, -7))}
                className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-100 transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="px-4 text-sm font-semibold text-zinc-200">
                {format(startDate, 'MMM d')} - {format(addDays(startDate, 6), 'MMM d, yyyy')}
              </div>
              <button 
                onClick={() => setCurrentDate(addDays(currentDate, 7))}
                className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-100 transition-all"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {activeView === 'schedule' ? (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
          {weekDays.map((day, i) => {
            const dayBookings = getBookingsForDay(day);
            const isToday = isSameDay(day, new Date());

            return (
              <motion.div 
                key={day.toString()}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`min-h-[400px] flex flex-col bg-zinc-900 border ${isToday ? 'border-emerald-500/50 ring-1 ring-emerald-500/20' : 'border-zinc-800'} rounded-2xl overflow-hidden`}
              >
                <div className={`p-4 border-b ${isToday ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-zinc-900/50 border-zinc-800'}`}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">{format(day, 'EEEE')}</p>
                  <p className={`text-xl font-bold ${isToday ? 'text-emerald-500' : 'text-zinc-100'}`}>{format(day, 'd')}</p>
                </div>

                <div className="flex-1 p-3 space-y-3 overflow-y-auto max-h-[500px] scrollbar-hide">
                  {dayBookings.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-20 py-12">
                      <CalendarIcon className="w-8 h-8 mb-2" />
                      <span className="text-[10px] font-medium uppercase tracking-tighter">No Bookings</span>
                    </div>
                  ) : (
                    dayBookings.map((booking) => (
                      <div 
                        key={booking.id}
                        className="bg-zinc-800/50 border border-zinc-700/50 p-3 rounded-xl space-y-2 hover:border-emerald-500/30 transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">{booking.asset_category}</span>
                          <div className="flex items-center gap-1 text-zinc-500">
                            <Clock className="w-3 h-3" />
                            <span className="text-[10px] font-mono">{booking.start_time}</span>
                          </div>
                        </div>
                        <h4 className="text-xs font-bold text-zinc-200 group-hover:text-emerald-400 transition-colors">{booking.asset_name}</h4>
                        <div className="flex items-center justify-between pt-1 border-t border-zinc-700/30">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-400 uppercase">
                              {booking.applicant_name.charAt(0)}
                            </div>
                            <span className="text-[10px] text-zinc-400 font-medium truncate max-w-[40px]">{booking.applicant_name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setFinishingBooking(booking);
                              }}
                              className="text-[9px] font-bold text-zinc-500 hover:text-emerald-500 uppercase tracking-tighter"
                            >
                              Finish
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/50 border-b border-zinc-800">
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Applicant</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Asset</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Date</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Time</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {history.map((b, i) => (
                  <motion.tr 
                    key={b.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="hover:bg-zinc-800/30 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 uppercase">
                          {b.applicant_name.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-zinc-100">{b.applicant_name}</span>
                          <span className="text-[10px] text-zinc-500">{b.department}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-emerald-500">{b.asset_name}</span>
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider">{b.asset_category}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-400 font-mono">{b.date}</td>
                    <td className="px-6 py-4 text-sm text-zinc-400 font-mono">{b.start_time} - {b.end_time}</td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                        b.status === 'finished' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                      }`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm text-zinc-400 italic">{b.remark || '-'}</span>
                        <button 
                          onClick={() => handleDelete(b.id)}
                          className="p-1.5 hover:bg-red-500/10 text-zinc-500 hover:text-red-500 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center text-zinc-500 space-y-2">
                        <CalendarIcon className="w-8 h-8 opacity-20" />
                        <p className="text-sm font-medium">No booking history found.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Finish Remark Modal */}
      <AnimatePresence>
        {finishingBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <h3 className="text-xl font-bold text-zinc-100">Finish Usage</h3>
                <button onClick={() => setFinishingBooking(null)} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-zinc-200">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Asset</label>
                  <p className="text-sm text-zinc-200 font-bold">{finishingBooking.asset_name}</p>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex justify-between">
                    <span>Remark / Notes</span>
                    <span className="text-emerald-500/70 text-[10px]">Required</span>
                  </label>
                  <textarea 
                    value={remark}
                    onChange={e => setRemark(e.target.value)}
                    placeholder="Enter any notes about the usage (e.g. fuel level, condition, etc.)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-zinc-200 focus:ring-2 focus:ring-emerald-500/20 outline-none min-h-[100px] resize-none"
                    required
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={handleAbort}
                    className="flex-1 px-4 py-2.5 rounded-xl font-bold text-zinc-400 hover:bg-red-500/10 hover:text-red-500 transition-all"
                  >
                    Abort
                  </button>
                  <button 
                    onClick={handleFinish}
                    disabled={!remark.trim()}
                    className="flex-1 bg-emerald-500 text-zinc-950 px-4 py-2.5 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Finish Usage
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CalendarView;
