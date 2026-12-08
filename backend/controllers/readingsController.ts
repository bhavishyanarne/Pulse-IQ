import type { Request, Response } from 'express';
import {
  deleteReadingById,
  findAllReadings,
  insertReading,
  type CognitiveLoadValue,
  type ReadinessStatusValue,
} from '../../database/readingsRepository.ts';

const VALID_LOADS = new Set<CognitiveLoadValue>(['Low', 'Moderate', 'High']);

function computeReadinessServer(params: {
  hrvMs: number;
  restingHr: number;
  sleepHours: number;
  strain: number;
  cognitiveLoad: CognitiveLoadValue;
}): { readinessPct: number; status: ReadinessStatusValue } {
  const hrvScore = Math.min(40, Math.max(8, ((params.hrvMs - 30) / 70) * 40));
  const rhrScore = Math.min(25, Math.max(5, ((72 - params.restingHr) / 28) * 25));
  const sleepScore = Math.min(25, Math.max(5, (params.sleepHours / 8.5) * 25));
  const strainPenalty = Math.max(0, (params.strain - 12) * 1.1);
  const loadPenalty =
    params.cognitiveLoad === 'High' ? 6 : params.cognitiveLoad === 'Moderate' ? 2 : 0;

  const raw = Math.round(hrvScore + rhrScore + sleepScore + 10 - strainPenalty - loadPenalty);
  const readinessPct = Math.min(99, Math.max(25, raw));

  let status: ReadinessStatusValue = 'Balanced';
  if (readinessPct >= 80) status = 'Optimal';
  else if (readinessPct < 65) status = 'Strained';

  return { readinessPct, status };
}

export function listReadings(_req: Request, res: Response): void {
  try {
    const readings = findAllReadings();
    res.json({ readings });
  } catch (error) {
    console.error('Failed to query readings:', error);
    res.status(500).json({ error: 'Unable to fetch biometric readings.' });
  }
}

export function createReading(req: Request, res: Response): void {
  try {
    const body = req.body ?? {};
    const date = typeof body.date === 'string' ? body.date.trim() : '';
    const hrvMs = Number(body.hrvMs);
    const restingHr = Number(body.restingHr);
    const sleepHours = Number(body.sleepHours);
    const remPct = Number(body.remPct);
    const deepPct = Number(body.deepPct);
    const strain = Number(body.strain);
    const cognitiveLoad = body.cognitiveLoad as CognitiveLoadValue;
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : '';

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: 'Invalid date format. Expected YYYY-MM-DD.' });
      return;
    }

    if (
      !Number.isFinite(hrvMs) || hrvMs < 10 || hrvMs > 250 ||
      !Number.isFinite(restingHr) || restingHr < 30 || restingHr > 160 ||
      !Number.isFinite(sleepHours) || sleepHours < 0.5 || sleepHours > 18 ||
      !Number.isFinite(remPct) || remPct < 0 || remPct > 60 ||
      !Number.isFinite(deepPct) || deepPct < 0 || deepPct > 60 ||
      !Number.isFinite(strain) || strain < 0 || strain > 21 ||
      !VALID_LOADS.has(cognitiveLoad)
    ) {
      res.status(400).json({ error: 'Biometric values are outside valid physiological bounds.' });
      return;
    }

    const { readinessPct, status } = computeReadinessServer({
      hrvMs,
      restingHr,
      sleepHours,
      strain,
      cognitiveLoad,
    });

    const created = insertReading({
      id: `r-${date}-${Date.now()}`,
      date,
      hrvMs: Math.round(hrvMs),
      restingHr: Math.round(restingHr),
      sleepHours: Number(sleepHours.toFixed(1)),
      remPct: Math.round(remPct),
      deepPct: Math.round(deepPct),
      strain: Number(strain.toFixed(1)),
      readinessPct,
      cognitiveLoad,
      status,
      notes: notes || 'Manual biometric check-in recorded.',
    });

    res.status(201).json({ reading: created });
  } catch (error) {
    console.error('Failed to create reading:', error);
    res.status(500).json({ error: 'Unable to save biometric reading.' });
  }
}

export function removeReading(req: Request, res: Response): void {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!id) {
      res.status(400).json({ error: 'Reading ID is required.' });
      return;
    }
    const deleted = deleteReadingById(id);
    if (!deleted) {
      res.status(404).json({ error: 'Reading not found.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (error) {
    console.error('Failed to delete reading:', error);
    res.status(500).json({ error: 'Unable to delete biometric reading.' });
  }
}
