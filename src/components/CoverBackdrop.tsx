import { useEffect, useRef } from 'react';
import type Phaser from 'phaser';

export function CoverBackdrop() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let game: Phaser.Game | undefined;

    void import('../game/createCoverGame')
      .then(({ createCoverGame }) => {
        if (!cancelled && hostRef.current) {
          game = createCoverGame(hostRef.current);
        }
      })
      .catch((error: unknown) => {
        console.error('封面粒子背景启动失败，将继续使用静态背景。', error);
      });

    return () => {
      cancelled = true;
      game?.destroy(true);
    };
  }, []);

  return <div ref={hostRef} className="cover-backdrop" data-testid="cover-backdrop" aria-hidden />;
}
