import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom nie ma ResizeObserver, a używają go komponenty Fluent UI (np. MessageBar).
class ResizeObserverStub {
  observe(): void {
    // W testach nie mierzymy rozmiarów elementów.
  }
  unobserve(): void {
    // j.w.
  }
  disconnect(): void {
    // j.w.
  }
}
if (!('ResizeObserver' in globalThis)) {
  Object.defineProperty(globalThis, 'ResizeObserver', { value: ResizeObserverStub });
}

afterEach(() => {
  cleanup();
});
