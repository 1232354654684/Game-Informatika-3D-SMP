import type { MiniGameConfig } from '../../types/game';
import { DebugSiBugGame } from './DebugSiBugGame';
import { JatuhBangunGame } from './JatuhBangunGame';
import { JodohkanIstilahGame } from './JodohkanIstilahGame';
import { LariKilatGame } from './LariKilatGame';
import { RobotGridGame } from './RobotGridGame';
import { SusunAlgoritmaGame } from './SusunAlgoritmaGame';

interface MiniGameRunnerProps {
  config: MiniGameConfig;
  onComplete: (passed: boolean, xpEarned: number) => void;
}

export function MiniGameRunner({ config, onComplete }: MiniGameRunnerProps) {
  switch (config.type) {
    case 'susun-algoritma':
      return <SusunAlgoritmaGame data={config} onComplete={onComplete} />;
    case 'jatuh-bangun':
      return <JatuhBangunGame data={config} onComplete={onComplete} />;
    case 'lari-kilat':
      return <LariKilatGame data={config} onComplete={onComplete} />;
    case 'debug-bug':
      return <DebugSiBugGame data={config} onComplete={onComplete} />;
    case 'jodohkan-istilah':
      return <JodohkanIstilahGame data={config} onComplete={onComplete} />;
    case 'robot-grid':
      return <RobotGridGame data={config} onComplete={onComplete} />;
  }
}
