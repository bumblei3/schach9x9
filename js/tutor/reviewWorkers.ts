/** Kleine Worker-Gruppe nur für die Nachspiel-Analyse, getrennt von KI-Zug und Tipp. */
import type { SearchResult } from '../aiEngine.js';
import { afterDom } from '../domTimer.js';
import type { ReviewRequest } from './gameReview.js';

/** Zuschlag zur Suchzeit, bevor ein Worker als hängend gilt. */
const GRACE_MS = 4000;
/** Mehr als es Kandidaten gibt: Die Analyse braucht alle bewerteten Züge. */
const ALL_MOVES = 99;

export class ReviewWorkers {
  private idle: Worker[] = [];
  private busy = new Map<Worker, (_results: SearchResult[]) => void>();
  private disposed = false;

  private createWorker: () => Worker;

  constructor(createWorker: () => Worker) {
    this.createWorker = createWorker;
  }

  /** Kerne für Oberfläche und Browser frei lassen. */
  static parallelism(): number {
    return Math.max(1, Math.min((navigator.hardwareConcurrency || 2) - 1, 3));
  }

  search = (request: ReviewRequest): Promise<SearchResult[]> => {
    if (this.disposed) return Promise.resolve([]);
    let worker: Worker;
    try {
      worker = this.idle.pop() ?? this.createWorker();
    } catch {
      return Promise.resolve([]);
    }
    const id = `review-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return new Promise<SearchResult[]>(resolve => {
      const finish = (results: SearchResult[], reusable: boolean): void => {
        clearTimeout(timer);
        if (!this.busy.delete(worker)) return;
        if (reusable && !this.disposed) this.idle.push(worker);
        else worker.terminate();
        resolve(results);
      };
      const timer = afterDom(() => finish([], false), request.maxTimeMs + GRACE_MS);
      this.busy.set(worker, results => finish(results, false));
      worker.onmessage = (e: MessageEvent) => {
        if (e.data?.type !== 'topMoves' || e.data.id !== id) return;
        finish(Array.isArray(e.data.data) ? e.data.data : [], true);
      };
      worker.onerror = () => finish([], false);
      worker.postMessage({ type: 'getTopMoves', id, data: { ...request, count: ALL_MOVES } });
    });
  };

  /** Beendet alle Suchen; wer noch wartet, bekommt []. */
  dispose(): void {
    this.disposed = true;
    this.idle.forEach(w => w.terminate());
    this.idle = [];
    [...this.busy.values()].forEach(cancel => cancel([]));
  }
}
