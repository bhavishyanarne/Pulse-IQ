import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
export default function WaveformLabView() {
    const canvasRef = useRef(null);
    const [bpm, setBpm] = useState(62);
    const [hrvMs, setHrvMs] = useState(68);
    const [respRate, setRespRate] = useState(14);
    const [sweepSpeed, setSweepSpeed] = useState('25');
    const [isPaused, setIsPaused] = useState(false);
    const phaseRef = useRef(0);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas)
            return;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let rafId = 0;
        let lastTime = performance.now();
        const drawFrame = (now) => {
            const dt = Math.min(0.05, (now - lastTime) / 1000);
            lastTime = now;
            if (!isPaused && !prefersReducedMotion) {
                phaseRef.current += dt;
            }
            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            const width = Math.max(300, Math.floor(rect.width));
            const height = Math.max(240, Math.floor(rect.height));
            if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
                canvas.width = width * dpr;
                canvas.height = height * dpr;
            }
            ctx.save();
            ctx.scale(dpr, dpr);
            const isDark = document.documentElement.classList.contains('dark');
            ctx.fillStyle = isDark ? '#0B1120' : '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            const gridSmall = 20;
            const gridLarge = 100;
            ctx.lineWidth = 1;
            ctx.strokeStyle = isDark ? 'rgba(51, 65, 85, 0.32)' : 'rgba(226, 232, 240, 0.7)';
            ctx.beginPath();
            for (let x = 0; x <= width; x += gridSmall) {
                ctx.moveTo(x + 0.5, 0);
                ctx.lineTo(x + 0.5, height);
            }
            for (let y = 0; y <= height; y += gridSmall) {
                ctx.moveTo(0, y + 0.5);
                ctx.lineTo(width, y + 0.5);
            }
            ctx.stroke();
            ctx.strokeStyle = isDark ? 'rgba(71, 85, 105, 0.55)' : 'rgba(203, 213, 225, 0.9)';
            ctx.beginPath();
            for (let x = 0; x <= width; x += gridLarge) {
                ctx.moveTo(x + 0.5, 0);
                ctx.lineTo(x + 0.5, height);
            }
            for (let y = 0; y <= height; y += gridLarge) {
                ctx.moveTo(0, y + 0.5);
                ctx.lineTo(width, y + 0.5);
            }
            ctx.stroke();
            const secondsSpan = sweepSpeed === '25' ? 5.2 : 2.8;
            const baseFreq = bpm / 60;
            const rsaStrength = (hrvMs / 120) * 0.08;
            const respFreq = respRate / 60;
            const ecgMidY = height * 0.34;
            const ecgScale = height * 0.22;
            ctx.strokeStyle = '#0284C7';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let px = 0; px < width; px += 2) {
                const t = phaseRef.current - ((width - px) / width) * secondsSpan;
                const rsaMod = 1 + rsaStrength * Math.sin(2 * Math.PI * respFreq * t);
                const cycle = ((t * baseFreq * rsaMod) % 1 + 1) % 1;
                const pWave = 0.14 * Math.exp(-Math.pow((cycle - 0.16) / 0.032, 2));
                const qDip = -0.14 * Math.exp(-Math.pow((cycle - 0.26) / 0.012, 2));
                const rPeak = 1.0 * Math.exp(-Math.pow((cycle - 0.285) / 0.011, 2));
                const sDip = -0.26 * Math.exp(-Math.pow((cycle - 0.31) / 0.013, 2));
                const tWave = 0.28 * Math.exp(-Math.pow((cycle - 0.48) / 0.052, 2));
                const val = pWave + qDip + rPeak + sDip + tWave;
                const y = ecgMidY - val * ecgScale;
                if (px === 0)
                    ctx.moveTo(px, y);
                else
                    ctx.lineTo(px, y);
            }
            ctx.stroke();
            const ppgMidY = height * 0.76;
            const ppgScale = height * 0.19;
            ctx.strokeStyle = '#16A34A';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let px = 0; px < width; px += 2) {
                const t = phaseRef.current - ((width - px) / width) * secondsSpan;
                const rsaMod = 1 + rsaStrength * Math.sin(2 * Math.PI * respFreq * t);
                const cycle = ((t * baseFreq * rsaMod - 0.12) % 1 + 1) % 1;
                const systolic = 0.92 * Math.exp(-Math.pow((cycle - 0.24) / 0.085, 2));
                const dicroticNotch = -0.14 * Math.exp(-Math.pow((cycle - 0.41) / 0.03, 2));
                const diastolic = 0.44 * Math.exp(-Math.pow((cycle - 0.51) / 0.12, 2));
                const baselineDrift = 0.04 * Math.sin(2 * Math.PI * respFreq * t);
                const val = systolic + dicroticNotch + diastolic + baselineDrift;
                const y = ppgMidY - (val - 0.25) * ppgScale;
                if (px === 0)
                    ctx.moveTo(px, y);
                else
                    ctx.lineTo(px, y);
            }
            ctx.stroke();
            ctx.font = '500 11px "JetBrains Mono", monospace';
            ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
            ctx.fillText('CH1 · LEAD-II ECG (mV)', 14, 22);
            ctx.fillText('CH2 · ARTERIAL PPG (dicrotic pulse)', 14, height * 0.55);
            ctx.restore();
            if (!isPaused && !prefersReducedMotion) {
                rafId = requestAnimationFrame(drawFrame);
            }
        };
        rafId = requestAnimationFrame(drawFrame);
        return () => cancelAnimationFrame(rafId);
    }, [bpm, hrvMs, respRate, sweepSpeed, isPaused]);
    const rrIntervalMs = Math.round(60000 / bpm);
    const autonomicRatio = (hrvMs / (bpm * 0.9)).toFixed(2);
    const handleReset = () => {
        setBpm(62);
        setHrvMs(68);
        setRespRate(14);
        setSweepSpeed('25');
        setIsPaused(false);
    };
    return (<div className="space-y-6">
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Target Heart Rate</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {bpm} bpm
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Mean R-R Interval</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {rrIntervalMs} ms
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Simulated RMSSD</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {hrvMs} ms
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Vagal Tone Index</div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {autonomicRatio}
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Synchronized ECG & Arterial Pulse Waveform
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {sweepSpeed} mm/s sweep · {respRate} breaths/min respiratory modulation · {isPaused ? 'Trace Frozen' : 'Real-Time Trace'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {['25', '50'].map((speed) => (<button key={speed} type="button" onClick={() => setSweepSpeed(speed)} className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${sweepSpeed === speed
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
                  {speed} mm/s
                </button>))}
            </div>

            <button type="button" onClick={() => setIsPaused((prev) => !prev)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap">
              {isPaused ? <Play className="w-3.5 h-3.5"/> : <Pause className="w-3.5 h-3.5"/>}
              {isPaused ? 'Resume' : 'Freeze'}
            </button>

            <button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap">
              <RotateCcw className="w-3.5 h-3.5"/>
              Reset
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-950">
          <canvas ref={canvasRef} className="w-full h-80 rounded-lg border border-slate-200 dark:border-slate-800 block"/>
        </div>

        <div className="px-6 py-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="bpm-slider" className="font-medium text-slate-700 dark:text-slate-300">
                Heart Rate
              </label>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{bpm} bpm</span>
            </div>
            <input id="bpm-slider" type="range" min={42} max={135} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer"/>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="hrv-slider" className="font-medium text-slate-700 dark:text-slate-300">
                HRV Sinus Modulation (RMSSD)
              </label>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{hrvMs} ms</span>
            </div>
            <input id="hrv-slider" type="range" min={15} max={115} value={hrvMs} onChange={(e) => setHrvMs(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer"/>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="resp-slider" className="font-medium text-slate-700 dark:text-slate-300">
                Respiratory Rate
              </label>
              <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{respRate} br/min</span>
            </div>
            <input id="resp-slider" type="range" min={6} max={24} value={respRate} onChange={(e) => setRespRate(Number(e.target.value))} className="w-full accent-sky-600 cursor-pointer"/>
          </div>
        </div>
      </section>
    </div>);
}
