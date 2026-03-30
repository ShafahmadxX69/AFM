import React, { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  Package, 
  CheckCircle2, 
  AlertCircle,
  DollarSign
} from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardStats {
  totalAssets: number;
  totalPurchaseValue: number;
  totalCurrentBookValue: number;
  assetsInUse: number;
  assetsDamaged: number;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    fetch(`/api/dashboard`)
      .then(res => res.json())
      .then(data => setStats(data));
  }, []);

  if (!stats) return <div className="p-8 text-zinc-500">Loading dashboard...</div>;

  const cards = [
    { label: 'Total Assets', value: stats.totalAssets, icon: Package, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Total Value', value: `Rp ${(stats.totalPurchaseValue || 0).toLocaleString()}`, icon: DollarSign, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'In Use', value: stats.assetsInUse, icon: CheckCircle2, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Damaged', value: stats.assetsDamaged, icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-500/10' },
  ];

  const chartData = [
    { name: 'Hardware', value: 400 },
    { name: 'Software', value: 300 },
    { name: 'Furniture', value: 300 },
    { name: 'Vehicle', value: 200 },
  ];

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <header>
        <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">Dashboard</h2>
        <p className="text-zinc-500 mt-1">Overview of your facility and asset ecosystem.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2 rounded-lg ${card.bg}`}>
                <card.icon className={`w-5 h-5 ${card.color}`} />
              </div>
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="space-y-1">
              <p className="text-zinc-500 text-sm font-medium">{card.label}</p>
              <h3 className="text-2xl font-bold text-zinc-100">{card.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 p-6 rounded-2xl h-[400px]">
          <h3 className="text-lg font-semibold text-zinc-100 mb-6">Asset Distribution</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis dataKey="name" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px' }}
                itemStyle={{ color: '#f4f4f5' }}
              />
              <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl h-[400px]">
          <h3 className="text-lg font-semibold text-zinc-100 mb-6">Recent Activity</h3>
          <div className="space-y-4 overflow-y-auto h-[300px] pr-2 scrollbar-hide">
            {[
              { user: 'Ahmad', action: 'Booked Meeting Room A', time: '2 mins ago', type: 'booking' },
              { user: 'System', action: 'Maintenance Overdue: Toyota Avanza', time: '1 hour ago', type: 'alert' },
              { user: 'Jane', action: 'Finished using MacBook Pro', time: '3 hours ago', type: 'usage' },
              { user: 'Admin', action: 'Added new Asset: AST-007', time: '5 hours ago', type: 'admin' },
            ].map((activity, i) => (
              <div key={i} className="flex gap-3 items-start p-3 rounded-xl bg-zinc-950/50 border border-zinc-800/50">
                <div className={`w-2 h-2 rounded-full mt-1.5 ${
                  activity.type === 'alert' ? 'bg-red-500' : 
                  activity.type === 'booking' ? 'bg-emerald-500' : 'bg-blue-500'
                }`} />
                <div>
                  <p className="text-xs text-zinc-200 font-medium">{activity.action}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-zinc-500">{activity.user}</span>
                    <span className="text-[10px] text-zinc-400">• {activity.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
