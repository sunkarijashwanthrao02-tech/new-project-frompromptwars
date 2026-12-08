import { FORECAST_ALPHA, FORECAST_BETA, FORECAST_DAYS, MAPE_HIGH, MAPE_MEDIUM, MIN_BURN_RATE } from '../config/params';
import type { Confidence, ForecastPoint } from '../types/domain';

export interface ForecastResult {
  points: ForecastPoint[];
  avg7: number;
  avg14: number;
  burnRate: number;
  mape: number;
  confidence: Confidence;
}

const mean = (values: number[]): number => values.length === 0 ? 0 : values.reduce((total, value) => total + value, 0) / values.length;

const holt = (history: number[]): { level: number; trend: number } => {
  const first = history[0] ?? 0;
  let level = first;
  let trend = (history[1] ?? first) - first;
  history.slice(1).forEach((value) => {
    const previousLevel = level;
    level = FORECAST_ALPHA * value + (1 - FORECAST_ALPHA) * (level + trend);
    trend = FORECAST_BETA * (level - previousLevel) + (1 - FORECAST_BETA) * trend;
  });
  return { level, trend };
};

const confidenceFor = (mape: number): Confidence => mape < MAPE_HIGH ? 'High' : mape < MAPE_MEDIUM ? 'Medium' : 'Low';

/** Forecasts demand using Holt linear smoothing and reports rolling means and backtest confidence. */
export const forecastDemand = (history: number[]): ForecastResult => {
  const safeHistory = history.length > 0 ? history : [0];
  const avg7 = mean(safeHistory.slice(-7));
  const avg14 = mean(safeHistory.slice(-14));
  const { level, trend } = holt(safeHistory);
  const points: ForecastPoint[] = safeHistory.map((actual, index) => ({ day: index + 1, actual, forecast: null, lower: null, upper: null, projectedStock: null }));
  const future = Array.from({ length: FORECAST_DAYS }, (_, index) => Math.max(0, level + (index + 1) * trend));
  const burnRate = Math.max(MIN_BURN_RATE, mean(future.slice(0, 7)));
  const backtestStart = Math.max(0, safeHistory.length - 14);
  const actuals = safeHistory.slice(backtestStart);
  const mapeValues = actuals.map((actual, index) => {
    const prior = safeHistory.slice(0, backtestStart + index);
    const predicted = prior.length === 0 ? avg7 : holt(prior).level;
    return actual === 0 ? 0 : Math.abs(actual - predicted) / actual * 100;
  });
  const mape = mean(mapeValues);
  future.forEach((value, index) => points.push({ day: safeHistory.length + index + 1, actual: null, forecast: value, lower: Math.max(0, value * 0.84), upper: value * 1.16, projectedStock: null }));
  return { points, avg7, avg14, burnRate, mape, confidence: confidenceFor(mape) };
};
