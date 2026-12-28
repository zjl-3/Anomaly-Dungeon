import type { Adventure } from '../../src/game/core/adventure';

declare global {
  interface Window {
    __ANOMALY_DEBUG__?: {
      session: Adventure;
      defeatAll: () => boolean;
    };
  }
}

export {};
