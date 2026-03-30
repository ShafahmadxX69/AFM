import React, { useState, useEffect } from 'react';
import { X, Calendar, Wrench, Clock, User, AlertCircle, Trash2, Table } from 'lucide-react';
import { motion } from 'motion/react';
import { useDialog } from './ui/Dialog.tsx';
import { exportToExcel } from '../utils/exportUtils';

interface Booking {
  id: number;
  applicant_name: string;
  date: string;
  start_time: string;
  end_time: string;
  purpose: string;
  asset_name: string;
  asset_category: string;
  remark?: string;
  status: string;
}

interface Maintenance {
  id: number;
  last_maintenance_date: string;
  type: string;
  technician: string;
  status: string;
  asset_name: string;
  remark?: string;
}

interface AssetHistoryModalProps {
  asset: { id: string; name: string };
  onClose: () => void;
}

const AssetHistoryModal: React.FC<AssetHistoryModalProps> = ({ asset, onClose }) => {
  const dialog = useDialog();
  const [history, setHistory] = useState<{ bookings: Booking[], maintenance: Maintenance[] } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchHistory = () => {
    setLoading(true);
    fetch(`/api/assets/${asset.id}/history`)
      .then(res => res.json())
      .then(data => {
        setHistory(data);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHistory();
  }, [asset.id]);

  const handleDeleteMaintenance = async (id: number) => {
    const confirmed = await dialog.confirm("Delete Record", "Are you sure you want to delete this maintenance record?");
    if (confirmed) {
      try {
        const res = await fetch(`/api/maintenance/${id}`, { method: 'DELETE' });
        if (res.ok) {
          dialog.alert("Success", "Maintenance record deleted.");
          fetchHistory();
        }
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleDeleteBooking = async (id: number) => {
    const confirmed = await dialog.confirm("Delete Record", "Are you sure you want to delete this booking record?");
    if (confirmed) {
      try {
        const res = await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
        if (res.ok) {
          dialog.alert("Success", "Booking record deleted.");
          fetchHistory();
        }
      } catch (error) {
        console.error(error);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-zinc-900 border border-zinc-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
          <div>
            <h3 className="text-xl font-bold text-zinc-100">{asset.name} History</h3>
            <p className="text-zinc-500 text-sm">Asset ID: {asset.id}</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => {
                if (!history) return;
                const bookingData = history.bookings.map(b => ({
                  'Type': 'Booking',
                  'Applicant': b.applicant_name,
                  'Date': b.date,
                  'Time': `${b.start_time} - ${b.end_time}`,
                  'Purpose': b.purpose,
                  'Status': b.status,
                  'Remark': b.remark || ''
                }));
                const maintenanceData = history.maintenance.map(m => ({
                  'Type': 'Maintenance',
                  'Applicant': m.technician,
                  'Date': m.last_maintenance_date,
                  'Time': '-',
                  'Purpose': m.type,
                  'Status': m.status,
                  'Remark': m.remark || ''
                }));
                exportToExcel([...bookingData, ...maintenanceData], `${asset.name}_History_${new Date().toISOString().split('T')[0]}`);
              }}
              className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-emerald-500 transition-colors"
              title="Export to Excel"
            >
              <Table className="w-5 h-5" />
            </button>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-zinc-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-hide">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-zinc-500">Loading history...</div>
          ) : (
            <>
              <section className="space-y-4">
                <h4 className="text-sm font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> Booking History
                </h4>
                <div className="space-y-3">
                  {history?.bookings.length === 0 ? (
                    <p className="text-xs text-zinc-600 italic">No booking records found.</p>
                  ) : (
                    history?.bookings.map(b => (
                      <div key={b.id} className="bg-zinc-950/50 border border-zinc-800 rounded-xl p-4 flex items-center justify-between group">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-zinc-200">{b.applicant_name}</p>
                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                              b.status === 'finished' ? 'text-emerald-500 border-emerald-500/20 bg-emerald-500/5' : 'text-red-500 border-red-500/20 bg-red-500/5'
                            }`}>
                              {b.status}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 font-medium">{b.asset_name}</p>
                          <p className="text-xs text-zinc-500">{b.purpose}</p>
                          {b.remark && (
                            <p className="text-[10px] text-emerald-500/70 italic bg-emerald-500/5 px-2 py-1 rounded inline-block mt-1">
                              Remark: {b.remark}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-xs font-mono text-zinc-400">{b.date}</p>
                            <p className="text-[10px] text-zinc-500">{b.start_time} - {b.end_time}</p>
                          </div>
                          <button 
                            onClick={() => handleDeleteBooking(b.id)}
                            className="p-2 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="text-sm font-bold text-blue-500 uppercase tracking-widest flex items-center gap-2">
                  <Wrench className="w-4 h-4" /> Maintenance History
                </h4>
                <div className="space-y-3">
                  {history?.maintenance.length === 0 ? (
                    <p className="text-xs text-zinc-600 italic">No maintenance records found.</p>
                  ) : (
                    history?.maintenance.map(m => (
                      <div key={m.id} className="bg-zinc-950/50 border border-zinc-800 rounded-xl p-4 flex items-center justify-between group">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-zinc-200">{m.type}</p>
                          <p className="text-xs text-zinc-500">Tech: {m.technician}</p>
                          {m.remark && (
                            <p className="text-[10px] text-amber-500/70 italic bg-amber-500/5 px-2 py-1 rounded inline-block mt-1">
                              Remark: {m.remark}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-xs font-mono text-zinc-400">{m.last_maintenance_date}</p>
                            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                              m.status === 'Completed' ? 'text-emerald-500 border-emerald-500/20 bg-emerald-500/5' : 'text-red-400 border-red-400/20 bg-red-400/5'
                            }`}>
                              {m.status}
                            </span>
                          </div>
                          <button 
                            onClick={() => handleDeleteMaintenance(m.id)}
                            className="p-2 text-zinc-600 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default AssetHistoryModal;
