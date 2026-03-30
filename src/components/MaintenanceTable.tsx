import React, { useState, useEffect } from 'react';
import { Wrench, Calendar, User, DollarSign, CheckCircle2, Clock, AlertCircle, X, Send, XCircle, FileText, Table, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { useDialog } from './ui/Dialog.tsx';

interface Maintenance {
  id: number;
  asset_id: string;
  asset_name: string;
  last_maintenance_date: string;
  next_maintenance_date: string;
  type: string;
  technician: string;
  cost: number;
  status: string;
  remark?: string;
}

interface Asset {
  id: string;
  name: string;
}

const MaintenanceTable: React.FC = () => {
  const dialog = useDialog();
  const [maintenance, setMaintenance] = useState<Maintenance[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [formData, setFormData] = useState({
    asset_id: '',
    last_maintenance_date: new Date().toISOString().split('T')[0],
    next_maintenance_date: '',
    type: 'Routine Service',
    technician: '',
    cost: 0,
    status: 'Pending'
  });

  const [finishingMaintenance, setFinishingMaintenance] = useState<Maintenance | null>(null);
  const [remarks, setRemarks] = useState('');

  const fetchMaintenance = () => {
    fetch(`/api/maintenance`)
      .then(res => res.json())
      .then(data => setMaintenance(data));
  };

  useEffect(() => {
    fetchMaintenance();
      
    fetch(`/api/assets`)
      .then(res => res.json())
      .then(data => setAssets(data));
  }, []);

  const handleFinish = async () => {
    if (!finishingMaintenance) return;
    if (!remarks.trim()) {
      dialog.alert("Missing Information", "Please enter remarks before finishing.");
      return;
    }
    const res = await fetch(`/api/maintenance/${finishingMaintenance.id}/finish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remark: remarks })
    });
    if (res.ok) {
      setFinishingMaintenance(null);
      setRemarks('');
      fetchMaintenance();
    }
  };

  const handleAbort = async (id: number) => {
    const remark = await dialog.prompt('Cancel Maintenance', 'Please enter a remark for cancellation:');
    if (remark === null) return; // User cancelled prompt
    if (!remark.trim()) {
      dialog.alert("Invalid Remark", "Please enter a remark for cancellation.");
      return;
    }

    const confirmed = await dialog.confirm('Confirm Cancellation', 'Are you sure you want to cancel this maintenance?');
    if (!confirmed) return;
    
    const res = await fetch(`/api/maintenance/${id}/abort`, { 
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remark })
    });
    if (res.ok) {
      dialog.alert("Success", "Maintenance cancelled successfully.");
      fetchMaintenance();
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = await dialog.confirm('Delete Record', 'Are you sure you want to delete this maintenance record from history?');
    if (!confirmed) return;
    
    const res = await fetch(`/api/maintenance/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchMaintenance();
    }
  };

  const filteredMaintenance = maintenance.filter(m => {
    if (activeTab === 'active') return m.status.toLowerCase() !== 'completed' && m.status.toLowerCase() !== 'aborted';
    return m.status.toLowerCase() === 'completed' || m.status.toLowerCase() === 'aborted';
  });

  const handleDownloadExcel = () => {
    const data = filteredMaintenance.map(m => ({
      'Asset ID': m.asset_id,
      'Asset Name': m.asset_name,
      'Last Service': m.last_maintenance_date,
      'Next Service': m.next_maintenance_date,
      'Type': m.type,
      'Technician': m.technician,
      'Cost': m.cost,
      'Status': m.status
    }));
    exportToExcel(data, `Maintenance_${activeTab === 'active' ? 'Active' : 'History'}_Report_${new Date().toISOString().split('T')[0]}`);
  };

  const handleDownloadPDF = () => {
    const headers = ['Asset', 'Last Service', 'Next Service', 'Type', 'Technician', 'Cost', 'Status'];
    const data = filteredMaintenance.map(m => [
      `${m.asset_name} (${m.asset_id})`,
      m.last_maintenance_date,
      m.next_maintenance_date,
      m.type,
      m.technician,
      (m.cost || 0).toLocaleString(),
      m.status
    ]);
    exportToPDF(headers, data, `Maintenance_${activeTab === 'active' ? 'Active' : 'History'}_Report_${new Date().toISOString().split('T')[0]}`, `Asset Maintenance ${activeTab === 'active' ? 'Active Logs' : 'History'}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/maintenance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        dialog.alert("Success", "Maintenance record added successfully.");
        setIsModalOpen(false);
        fetchMaintenance();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'pending': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'overdue': return 'text-red-500 bg-red-500/10 border-red-500/20';
      case 'aborted': return 'text-red-400 bg-red-400/10 border-red-400/20';
      default: return 'text-zinc-400 bg-zinc-400/10 border-zinc-400/20';
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">
            {activeTab === 'active' ? 'Maintenance Logs' : 'Maintenance History'}
          </h2>
          <p className="text-zinc-500 mt-1">
            {activeTab === 'active' ? 'Track service history and upcoming maintenance.' : 'Log of completed maintenance services.'}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-1 rounded-xl mr-4">
            <button 
              onClick={() => setActiveTab('active')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'active' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'}`}
            >
              Active Logs
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'history' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'}`}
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

          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-emerald-500 text-zinc-950 px-4 py-2 rounded-xl font-bold hover:bg-emerald-400 transition-all flex items-center gap-2"
          >
            <Wrench className="w-4 h-4" />
            Schedule Service
          </button>
        </div>
      </header>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <h3 className="text-xl font-bold text-zinc-100">Schedule Maintenance</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-zinc-200">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Asset</label>
                  <select 
                    required
                    value={formData.asset_id}
                    onChange={e => setFormData({...formData, asset_id: e.target.value})}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  >
                    <option value="">Select Asset</option>
                    {assets.map(a => <option key={a.id} value={a.id}>{a.name} ({a.id})</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Last Service</label>
                    <input 
                      type="date" 
                      value={formData.last_maintenance_date}
                      onChange={e => setFormData({...formData, last_maintenance_date: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Next Service</label>
                    <input 
                      type="date" 
                      value={formData.next_maintenance_date}
                      onChange={e => setFormData({...formData, next_maintenance_date: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Type</label>
                    <input 
                      type="text" 
                      value={formData.type}
                      onChange={e => setFormData({...formData, type: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200"
                      placeholder="e.g. Routine Service"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Technician</label>
                    <input 
                      type="text" 
                      value={formData.technician}
                      onChange={e => setFormData({...formData, technician: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200"
                      placeholder="Technician Name"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Cost (Rp)</label>
                    <input 
                      type="number" 
                      value={formData.cost}
                      onChange={e => setFormData({...formData, cost: Number(e.target.value)})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Status</label>
                    <select 
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value})}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-200"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Completed">Completed</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full bg-emerald-500 text-zinc-950 py-3 rounded-xl font-bold hover:bg-emerald-400 flex items-center justify-center gap-2 mt-4">
                  Record Maintenance <Send className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {finishingMaintenance && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-lg shadow-2xl"
            >
              <h3 className="text-2xl font-bold text-zinc-100 mb-2">Finish Maintenance</h3>
              <p className="text-zinc-500 mb-6">Enter service remarks to complete this maintenance record.</p>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Remarks / Service Notes</label>
                  <textarea 
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="Describe the work done, parts replaced, etc."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 h-32"
                  />
                </div>
                
                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => setFinishingMaintenance(null)}
                    className="flex-1 py-3 rounded-xl font-bold text-zinc-400 hover:text-zinc-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleFinish}
                    disabled={!remarks.trim()}
                    className="flex-1 bg-emerald-500 text-zinc-950 py-3 rounded-xl font-bold hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Finish Service
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-950/50 border-b border-zinc-800">
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Asset</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Technician</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Last Service</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Next Service</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Cost</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {filteredMaintenance.map((m, i) => (
                <motion.tr 
                  key={m.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="hover:bg-zinc-800/30 transition-colors group"
                >
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-zinc-100 group-hover:text-emerald-500 transition-colors">{m.asset_name}</span>
                      <span className="text-[10px] font-mono text-zinc-500">{m.asset_id}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-400">{m.type}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-zinc-400">
                      <User className="w-3 h-3 text-zinc-500" />
                      {m.technician}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-400 font-mono">{m.last_maintenance_date}</td>
                  <td className="px-6 py-4 text-sm text-zinc-400 font-mono">{m.next_maintenance_date}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-sm font-bold text-zinc-200">
                      <span className="text-emerald-500">Rp</span>
                      {(m.cost || 0).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(m.status)}`}>
                        {m.status}
                      </span>
                      {m.status.toLowerCase() !== 'completed' && m.status.toLowerCase() !== 'aborted' && (
                        <>
                          <button 
                            onClick={() => setFinishingMaintenance(m)}
                            className="p-1.5 hover:bg-emerald-500/10 text-zinc-500 hover:text-emerald-500 rounded-lg transition-all"
                            title="Finish Service"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleAbort(m.id)}
                            className="p-1.5 hover:bg-red-500/10 text-zinc-500 hover:text-red-500 rounded-lg transition-all"
                            title="Abort Service"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-zinc-500 italic truncate max-w-[150px]">
                    <div className="flex items-center justify-between gap-2">
                      <span>{m.remark || '-'}</span>
                      {(m.status.toLowerCase() === 'completed' || m.status.toLowerCase() === 'aborted') && (
                        <button 
                          onClick={() => handleDelete(m.id)}
                          className="p-1.5 hover:bg-red-500/10 text-zinc-500 hover:text-red-500 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
              {filteredMaintenance.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-zinc-500 space-y-2">
                      <AlertCircle className="w-8 h-8 opacity-20" />
                      <p className="text-sm font-medium">No {activeTab === 'active' ? 'active' : 'history'} maintenance records found.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MaintenanceTable;
