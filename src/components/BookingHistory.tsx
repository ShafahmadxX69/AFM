import React, { useState, useEffect } from 'react';
import { Clock, User, Calendar as CalendarIcon, FileText, Table, Search, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { useDialog } from './ui/Dialog.tsx';

interface BookingHistoryItem {
  id: number;
  applicant_name: string;
  department: string;
  asset_name: string;
  asset_category: string;
  date: string;
  start_time: string;
  end_time: string;
  purpose: string;
  remark: string;
  status: string;
}

const BookingHistory: React.FC = () => {
  const dialog = useDialog();
  const [history, setHistory] = useState<BookingHistoryItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchHistory = () => {
    setLoading(true);
    fetch(`/api/bookings/history`)
      .then(res => res.json())
      .then(data => {
        setHistory(data);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async (id: number) => {
    const confirmed = await dialog.confirm("Delete Record", "Are you sure you want to delete this booking record from history?");
    if (confirmed) {
      try {
        const res = await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
        if (res.ok) {
          fetchHistory();
        }
      } catch (error) {
        console.error(error);
      }
    }
  };

  const filteredHistory = history.filter(item => 
    item.applicant_name.toLowerCase().includes(search.toLowerCase()) ||
    item.asset_name.toLowerCase().includes(search.toLowerCase()) ||
    item.purpose.toLowerCase().includes(search.toLowerCase()) ||
    item.remark?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDownloadExcel = () => {
    const data = filteredHistory.map(h => ({
      'Applicant': h.applicant_name,
      'Asset': h.asset_name,
      'Category': h.asset_category,
      'Date': h.date,
      'Time': `${h.start_time} - ${h.end_time}`,
      'Purpose': h.purpose,
      'Remarks': h.remark
    }));
    exportToExcel(data, `Booking_History_${format(new Date(), 'yyyy-MM-dd')}`);
  };

  const handleDownloadPDF = () => {
    const headers = ['Applicant', 'Asset', 'Date', 'Time', 'Remarks'];
    const data = filteredHistory.map(h => [
      h.applicant_name,
      h.asset_name,
      h.date,
      `${h.start_time} - ${h.end_time}`,
      h.remark || '-'
    ]);
    exportToPDF(headers, data, `Booking_History_${format(new Date(), 'yyyy-MM-dd')}`, 'Asset Booking History');
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">Booking History</h2>
          <p className="text-zinc-500 mt-1">Archive of completed asset utilizations.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input 
              type="text"
              placeholder="Search history..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 w-full sm:w-64 transition-all"
            />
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
        </div>
      </header>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-950/50 border-b border-zinc-800">
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Applicant</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Asset</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Usage Period</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Purpose</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Remarks</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-zinc-500">Loading history...</td>
                </tr>
              ) : filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-zinc-500">No history records found.</td>
                </tr>
              ) : (
                filteredHistory.map((item, i) => (
                  <motion.tr 
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="hover:bg-zinc-800/30 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-400 uppercase">
                          {item.applicant_name.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-zinc-100">{item.applicant_name}</span>
                          <span className="text-[10px] text-zinc-500 uppercase tracking-tighter">{item.department}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-zinc-200 group-hover:text-emerald-500 transition-colors">{item.asset_name}</span>
                        <span className="text-[10px] text-zinc-500 uppercase tracking-tighter">{item.asset_category}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm text-zinc-300 font-mono">{item.date}</span>
                        <span className="text-[10px] text-zinc-500">{item.start_time} - {item.end_time}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-400 max-w-xs truncate">{item.purpose}</td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                        item.status === 'finished' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm text-emerald-500/80 italic">
                          {item.remark || <span className="text-zinc-600">No remarks</span>}
                        </div>
                        <button 
                          onClick={() => handleDelete(item.id)}
                          className="p-2 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BookingHistory;
