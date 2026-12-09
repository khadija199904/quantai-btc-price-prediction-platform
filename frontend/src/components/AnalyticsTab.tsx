import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Loader2,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { MarketSummary, PriceTrend, VolumeStats } from '../types/api';

interface ChartPoint {
  timestamp: string;
  shortTime: string;
  fullTime: string;
  close_price: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: ChartPoint;
  }>;
}

function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function PriceTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const point = item.payload;
  const price = item.value;
  if (!point || typeof price !== 'number') return null;

  return (
    <div className="rounded-lg border border-zinc-700 bg-zinc-950/95 px-3.5 py-2.5 shadow-xl">
      <p className="text-xs text-zinc-400">{point.fullTime}</p>
      <p className="text-sm font-bold text-sky-400 font-mono mt-0.5">
        {formatNumber(price, 2)} $
      </p>
    </div>
  );
}

export function AnalyticsTab() {
  const [limit, setLimit] = useState(150);
  const [hours, setHours] = useState(24);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  const [summary, setSummary] = useState<MarketSummary | null>(null);
  const [trends, setTrends] = useState<PriceTrend[]>([]);
  const [volume, setVolume] = useState<VolumeStats | null>(null);

  const loadAnalytics = useCallback(async (selectedLimit: number, selectedHours: number) => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, trendsRes, volumeRes] = await Promise.allSettled([
        api.getSummary(),
        api.getTrends(selectedLimit),
        api.getVolume(selectedHours),
      ]);

      if (summaryRes.status === 'fulfilled') {
        setSummary(summaryRes.value);
      } else {
        setSummary(null);
      }

      if (trendsRes.status === 'fulfilled') {
        setTrends(trendsRes.value);
      } else {
        setTrends([]);
      }

      if (volumeRes.status === 'fulfilled') {
        setVolume(volumeRes.value);
      } else {
        setVolume(null);
      }

      if (
        summaryRes.status === 'rejected' &&
        trendsRes.status === 'rejected' &&
        volumeRes.status === 'rejected'
      ) {
        const reason = summaryRes.reason;
        setError(reason instanceof Error ? reason.message : 'API injoignable.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(150, 24);
  }, [loadAnalytics]);

  const chartData = useMemo<ChartPoint[]>(
    () =>
      trends.map((t) => ({
        timestamp: t.timestamp,
        shortTime: formatShortTime(t.timestamp),
        fullTime: formatDateTime(t.timestamp),
        close_price: t.close_price,
      })),
    [trends],
  );

  const stats = useMemo(() => {
    if (chartData.length === 0) return null;
    const prices = chartData.map((d) => d.close_price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const avg = prices.reduce((acc, p) => acc + p, 0) / prices.length;
    const pad = Math.max((max - min) * 0.08, 10);
    return {
      min,
      max,
      avg,
      domainMin: Math.floor(min - pad),
      domainMax: Math.ceil(max + pad),
    };
  }, [chartData]);

  const isPositiveChange = (summary?.price_change_24h ?? 0) >= 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Controls */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="limit-slider" className="font-medium text-zinc-300">
                Points d&apos;historique (bougies)
              </label>
              <span className="font-mono font-semibold text-sky-400">{limit}</span>
            </div>
            <input
              id="limit-slider"
              type="range"
              min={20}
              max={500}
              step={10}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="hours-slider" className="font-medium text-zinc-300">
                Fenêtre d&apos;agrégation volume (heures)
              </label>
              <span className="font-mono font-semibold text-sky-400">{hours} h</span>
            </div>
            <input
              id="hours-slider"
              type="range"
              min={1}
              max={72}
              step={1}
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics(limit, hours)}
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Chargement des métriques...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              Charger les analytics
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* 1. Market Summary */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-sky-400" />
          <h3 className="text-base font-semibold text-zinc-100">
            Résumé du Marché ({summary?.symbol ?? 'BTCUSDT'})
          </h3>
        </div>

        {summary ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-2">
              <span className="text-xs font-medium text-zinc-400">Dernier Prix Connu</span>
              <p className="text-2xl font-bold text-zinc-100 font-mono">
                {formatNumber(summary.current_price, 2)} $
              </p>
              <span
                className={`inline-flex items-center gap-1 self-start rounded-full px-2.5 py-0.5 text-xs font-semibold font-mono ${
                  isPositiveChange
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                }`}
              >
                {isPositiveChange ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {summary.price_change_24h >= 0 ? '+' : ''}
                {formatNumber(summary.price_change_24h, 2)} $ (
                {summary.price_change_percent >= 0 ? '+' : ''}
                {summary.price_change_percent.toFixed(2)} %)
              </span>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-2">
              <span className="text-xs font-medium text-zinc-400">Volume Global (24h)</span>
              <p className="text-2xl font-bold text-zinc-100 font-mono">
                {formatNumber(summary.volume_24h, 2)} BTC
              </p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <Clock className="h-3.5 w-3.5 text-zinc-500" />
                <span>Dernière mise à jour</span>
              </div>
              <p className="text-lg font-semibold text-zinc-100 font-mono">
                {formatDateTime(summary.last_update)}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Aucune donnée de résumé disponible dans PostgreSQL.
          </div>
        )}
      </section>

      {/* 2. Price Trends Chart (zoomed Y-axis + interactive Brush) */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-sky-400" />
            <h3 className="text-base font-semibold text-zinc-100">Évolution du Prix de Clôture</h3>
          </div>
          {stats && (
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-zinc-400">
              <span>
                Min : <strong className="text-rose-400">{formatNumber(stats.min, 2)} $</strong>
              </span>
              <span>
                Moy : <strong className="text-zinc-200">{formatNumber(stats.avg, 2)} $</strong>
              </span>
              <span>
                Max : <strong className="text-emerald-400">{formatNumber(stats.max, 2)} $</strong>
              </span>
            </div>
          )}
        </div>

        {chartData.length > 0 && stats ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 flex flex-col gap-4">
            <div className="h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="btcPriceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis
                    dataKey="shortTime"
                    stroke="#71717a"
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    minTickGap={35}
                  />
                  <YAxis
                    domain={[stats.domainMin, stats.domainMax]}
                    stroke="#71717a"
                    tick={{ fill: '#a1a1aa', fontSize: 11 }}
                    tickFormatter={(v: number) => `${v.toLocaleString('en-US')} $`}
                    width={82}
                  />
                  <Tooltip content={<PriceTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="close_price"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    fill="url(#btcPriceGradient)"
                    isAnimationActive={false}
                  />
                  <Brush
                    dataKey="shortTime"
                    height={26}
                    stroke="#38bdf8"
                    fill="#18181b"
                    travellerWidth={10}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-zinc-500">
              Astuce : faites glisser les poignées de la barre inférieure pour zoomer sur une plage
              horaire précise.
            </p>

            <div>
              <button
                type="button"
                onClick={() => setShowTable((prev) => !prev)}
                className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 hover:text-sky-400 transition-colors cursor-pointer"
              >
                {showTable ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                {showTable
                  ? 'Masquer les données brutes'
                  : `Voir les données brutes (${chartData.length} lignes)`}
              </button>

              {showTable && (
                <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-zinc-800">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-zinc-950 text-zinc-400 border-b border-zinc-800">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Horodatage</th>
                        <th className="px-4 py-2.5 font-medium text-right">Prix de clôture ($)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70 font-mono">
                      {[...chartData].reverse().map((row) => (
                        <tr key={row.timestamp} className="hover:bg-zinc-800/40">
                          <td className="px-4 py-2 text-zinc-300">{row.fullTime}</td>
                          <td className="px-4 py-2 text-right text-zinc-100">
                            {formatNumber(row.close_price, 2)} $
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 text-sm text-zinc-400">
            Données de tendance indisponibles pour le moment.
          </div>
        )}
      </section>

      {/* 3. Volume Metrics */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-sky-400" />
          <h3 className="text-base font-semibold text-zinc-100">
            Métriques de Volume ({hours}h)
          </h3>
        </div>

        {volume ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-zinc-400">Volume Cumulé</span>
              <p className="text-2xl font-bold text-zinc-100 font-mono">
                {formatNumber(volume.total_volume, 2)} BTC
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-1.5">
              <span className="text-xs font-medium text-zinc-400">Volume Moyen / bougie</span>
              <p className="text-2xl font-bold text-zinc-100 font-mono">
                {formatNumber(volume.avg_volume, 3)} BTC
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                <span>Pic de Volume (Max)</span>
              </div>
              <p className="text-2xl font-bold text-zinc-100 font-mono">
                {formatNumber(volume.max_volume, 2)} BTC
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 text-sm text-zinc-400">
            Métriques de volume indisponibles.
          </div>
        )}
      </section>
    </div>
  );
}

