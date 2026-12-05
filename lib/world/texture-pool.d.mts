export class TexturePool<T = unknown> {
  constructor(
    load: (url: string) => Promise<{ value: T; bytes: number }>,
    options?: { budget?: number; concurrency?: number },
  );
  acquire(url: string): { promise: Promise<T>; release: () => void };
  prefetch(url: string): Promise<T>;
  peek(url: string): T | null;
  ready(url: string): boolean;
  setBudget(bytes: number): void;
  stats(): { count: number; bytes: number; pending: number };
}
