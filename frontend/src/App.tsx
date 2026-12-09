import { useState } from 'react';
import { BarChart3, Sparkles } from 'lucide-react';
import { AuthSidebar } from './components/AuthSidebar';
import { PredictionTab } from './components/PredictionTab';
import { AnalyticsTab } from './components/AnalyticsTab';

type Tab = 'prediction' | 'analytics';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('prediction');

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-zinc-950 text-zinc-100">
      <AuthSidebar />

      <main className="flex-1 min-w-0 p-6 lg:p-10 max-w-6xl w-full mx-auto flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-50 flex items-center gap-2.5">
            <span className="text-amber-400">₿</span>
            QuantAI — Bitcoin Price Prediction
          </h1>
          <p className="text-sm text-zinc-400">
            Analyse de marché en temps réel et prédiction de prix à court terme (PySpark &amp; FastAPI).
          </p>
        </header>

        <nav className="flex items-center gap-2 border-b border-zinc-800 pb-px" aria-label="Sections">
          <button
            type="button"
            onClick={() => setActiveTab('prediction')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === 'prediction'
                ? 'border-sky-400 text-sky-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Prédiction
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
              activeTab === 'analytics'
                ? 'border-sky-400 text-sky-400'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Analytics
          </button>
        </nav>

        <section>
          {activeTab === 'prediction' ? <PredictionTab /> : <AnalyticsTab />}
        </section>
      </main>
    </div>
  );
}

export default App;

