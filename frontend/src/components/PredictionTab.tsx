import { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Clock,
  DollarSign,
  Info,
  Loader2,
  Minus,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { PredictionResponse } from '../types/api';

function formatUSD(value: number): string {
  return `${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} $`;
}

export function PredictionTab() {
  const { token, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(null);

  const handlePredict = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.predict(token);
      if (data.status !== 'success') {
        setError(data.detail ?? 'Échec du calcul de prédiction.');
        setResult(null);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'API injoignable.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-6 flex items-center gap-3 text-sky-200">
        <Info className="h-5 w-5 shrink-0 text-sky-400" />
        <p className="text-sm">
          Connectez-vous depuis le panneau latéral pour lancer une prédiction du prix du Bitcoin.
        </p>
      </div>
    );
  }

  const curr = result?.current_price ?? 0;
  const pred = result?.prediction ?? 0;
  const varDollar = result?.variation_dollar ?? 0;
  const varPct = result?.variation_pct ?? 0;
  const signal = result?.signal ?? 'NEUTRAL';
  const isPositive = varDollar >= 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div>
          <h3 className="text-base font-semibold text-zinc-100">Prédiction en direct (t + 10 min)</h3>
          <p className="text-xs text-zinc-400 mt-1">
            Exécute le pipeline PySpark ElasticNet sur la dernière bougie de la zone Silver.
          </p>
        </div>
        <button
          type="button"
          onClick={handlePredict}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-400 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calcul PySpark en cours...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Lancer la prédiction
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-6">
          {result.timestamp && (
            <div className="inline-flex items-center gap-2 text-xs text-zinc-400">
              <Calendar className="h-4 w-4 text-zinc-500" />
              <span>Date des données d&apos;entrée :</span>
              <code className="rounded bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-zinc-200 font-mono">
                {result.timestamp}
              </code>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <DollarSign className="h-4 w-4 text-zinc-500" />
                <span>Prix Actuel (Pₜ)</span>
              </div>
              <p className="text-2xl font-bold text-zinc-100 font-mono">{formatUSD(curr)}</p>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <Sparkles className="h-4 w-4 text-sky-400" />
                <span>Prix Prédit à 10 min (Pₜ₊₁₀)</span>
              </div>
              <p className="text-2xl font-bold text-zinc-100 font-mono">{formatUSD(pred)}</p>
              <span
                className={`inline-flex items-center gap-1 self-start rounded-full px-2.5 py-0.5 text-xs font-semibold font-mono ${
                  isPositive
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                }`}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {varDollar >= 0 ? '+' : ''}
                {formatUSD(varDollar)} ({varPct >= 0 ? '+' : ''}
                {varPct.toFixed(2)} %)
              </span>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                <Clock className="h-4 w-4 text-amber-400" />
                <span>Horizon de Prédiction</span>
              </div>
              <p className="text-2xl font-bold text-zinc-100">+10 Minutes</p>
            </div>
          </div>

          {signal === 'BUY' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex items-start gap-4">
              <div className="h-10 w-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <ArrowUpRight className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-emerald-300 tracking-wide">
                  SIGNAL DE TRADING : ACHAT (BUY / LONG)
                </h4>
                <p className="text-sm text-emerald-200/80 mt-1">
                  Le modèle anticipe une hausse de{' '}
                  <strong className="font-mono">
                    +{formatUSD(varDollar)} (+{varPct.toFixed(2)} %)
                  </strong>{' '}
                  au cours des 10 prochaines minutes.
                </p>
              </div>
            </div>
          )}

          {signal === 'SELL' && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 flex items-start gap-4">
              <div className="h-10 w-10 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <ArrowDownRight className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-rose-300 tracking-wide">
                  SIGNAL DE TRADING : VENTE (SELL / SHORT)
                </h4>
                <p className="text-sm text-rose-200/80 mt-1">
                  Le modèle anticipe une baisse de{' '}
                  <strong className="font-mono">
                    {formatUSD(varDollar)} ({varPct.toFixed(2)} %)
                  </strong>{' '}
                  au cours des 10 prochaines minutes.
                </p>
              </div>
            </div>
          )}

          {signal === 'NEUTRAL' && (
            <div className="rounded-xl border border-zinc-700 bg-zinc-800/60 p-5 flex items-start gap-4">
              <div className="h-10 w-10 rounded-full bg-zinc-700 flex items-center justify-center text-zinc-300 shrink-0">
                <Minus className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-zinc-200 tracking-wide">
                  SIGNAL DE TRADING : NEUTRE
                </h4>
                <p className="text-sm text-zinc-400 mt-1">
                  Pas de variation significative détectée sur cet horizon.
                </p>
              </div>
            </div>
          )}

          <p className="text-xs text-zinc-500 italic">
            Modèle utilisé : Linear Regression ElasticNet entraîné via Apache Airflow et PySpark sur
            les indicateurs techniques (Moyennes mobiles, Returns, Taker Ratio).
          </p>
        </div>
      )}
    </div>
  );
}

