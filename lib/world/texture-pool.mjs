// A bounded, shared cache: turning back does not fetch/upload the same image
// again, while old, unused photographs can leave GPU memory.
export class TexturePool {
  constructor(load, { budget = 72 * 1024 * 1024, concurrency = 2 } = {}) {
    this.load = load;
    this.budget = budget;
    this.concurrency = concurrency;
    this.records = new Map();
    this.queue = [];
    this.running = 0;
    this.clock = 0;
  }
  acquire(url) {
    let r = this.records.get(url);
    if (!r) {
      let resolve, reject;
      const promise = new Promise((a, b) => {
        resolve = a;
        reject = b;
      });
      r = {
        url,
        promise,
        resolve,
        reject,
        refs: 0,
        used: 0,
        bytes: 0,
        status: 'queued',
      };
      this.records.set(url, r);
      this.queue.push(r);
    }
    r.refs++;
    r.used = ++this.clock;
    this.pump();
    let released = false;
    return {
      promise: r.promise,
      release: () => {
        if (released) return;
        released = true;
        r.refs = Math.max(0, r.refs - 1);
        r.used = ++this.clock;
        this.evict();
      },
    };
  }
  prefetch(url) {
    const h = this.acquire(url);
    h.promise.then(h.release, h.release);
    return h.promise;
  }
  peek(url) {
    const r = this.records.get(url);
    if (r?.status === 'ready') {
      r.used = ++this.clock;
      return r.value;
    }
    return null;
  }
  ready(url) {
    return this.records.get(url)?.status === 'ready';
  }
  pump() {
    while (this.running < this.concurrency && this.queue.length) {
      const r = this.queue.shift();
      this.running++;
      r.status = 'loading';
      Promise.resolve()
        .then(() => this.load(r.url))
        .then(
          ({ value, bytes }) => {
            r.value = value;
            r.bytes = bytes;
            r.status = 'ready';
            r.used = ++this.clock;
            r.resolve(value);
            this.evict();
          },
          (e) => {
            this.records.delete(r.url);
            r.status = 'error';
            r.reject(e);
          },
        )
        .finally(() => {
          this.running--;
          this.pump();
        });
    }
  }
  evict() {
    let bytes = [...this.records.values()].reduce((n, r) => n + r.bytes, 0);
    const unused = [...this.records.values()]
      .filter((r) => r.status === 'ready' && r.refs === 0)
      .sort((a, b) => a.used - b.used);
    for (const r of unused) {
      if (bytes <= this.budget) break;
      this.records.delete(r.url);
      bytes -= r.bytes;
      r.value?.dispose?.();
    }
  }
  setBudget(bytes) {
    if (Number.isFinite(bytes) && bytes > 0) {
      this.budget = bytes;
      this.evict();
    }
  }
  stats() {
    return {
      count: this.records.size,
      bytes: [...this.records.values()].reduce((n, r) => n + r.bytes, 0),
      pending: this.queue.length + this.running,
    };
  }
}
