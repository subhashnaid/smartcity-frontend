import React, { useState, useEffect } from 'react';
import { TrendingUp, BarChart3, PieChart, Activity, Calendar, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart as RechartsPieChart, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import PageHeader from '@/components/PageHeader';

const AnalyticsPage: React.FC = () => {
  const [timeRange, setTimeRange] = useState('7d');
  const [chartData, setChartData] = useState<any[]>([]);
  const [systemData, setSystemData] = useState<any[]>([]);

  useEffect(() => {
    // Generate realistic analytics data
    const generateData = () => {
      const data = Array.from({ length: 30 }, (_, i) => ({
        date: `Day ${i + 1}`,
        devices: 840 + Math.floor(Math.random() * 20),
        alerts: 5 + Math.floor(Math.random() * 10),
        dataPoints: 2200000 + Math.floor(Math.random() * 400000),
        uptime: 98 + Math.random() * 2,
        waterLevel: 70 + Math.random() * 20,
        parkingOccupancy: 60 + Math.random() * 30,
        binFillLevel: 40 + Math.random() * 40,
        drainageFlow: 80 + Math.random() * 15
      }));
      setChartData(data);
    };

    const generateSystemData = () => {
      setSystemData([
        { name: 'Water Systems', value: 28, fill: '#3b82f6' },
        { name: 'Smart Parking', value: 24, fill: '#10b981' },
        { name: 'Drainage', value: 16, fill: '#8b5cf6' },
        { name: 'Smart Bins', value: 20, fill: '#f59e0b' },
        { name: 'Network', value: 12, fill: '#F87171' }
      ]);
    };

    generateData();
    generateSystemData();

    // Update data every 30 seconds
    const interval = setInterval(generateData, 30000);
    return () => clearInterval(interval);
  }, [timeRange]);

  const kpiData = [
    {
      title: 'Total Data Points',
      value: '2.4M',
      change: '+12.5%',
      trend: 'up',
      description: 'Last 24 hours'
    },
    {
      title: 'System Efficiency',
      value: '94.7%',
      change: '+2.1%',
      trend: 'up',
      description: 'Overall performance'
    },
    {
      title: 'Alert Resolution Time',
      value: '4.2 min',
      change: '-1.3 min',
      trend: 'up',
      description: 'Average response time'
    },
    {
      title: 'Network Coverage',
      value: '98.9%',
      change: '+0.5%',
      trend: 'up',
      description: 'LoRa network reach'
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <PageHeader
          title="Analytics Dashboard"
          titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-extrabold tracking-[-0.02em]"
          subtitle="Comprehensive analytics and insights for your Smart City infrastructure"
        />
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-full sm:w-32">
              <Calendar className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">24 Hours</SelectItem>
              <SelectItem value="7d">7 Days</SelectItem>
              <SelectItem value="30d">30 Days</SelectItem>
              <SelectItem value="90d">90 Days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" className="flex-1 sm:flex-none">
            <Download className="h-4 w-4 mr-2 shrink-0" />
            <span className="truncate">Export Report</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {kpiData.map((kpi, index) => (
          <div
            key={index}
            className="relative overflow-hidden bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80 rounded-[14px] p-6 shadow-[0_4px_14px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_-2px_rgba(8,183,194,0.2)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-250"
          >
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <p className="app-card-title text-muted-foreground">{kpi.title}</p>
                <p className="app-kpi-value font-extrabold text-2xl text-[#08B7C2]">{kpi.value}</p>
                <div className="flex items-center gap-2">
                  <span className={`app-body-text font-medium ${kpi.trend === 'up' ? 'text-emerald-500' : 'text-rose-500 dark:text-rose-400'}`}>
                    {kpi.change}
                  </span>
                  <span className="app-metadata-text text-muted-foreground">{kpi.description}</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-[#0BB8A1] via-[#08B7C2] to-[#015F86] shadow-[0_4px_14px_rgba(8,183,194,0.35)] border border-white/25 shrink-0 transition-transform duration-250 hover:-translate-y-0.5 hover:scale-105">
                <TrendingUp className="h-6 w-6 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Device Activity Chart */}
        <Card className="border border-[rgba(8,166,195,0.18)] dark:border-2 dark:border-[#0096C7]/50 dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] shadow-[0_2px_10px_-2px_rgba(8,183,194,0.06)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[rgba(8,183,194,0.35)] dark:hover:border-[#00D2FF]/80 hover:shadow-[0_8px_24px_-2px_rgba(8,183,194,0.15)] transition-all duration-250">
          <CardHeader>
            <CardTitle className="relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] flex items-center gap-2 before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
              <Activity className="h-5 w-5 text-[#08B7C2]" />
              Device Activity Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: '8px' }} labelStyle={{ fontSize: 12 }} itemStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="devices"
                  stroke="#3b82f6"
                  fill="url(#gradient1)"
                />
                <defs>
                  <linearGradient id="gradient1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Alert Trends */}
        <Card className="border border-[rgba(8,166,195,0.18)] dark:border-2 dark:border-[#0096C7]/50 dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] shadow-[0_2px_10px_-2px_rgba(8,183,194,0.06)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[rgba(8,183,194,0.35)] dark:hover:border-[#00D2FF]/80 hover:shadow-[0_8px_24px_-2px_rgba(8,183,194,0.15)] transition-all duration-250">
          <CardHeader>
            <CardTitle className="relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] flex items-center gap-2 before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
              <BarChart3 className="h-5 w-5 text-[#08B7C2]" />
              Alert Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: '8px' }} labelStyle={{ fontSize: 12 }} itemStyle={{ fontSize: 12 }} />
                <Bar dataKey="alerts" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Real-time Data Stream */}
      <Card className="border border-[rgba(8,166,195,0.18)] dark:border-2 dark:border-[#0096C7]/50 dark:border-t-2 dark:border-t-[#00A3FF] rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] shadow-[0_2px_10px_-2px_rgba(8,183,194,0.06)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] hover:border-[rgba(8,183,194,0.35)] dark:hover:border-[#00D2FF]/80 hover:shadow-[0_8px_24px_-2px_rgba(8,183,194,0.15)] transition-all duration-250">
        <CardHeader>
          <CardTitle className="relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">Real-time Data Stream</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: '8px' }} labelStyle={{ fontSize: 12 }} itemStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="waterLevel" stroke="#3b82f6" name="Water Level" />
              <Line type="monotone" dataKey="parkingOccupancy" stroke="#10b981" name="Parking" />
              <Line type="monotone" dataKey="binFillLevel" stroke="#f59e0b" name="Bin Fill" />
              <Line type="monotone" dataKey="drainageFlow" stroke="#8b5cf6" name="Drainage" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsPage;