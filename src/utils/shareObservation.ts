type Request<T> = (signal: AbortSignal) => Promise<T>;
type Subscriber<T> = { resolve(value: T): void; reject(reason: unknown): void };

// Each instance owns one fixed endpoint and its original collection deadline.
export function shareObservation<T>(request: Request<T>): Request<T> {
  function start() {
    const controller = new AbortController();
    const subscribers = new Set<Subscriber<T>>();
    const flight = { controller, subscribers };
    function finish(deliver: (subscriber: Subscriber<T>) => void) {
      if (active === flight) active = undefined;
      subscribers.forEach(deliver);
      subscribers.clear();
    }
    request(controller.signal).then(
      value => finish(subscriber => subscriber.resolve(value)),
      error => finish(subscriber => subscriber.reject(error)),
    );
    return flight;
  }
  let active: ReturnType<typeof start> | undefined;
  return signal => {
    if (signal.aborted) return Promise.reject(signal.reason);
    const flight = active ?? (active = start());
    return new Promise<T>((resolve, reject) => {
      function cancel() {
        flight.subscribers.delete(subscriber);
        reject(signal.reason);
        // React runs the outgoing cleanup before mounting the incoming workspace.
        queueMicrotask(() => {
          if (active === flight && !flight.subscribers.size) {
            active = undefined;
            flight.controller.abort();
          }
        });
      }
      const subscriber: Subscriber<T> = {
        resolve(value) { signal.removeEventListener('abort', cancel); resolve(value); },
        reject(error) { signal.removeEventListener('abort', cancel); reject(error); },
      };
      flight.subscribers.add(subscriber);
      signal.addEventListener('abort', cancel, { once: true });
    });
  };
}
