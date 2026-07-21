// src/Dashboard.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { Line } from 'react-chartjs-2';
import { supabase } from './supabaseClient';
import { useDeviceStatus } from './hooks/useDeviceStatus';
import {
  TrendingUp,
  ArrowUpCircle,
  ArrowDownCircle,
  Database,
  Wifi,
  WifiOff,
  AlertTriangle,
  Activity,
  RefreshCw,
  LogOut,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartData,
  ChartOptions,
} from 'chart.js';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

interface TurbidityRecord {
  id: string;
  created_at: string;
  recorded_at: string | null;
  ntu: number;
  status: string;
  device_health: string;
  is_anomaly: boolean | null;
}

interface PredictionRecord {
  predicted_ntu: number;
  predicted_status: string;
  yhat_lower?: number;
  yhat_upper?: number;
  target_time: string;
}

type WaterQuality = {
  label: string;
  textClass: string;
  bgClass: string;
  dotClass: string;
  borderClass: string;
};

type ConnectionStatus = 'online' | 'offline' | 'connecting';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/** Ambil timestamp yang paling akurat: recorded_at (waktu sensor) > created_at (waktu server) */
const getDisplayTime = (record: TurbidityRecord): string => {
  return record.recorded_at || record.created_at;
};

const getWaterQuality = (ntu: number | null): WaterQuality => {
  if (ntu === null)
    return { 
      label: 'Memuat...', 
      textClass: 'text-gray-400', 
      bgClass: 'bg-gray-100', 
      dotClass: 'bg-gray-400', 
      borderClass: 'border-gray-200' 
    };

  if (ntu <= 5)
    return { 
      label: 'Sangat Jernih', 
      textClass: 'text-emerald-600', 
      bgClass: 'bg-emerald-50',  
      dotClass: 'bg-emerald-500', 
      borderClass: 'border-emerald-200' 
    };

  if (ntu <= 25)
    return { 
      label: 'Jernih',        
      textClass: 'text-teal-600',    
      bgClass: 'bg-teal-50',    
      dotClass: 'bg-teal-500',    
      borderClass: 'border-teal-200'    
    };

  if (ntu <= 50)
    return { 
      label: 'Agak Keruh',    
      textClass: 'text-amber-600',   
      bgClass: 'bg-amber-50',   
      dotClass: 'bg-amber-500',   
      borderClass: 'border-amber-200'   
    };

  if (ntu <= 100)
    return { 
      label: 'Keruh',         
      textClass: 'text-orange-600',  
      bgClass: 'bg-orange-50',  
      dotClass: 'bg-orange-500',  
      borderClass: 'border-orange-200'  
    };

  return { 
    label: 'Sangat Keruh', 
    textClass: 'text-red-600',     
    bgClass: 'bg-red-50',     
    dotClass: 'bg-red-500',     
    borderClass: 'border-red-200'     
  };
};

type HealthInfo = {
  label: string;
  desc: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  icon: React.FC<{ className?: string }>;
};

