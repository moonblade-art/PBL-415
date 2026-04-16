import React, { useEffect, useState, useCallback } from 'react';
import logo from './public/logo1.jpeg';
import { Line } from 'react-chartjs-2';
import {
  TrendingUp, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  Database 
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
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

interface DataPoint {
  created_at: string;
  value: string;
}

type WaterQuality = {
  label: string;
  textClass: string;
  bgClass: string;
  dotClass: string;
  borderClass: string;
};

const getWaterQuality = (ntu: number | null): WaterQuality => {
  if (ntu === null) return { label: 'Memuat...', textClass: 'text-gray-400', bgClass: 'bg-gray-100', dotClass: 'bg-gray-400', borderClass: 'border-gray-200' };
  if (ntu <= 5)   return { label: 'Sangat Jernih', textClass: 'text-emerald-600', bgClass: 'bg-emerald-50',  dotClass: 'bg-emerald-500', borderClass: 'border-emerald-200' };
  if (ntu <= 25)  return { label: 'Jernih',        textClass: 'text-teal-600',    bgClass: 'bg-teal-50',    dotClass: 'bg-teal-500',    borderClass: 'border-teal-200'    };
  if (ntu <= 50)  return { label: 'Agak Keruh',    textClass: 'text-amber-600',   bgClass: 'bg-amber-50',   dotClass: 'bg-amber-500',   borderClass: 'border-amber-200'   };
  if (ntu <= 100) return { label: 'Keruh',         textClass: 'text-orange-600',  bgClass: 'bg-orange-50',  dotClass: 'bg-orange-500',  borderClass: 'border-orange-200'  };
  return               { label: 'Sangat Keruh',  textClass: 'text-red-600',     bgClass: 'bg-red-50',     dotClass: 'bg-red-500',     borderClass: 'border-red-200'     };
};

const QUALITY_GUIDE = [
  { range: '0 – 5 NTU',    label: 'Sangat Jernih', desc: 'Aman dikonsumsi langsung',          dotClass: 'bg-emerald-500' },
  { range: '5 – 25 NTU',   label: 'Jernih',         desc: 'Baik untuk penggunaan umum',        dotClass: 'bg-teal-500'    },
  { range: '25 – 50 NTU',  label: 'Agak Keruh',     desc: 'Perlu pemantauan lebih lanjut',     dotClass: 'bg-amber-500'   },
  { range: '50 – 100 NTU', label: 'Keruh',           desc: 'Tidak disarankan untuk dikonsumsi', dotClass: 'bg-orange-500'  },
  { range: '> 100 NTU',    label: 'Sangat Keruh',   desc: 'Tidak layak untuk digunakan',       dotClass: 'bg-red-500'     },
];

/* ─── Decorative wave SVG ──────────────────────────────────────────────── */
const WaveDecor = () => (
  <svg className="absolute bottom-0 left-0 w-full opacity-10" viewBox="0 0 1440 80" preserveAspectRatio="none">
    <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="white"/>
  </svg>
);

/* ─── Pulse dot ────────────────────────────────────────────────────────── */
const PulseDot = ({ className = '' }: { className?: string }) => (
  <span className={`relative flex h-2.5 w-2.5 ${className}`}>
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
  </span>
);

/* ─── Stat Mini Card ───────────────────────────────────────────────────── */
const StatCard = ({ icon: Icon, label, value }: { icon: any; label: string; value: string }) => (
  <div className="bg-white rounded-2xl p-5 flex items-center gap-4 border border-accent/60 shadow-sm hover:shadow-md transition-shadow duration-300">
    <div className="w-11 h-11 rounded-xl bg-accent/40 flex items-center justify-center shrink-0">
      {/* Icon sekarang dipanggil sebagai komponen dengan class Tailwind untuk warna */}
      <Icon className="w-6 h-6 text-primary" />
    </div>
    <div className="min-w-0">
      <p className="text-xs font-semibold text-secondary/70 uppercase tracking-widest truncate">{label}</p>
      <p className="text-lg font-bold text-primary mt-0.5 font-mono">{value}</p>
    </div>
  </div>
);

/* ─── Main Dashboard ───────────────────────────────────────────────────── */
const Dashboard: React.FC = () => {
  const [history, setHistory]     = useState<DataPoint[]>([]);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [anomaly, setAnomaly]     = useState<number | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const USERNAME = 'axyou';
  const AIO_KEY  = 'aio_NWcW84j0cviYqDWufBuAma5PyDwU';

  const fetchTurbidity = useCallback(async () => {
    try {
      const res  = await fetch(`https://io.adafruit.com/api/v2/${USERNAME}/feeds/turbidity/data`, { headers: { 'X-AIO-Key': AIO_KEY } });
      const data = await res.json();
      setHistory(data.slice(0, 20).reverse());
    } catch (e) { console.error('Turbidity error:', e); }
  }, []);

  const fetchPrediction = useCallback(async () => {
    try {
      const res  = await fetch(`https://io.adafruit.com/api/v2/${USERNAME}/feeds/prediction/data/last`, { headers: { 'X-AIO-Key': AIO_KEY } });
      const data = await res.json();
      setPrediction(parseFloat(data.value));
    } catch (e) { console.error('Prediction error:', e); }
  }, []);

  const fetchAnomaly = useCallback(async () => {
    try {
      const res  = await fetch(`https://io.adafruit.com/api/v2/${USERNAME}/feeds/anomaly-status/data/last`, { headers: { 'X-AIO-Key': AIO_KEY } });
      const data = await res.json();
      setAnomaly(parseInt(data.value));
    } catch (e) { console.error('Anomaly error:', e); }
  }, []);

  const fetchAllData = useCallback(async () => {
    await Promise.all([fetchTurbidity(), fetchPrediction(), fetchAnomaly()]);
    setLastUpdate(new Date());
    setIsLoading(false);
  }, [fetchTurbidity, fetchPrediction, fetchAnomaly]);

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 5000);
    return () => clearInterval(interval);
  }, [fetchAllData]);

  const currentValue = history.length > 0 ? Number(history[history.length - 1]?.value) : null;
  const avgValue     = history.length > 0 ? history.reduce((s, d) => s + Number(d.value), 0) / history.length : null;
  const maxValue     = history.length > 0 ? Math.max(...history.map(d => Number(d.value))) : null;
  const minValue     = history.length > 0 ? Math.min(...history.map(d => Number(d.value))) : null;

  const quality   = getWaterQuality(currentValue);
  const isAnomaly = anomaly === 1;

  /* Chart */
  const chartData = {
    labels: history.map(d =>
      new Date(d.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    ),
    datasets: [{
      label: 'Turbidity (NTU)',
      data: history.map(d => Number(d.value)),
      borderColor: '#567C8D',
      backgroundColor: (ctx: any) => {
        const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, 'rgba(86,124,141,0.25)');
        gradient.addColorStop(1, 'rgba(86,124,141,0.01)');
        return gradient;
      },
      tension: 0.45,
      fill: true,
      pointRadius: 5,
      pointBackgroundColor: '#2F4156',
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointHoverRadius: 7,
    }],
  };

  const chartOptions = {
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
        callbacks: { label: (ctx: any) => `${ctx.parsed.y.toFixed(2)} NTU` },
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(200,217,230,0.25)' },
        ticks: { color: '#567C8D', font: { size: 11, family: 'Poppins' } },
      },
      y: {
        grid: { color: 'rgba(200,217,230,0.25)' },
        ticks: { color: '#567C8D', font: { size: 11, family: 'Poppins' } },
      },
    },
  };

  /* ── Loading screen ── */
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-5 font-poppins">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-accent" />
          <div className="absolute inset-0 rounded-full border-4 border-t-secondary animate-spin" />
        </div>
        <div className="text-center">
          <p className="text-primary font-semibold text-lg">Memuat Data</p>
          <p className="text-secondary text-sm mt-1">Menghubungkan ke sensor…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-poppins">

      {/* ══ HEADER ══════════════════════════════════════════════════════════ */}
      <header className="relative bg-primary overflow-hidden">
        <WaveDecor />

        {/* subtle grid texture */}
        <div
          className="absolute inset-0 opacity-5"
          style={{ backgroundImage: 'radial-gradient(circle, #C8D9E6 1px, transparent 1px)', backgroundSize: '24px 24px' }}
        />

        <div className="relative max-w-[95%] mx-auto px-6 lg:px-10 py-6 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-4">
              <img src="/logo1.jpeg" alt="AQUOS Logo" className="w-12 h-12 object-cover rounded-lg" />
            <div>
              <h1 className="text-white font-bold text-xl lg:text-2xl leading-tight tracking-tight">
                AQUOS
              </h1>
              <p className="text-accent/70 text-xs mt-0.5 tracking-wide">
                Monitoring Kejernihan Air
              </p>
            </div>
          </div>

          {/* Live badge + time */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-2 backdrop-blur-sm">
              <PulseDot />
              <span className="text-white text-xs font-semibold tracking-widest uppercase">Live</span>
            </div>
            {lastUpdate && (
              <p className="text-accent/60 text-xs">
                Diperbarui {lastUpdate.toLocaleTimeString('id-ID')}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* ══ MAIN CONTENT ═════════════════════════════════════════════════════ */}
      <main className="max-w-[95%] mx-auto px-6 lg:px-10 py-8 space-y-6">

        {/* ── Row 1: Hero cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* Current Value — hero card */}
          <div className="relative bg-primary rounded-3xl p-7 overflow-hidden shadow-lg shadow-primary/20 col-span-1">
            {/* decorative circle */}
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-secondary/30" />
            <div className="absolute -bottom-6 -left-6 w-24 h-24 rounded-full bg-secondary/20" />

            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-5">
                <span className="text-accent/80 text-xs font-semibold uppercase tracking-widest">Nilai Saat Ini</span>
              </div>

              <div className="flex items-end gap-2 mb-4">
                <span className="text-5xl font-bold text-white font-mono leading-none">
                  {currentValue !== null ? currentValue.toFixed(1) : '--'}
                </span>
                <span className="text-accent/70 text-lg mb-1 font-medium">NTU</span>
              </div>

              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${quality.bgClass} border ${quality.borderClass}`}>
                <span className={`w-2 h-2 rounded-full ${quality.dotClass}`} />
                <span className={`text-xs font-bold ${quality.textClass}`}>{quality.label}</span>
              </div>
            </div>
          </div>

          {/* Anomaly Status */}
          <div className={`rounded-3xl p-7 border-2 shadow-sm transition-all duration-500 ${
            isAnomaly
              ? 'bg-red-50 border-red-200 shadow-red-100'
              : 'bg-emerald-50 border-emerald-200 shadow-emerald-50'
          }`}>
            <div className="flex items-center gap-2 mb-5">
              <span className="text-secondary/80 text-xs font-semibold uppercase tracking-widest">Status Anomali</span>
            </div>

            <p className={`text-2xl font-bold mb-2 ${isAnomaly ? 'text-red-600' : 'text-emerald-600'}`}>
              {anomaly === null ? 'Memuat…' : isAnomaly ? 'ANOMALI' : 'NORMAL'}
            </p>

            {isAnomaly && (
              <div className="flex items-center gap-2 mt-1 mb-3">
                <span className="animate-ping w-2 h-2 rounded-full bg-red-500 inline-flex" />
                <span className="text-red-500 text-xs font-medium">Perlu perhatian segera!</span>
              </div>
            )}

            <p className={`text-sm mt-2 ${isAnomaly ? 'text-red-400' : 'text-emerald-600/70'}`}>
              {isAnomaly ? 'Nilai turbidity di luar ambang batas aman.' : 'Semua parameter dalam batas normal.'}
            </p>
          </div>

          {/* ARIMA Prediction */}
          <div className="bg-white rounded-3xl p-7 border border-accent/60 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <span className="text-secondary/80 text-xs font-semibold uppercase tracking-widest">Prediksi ARIMA</span>
            </div>

            <p className="text-4xl font-bold text-secondary font-mono mb-2">
              {prediction !== null ? prediction.toFixed(2) : '--'}
              <span className="text-xl font-medium text-secondary/50 ml-1">NTU</span>
            </p>

            <p className="text-xs text-secondary/60 mt-3 leading-relaxed">
              Estimasi nilai turbidity pada pembacaan berikutnya berdasarkan model time-series ARIMA.
            </p>

            <div className="mt-4 h-1.5 rounded-full bg-accent/40 overflow-hidden">
              <div
                className="h-full bg-secondary rounded-full transition-all duration-700"
                style={{ width: prediction ? `${Math.min((prediction / 200) * 100, 100)}%` : '0%' }}
              />
            </div>
            <p className="text-[10px] text-secondary/40 mt-1">Indikator relatif terhadap 200 NTU</p>
          </div>
        </div>

        {/* ── Row 2: Stat mini cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={TrendingUp} label="Rata-rata" value={`${avgValue?.toFixed(2) ?? '--'} NTU`} />
          <StatCard icon={ArrowUpCircle} label="Maksimum" value={`${maxValue?.toFixed(2) ?? '--'} NTU`} />
          <StatCard icon={ArrowDownCircle} label="Minimum" value={`${minValue?.toFixed(2) ?? '--'} NTU`} />
          <StatCard icon={Database} label="Total Data" value={`${history.length} titik`} />
        </div>
        {/* ── Row 3: Chart ── */}
        <div className="bg-white rounded-3xl p-6 border border-accent/50 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-primary font-bold text-lg">Grafik Turbidity Real-time</h2>
              <p className="text-secondary/60 text-xs mt-0.5">Menampilkan 20 data pembacaan terakhir</p>
            </div>
            <span className="text-xs font-semibold text-secondary bg-accent/30 px-3 py-1.5 rounded-full border border-accent/50">
              Auto-refresh 5s
            </span>
          </div>
          <div className="h-72 lg:h-80">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        {/* ── Row 4: Table + Guide ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Data Table */}
          <div className="lg:col-span-3 bg-white rounded-3xl border border-accent/50 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-accent/40 flex items-center justify-between">
              <div>
                <h2 className="text-primary font-bold text-lg">Data Terbaru</h2>
                <p className="text-secondary/60 text-xs mt-0.5">8 pembacaan terakhir</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-accent/20">
                    <th className="px-6 py-3 text-left text-xs font-bold text-secondary uppercase tracking-wider">Waktu</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-secondary uppercase tracking-wider">NTU</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-secondary uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(-8).reverse().map((d, i) => {
                    const val    = Number(d.value);
                    const status = getWaterQuality(val);
                    return (
                      <tr
                        key={i}
                        className={`border-b border-accent/20 transition-colors hover:bg-accent/10 ${i % 2 === 0 ? 'bg-white' : 'bg-background/40'}`}
                      >
                        <td className="px-6 py-3.5 text-secondary/80 font-mono text-xs">
                          {new Date(d.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="font-bold text-primary font-mono">{val.toFixed(2)}</span>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${status.bgClass} ${status.textClass} border ${status.borderClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dotClass}`} />
                            {status.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quality Guide */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-accent/50 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-accent/40 flex items-center justify-between">
              <div>
                <h2 className="text-primary font-bold text-lg">Panduan Kualitas</h2>
                <p className="text-secondary/60 text-xs mt-0.5">Standar turbiditas air</p>
              </div>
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
                      <span className="font-bold text-primary text-xs font-mono">{item.range}</span>
                      <span className="font-semibold text-secondary text-xs">· {item.label}</span>
                    </div>
                    <p className="text-secondary/60 text-xs mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* ══ FOOTER ══════════════════════════════════════════════════════════ */}
      <footer className="bg-primary/90 mt-10 py-6 px-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-2 text-accent/50 text-xs">
          <p>© 2026 <span className="font-semibold text-accent/70 item-center">AQUOS</span> · Water Quality Monitoring System</p>
        </div>
      </footer>
    </div>
  );
};

export default Dashboard;