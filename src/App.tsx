/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Trophy, Play, RotateCcw, Timer, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Pause } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = 'UP';
const GAME_SPEED = 150;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export default function App() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [time, setTime] = useState(0);
  
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load high score
  useEffect(() => {
    const saved = localStorage.getItem('snake-high-score');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  // Save high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('snake-high-score', score.toString());
    }
  }, [score, highScore]);

  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Check if food spawned on snake
      const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setFood(generateFood(INITIAL_SNAKE));
    setScore(0);
    setTime(0);
    setIsGameOver(false);
    setIsPaused(false);
  };

  const moveSnake = useCallback(() => {
    if (isGameOver || isPaused) return;

    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Check wall collision
      if (
        newHead.x < 0 || 
        newHead.x >= GRID_SIZE || 
        newHead.y < 0 || 
        newHead.y >= GRID_SIZE
      ) {
        setIsGameOver(true);
        return prevSnake;
      }

      // Check self collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setIsGameOver(true);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, isGameOver, isPaused, generateFood]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (direction !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (direction !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (direction !== 'LEFT') setDirection('RIGHT'); break;
        case ' ': setIsPaused(p => !p); break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [direction]);

  // Game loop
  useEffect(() => {
    if (!isPaused && !isGameOver) {
      gameLoopRef.current = setInterval(moveSnake, GAME_SPEED);
      timerRef.current = setInterval(() => setTime(t => t + 1), 1000);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, isGameOver, moveSnake]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 font-sans flex flex-col items-center justify-center p-4">
      {/* Header */}
      <div className="w-full max-w-md mb-6 flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-stone-200">
        <div className="flex flex-col">
          <span className="text-xs font-mono uppercase tracking-wider text-stone-400">Score</span>
          <span className="text-2xl font-bold tabular-nums">{score}</span>
        </div>
        <div className="flex flex-col items-center">
          <Timer className="w-4 h-4 text-stone-400 mb-1" />
          <span className="text-sm font-mono font-medium tabular-nums">{formatTime(time)}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs font-mono uppercase tracking-wider text-stone-400">Best</span>
          <div className="flex items-center gap-1">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-2xl font-bold tabular-nums">{highScore}</span>
          </div>
        </div>
      </div>

      {/* Game Board */}
      <div className="relative group">
        <div 
          className="bg-white rounded-2xl shadow-xl border-4 border-white overflow-hidden relative"
          style={{ 
            display: 'grid', 
            gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
            width: 'min(90vw, 400px)',
            aspectRatio: '1/1'
          }}
        >
          {/* Grid Background */}
          <div className="absolute inset-0 grid opacity-[0.03]" style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` }}>
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => (
              <div key={i} className="border border-stone-900" />
            ))}
          </div>

          {/* Snake */}
          {snake.map((segment, i) => (
            <motion.div
              key={`${segment.x}-${segment.y}-${i}`}
              initial={false}
              animate={{
                gridColumnStart: segment.x + 1,
                gridRowStart: segment.y + 1,
              }}
              className={`rounded-sm ${i === 0 ? 'bg-emerald-500 z-10 shadow-sm' : 'bg-emerald-400'}`}
              style={{
                gridColumnStart: segment.x + 1,
                gridRowStart: segment.y + 1,
              }}
            />
          ))}

          {/* Food */}
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="bg-rose-500 rounded-full m-1 shadow-sm"
            style={{
              gridColumnStart: food.x + 1,
              gridRowStart: food.y + 1,
            }}
          />

          {/* Overlays */}
          <AnimatePresence>
            {(isPaused || isGameOver) && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center z-20"
              >
                <div className="bg-white p-8 rounded-3xl shadow-2xl text-center max-w-[80%]">
                  {isGameOver ? (
                    <>
                      <h2 className="text-3xl font-bold text-stone-900 mb-2">Game Over</h2>
                      <p className="text-stone-500 mb-6">You scored {score} points!</p>
                      <button 
                        onClick={resetGame}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-6 rounded-xl transition-colors flex items-center justify-center gap-2"
                      >
                        <RotateCcw className="w-5 h-5" />
                        Try Again
                      </button>
                    </>
                  ) : (
                    <>
                      <h2 className="text-3xl font-bold text-stone-900 mb-6">Paused</h2>
                      <button 
                        onClick={() => setIsPaused(false)}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-6 rounded-xl transition-colors flex items-center justify-center gap-2"
                      >
                        <Play className="w-5 h-5" />
                        Resume
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-8 grid grid-cols-3 gap-2 w-full max-w-[200px]">
        <div />
        <button 
          onClick={() => direction !== 'DOWN' && setDirection('UP')}
          className="p-4 bg-white rounded-xl shadow-sm border border-stone-200 active:bg-stone-50 transition-colors"
        >
          <ChevronUp className="w-6 h-6" />
        </button>
        <div />
        <button 
          onClick={() => direction !== 'RIGHT' && setDirection('LEFT')}
          className="p-4 bg-white rounded-xl shadow-sm border border-stone-200 active:bg-stone-50 transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setIsPaused(p => !p)}
          className="p-4 bg-stone-900 text-white rounded-xl shadow-sm active:bg-stone-800 transition-colors"
        >
          {isPaused ? <Play className="w-6 h-6" /> : <Pause className="w-6 h-6" />}
        </button>
        <button 
          onClick={() => direction !== 'LEFT' && setDirection('RIGHT')}
          className="p-4 bg-white rounded-xl shadow-sm border border-stone-200 active:bg-stone-50 transition-colors"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
        <div />
        <button 
          onClick={() => direction !== 'UP' && setDirection('DOWN')}
          className="p-4 bg-white rounded-xl shadow-sm border border-stone-200 active:bg-stone-50 transition-colors"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
        <div />
      </div>

      <p className="mt-8 text-stone-400 text-xs font-mono uppercase tracking-widest">
        Use arrows or buttons to play
      </p>
    </div>
  );
}