const getHealthInfo = (raw: string | null, isOffline: boolean): HealthInfo => {
  if (isOffline)
    return { 
      label: 'Perangkat Offline', 
      desc: 'Sensor terputus atau sedang tidak aktif.', 
      textClass: 'text-gray-500', 
      bgClass: 'bg-gray-100', 
      borderClass: 'border-gray-300', 
      icon: WifiOff 
    };

  if (!raw)
    return { 
      label: 'Memuat...', 
      desc: '', 
      textClass: 'text-gray-400', 
      bgClass: 'bg-gray-50', 
      borderClass: 'border-gray-200', 
      icon: Wifi 
    };

  switch (raw) {
    case 'OK':
    case 'BOOT_OK':
      return { 
        label: 'Perangkat Normal', 
        desc: 'Sensor aktif & terhubung ke cloud.', 
        textClass: 'text-emerald-600', 
        bgClass: 'bg-emerald-50', 
        borderClass: 'border-emerald-200', 
        icon: Wifi 
      };

    case 'WN':
      return { 
        label: 'Mode Lokal', 
        desc: 'WiFi terputus, data disimpan offline.', 
        textClass: 'text-amber-600', 
        bgClass: 'bg-amber-50', 
        borderClass: 'border-amber-200', 
        icon: WifiOff 
      };

    case 'CR':
    case 'SENSOR_DRY':
      return { 
        label: 'Sensor Kering!', 
        desc: 'Sensor tidak tercelup air — periksa segera.', 
        textClass: 'text-red-600', 
        bgClass: 'bg-red-50', 
        borderClass: 'border-red-200', 
        icon: AlertTriangle 
      };

    case 'ADC_ANOMALI':
      return { 
        label: 'ADC Anomali', 
        desc: 'Nilai ADC di luar rentang valid.', 
        textClass: 'text-red-600', 
        bgClass: 'bg-red-50', 
        borderClass: 'border-red-200', 
        icon: AlertTriangle 
      };

    default:
      return { 
        label: raw, 
        desc: '', 
        textClass: 'text-gray-500', 
        bgClass: 'bg-gray-50', 
        borderClass: 'border-gray-200', 
        icon: Wifi 
      };
  }
};

const QUALITY_GUIDE = [
  { range: '0 – 5 NTU',    label: 'Sangat Jernih', desc: 'Aman dikonsumsi langsung',           dotClass: 'bg-emerald-500' },
  { range: '5 – 25 NTU',   label: 'Jernih',         desc: 'Baik untuk penggunaan umum',         dotClass: 'bg-teal-500'    },
  { range: '25 – 50 NTU',  label: 'Agak Keruh',     desc: 'Perlu pemantauan lebih lanjut',      dotClass: 'bg-amber-500'   },
  { range: '50 – 100 NTU', label: 'Keruh',          desc: 'Tidak disarankan untuk dikonsumsi',  dotClass: 'bg-orange-500'  },
  { range: '> 100 NTU',    label: 'Sangat Keruh',   desc: 'Tidak layak untuk digunakan',        dotClass: 'bg-red-500'     },
];

// ─────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

const WaveDecor: React.FC = () => (
  <svg 
    className="absolute bottom-0 left-0 w-full opacity-10" 
    viewBox="0 0 1440 80" 
    preserveAspectRatio="none"
  >
    <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="white" />
  </svg>
);

interface PulseDotProps {
  className?: string;
  status?: ConnectionStatus;
}

const PulseDot: React.FC<PulseDotProps> = ({ className = '', status = 'online' }) => {
  const getStatusColors = () => {
    switch (status) {
      case 'online':
        return { bg: 'bg-emerald-500', ping: 'bg-emerald-400' };
      case 'offline':
        return { bg: 'bg-gray-400', ping: 'bg-gray-300' };
      case 'connecting':
        return { bg: 'bg-amber-500', ping: 'bg-amber-400' };
      default:
        return { bg: 'bg-gray-400', ping: 'bg-gray-300' };
    }
  };

  const colors = getStatusColors();

  return (
    <span className={`relative flex h-2.5 w-2.5 ${className}`}>
      {status === 'online' && (
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${colors.ping} opacity-75`} />
      )}
      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${colors.bg}`} />
    </span>
  );
};

interface StatCardProps {
  icon: React.FC<{ className?: string }>;
  label: string;
  value: string;
  subValue?: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon: Icon, label, value, subValue }) => (
  <div className="bg-white rounded-2xl p-5 flex items-center gap-4 border border-accent/60 shadow-sm hover:shadow-md transition-shadow duration-300">
    <div className="w-11 h-11 rounded-xl bg-accent/40 flex items-center justify-center shrink-0">
      <Icon className="w-6 h-6 text-primary" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-xs font-semibold text-secondary/70 uppercase tracking-widest truncate">
        {label}
      </p>
      <p className="text-lg font-bold text-primary mt-0.5 font-mono">
        {value}
      </p>
      {subValue && (
        <p className="text-xs text-secondary/60 mt-0.5">{subValue}</p>
      )}
    </div>
  </div>
);

