import { useEffect, useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  Flag,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { RobotGridData } from '../../types/game';
import { soundEngine } from '../../utils/sound';

type RobotCommand = 'MAJU' | 'KIRI' | 'KANAN';
type Dir = 'N' | 'E' | 'S' | 'W';

const DIRS: Dir[] = ['N', 'E', 'S', 'W'];

function turnLeft(d: Dir): Dir {
  return DIRS[(DIRS.indexOf(d) + 3) % 4];
}

function turnRight(d: Dir): Dir {
  return DIRS[(DIRS.indexOf(d) + 1) % 4];
}

function dirArrow(d: Dir): string {
  if (d === 'N') return '↑';
  if (d === 'E') return '→';
  if (d === 'S') return '↓';
  return '←';
}

interface RobotGridGameProps {
  data: RobotGridData;
  onComplete: (passed: boolean, xpEarned: number) => void;
}

export function RobotGridGame({ data, onComplete }: RobotGridGameProps) {
  const [commands, setCommands] = useState<RobotCommand[]>([]);
  const [robot, setRobot] = useState(data.start);
  const [isRunning, setIsRunning] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'won' | 'failed'>('idle');
  const [failMessage, setFailMessage] = useState('');

  const addCmd = (cmd: RobotCommand) => {
    if (isRunning || commands.length >= data.maxCommands || status === 'won') {
      return;
    }
    soundEngine.playClick();
    setCommands((c) => [...c, cmd]);
    setStatus('idle');
  };

  const resetRobot = () => {
    setIsRunning(false);
    setActiveStep(null);
    setRobot(data.start);
    setStatus('idle');
    setFailMessage('');
  };

  useEffect(() => {
    if (!isRunning) return;
    let step = 0;
    let cur = { ...data.start };
    setRobot(cur);

    const timer = window.setInterval(() => {
      if (step >= commands.length) {
        clearInterval(timer);
        setIsRunning(false);
        setActiveStep(null);
        if (cur.x === data.goal.x && cur.y === data.goal.y) {
          soundEngine.playCorrect();
          setStatus('won');
          setTimeout(() => onComplete(true, data.xpReward), 900);
        } else {
          soundEngine.playWrong();
          setStatus('failed');
          setFailMessage('Robot belum sampai di bendera hijau. Tambah atau ubah perintahnya!');
        }
        return;
      }

      setActiveStep(step);
      const cmd = commands[step];
      if (cmd === 'KIRI') {
        cur = { ...cur, dir: turnLeft(cur.dir) };
      } else if (cmd === 'KANAN') {
        cur = { ...cur, dir: turnRight(cur.dir) };
      } else {
        const dx = cur.dir === 'E' ? 1 : cur.dir === 'W' ? -1 : 0;
        const dy = cur.dir === 'S' ? 1 : cur.dir === 'N' ? -1 : 0;
        const nx = cur.x + dx;
        const ny = cur.y + dy;

        const outOfBounds =
          nx < 0 || ny < 0 || nx >= data.gridSize || ny >= data.gridSize;
        const hitWall = data.obstacles.some((o) => o.x === nx && o.y === ny);
        if (outOfBounds || hitWall) {
          clearInterval(timer);
          setIsRunning(false);
          soundEngine.playWrong();
          setStatus('failed');
          setFailMessage(
            hitWall
              ? 'Ups! Robot menabrak balok penghalang!'
              : 'Ups! Robot keluar dari arena grid!'
          );
          return;
        }
        cur = { ...cur, x: nx, y: ny };
      }

      setRobot(cur);
      if (cur.x === data.goal.x && cur.y === data.goal.y) {
        clearInterval(timer);
        setIsRunning(false);
        setActiveStep(null);
        soundEngine.playCorrect();
        setStatus('won');
        setTimeout(() => onComplete(true, data.xpReward), 900);
        return;
      }

      step += 1;
    }, 420);

    return () => clearInterval(timer);
  }, [isRunning, commands, data, onComplete]);

  return (
    <div className="space-y-4">
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-4">
        <h3 className="text-lg font-bold text-slate-900">{data.title}</h3>
        <p className="text-sm text-slate-700 mt-1">{data.instruction}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        {/* 5x5 Grid */}
        <div className="bg-slate-900 p-3 rounded-xl">
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${data.gridSize}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: data.gridSize * data.gridSize }).map(
              (_, i) => {
                const x = i % data.gridSize;
                const y = Math.floor(i / data.gridSize);
                const isRobot = robot.x === x && robot.y === y;
                const isGoal = data.goal.x === x && data.goal.y === y;
                const isWall = data.obstacles.some(
                  (o) => o.x === x && o.y === y
                );

                return (
                  <div
                    key={`${x}-${y}`}
                    className={`aspect-square rounded-lg flex items-center justify-center text-sm font-bold border ${
                      isWall
                        ? 'bg-slate-700 border-slate-600 text-slate-400'
                        : isGoal
                        ? 'bg-emerald-600/30 border-emerald-400 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {isRobot ? (
                      <div className="w-8 h-8 rounded-md bg-sky-500 border-2 border-white text-white flex items-center justify-center font-mono text-base shadow">
                        {dirArrow(robot.dir)}
                      </div>
                    ) : isGoal ? (
                      <Flag className="w-5 h-5 text-emerald-400" />
                    ) : isWall ? (
                      '■'
                    ) : (
                      ''
                    )}
                  </div>
                );
              }
            )}
          </div>
        </div>

        {/* Command Builder */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Blok Perintah Robot</span>
            <span className="font-mono tabular-nums">
              {commands.length}/{data.maxCommands} blok
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => addCmd('MAJU')}
              disabled={isRunning}
              className="min-h-[44px] px-2 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
              <span>Maju</span>
            </button>
            <button
              type="button"
              onClick={() => addCmd('KIRI')}
              disabled={isRunning}
              className="min-h-[44px] px-2 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Kiri</span>
            </button>
            <button
              type="button"
              onClick={() => addCmd('KANAN')}
              disabled={isRunning}
              className="min-h-[44px] px-2 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>Kanan</span>
            </button>
          </div>

          {/* Program Sequence */}
          <div className="min-h-[96px] p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap gap-1.5 content-start">
            {commands.length === 0 ? (
              <span className="text-xs text-slate-400 p-1">
                Klik tombol Maju / Kiri / Kanan untuk menyusun rute robot...
              </span>
            ) : (
              commands.map((cmd, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isRunning}
                  onClick={() =>
                    setCommands((c) => c.filter((_, i) => i !== idx))
                  }
                  title="Klik untuk hapus blok ini"
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                    activeStep === idx
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-white text-slate-800 border-slate-300 hover:border-rose-400'
                  }`}
                >
                  {idx + 1}. {cmd}
                </button>
              ))
            )}
          </div>

          {status === 'won' && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Robot mencapai bendera! +{data.xpReward} XP</span>
            </div>
          )}

          {status === 'failed' && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold">
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{failMessage}</span>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                if (commands.length === 0 || isRunning) return;
                resetRobot();
                setTimeout(() => setIsRunning(true), 40);
              }}
              disabled={commands.length === 0 || isRunning}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Jalankan Robot</span>
            </button>
            <button
              type="button"
              onClick={() => {
                resetRobot();
                setCommands([]);
              }}
              disabled={isRunning}
              aria-label="Hapus semua perintah"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