/** Komponen Pagination reusable */
interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-accent/30">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 0}
        className={`p-2 rounded-lg transition-colors ${
          currentPage === 0 
            ? 'text-gray-300 cursor-not-allowed' 
            : 'text-primary hover:bg-accent/30'
        }`}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="text-xs font-semibold text-secondary px-3 py-1 bg-accent/20 rounded-lg">
        Halaman {currentPage + 1} dari {totalPages}
      </span>
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages - 1}
        className={`p-2 rounded-lg transition-colors ${
          currentPage >= totalPages - 1 
            ? 'text-gray-300 cursor-not-allowed' 
            : 'text-primary hover:bg-accent/30'
        }`}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// MAIN DASHBOARD COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

interface DashboardProps {
  onLogout: () => void;
}

const ITEMS_PER_PAGE = 20;

const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  // State
  const [history, setHistory] = useState<TurbidityRecord[]>([]);
  const [anomalies, setAnomalies] = useState<TurbidityRecord[]>([]);
  const [deviceHealth, setDeviceHealth] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<PredictionRecord | null>(null);
  const [anomalyCount, setAnomalyCount] = useState<number>(0);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Paging state
  const [dataPage, setDataPage] = useState(0);
  const [anomalyPage, setAnomalyPage] = useState(0);

  // Login notification
  const [showLoginNotification, setShowLoginNotification] = useState(false);

  const deviceStatuses = useDeviceStatus();
  const primaryDevice  = deviceStatuses[0];

  const connectionStatus: ConnectionStatus = primaryDevice?.isOnline
    ? 'online'
    : primaryDevice
      ? 'offline'
      : 'connecting';

  const lastSeen = primaryDevice?.last_seen_at
    ? new Date(primaryDevice.last_seen_at)
    : null;

  // ─── FETCH DATA ───────────────────────────────────────────────────────────

  const fetchTurbidity = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('turbidity_valid')
        .select('id, created_at, recorded_at, ntu, status, device_health, is_anomaly')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      // Simpan as-is (descending: terbaru di index 0)
      setHistory(data || []);

    } catch (e: any) {
      console.error('[fetch] turbidity:', e);
      setError('Gagal memuat data turbidity');
    }
  }, []);

  const fetchAnomalies = useCallback(async () => {
    try {
      const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const { data, error } = await supabase
        .from('turbidity_valid')
        .select('id, created_at, recorded_at, ntu, status, device_health, is_anomaly')
        .eq('is_anomaly', true)
        .gte('created_at', cutoff24h)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setAnomalies(data || []);
    } catch (e: any) {
      console.error('[fetch] anomalies:', e);
    }
  }, []);

  const fetchDeviceHealth = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('turbidity_data')
        .select('device_health')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setDeviceHealth(data?.device_health ?? null);
    } catch (e: any) {
      console.error('[fetch] device_health:', e);
    }
  }, []);

  const fetchPrediction = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('turbidity_predictions')
        .select('predicted_ntu, predicted_status, yhat_lower, yhat_upper, target_time')
        .order('predicted_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setPrediction(data || null);
    } catch (e: any) {
      setPrediction(null);
    }
  }, []);

  const fetchAnomalyCount = useCallback(async () => {
    try {
      const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const { count, error } = await supabase
        .from('turbidity_valid')
        .select('id', { count: 'exact', head: true })
        .eq('is_anomaly', true)
        .gte('created_at', cutoff24h);

      if (error) throw error;
      setAnomalyCount(count || 0);
    } catch (e: any) {
      setAnomalyCount(0);
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    await Promise.all([
      fetchTurbidity(),
      fetchAnomalies(),
      fetchDeviceHealth(),
      fetchPrediction(),
      fetchAnomalyCount(),
    ]);

    setLastUpdate(new Date());
    setIsLoading(false);
  }, [fetchTurbidity, fetchAnomalies, fetchDeviceHealth, fetchPrediction, fetchAnomalyCount]);

  // ─── REALTIME SUBSCRIPTION ────────────────────────────────────────────────

  useEffect(() => {
    fetchAll();

    const realtimeChannel = supabase
      .channel('turbidity_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'turbidity_data',
        },
        (payload) => {
          console.log('[Realtime] New data inserted to turbidity_data:', payload);
          fetchTurbidity();
          fetchAnomalies();
          fetchDeviceHealth();
          setLastUpdate(new Date());
        }
      )
      .subscribe((status) => {
        console.log('[Realtime] Subscription status:', status);
      });

    const pollingInterval = setInterval(() => {
      fetchAll();
    }, 15000);

    return () => {
      if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
      }
      clearInterval(pollingInterval);
    };
  }, [fetchAll, fetchTurbidity, fetchAnomalies, fetchDeviceHealth]);

  useEffect(() => {
    if (sessionStorage.getItem('aquos_just_logged_in') === 'true') {
      setShowLoginNotification(true);
      sessionStorage.removeItem('aquos_just_logged_in');

      const timer = setTimeout(() => {
        setShowLoginNotification(false);
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, []);

  // ─── DERIVED VALUES ───────────────────────────────────────────────────────

  // history[0] = data TERBARU (karena descending, tidak di-reverse)
  const currentNTU = history.length > 0 ? history[0].ntu : null;

  const avgValue = history.length > 0 
    ? history.reduce((sum, d) => sum + d.ntu, 0) / history.length 
    : null;

  const maxValue = history.length > 0 ? Math.max(...history.map(d => d.ntu)) : null;
  const minValue = history.length > 0 ? Math.min(...history.map(d => d.ntu)) : null;

  const quality = getWaterQuality(currentNTU);

  const isCritical = ['CR', 'SENSOR_DRY', 'ADC_ANOMALI'].includes(deviceHealth || '');
  const isOffline = connectionStatus === 'offline';

  const healthInfo = getHealthInfo(deviceHealth, isOffline);
  const HealthIcon = healthInfo.icon;

  // Paging: slice data untuk tabel (terbaru di atas, sudah descending)
  const paginatedData = history.slice(
    dataPage * ITEMS_PER_PAGE, 
    (dataPage + 1) * ITEMS_PER_PAGE
  );

  // Paging: slice data anomali
  const paginatedAnomalies = anomalies.slice(
    anomalyPage * ITEMS_PER_PAGE,
    (anomalyPage + 1) * ITEMS_PER_PAGE
  );

  // ─── CHART DATA ───────────────────────────────────────────────────────────
  // Chart butuh ascending (terlama ke terbaru), jadi reverse history
  const chartHistory = [...history].reverse();

  const chartData: ChartData<'line'> = {
    labels: chartHistory.map(d => 
      new Date(getDisplayTime(d)).toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit'
      })
    ),
    datasets: [{
      label: 'Turbidity (NTU)',
      data: chartHistory.map(d => d.ntu),
      borderColor: '#567C8D',
      backgroundColor: (ctx) => {
        if (!ctx.chart.ctx) return 'rgba(86,124,141,0.1)';
        const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, 'rgba(86,124,141,0.25)');
        gradient.addColorStop(1, 'rgba(86,124,141,0.01)');
        return gradient;
      },
      tension: 0.45,
      fill: true,
      pointRadius: 4,
      pointBackgroundColor: '#2F4156',
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointHoverRadius: 7,
    }],
  };

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#2F4156',
        titleColor: '#C8D9E6',
        bodyColor: '#fff',
        padding: 12,
        cornerRadius: 10,
        displayColors: false,
        callbacks: {
          label: (ctx) => {
            const yValue = ctx.parsed.y;
            return yValue !== null ? `${yValue.toFixed(2)} NTU` : 'N/A';
          },
          afterLabel: (ctx) => {
            const record = chartHistory[ctx.dataIndex];
            return record.status ? `Status: ${record.status}` : '';
          },
        },
      },
    },
    scales: {
      x: { 
        grid: { color: 'rgba(200,217,230,0.25)' }, 
        ticks: { 
          color: '#567C8D', 
          font: { size: 10, family: 'Poppins' },
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 10,
        },
      },
      y: { 
        grid: { color: 'rgba(200,217,230,0.25)' }, 
        ticks: { 
          color: '#567C8D', 
          font: { size: 10, family: 'Poppins' } 
        },
        beginAtZero: true,
      },
    },
    interaction: {
      intersect: false,
      mode: 'index',
    },
  };

  // ─── LOADING STATE ────────────────────────────────────────────────────────

  if (isLoading && history.length === 0) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-5 font-poppins">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-accent" />
          <div className="absolute inset-0 rounded-full border-4 border-t-secondary animate-spin" />
        </div>
        <div className="text-center">
          <p className="text-primary font-semibold text-lg">Memuat Data</p>
          <p className="text-secondary text-sm mt-1">Menghubungkan ke Supabase…</p>
        </div>
      </div>
    );
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background font-poppins">

      {/* ══ HEADER ═════════════════════════════════════════════════════════ */}
      <header className="relative bg-primary overflow-hidden">
        <WaveDecor />
        <div 
          className="absolute inset-0 opacity-5" 
          style={{ 
            backgroundImage: 'radial-gradient(circle, #C8D9E6 1px, transparent 1px)', 
            backgroundSize: '24px 24px' 
          }} 
        />
        <div className="relative max-w-[95%] mx-auto px-6 lg:px-10 py-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src="/logo1.jpeg" alt="AQUOS Logo" className="w-12 h-12 object-cover rounded-lg" />
            <div>
              <h1 className="text-white font-bold text-xl lg:text-2xl leading-tight tracking-tight">
                AQUOS
              </h1>
              <p className="text-accent/70 text-xs mt-0.5 tracking-wide">
                Monitoring Kekeruhan Air
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-2 border rounded-full px-4 py-2 backdrop-blur-sm transition-all duration-300 ${
                isOffline 
                  ? 'bg-gray-100/20 border-gray-300/30' 
                  : 'bg-white/10 border-white/15'
              }`}>
                <PulseDot status={connectionStatus} />
                <span className={`text-xs font-semibold tracking-widest uppercase ${
                  isOffline ? 'text-gray-300' : 'text-white'
                }`}>
                  {isOffline ? 'OFFLINE' : 'LIVE'}
                </span>
              </div>

              <button
                onClick={() => setShowLogoutModal(true)}
                title="Keluar"
                className="flex items-center gap-1.5 bg-white/10 border border-white/15 hover:bg-red-500/20 hover:border-red-300/30 text-white/80 hover:text-white rounded-full px-3 py-2 text-xs font-semibold transition-all duration-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>

            {lastUpdate && (
              <p className="text-accent/60 text-xs">
                Diperbarui {lastUpdate.toLocaleTimeString('id-ID')}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Login Notification */}
      <div className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3
        px-5 py-3.5 rounded-2xl shadow-lg border text-sm font-medium font-poppins
        whitespace-nowrap pointer-events-none transition-all duration-300
        ${showLoginNotification ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3'}
        bg-emerald-50 border-emerald-200 text-emerald-700`}
        role="alert">
        <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
        <span>Berhasil masuk! Selamat datang di Dashboard AQUOS.</span>
      </div>

      {/* ══ MAIN ════════════════════════════════════════════════════════════ */}
      <main className="max-w-[95%] mx-auto px-6 lg:px-10 py-8 space-y-6">

        {/* ── Error Banner ── */}
        {error && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl px-5 py-4 text-red-700">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-semibold">{error}</p>
            <button 
              onClick={fetchAll}
              className="ml-auto text-xs font-semibold underline hover:text-red-800 flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              Coba Lagi
            </button>
          </div>
        )}

        {/* ── Offline Warning ── */}
        {isOffline && !error && (
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 text-amber-700">
            <WifiOff className="w-5 h-5 shrink-0" />
            <p className="text-sm font-semibold">
              Perangkat offline — data terakhir diperbarui{' '}
              {lastSeen ? lastSeen.toLocaleTimeString('id-ID') : 'tidak tersedia'}
            </p>
          </div>
        )}

        {/* ── Critical Alert ── */}
        {isCritical && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl px-5 py-4 text-red-700">
            <AlertTriangle className="w-5 h-5 shrink-0 animate-pulse" />
            <p className="text-sm font-semibold">
              {deviceHealth === 'SENSOR_DRY'
                ? '⚠️ Sensor kering — pastikan sensor tercelup ke dalam air!'
                : deviceHealth === 'ADC_ANOMALI'
                ? '⚠️ ADC anomali terdeteksi — periksa koneksi sensor!'
                : '⚠️ Status perangkat kritis — perlu perhatian segera!'}
            </p>
          </div>
        )}

        {/* ── Row 1: Hero Cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* Current NTU */}
          <div className="relative bg-primary rounded-3xl p-7 overflow-hidden shadow-lg shadow-primary/20">
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-secondary/30" />
            <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-secondary/20" />
            <div className="relative z-10">
              <p className="text-accent/80 text-xs font-semibold uppercase tracking-widest mb-5">
                Nilai Saat Ini
              </p>
              <div className="flex items-end gap-2 mb-4">
                <span className="text-5xl font-bold text-white font-mono leading-none">
                  {currentNTU !== null ? currentNTU.toFixed(1) : '--'}
                </span>
                <span className="text-accent/70 text-lg mb-1 font-medium">NTU</span>
              </div>
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${quality.bgClass} border ${quality.borderClass}`}>
                <span className={`w-2 h-2 rounded-full ${quality.dotClass}`} />
                <span className={`text-xs font-bold ${quality.textClass}`}>
                  {quality.label}
                </span>
              </div>
            </div>
          </div>

          {/* Device Health */}
          <div className={`rounded-3xl p-7 border-2 shadow-sm transition-all duration-500 ${healthInfo.bgClass} ${healthInfo.borderClass}`}>
            <div className="flex items-center gap-2 mb-5">
              <span className="text-secondary/80 text-xs font-semibold uppercase tracking-widest">
                Status Perangkat
              </span>
            </div>
            <div className="flex items-center gap-3 mb-2">
              <HealthIcon className={`w-7 h-7 ${healthInfo.textClass} ${isCritical ? 'animate-pulse' : ''}`} />
              <p className={`text-2xl font-bold ${healthInfo.textClass}`}>
                {healthInfo.label}
              </p>
            </div>
            <p className={`text-sm mt-2 ${healthInfo.textClass} opacity-70`}>
              {healthInfo.desc}
            </p>
          </div>

          {/* Prediction Card */}
          <div className="bg-white rounded-3xl p-7 border border-accent/60 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <span className="text-secondary/80 text-xs font-semibold uppercase tracking-widest">
                Prediksi AI
              </span>
              {prediction === null && (
                <span className="text-[10px] bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full">
                  Prediksi AI (Prophet)
                </span>
              )}
            </div>
            <p className="text-4xl font-bold text-secondary font-mono mb-2">
              {prediction?.predicted_ntu !== undefined 
                ? prediction.predicted_ntu.toFixed(2) 
                : '--'
              }
              <span className="text-xl font-medium text-secondary/50 ml-1">NTU</span>
            </p>

            {prediction?.yhat_lower !== undefined && prediction?.yhat_upper !== undefined && (
              <p className="text-xs text-secondary/60 mb-3">
                CI: {prediction.yhat_lower.toFixed(1)} – {prediction.yhat_upper.toFixed(1)} NTU
              </p>
            )}

            <p className="text-xs text-secondary/60 mt-2 leading-relaxed">
              Estimasi nilai turbidity {prediction?.target_time 
                ? `pada ${new Date(prediction.target_time).toLocaleTimeString('id-ID')}` 
                : 'berikutnya'
              } berdasarkan model time-series.
            </p>

            {anomalyCount > 0 && (
              <div className="mt-4 flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200">
                <Activity className="w-3 h-3 animate-pulse" />
                {anomalyCount} anomali terdeteksi (24 jam)
              </div>
            )}

            <div className="mt-4 h-1.5 rounded-full bg-accent/40 overflow-hidden">
              <div
                className="h-full bg-secondary rounded-full transition-all duration-700"
                style={{ 
                  width: prediction 
                    ? `${Math.min((prediction.predicted_ntu / 200) * 100, 100)}%` 
                    : '0%' 
                }}
              />
            </div>
            <p className="text-[10px] text-secondary/40 mt-1">
              Indikator relatif terhadap 200 NTU
            </p>
          </div>
        </div>

        {/* ── Row 2: Stats ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            icon={TrendingUp} 
            label="Rata-rata" 
            value={`${avgValue?.toFixed(2) ?? '--'} NTU`} 
          />
          <StatCard 
            icon={ArrowUpCircle} 
            label="Maksimum" 
            value={`${maxValue?.toFixed(2) ?? '--'} NTU`} 
          />
          <StatCard 
            icon={ArrowDownCircle} 
            label="Minimum" 
            value={`${minValue?.toFixed(2) ?? '--'} NTU`} 
          />
          <StatCard 
            icon={Database} 
            label="Total Data" 
            value={`${history.length} data`} 
            subValue="data valid"
          />
        </div>

        {/* ── Row 3: Chart ── */}
        <div className="bg-white rounded-3xl p-6 border border-accent/50 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-primary font-bold text-lg">
                Grafik Turbidity Real-time
              </h2>
              <p className="text-secondary/60 text-xs mt-0.5">
                20 pembacaan terakhir (data terfilter)
              </p>
            </div>
            <span className="text-xs font-semibold text-secondary bg-accent/30 px-3 py-1.5 rounded-full border border-accent/50">
              {isOffline ? 'Offline Mode' : 'Auto-refresh 15s'}
            </span>
          </div>
          <div className="h-72 lg:h-80">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* ── Row 4: Data Table + Guide ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Data Table */}
          <div className="lg:col-span-3 bg-white rounded-3xl border border-accent/50 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-accent/40 flex items-center justify-between">
              <div>
                <h2 className="text-primary font-bold text-lg">Data Terbaru</h2>
                <p className="text-secondary/60 text-xs mt-0.5">
                  {history.length} data tersimpan
                </p>
              </div>
              <button 
                onClick={fetchAll}
                className="text-xs font-semibold text-primary hover:text-secondary transition-colors flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-accent/20">
                    <th className="px-6 py-3 text-left text-xs font-bold text-secondary uppercase tracking-wider">
                      Waktu
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-secondary uppercase tracking-wider">
                      NTU
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-secondary uppercase tracking-wider">
                      Kualitas
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-secondary uppercase tracking-wider">
                      Anomali
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedData.map((d, i) => {
                    const statusInfo = getWaterQuality(d.ntu);
                    const displayTime = getDisplayTime(d);
                    return (
                      <tr
                        key={d.id}
                        className={`border-b border-accent/20 hover:bg-accent/10 transition-colors ${
                          i % 2 === 0 ? 'bg-white' : 'bg-background/40'
                        }`}
                      >
                        <td className="px-6 py-3.5 text-secondary/80 font-mono text-xs">
                          {/* {new Date(displayTime).toLocaleTimeString('id-ID', { 
                            hour: '2-digit', 
                            minute: '2-digit', 
                            second: '2-digit' 
                          })} */}
                          <span className="block text-[10px] text-secondary/40">
                            {new Date(displayTime).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-bold text-primary font-mono">
                          {d.ntu.toFixed(2)}
                        </td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${statusInfo.bgClass} ${statusInfo.textClass} border ${statusInfo.borderClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                            {d.status || statusInfo.label}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          {d.is_anomaly ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">
                              <ShieldAlert className="w-3 h-3" />
                              ANOMALI
                            </span>
                          ) : (
                            <span className="text-xs text-secondary/40">Normal</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Data Utama */}
            <Pagination 
              currentPage={dataPage}
              totalItems={history.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setDataPage}
            />
          </div>

          {/* Quality Guide */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-accent/50 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-accent/40">
              <h2 className="text-primary font-bold text-lg">Panduan Kualitas</h2>
              <p className="text-secondary/60 text-xs mt-0.5">Standar turbiditas air</p>
            </div>
            <div className="p-5 space-y-3">
              {QUALITY_GUIDE.map((item, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-background/60 border border-accent/30 hover:bg-accent/10 transition-colors"
                >
                  <div className={`w-3 h-3 rounded-full ${item.dotClass} mt-1 shrink-0`} />
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-bold text-primary text-xs font-mono">
                        {item.range}
                      </span>
                      <span className="font-semibold text-secondary text-xs">
                        · {item.label}
                      </span>
                    </div>
                    <p className="text-secondary/60 text-xs mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Row 5: Anomaly Table (Hanya tampil jika ada anomali dalam 24 jam) ── */}
        {anomalies.length > 0 && (
          <div className="bg-white rounded-3xl border border-accent/50 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-accent/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4 text-red-500" />
                </div>
                <div>
                  <h2 className="text-primary font-bold text-lg">Data Anomali</h2>
                  <p className="text-secondary/60 text-xs mt-0.5">
                    {anomalies.length} anomali terdeteksi dalam 24 jam terakhir
                  </p>
                </div>
              </div>
              <button 
                onClick={fetchAll}
                className="text-xs font-semibold text-primary hover:text-secondary transition-colors flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-red-50/50">
                    <th className="px-6 py-3 text-left text-xs font-bold text-red-700 uppercase tracking-wider">
                      Waktu
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-red-700 uppercase tracking-wider">
                      NTU
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-red-700 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-red-700 uppercase tracking-wider">
                      Device Health
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedAnomalies.map((d, i) => {
                    const statusInfo = getWaterQuality(d.ntu);
                    const displayTime = getDisplayTime(d);
                    return (
                      <tr
                        key={d.id}
                        className={`border-b border-red-100 hover:bg-red-50/30 transition-colors ${
                          i % 2 === 0 ? 'bg-white' : 'bg-red-50/10'
                        }`}
                      >
                        <td className="px-6 py-3.5 text-secondary/80 font-mono text-xs">
                          {new Date(displayTime).toLocaleTimeString('id-ID', { 
                            hour: '2-digit', 
                            minute: '2-digit', 
                            second: '2-digit' 
                          })}
                          <span className="block text-[10px] text-secondary/40">
                            {new Date(displayTime).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-bold text-red-600 font-mono">
                          {d.ntu.toFixed(2)}
                        </td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${statusInfo.bgClass} ${statusInfo.textClass} border ${statusInfo.borderClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                            {d.status || statusInfo.label}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="text-xs font-medium text-secondary/70">
                            {d.device_health || 'OK'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Anomali */}
            <Pagination 
              currentPage={anomalyPage}
              totalItems={anomalies.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setAnomalyPage}
            />
          </div>
        )}
      </main>

      {/* ══ FOOTER ══════════════════════════════════════════════════════════ */}
      <footer className="bg-primary/90 mt-10 py-6 px-10">
        <div className="max-w-7xl mx-auto flex items-center justify-center text-accent/50 text-xs">
          <p>
            © 2026 <span className="font-semibold text-accent/70">AQUOS</span> · Water Quality Monitoring System
          </p>
        </div>
      </footer>

      {/* ── LOGOUT MODAL ── */}
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm transition-all duration-300 ${
          showLogoutModal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div
          className={`bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl border border-accent/20 font-poppins transform transition-all duration-300 ${
            showLogoutModal ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'
          }`}
        >
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <LogOut className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-primary text-center mb-2">Keluar dari AQUOS?</h3>
          <p className="text-sm text-secondary/70 text-center mb-8">
            Apakah Anda yakin ingin keluar dari halaman monitoring dashboard?
          </p>  
          <div className="flex gap-3">
            <button
              onClick={() => setShowLogoutModal(false)}
              className="flex-1 py-3 px-4 rounded-xl text-sm font-semibold text-secondary bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Batal
            </button>
            <button
              onClick={onLogout}
              className="flex-1 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 shadow-md shadow-red-500/20 transition-all"
            >
              Ya, Keluar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
