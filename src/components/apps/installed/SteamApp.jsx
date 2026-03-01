import { useState, useEffect, useRef, useCallback } from "react";

// ─────────────────────────────────────────────
// GAME: SNAKE
// ─────────────────────────────────────────────
function SnakeGame({ onExit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    snake: [{ x: 10, y: 10 }],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 15, y: 10 },
    score: 0,
    running: false,
    dead: false,
  });
  const [score, setScore] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);
  const CELL = 20, COLS = 25, ROWS = 20;

  const spawnFood = useCallback((snake) => {
    let pos;
    do {
      pos = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
    } while (snake.some(s => s.x === pos.x && s.y === pos.y));
    return pos;
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.snake = [{ x: 12, y: 10 }, { x: 11, y: 10 }, { x: 10, y: 10 }];
    s.dir = { x: 1, y: 0 };
    s.nextDir = { x: 1, y: 0 };
    s.food = spawnFood(s.snake);
    s.score = 0;
    s.running = true;
    s.dead = false;
    setScore(0);
    setDead(false);
    setStarted(true);
  }, [spawnFood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = "#0f1923";
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      // Grid
      ctx.strokeStyle = "rgba(255,255,255,0.03)";
      for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
        ctx.strokeRect(x * CELL, y * CELL, CELL, CELL);
      }

      // Food
      ctx.fillStyle = "#e63946";
      ctx.shadowColor = "#e63946";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(s.food.x * CELL + CELL / 2, s.food.y * CELL + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Snake
      s.snake.forEach((seg, i) => {
        const ratio = i / s.snake.length;
        const r = Math.floor(26 + (139 - 26) * (1 - ratio));
        const g = Math.floor(188 + (233 - 188) * (1 - ratio));
        const b = Math.floor(156 + (96 - 156) * (1 - ratio));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        if (i === 0) {
          ctx.shadowColor = "#7fff7f";
          ctx.shadowBlur = 10;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.beginPath();
        ctx.roundRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4, 4);
        ctx.fill();
      });
      ctx.shadowBlur = 0;
    };

    const tick = () => {
      const s = stateRef.current;
      if (!s.running) return;
      s.dir = s.nextDir;
      const head = { x: s.snake[0].x + s.dir.x, y: s.snake[0].y + s.dir.y };
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || s.snake.some(seg => seg.x === head.x && seg.y === head.y)) {
        s.running = false;
        s.dead = true;
        setDead(true);
        return;
      }
      s.snake.unshift(head);
      if (head.x === s.food.x && head.y === s.food.y) {
        s.score++;
        setScore(s.score);
        s.food = spawnFood(s.snake);
      } else {
        s.snake.pop();
      }
    };

    let lastTick = 0;
    let animId;
    const loop = (ts) => {
      animId = requestAnimationFrame(loop);
      const interval = Math.max(80, 150 - stateRef.current.score * 2);
      if (ts - lastTick > interval) {
        tick();
        lastTick = ts;
      }
      draw();
    };
    animId = requestAnimationFrame(loop);

    const onKey = (e) => {
      const s = stateRef.current;
      if (!s.running) return;
      const map = {
        ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
        w: { x: 0, y: -1 }, s: { x: 0, y: 1 }, a: { x: -1, y: 0 }, d: { x: 1, y: 0 },
      };
      const nd = map[e.key];
      if (nd && !(nd.x === -s.dir.x && nd.y === -s.dir.y)) {
        s.nextDir = nd;
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => { cancelAnimationFrame(animId); window.removeEventListener("keydown", onKey); };
  }, [spawnFood]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 24, background: "#0f1923", height: "100%", justifyContent: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: COLS * CELL, alignItems: "center" }}>
        <span style={{ color: "#7fff7f", fontSize: "1.1rem", fontWeight: 700, fontFamily: "monospace" }}>🐍 SNAKE</span>
        <span style={{ color: "white", fontSize: "1rem", fontFamily: "monospace" }}>Score: {score}</span>
        <button onClick={onExit} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "4px 12px", borderRadius: 4, cursor: "pointer" }}>← Back</button>
      </div>
      <div style={{ position: "relative" }}>
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} style={{ border: "2px solid rgba(127,255,127,0.3)", borderRadius: 4, display: "block" }} />
        {!started && !dead && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.7)", gap: 12 }}>
            <div style={{ color: "#7fff7f", fontSize: "2rem", fontWeight: 700 }}>🐍 SNAKE</div>
            <div style={{ color: "#aaa", fontSize: "0.85rem" }}>Use Arrow Keys or WASD to move</div>
            <button onClick={startGame} style={{ background: "#7fff7f", color: "#0f1923", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>START</button>
          </div>
        )}
        {dead && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", gap: 12 }}>
            <div style={{ color: "#e63946", fontSize: "2rem", fontWeight: 700 }}>GAME OVER</div>
            <div style={{ color: "white", fontSize: "1.2rem" }}>Score: {score}</div>
            <button onClick={startGame} style={{ background: "#7fff7f", color: "#0f1923", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>PLAY AGAIN</button>
          </div>
        )}
      </div>
      <div style={{ color: "#666", fontSize: "0.75rem" }}>Arrow Keys / WASD to move • Eat red orbs to grow</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// GAME: TETRIS
// ─────────────────────────────────────────────
const TETROMINOS = [
  { shape: [[1,1,1,1]], color: "#00f5ff" },
  { shape: [[1,1],[1,1]], color: "#ffd700" },
  { shape: [[0,1,0],[1,1,1]], color: "#a855f7" },
  { shape: [[1,0],[1,0],[1,1]], color: "#f97316" },
  { shape: [[0,1],[0,1],[1,1]], color: "#3b82f6" },
  { shape: [[1,1,0],[0,1,1]], color: "#22c55e" },
  { shape: [[0,1,1],[1,1,0]], color: "#ef4444" },
];

function TetrisGame({ onExit }) {
  const COLS = 10, ROWS = 20, CELL = 28;
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [dead, setDead] = useState(false);
  const [started, setStarted] = useState(false);

  const newPiece = () => {
    const t = TETROMINOS[Math.floor(Math.random() * TETROMINOS.length)];
    return { shape: t.shape, color: t.color, x: Math.floor(COLS / 2) - Math.floor(t.shape[0].length / 2), y: 0 };
  };

  const rotate = (shape) => shape[0].map((_, i) => shape.map(r => r[i]).reverse());

  const collides = (board, piece, ox = 0, oy = 0) => {
    for (let r = 0; r < piece.shape.length; r++)
      for (let c = 0; c < piece.shape[r].length; c++)
        if (piece.shape[r][c]) {
          const nx = piece.x + c + ox, ny = piece.y + r + oy;
          if (nx < 0 || nx >= COLS || ny >= ROWS || (ny >= 0 && board[ny][nx])) return true;
        }
    return false;
  };

  const startGame = useCallback(() => {
    const board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    const piece = newPiece();
    stateRef.current = { board, piece, next: newPiece(), score: 0, lines: 0, running: true, dead: false };
    setScore(0); setLines(0); setDead(false); setStarted(true);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      // Grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);

      // Board
      if (s) {
        s.board.forEach((row, r) => row.forEach((val, c) => {
          if (val) {
            ctx.fillStyle = val;
            ctx.shadowColor = val;
            ctx.shadowBlur = 6;
            ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
            ctx.shadowBlur = 0;
            ctx.strokeStyle = "rgba(255,255,255,0.2)";
            ctx.strokeRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
          }
        }));

        // Ghost piece
        if (s.piece) {
          let ghostY = 0;
          while (!collides(s.board, s.piece, 0, ghostY + 1)) ghostY++;
          ctx.globalAlpha = 0.2;
          s.piece.shape.forEach((row, r) => row.forEach((val, c) => {
            if (val) {
              ctx.fillStyle = s.piece.color;
              ctx.fillRect((s.piece.x + c) * CELL + 1, (s.piece.y + r + ghostY) * CELL + 1, CELL - 2, CELL - 2);
            }
          }));
          ctx.globalAlpha = 1;

          // Active piece
          s.piece.shape.forEach((row, r) => row.forEach((val, c) => {
            if (val && s.piece.y + r >= 0) {
              ctx.fillStyle = s.piece.color;
              ctx.shadowColor = s.piece.color;
              ctx.shadowBlur = 8;
              ctx.fillRect((s.piece.x + c) * CELL + 1, (s.piece.y + r) * CELL + 1, CELL - 2, CELL - 2);
              ctx.shadowBlur = 0;
              ctx.strokeStyle = "rgba(255,255,255,0.3)";
              ctx.strokeRect((s.piece.x + c) * CELL + 1, (s.piece.y + r) * CELL + 1, CELL - 2, CELL - 2);
            }
          }));
        }
      }
    };

    const lock = (s) => {
      s.piece.shape.forEach((row, r) => row.forEach((val, c) => {
        if (val && s.piece.y + r >= 0) s.board[s.piece.y + r][s.piece.x + c] = s.piece.color;
      }));
      let cleared = 0;
      for (let r = ROWS - 1; r >= 0; ) {
        if (s.board[r].every(v => v)) { s.board.splice(r, 1); s.board.unshift(Array(COLS).fill(0)); cleared++; }
        else r--;
      }
      s.lines += cleared;
      s.score += [0, 100, 300, 500, 800][cleared] || 0;
      setScore(s.score); setLines(s.lines);
      s.piece = s.next;
      s.next = newPiece();
      if (collides(s.board, s.piece)) { s.running = false; s.dead = true; setDead(true); }
    };

    let lastTick = 0, animId;
    const loop = (ts) => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      if (s && s.running) {
        const speed = Math.max(100, 500 - Math.floor(s.lines / 10) * 50);
        if (ts - lastTick > speed) {
          if (!collides(s.board, s.piece, 0, 1)) s.piece.y++;
          else lock(s);
          lastTick = ts;
        }
      }
      draw();
    };
    animId = requestAnimationFrame(loop);

    const onKey = (e) => {
      const s = stateRef.current;
      if (!s || !s.running) return;
      if (e.key === "ArrowLeft" && !collides(s.board, s.piece, -1, 0)) { s.piece.x--; e.preventDefault(); }
      else if (e.key === "ArrowRight" && !collides(s.board, s.piece, 1, 0)) { s.piece.x++; e.preventDefault(); }
      else if (e.key === "ArrowDown") { if (!collides(s.board, s.piece, 0, 1)) s.piece.y++; e.preventDefault(); }
      else if (e.key === "ArrowUp" || e.key === "x") {
        const rotated = { ...s.piece, shape: rotate(s.piece.shape) };
        if (!collides(s.board, rotated)) s.piece.shape = rotated.shape;
        e.preventDefault();
      } else if (e.key === " ") {
        while (!collides(s.board, s.piece, 0, 1)) s.piece.y++;
        lock(s);
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => { cancelAnimationFrame(animId); window.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 24, background: "#111", height: "100%", justifyContent: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: COLS * CELL + 120, alignItems: "center" }}>
        <span style={{ color: "#00f5ff", fontSize: "1.1rem", fontWeight: 700, fontFamily: "monospace" }}>🧱 TETRIS</span>
        <button onClick={onExit} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "4px 12px", borderRadius: 4, cursor: "pointer" }}>← Back</button>
      </div>
      <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
        <div style={{ position: "relative" }}>
          <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} style={{ border: "2px solid rgba(0,245,255,0.3)", borderRadius: 4, display: "block" }} />
          {!started && !dead && (
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", gap: 12 }}>
              <div style={{ color: "#00f5ff", fontSize: "2rem", fontWeight: 700 }}>TETRIS</div>
              <div style={{ color: "#aaa", fontSize: "0.85rem", textAlign: "center" }}>← → Move &nbsp;↑/X Rotate<br/>↓ Soft Drop &nbsp;Space Hard Drop</div>
              <button onClick={startGame} style={{ background: "#00f5ff", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>START</button>
            </div>
          )}
          {dead && (
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.85)", gap: 12 }}>
              <div style={{ color: "#ef4444", fontSize: "2rem", fontWeight: 700 }}>GAME OVER</div>
              <div style={{ color: "white" }}>Score: {score} | Lines: {lines}</div>
              <button onClick={startGame} style={{ background: "#00f5ff", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>PLAY AGAIN</button>
            </div>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, color: "white", fontFamily: "monospace", minWidth: 100 }}>
          <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 6 }}>
            <div style={{ color: "#aaa", fontSize: "0.7rem" }}>SCORE</div>
            <div style={{ fontSize: "1.3rem", color: "#00f5ff" }}>{score}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 6 }}>
            <div style={{ color: "#aaa", fontSize: "0.7rem" }}>LINES</div>
            <div style={{ fontSize: "1.3rem", color: "#ffd700" }}>{lines}</div>
          </div>
          <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 6 }}>
            <div style={{ color: "#aaa", fontSize: "0.7rem" }}>LEVEL</div>
            <div style={{ fontSize: "1.3rem", color: "#a855f7" }}>{Math.floor(lines / 10) + 1}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// GAME: FLAPPY BIRD
// ─────────────────────────────────────────────
function FlappyGame({ onExit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState("idle"); // idle, running, dead

  const W = 400, H = 500, GAP = 150, PIPE_W = 60, BIRD_R = 16;

  const resetState = () => ({
    bird: { y: H / 2, vy: 0 },
    pipes: [],
    score: 0,
    frame: 0,
    running: false,
  });

  const jump = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    if (!s.running) {
      s.running = true;
      setGameState("running");
    }
    s.bird.vy = -8;
  }, []);

  useEffect(() => {
    stateRef.current = resetState();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const draw = () => {
      const s = stateRef.current;
      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#1a1a3e");
      sky.addColorStop(1, "#2d1b69");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Stars
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      [{ x: 50, y: 60 }, { x: 120, y: 30 }, { x: 200, y: 80 }, { x: 300, y: 40 }, { x: 370, y: 100 }, { x: 80, y: 150 }, { x: 350, y: 200 }].forEach(st => {
        ctx.beginPath(); ctx.arc(st.x, st.y, 1.5, 0, Math.PI * 2); ctx.fill();
      });

      // Ground
      ctx.fillStyle = "#5d4e37";
      ctx.fillRect(0, H - 50, W, 50);
      ctx.fillStyle = "#7a6347";
      ctx.fillRect(0, H - 50, W, 8);

      // Pipes
      s.pipes.forEach(p => {
        const grad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_W, 0);
        grad.addColorStop(0, "#2d8a3e");
        grad.addColorStop(0.5, "#4aad58");
        grad.addColorStop(1, "#1e6b2e");
        ctx.fillStyle = grad;
        // Top pipe
        ctx.fillRect(p.x, 0, PIPE_W, p.top);
        ctx.fillRect(p.x - 5, p.top - 20, PIPE_W + 10, 20);
        // Bottom pipe
        ctx.fillRect(p.x, p.top + GAP, PIPE_W, H - 50 - (p.top + GAP));
        ctx.fillRect(p.x - 5, p.top + GAP, PIPE_W + 10, 20);
      });

      // Bird
      const bx = 80, by = s.bird.y;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.min(Math.max(s.bird.vy * 0.05, -0.5), 1));
      // Body
      const birdGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, BIRD_R);
      birdGrad.addColorStop(0, "#ffe066");
      birdGrad.addColorStop(1, "#f4a800");
      ctx.fillStyle = birdGrad;
      ctx.beginPath();
      ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2);
      ctx.fill();
      // Eye
      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.arc(6, -5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(7, -5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Beak
      ctx.fillStyle = "#ff6b35";
      ctx.beginPath();
      ctx.moveTo(BIRD_R - 2, -2);
      ctx.lineTo(BIRD_R + 10, 0);
      ctx.lineTo(BIRD_R - 2, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Score
      ctx.font = "bold 28px monospace";
      ctx.fillStyle = "white";
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 4;
      ctx.textAlign = "center";
      ctx.fillText(s.score, W / 2, 50);
      ctx.shadowBlur = 0;
      ctx.textAlign = "left";
    };

    let animId;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      if (!s) return;

      if (s.running) {
        s.frame++;
        s.bird.vy += 0.45;
        s.bird.y += s.bird.vy;

        if (s.frame % 90 === 0) {
          const top = Math.random() * (H - GAP - 150) + 50;
          s.pipes.push({ x: W + 10, top, scored: false });
        }
        s.pipes.forEach(p => p.x -= 3);
        s.pipes = s.pipes.filter(p => p.x > -PIPE_W - 20);

        // Score
        s.pipes.forEach(p => {
          if (!p.scored && p.x + PIPE_W < 80) {
            p.scored = true;
            s.score++;
            setScore(s.score);
          }
        });

        // Collision
        const bx = 80, by = s.bird.y;
        const hit = by - BIRD_R < 0 || by + BIRD_R > H - 50 ||
          s.pipes.some(p => bx + BIRD_R > p.x + 5 && bx - BIRD_R < p.x + PIPE_W - 5 && (by - BIRD_R < p.top || by + BIRD_R > p.top + GAP));
        if (hit) {
          s.running = false;
          setGameState("dead");
        }
      }
      draw();
    };
    animId = requestAnimationFrame(loop);

    const onKey = (e) => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); jump(); } };
    window.addEventListener("keydown", onKey);
    canvas.addEventListener("click", jump);
    return () => { cancelAnimationFrame(animId); window.removeEventListener("keydown", onKey); canvas.removeEventListener("click", jump); };
  }, [jump]);

  const restart = () => {
    stateRef.current = resetState();
    setScore(0);
    setGameState("idle");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 24, background: "#1a1a3e", height: "100%", justifyContent: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: W, alignItems: "center" }}>
        <span style={{ color: "#ffe066", fontSize: "1.1rem", fontWeight: 700, fontFamily: "monospace" }}>🐦 FLAPPY BIRD</span>
        <button onClick={onExit} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "4px 12px", borderRadius: 4, cursor: "pointer" }}>← Back</button>
      </div>
      <div style={{ position: "relative" }}>
        <canvas ref={canvasRef} width={W} height={H} style={{ border: "2px solid rgba(255,224,102,0.3)", borderRadius: 8, display: "block", cursor: "pointer" }} />
        {gameState === "idle" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.65)", gap: 12, borderRadius: 8 }}>
            <div style={{ color: "#ffe066", fontSize: "2.2rem", fontWeight: 700 }}>🐦 FLAPPY</div>
            <div style={{ color: "#aaa", fontSize: "0.9rem" }}>Click or Space to flap</div>
            <button onClick={jump} style={{ background: "#ffe066", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>TAP TO START</button>
          </div>
        )}
        {gameState === "dead" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.75)", gap: 12, borderRadius: 8 }}>
            <div style={{ color: "#ef4444", fontSize: "2rem", fontWeight: 700 }}>OUCH!</div>
            <div style={{ color: "white", fontSize: "1.2rem" }}>Score: {score}</div>
            <button onClick={restart} style={{ background: "#ffe066", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>TRY AGAIN</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// GAME: SPACE INVADERS
// ─────────────────────────────────────────────
function SpaceInvadersGame({ onExit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameState, setGameState] = useState("idle");
  const W = 500, H = 520;

  const initState = () => {
    const invaders = [];
    const cols = 10, rows = 5;
    const colors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6"];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        invaders.push({ x: 60 + c * 42, y: 60 + r * 40, alive: true, color: colors[r], type: r });
    return { player: { x: W / 2, vy: 0 }, invaders, bullets: [], invBullets: [], score: 0, lives: 3, dir: 1, invSpeed: 0.8, shootCooldown: 0, running: true, invShootTimer: 0, frame: 0, won: false };
  };

  const startGame = useCallback(() => {
    stateRef.current = initState();
    setScore(0); setLives(3); setGameState("running");
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const keys = {};

    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = "#050510";
      ctx.fillRect(0, 0, W, H);

      // Stars
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      [[50, 30], [120, 80], [200, 20], [320, 60], [410, 100], [470, 40], [90, 200], [380, 180]].forEach(([x, y]) => {
        ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.fill();
      });

      if (!s) return;

      // Player ship
      const px = s.player.x;
      ctx.fillStyle = "#00f5ff";
      ctx.shadowColor = "#00f5ff";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(px, H - 50);
      ctx.lineTo(px - 20, H - 30);
      ctx.lineTo(px - 8, H - 30);
      ctx.lineTo(px - 8, H - 25);
      ctx.lineTo(px + 8, H - 25);
      ctx.lineTo(px + 8, H - 30);
      ctx.lineTo(px + 20, H - 30);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      // Ground line
      ctx.strokeStyle = "rgba(0,245,255,0.3)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, H - 20); ctx.lineTo(W, H - 20); ctx.stroke();

      // Invaders
      s.invaders.forEach(inv => {
        if (!inv.alive) return;
        ctx.fillStyle = inv.color;
        ctx.shadowColor = inv.color;
        ctx.shadowBlur = 8;
        const t = inv.type;
        if (t === 0) { // UFO shape
          ctx.beginPath(); ctx.ellipse(inv.x, inv.y, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.ellipse(inv.x, inv.y - 6, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
        } else { // Crab shape
          ctx.fillRect(inv.x - 12, inv.y - 8, 24, 16);
          ctx.fillRect(inv.x - 16, inv.y - 4, 4, 8);
          ctx.fillRect(inv.x + 12, inv.y - 4, 4, 8);
          ctx.fillStyle = "#111";
          ctx.fillRect(inv.x - 7, inv.y - 4, 4, 4);
          ctx.fillRect(inv.x + 3, inv.y - 4, 4, 4);
        }
        ctx.shadowBlur = 0;
      });

      // Player bullets
      s.bullets.forEach(b => {
        ctx.fillStyle = "#00f5ff";
        ctx.shadowColor = "#00f5ff";
        ctx.shadowBlur = 6;
        ctx.fillRect(b.x - 2, b.y - 8, 4, 16);
        ctx.shadowBlur = 0;
      });

      // Invader bullets
      s.invBullets.forEach(b => {
        ctx.fillStyle = "#ef4444";
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 6;
        ctx.fillRect(b.x - 2, b.y, 4, 12);
        ctx.shadowBlur = 0;
      });

      // HUD
      ctx.font = "14px monospace";
      ctx.fillStyle = "white";
      ctx.textAlign = "left";
      ctx.fillText(`Score: ${s.score}`, 10, H - 3);
      ctx.textAlign = "right";
      ctx.fillText(`Lives: ${"❤️".repeat(s.lives)}`, W - 10, H - 3);
      ctx.textAlign = "left";
    };

    let animId;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      if (!s || !s.running) { draw(); return; }

      s.frame++;

      // Player movement
      if (keys["ArrowLeft"] || keys["a"]) s.player.x = Math.max(25, s.player.x - 4);
      if (keys["ArrowRight"] || keys["d"]) s.player.x = Math.min(W - 25, s.player.x + 4);

      // Player shoot
      if (s.shootCooldown > 0) s.shootCooldown--;
      if ((keys[" "]) && s.shootCooldown === 0) {
        s.bullets.push({ x: s.player.x, y: H - 55 });
        s.shootCooldown = 15;
      }

      // Move bullets
      s.bullets.forEach(b => b.y -= 10);
      s.bullets = s.bullets.filter(b => b.y > 0);
      s.invBullets.forEach(b => b.y += 5);
      s.invBullets = s.invBullets.filter(b => b.y < H);

      // Move invaders
      const alive = s.invaders.filter(i => i.alive);
      if (alive.length === 0) { s.running = false; s.won = true; setGameState("won"); return; }

      const maxX = Math.max(...alive.map(i => i.x));
      const minX = Math.min(...alive.map(i => i.x));
      if ((s.dir > 0 && maxX > W - 50) || (s.dir < 0 && minX < 50)) {
        s.dir *= -1;
        s.invaders.forEach(i => { if (i.alive) i.y += 18; });
        s.invSpeed = Math.min(3, s.invSpeed + 0.1);
      }
      s.invaders.forEach(i => { if (i.alive) i.x += s.dir * s.invSpeed; });

      // Invaders reach bottom
      if (alive.some(i => i.y > H - 80)) { s.running = false; setGameState("dead"); return; }

      // Invader shoot
      s.invShootTimer++;
      if (s.invShootTimer > Math.max(30, 60 - alive.length)) {
        s.invShootTimer = 0;
        const shooter = alive[Math.floor(Math.random() * alive.length)];
        if (shooter) s.invBullets.push({ x: shooter.x, y: shooter.y + 10 });
      }

      // Bullet-invader collision
      s.bullets.forEach(b => {
        s.invaders.forEach(inv => {
          if (inv.alive && Math.abs(b.x - inv.x) < 16 && Math.abs(b.y - inv.y) < 12) {
            inv.alive = false;
            b.y = -999;
            s.score += (5 - inv.type) * 10;
            setScore(s.score);
          }
        });
      });

      // Invader bullet-player collision
      s.invBullets.forEach(b => {
        if (Math.abs(b.x - s.player.x) < 18 && b.y > H - 55) {
          b.y = H + 1;
          s.lives--;
          setLives(s.lives);
          if (s.lives <= 0) { s.running = false; setGameState("dead"); }
        }
      });

      draw();
    };
    animId = requestAnimationFrame(loop);

    const onKey = (e) => {
      keys[e.key] = true;
      if (e.key === " ") e.preventDefault();
    };
    const onKeyUp = (e) => { keys[e.key] = false; };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => { cancelAnimationFrame(animId); window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKeyUp); };
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 24, background: "#050510", height: "100%", justifyContent: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: W, alignItems: "center" }}>
        <span style={{ color: "#00f5ff", fontSize: "1.1rem", fontWeight: 700, fontFamily: "monospace" }}>👾 SPACE INVADERS</span>
        <button onClick={onExit} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "4px 12px", borderRadius: 4, cursor: "pointer" }}>← Back</button>
      </div>
      <div style={{ position: "relative" }}>
        <canvas ref={canvasRef} width={W} height={H} style={{ border: "2px solid rgba(0,245,255,0.3)", borderRadius: 4, display: "block" }} />
        {gameState === "idle" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", gap: 12, borderRadius: 4 }}>
            <div style={{ color: "#00f5ff", fontSize: "2rem", fontWeight: 700 }}>👾 SPACE INVADERS</div>
            <div style={{ color: "#aaa", fontSize: "0.85rem", textAlign: "center" }}>← → Move &nbsp; Space to Shoot</div>
            <button onClick={startGame} style={{ background: "#00f5ff", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>DEFEND EARTH</button>
          </div>
        )}
        {gameState === "dead" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.85)", gap: 12, borderRadius: 4 }}>
            <div style={{ color: "#ef4444", fontSize: "2rem", fontWeight: 700 }}>INVASION!</div>
            <div style={{ color: "white" }}>Score: {score}</div>
            <button onClick={startGame} style={{ background: "#00f5ff", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>TRY AGAIN</button>
          </div>
        )}
        {gameState === "won" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.85)", gap: 12, borderRadius: 4 }}>
            <div style={{ color: "#22c55e", fontSize: "2rem", fontWeight: 700 }}>EARTH SAVED!</div>
            <div style={{ color: "white" }}>Score: {score}</div>
            <button onClick={startGame} style={{ background: "#22c55e", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>PLAY AGAIN</button>
          </div>
        )}
      </div>
      <div style={{ color: "#666", fontSize: "0.75rem" }}>← → Move &nbsp;|&nbsp; Space to Shoot</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// GAME: BREAKOUT
// ─────────────────────────────────────────────
function BreakoutGame({ onExit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState("idle");
  const W = 480, H = 520;

  const initState = () => {
    const bricks = [];
    const colors = ["#ef4444","#f97316","#eab308","#22c55e","#3b82f6","#a855f7"];
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 10; c++)
        bricks.push({ x: 10 + c * 46, y: 40 + r * 28, w: 40, h: 20, alive: true, color: colors[r], pts: (6 - r) * 10 });
    return { ball: { x: W / 2, y: H - 100, vx: 4, vy: -4 }, paddle: { x: W / 2, w: 80 }, bricks, score: 0, lives: 3, running: false, started: false };
  };

  const startGame = useCallback(() => {
    stateRef.current = initState();
    stateRef.current.running = true;
    stateRef.current.started = true;
    setScore(0); setGameState("running");
  }, []);

  useEffect(() => {
    stateRef.current = initState();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const onMouse = (e) => {
      const rect = canvas.getBoundingClientRect();
      const s = stateRef.current;
      if (s) s.paddle.x = Math.min(Math.max(e.clientX - rect.left, s.paddle.w / 2), W - s.paddle.w / 2);
    };
    canvas.addEventListener("mousemove", onMouse);

    const onKey = (e) => {
      const s = stateRef.current;
      if (!s) return;
      if (e.key === "ArrowLeft") s.paddle.x = Math.max(s.paddle.w / 2, s.paddle.x - 20);
      if (e.key === "ArrowRight") s.paddle.x = Math.min(W - s.paddle.w / 2, s.paddle.x + 20);
      if ((e.key === " " || e.key === "ArrowUp") && !s.running && s.started === false) { startGame(); }
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);

    let animId;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;
      ctx.fillStyle = "#0d1117";
      ctx.fillRect(0, 0, W, H);

      if (!s) return;

      // Bricks
      s.bricks.forEach(b => {
        if (!b.alive) return;
        const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
        g.addColorStop(0, b.color);
        g.addColorStop(1, b.color + "88");
        ctx.fillStyle = g;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 4;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = "rgba(255,255,255,0.15)";
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.shadowBlur = 0;
      });

      // Paddle
      ctx.fillStyle = "#c0c0c0";
      ctx.shadowColor = "#c0c0c0";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(s.paddle.x - s.paddle.w / 2, H - 35, s.paddle.w, 12, 6);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Ball
      ctx.fillStyle = "white";
      ctx.shadowColor = "white";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Score / lives
      ctx.fillStyle = "white";
      ctx.font = "14px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Score: ${s.score}`, 10, H - 5);
      ctx.textAlign = "right";
      ctx.fillText(`Lives: ${"🟦".repeat(s.lives)}`, W - 10, H - 5);
      ctx.textAlign = "left";

      if (!s.running) return;

      // Move ball
      s.ball.x += s.ball.vx;
      s.ball.y += s.ball.vy;

      // Walls
      if (s.ball.x < 8 || s.ball.x > W - 8) s.ball.vx *= -1;
      if (s.ball.y < 8) s.ball.vy *= -1;

      // Paddle collision
      if (s.ball.y + 8 > H - 35 && s.ball.y + 8 < H - 23 && Math.abs(s.ball.x - s.paddle.x) < s.paddle.w / 2 + 8) {
        s.ball.vy = -Math.abs(s.ball.vy);
        const offset = (s.ball.x - s.paddle.x) / (s.paddle.w / 2);
        s.ball.vx = offset * 5;
      }

      // Bottom
      if (s.ball.y > H + 20) {
        s.lives--;
        if (s.lives <= 0) { s.running = false; setGameState("dead"); return; }
        s.ball.x = W / 2; s.ball.y = H - 100; s.ball.vx = 4; s.ball.vy = -4;
      }

      // Brick collision
      s.bricks.forEach(b => {
        if (!b.alive) return;
        if (s.ball.x + 8 > b.x && s.ball.x - 8 < b.x + b.w && s.ball.y + 8 > b.y && s.ball.y - 8 < b.y + b.h) {
          b.alive = false;
          s.ball.vy *= -1;
          s.score += b.pts;
          setScore(s.score);
        }
      });

      if (s.bricks.every(b => !b.alive)) { s.running = false; setGameState("won"); }
    };
    animId = requestAnimationFrame(loop);

    return () => { cancelAnimationFrame(animId); canvas.removeEventListener("mousemove", onMouse); window.removeEventListener("keydown", onKey); };
  }, [startGame]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 24, background: "#0d1117", height: "100%", justifyContent: "center" }}>
      <div style={{ display: "flex", justifyContent: "space-between", width: W, alignItems: "center" }}>
        <span style={{ color: "#f97316", fontSize: "1.1rem", fontWeight: 700, fontFamily: "monospace" }}>🧱 BREAKOUT</span>
        <button onClick={onExit} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "4px 12px", borderRadius: 4, cursor: "pointer" }}>← Back</button>
      </div>
      <div style={{ position: "relative" }}>
        <canvas ref={canvasRef} width={W} height={H} style={{ border: "2px solid rgba(249,115,22,0.3)", borderRadius: 4, display: "block" }} />
        {gameState === "idle" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.8)", gap: 12, borderRadius: 4 }}>
            <div style={{ color: "#f97316", fontSize: "2rem", fontWeight: 700 }}>🧱 BREAKOUT</div>
            <div style={{ color: "#aaa", fontSize: "0.85rem", textAlign: "center" }}>Move mouse or ← → to control paddle<br/>Don't let the ball fall!</div>
            <button onClick={startGame} style={{ background: "#f97316", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>SMASH IT</button>
          </div>
        )}
        {gameState === "dead" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.85)", gap: 12, borderRadius: 4 }}>
            <div style={{ color: "#ef4444", fontSize: "2rem", fontWeight: 700 }}>GAME OVER</div>
            <div style={{ color: "white" }}>Score: {score}</div>
            <button onClick={startGame} style={{ background: "#f97316", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>PLAY AGAIN</button>
          </div>
        )}
        {gameState === "won" && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.85)", gap: 12, borderRadius: 4 }}>
            <div style={{ color: "#22c55e", fontSize: "2rem", fontWeight: 700 }}>YOU WIN! 🎉</div>
            <div style={{ color: "white" }}>Score: {score}</div>
            <button onClick={startGame} style={{ background: "#f97316", color: "#111", border: "none", padding: "10px 28px", borderRadius: 6, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }}>PLAY AGAIN</button>
          </div>
        )}
      </div>
      <div style={{ color: "#666", fontSize: "0.75rem" }}>Move mouse or ← → to control paddle</div>
    </div>
  );
}


// ─────────────────────────────────────────────
// GAME: BOT BLASTER 3D (fully rewritten)
// ─────────────────────────────────────────────
function FPSGame({ onExit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [health, setHealth] = useState(100);
  const [kills, setKills] = useState(0);
  const [ammo, setAmmo] = useState(30);
  const [gameState, setGameState] = useState("idle");
  const [crosshairFlash, setCrosshairFlash] = useState(false);

  const W = 640, H = 440;
  const MAP_W = 20, MAP_H = 20;
  const FOV = Math.PI / 2.8;
  const HALF_H = H / 2;

  // Rich map with varied zones
  const MAP = [
    "####################",
    "#..................#",
    "#.##.###..###.##..#",
    "#.#...#....#...#..#",
    "#.#.#.#.##.#.#.##.#",
    "#...#......#.#....#",
    "###.########.#.####",
    "#...#........#....#",
    "#.###.######.###..#",
    "#.....#......#....#",
    "#.#####.####.#.##.#",
    "#.#....#.....#.#..#",
    "#.#.####.#####.#..#",
    "#.#.......#....#..#",
    "#.#.#####.#.####..#",
    "#...#.....#......##",
    "####.#.###########.",
    "#....#............#",
    "#.##.##.##.##.##..#",
    "####################",
  ];

  const isWall = (x, y) => {
    const mx = Math.floor(x), my = Math.floor(y);
    if (mx < 0 || mx >= MAP_W || my < 0 || my >= MAP_H) return true;
    return MAP[my][mx] === "#";
  };

  // Wall color zones based on map position
  const getWallColor = (mapX, mapY, side, dist) => {
    // Divide map into 4 zones with different color palettes
    const zone = (mapX < MAP_W / 2 ? 0 : 1) + (mapY < MAP_H / 2 ? 0 : 2);
    const palettes = [
      [180, 140, 90],   // warm stone
      [90, 130, 170],   // cool metal
      [150, 90, 90],    // red brick
      [90, 160, 110],   // mossy green
    ];
    const [r, g, b] = palettes[zone];
    const bright = Math.min(1, 1 / (dist * 0.18 + 0.12));
    const sideMult = side === 0 ? 1.0 : 0.6;
    return [Math.floor(r * bright * sideMult), Math.floor(g * bright * sideMult), Math.floor(b * bright * sideMult)];
  };

  const initFPS = () => ({
    px: 1.5, py: 1.5, pangle: 0.5,
    bullets: 30, health: 100, kills: 0,
    bots: [
      { x: 10.5, y: 10.5, hp: 3, maxHp: 3, moveTimer: 40, alive: true, r: 220, g: 50, b: 50, color: "#ef4444" },
      { x: 17.5, y: 3.5,  hp: 3, maxHp: 3, moveTimer: 10, alive: true, r: 249, g: 115, b: 22, color: "#f97316" },
      { x: 3.5,  y: 16.5, hp: 3, maxHp: 3, moveTimer: 25, alive: true, r: 168, g: 85, b: 247, color: "#a855f7" },
      { x: 17.5, y: 17.5, hp: 3, maxHp: 3, moveTimer: 55, alive: true, r: 234, g: 179, b: 8,   color: "#eab308" },
      { x: 10.5, y: 3.5,  hp: 3, maxHp: 3, moveTimer: 70, alive: true, r: 59,  g: 130, b: 246, color: "#3b82f6" },
    ],
    shootCooldown: 0, running: true,
    hitTimer: 0, muzzleFlash: 0,
    bobPhase: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const keys = {};

    const onPLChange = () => {};
    document.addEventListener("pointerlockchange", onPLChange);

    const onMouseMove = (e) => {
      if (document.pointerLockElement !== canvas) return;
      const s = stateRef.current;
      if (!s || !s.running) return;
      s.pangle += e.movementX * 0.0025;
    };
    document.addEventListener("mousemove", onMouseMove);

    const shoot = () => {
      const s = stateRef.current;
      if (!s || !s.running) return;
      if (document.pointerLockElement !== canvas) { canvas.requestPointerLock(); return; }
      if (s.shootCooldown > 0 || s.bullets <= 0) return;
      s.shootCooldown = 18;
      s.bullets--;
      s.muzzleFlash = 10;
      setAmmo(s.bullets);

      // Ray-based hit detection
      let hitSomething = false;
      for (let step = 0.05; step < 18 && !hitSomething; step += 0.04) {
        const tx = s.px + Math.cos(s.pangle) * step;
        const ty = s.py + Math.sin(s.pangle) * step;
        if (isWall(tx, ty)) break;
        for (const bot of s.bots) {
          if (!bot.alive) continue;
          if (Math.hypot(tx - bot.x, ty - bot.y) < 0.42) {
            bot.hp--;
            hitSomething = true;
            setCrosshairFlash(true);
            setTimeout(() => setCrosshairFlash(false), 150);
            if (bot.hp <= 0) { bot.alive = false; s.kills++; setKills(s.kills); }
            break;
          }
        }
      }
    };

    canvas.addEventListener("click", shoot);
    const onKeyDown = (e) => {
      keys[e.key.toLowerCase()] = true;
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e.key.toLowerCase())) e.preventDefault();
      if (e.key === " " || e.key.toLowerCase() === "f") shoot();
    };
    const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // Pre-render floor/ceiling to offscreen canvas for perf
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = W; floorCanvas.height = H;
    const fctx = floorCanvas.getContext("2d");
    const floorGrad = fctx.createLinearGradient(0, HALF_H, 0, H);
    floorGrad.addColorStop(0, "#3a2a1a");
    floorGrad.addColorStop(0.5, "#2a1a0e");
    floorGrad.addColorStop(1, "#140c06");
    fctx.fillStyle = floorGrad;
    fctx.fillRect(0, HALF_H, W, HALF_H);
    const ceilGrad = fctx.createLinearGradient(0, 0, 0, HALF_H);
    ceilGrad.addColorStop(0, "#040814");
    ceilGrad.addColorStop(1, "#0c1830");
    fctx.fillStyle = ceilGrad;
    fctx.fillRect(0, 0, W, HALF_H);
    // Grid lines on floor for depth
    fctx.strokeStyle = "rgba(255,255,255,0.04)";
    fctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const y = HALF_H + (H - HALF_H) * (i / 12);
      fctx.beginPath(); fctx.moveTo(0, y); fctx.lineTo(W, y); fctx.stroke();
    }

    let animId;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;

      ctx.drawImage(floorCanvas, 0, 0);
      if (!s) return;

      if (s.running) {
        const SPEED = 0.05;
        // WASD: W=forward, S=back, A=strafe left, D=strafe right
        // Arrow keys rotate
        if (keys["arrowleft"]) s.pangle -= 0.03;
        if (keys["arrowright"]) s.pangle += 0.03;

        const fwd = (keys["w"] || keys["arrowup"]) ? 1 : (keys["s"] || keys["arrowdown"]) ? -1 : 0;
        const strafe = keys["a"] ? -1 : keys["d"] ? 1 : 0;

        if (fwd !== 0) {
          const nx = s.px + Math.cos(s.pangle) * SPEED * fwd;
          const ny = s.py + Math.sin(s.pangle) * SPEED * fwd;
          if (!isWall(nx, s.py)) s.px = nx;
          if (!isWall(s.px, ny)) s.py = ny;
        }
        if (strafe !== 0) {
          const sa = s.pangle + Math.PI / 2;
          const nx = s.px + Math.cos(sa) * SPEED * strafe;
          const ny = s.py + Math.sin(sa) * SPEED * strafe;
          if (!isWall(nx, s.py)) s.px = nx;
          if (!isWall(s.px, ny)) s.py = ny;
        }

        // Head bob
        if (fwd !== 0 || strafe !== 0) s.bobPhase += 0.15;
        const bob = Math.sin(s.bobPhase) * 2.5;

        if (s.shootCooldown > 0) s.shootCooldown--;
        if (s.hitTimer > 0) s.hitTimer--;
        if (s.muzzleFlash > 0) s.muzzleFlash--;

        // Bot AI — smarter
        s.bots.forEach(bot => {
          if (!bot.alive) return;
          bot.moveTimer++;
          const dx = s.px - bot.x, dy = s.py - bot.y;
          const dist = Math.hypot(dx, dy);
          const toPlayer = Math.atan2(dy, dx);

          // Move toward player if far enough
          if (dist > 1.6 && bot.moveTimer % 2 === 0) {
            const bspd = 0.022;
            const nx = bot.x + Math.cos(toPlayer) * bspd;
            const ny = bot.y + Math.sin(toPlayer) * bspd;
            if (!isWall(nx, bot.y)) bot.x = nx;
            else if (!isWall(nx, bot.y + 0.4)) { bot.x = nx; bot.y += 0.2; }
            else if (!isWall(nx, bot.y - 0.4)) { bot.x = nx; bot.y -= 0.2; }
            if (!isWall(bot.x, ny)) bot.y = ny;
          }

          // Only shoot if player is roughly in front of the bot
          // bot faces toward player: angle between bot→player and bot→bot+1 should be small
          // Also require line-of-sight (no wall between)
          if (dist < 8 && bot.moveTimer % 85 === 0) {
            // Check if player is facing the bot (bot can "see" player from its perspective)
            // Simple check: angle difference between bot's facing direction and direction to player
            const botFacing = toPlayer; // bots always face player
            // Player is "in front" of bot means bot faces player = always true since we set botFacing=toPlayer
            // Real check: is there a wall between bot and player?
            let los = true;
            const steps = Math.ceil(dist / 0.1);
            for (let i = 1; i < steps; i++) {
              const cx = bot.x + (dx / dist) * (i * dist / steps) * -1 + bot.x;
              // Simpler LOS:
              const lx = bot.x + (s.px - bot.x) * (i / steps);
              const ly = bot.y + (s.py - bot.y) * (i / steps);
              if (isWall(lx, ly)) { los = false; break; }
            }
            if (los) {
              const dmg = Math.max(2, 12 - Math.floor(dist * 1.5));
              s.health -= dmg;
              s.hitTimer = 14;
              setHealth(Math.max(0, s.health));
              if (s.health <= 0) { s.running = false; setGameState("dead"); }
            }
          }
        });

        if (s.bots.every(b => !b.alive)) { s.running = false; setGameState("won"); }

        // Store bob for rendering
        s._bob = bob;
      }

      // ── RAYCASTING with smooth texture shading ──
      const zBuffer = new Float32Array(W);
      const halfH_bob = HALF_H + (s._bob || 0);

      for (let col = 0; col < W; col++) {
        const rayAngle = s.pangle - FOV / 2 + (col / W) * FOV;
        const cosA = Math.cos(rayAngle), sinA = Math.sin(rayAngle);
        let mapX = Math.floor(s.px), mapY = Math.floor(s.py);
        const ddX = Math.abs(1 / cosA), ddY = Math.abs(1 / sinA);
        const stepX = cosA < 0 ? -1 : 1, stepY = sinA < 0 ? -1 : 1;
        let sdX = cosA < 0 ? (s.px - mapX) * ddX : (mapX + 1 - s.px) * ddX;
        let sdY = sinA < 0 ? (s.py - mapY) * ddY : (mapY + 1 - s.py) * ddY;
        let side = 0;
        for (let i = 0; i < 40; i++) {
          if (sdX < sdY) { sdX += ddX; mapX += stepX; side = 0; }
          else { sdY += ddY; mapY += stepY; side = 1; }
          if (mapX >= 0 && mapX < MAP_W && mapY >= 0 && mapY < MAP_H && MAP[mapY][mapX] === "#") break;
        }
        const pwd = side === 0
          ? (mapX - s.px + (1 - stepX) / 2) / cosA
          : (mapY - s.py + (1 - stepY) / 2) / sinA;
        const dist = Math.max(0.1, pwd);
        zBuffer[col] = dist;

        const wallH = Math.min(H * 5, H / dist);
        const wallTop = Math.max(0, halfH_bob - wallH / 2);
        const wallBot = Math.min(H, halfH_bob + wallH / 2);

        const [wr, wg, wb] = getWallColor(mapX, mapY, side, dist);

        // Draw wall slice with gradient for smoother look
        const grad = ctx.createLinearGradient(col, wallTop, col, wallBot);
        const topMult = 1.15, botMult = 0.75;
        grad.addColorStop(0, `rgb(${Math.min(255,Math.floor(wr*topMult))},${Math.min(255,Math.floor(wg*topMult))},${Math.min(255,Math.floor(wb*topMult))})`);
        grad.addColorStop(0.4, `rgb(${wr},${wg},${wb})`);
        grad.addColorStop(1, `rgb(${Math.floor(wr*botMult)},${Math.floor(wg*botMult)},${Math.floor(wb*botMult)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(col, wallTop, 1, wallBot - wallTop);

        // Floor/ceiling distance darkening (done per-column for perspective)
        // Extend floor color below wall
        if (wallBot < H) {
          const floorDist = H - wallBot;
          const fd = ctx.createLinearGradient(col, wallBot, col, H);
          fd.addColorStop(0, "rgba(58,42,26,0.0)");
          fd.addColorStop(1, "rgba(20,12,6,0.0)");
          // Already drawn by floor canvas, just darken corners
        }
      }

      // ── SPRITE RENDERING ──
      const visible = s.bots.filter(b => b.alive)
        .map(b => ({ b, dsq: (b.x-s.px)**2 + (b.y-s.py)**2 }))
        .sort((a, z) => z.dsq - a.dsq);

      visible.forEach(({ b: bot, dsq }) => {
        const dist = Math.sqrt(dsq);
        if (dist < 0.3) return;
        const dx = bot.x - s.px, dy = bot.y - s.py;
        let sa = Math.atan2(dy, dx) - s.pangle;
        while (sa > Math.PI) sa -= 2 * Math.PI;
        while (sa < -Math.PI) sa += 2 * Math.PI;
        if (Math.abs(sa) > FOV * 0.7) return;

        const screenX = Math.floor(W * (0.5 + sa / FOV));
        const sprH = Math.min(H * 4, H / dist);
        const sprW = sprH * 0.65;
        const sX = Math.floor(screenX - sprW / 2);
        const sY = Math.floor(halfH_bob - sprH / 2);

        // Z-clip check
        let vis = false;
        for (let cx = Math.max(0, sX); cx < Math.min(W, sX + sprW); cx++) {
          if (zBuffer[cx] > dist) { vis = true; break; }
        }
        if (!vis) return;

        // Distance fog on sprites
        const fogAmt = Math.min(0.85, dist / 14);
        const alpha = 1 - fogAmt * 0.3;

        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.max(0, sX), 0, Math.min(W, sX + sprW) - Math.max(0, sX), H);
        ctx.clip();
        ctx.globalAlpha = alpha;

        // Shadow under bot
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath();
        ctx.ellipse(screenX, sY + sprH * 0.95, sprW * 0.35, sprH * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();

        const hR = sprW * 0.19;
        const hCX = screenX, hCY = sY + sprH * 0.14;

        // HEAD with radial gradient
        const hg = ctx.createRadialGradient(hCX - hR*0.3, hCY - hR*0.3, hR*0.05, hCX, hCY, hR * 1.1);
        hg.addColorStop(0, `rgba(${Math.min(255,bot.r+80)},${Math.min(255,bot.g+80)},${Math.min(255,bot.b+80)},0.95)`);
        hg.addColorStop(1, `rgba(${bot.r},${bot.g},${bot.b},0.85)`);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.ellipse(hCX, hCY, hR, hR * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Visor
        ctx.fillStyle = "rgba(0,200,255,0.75)";
        ctx.beginPath();
        ctx.ellipse(hCX, hCY + hR * 0.08, hR * 0.72, hR * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glowing eyes
        const eyeGlow = dist < 5 ? 12 : 6;
        ctx.shadowColor = `rgb(${bot.r},${bot.g},${bot.b})`;
        ctx.shadowBlur = eyeGlow;
        ctx.fillStyle = "white";
        ctx.beginPath(); ctx.arc(hCX - hR*0.28, hCY - hR*0.06, hR*0.13, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(hCX + hR*0.28, hCY - hR*0.06, hR*0.13, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;

        // BODY
        const bL = sX + sprW * 0.16, bT = sY + sprH * 0.28, bW = sprW * 0.68, bH = sprH * 0.44;
        const bg = ctx.createLinearGradient(bL, bT, bL + bW, bT + bH);
        bg.addColorStop(0, `rgba(${bot.r},${bot.g},${bot.b},0.9)`);
        bg.addColorStop(0.5, `rgba(${Math.min(255,bot.r+50)},${Math.min(255,bot.g+50)},${Math.min(255,bot.b+50)},0.95)`);
        bg.addColorStop(1, `rgba(${Math.floor(bot.r*0.7)},${Math.floor(bot.g*0.7)},${Math.floor(bot.b*0.7)},0.85)`);
        ctx.fillStyle = bg;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bL, bT, bW, bH, bW * 0.08);
        else ctx.rect(bL, bT, bW, bH);
        ctx.fill();

        // Chest detail
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(bL + bW*0.22, bT + bH*0.12, bW*0.56, bH*0.42);
        for (let li = 0; li < 3; li++) {
          ctx.fillStyle = `rgba(${bot.r},${bot.g},${bot.b},0.9)`;
          ctx.shadowColor = `rgb(${bot.r},${bot.g},${bot.b})`;
          ctx.shadowBlur = 4;
          ctx.beginPath();
          ctx.arc(bL + bW*(0.33+li*0.17), bT + bH*0.33, bW*0.045, 0, Math.PI*2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Arms
        const aW = sprW * 0.11, aT = bT + bH*0.04, aH = bH * 0.72;
        ctx.fillStyle = `rgba(${bot.r},${bot.g},${bot.b},0.82)`;
        ctx.fillRect(bL - aW - 1, aT, aW, aH);
        ctx.fillRect(bL + bW + 1, aT, aW, aH);
        // Gun hands
        ctx.fillStyle = "#3a3a3a";
        ctx.fillRect(bL - aW - 4, aT + aH*0.65, aW + 5, aH * 0.28);
        ctx.fillRect(bL + bW - 1, aT + aH*0.65, aW + 5, aH * 0.28);

        // Legs
        const lT = bT + bH, lH = sprH * 0.2, lW = bW * 0.28;
        ctx.fillStyle = `rgba(${bot.r},${bot.g},${bot.b},0.76)`;
        ctx.fillRect(bL + bW*0.06, lT, lW, lH);
        ctx.fillRect(bL + bW*0.58, lT, lW, lH);
        ctx.fillStyle = "#252525";
        ctx.fillRect(bL + bW*0.04, lT + lH*0.78, lW + 2, lH*0.22);
        ctx.fillRect(bL + bW*0.56, lT + lH*0.78, lW + 2, lH*0.22);

        ctx.globalAlpha = 1;
        ctx.restore();

        // HP bar
        const bwW = Math.max(22, sprW * 0.9);
        const bwH = Math.max(4, sprH * 0.02);
        const bwX = screenX - bwW / 2, bwY = sY - bwH - 3;
        if (bwY > 0) {
          ctx.fillStyle = "#1a1a1a";
          ctx.fillRect(bwX - 1, bwY - 1, bwW + 2, bwH + 2);
          ctx.fillStyle = "#222"; ctx.fillRect(bwX, bwY, bwW, bwH);
          const hpFrac = bot.hp / bot.maxHp;
          ctx.fillStyle = hpFrac > 0.6 ? "#22c55e" : hpFrac > 0.3 ? "#eab308" : "#ef4444";
          ctx.fillRect(bwX, bwY, bwW * hpFrac, bwH);
        }
      });

      // ── DISTANCE FOG VIGNETTE ──
      const vig = ctx.createRadialGradient(W/2, H/2, H*0.18, W/2, H/2, H*0.9);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(0.7, "rgba(0,0,0,0.08)");
      vig.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      // ── HIT VIGNETTE ──
      if (s.hitTimer > 0) {
        const hv = ctx.createRadialGradient(W/2, H/2, H*0.1, W/2, H/2, H*0.95);
        hv.addColorStop(0, "rgba(255,0,0,0)");
        hv.addColorStop(0.6, `rgba(255,0,0,${(s.hitTimer/14)*0.3})`);
        hv.addColorStop(1, `rgba(255,0,0,${(s.hitTimer/14)*0.7})`);
        ctx.fillStyle = hv;
        ctx.fillRect(0, 0, W, H);
      }

      // ── MUZZLE FLASH ──
      if (s.muzzleFlash > 0) {
        ctx.fillStyle = `rgba(255,210,80,${(s.muzzleFlash/10)*0.28})`;
        ctx.fillRect(0, 0, W, H);
      }

      // ── GUN ──
      const bobOff = (s._bob || 0) * 1.4;
      const kickY = s.shootCooldown > 10 ? -22 : s.shootCooldown > 5 ? -10 : 0;
      const gx = W - 148, gy = H - 90 + kickY + bobOff;
      // Detailed gun
      ctx.fillStyle = "#666"; ctx.fillRect(gx+58, gy-18, 26, 10); // barrel
      ctx.fillStyle = "#444"; ctx.fillRect(gx+70, gy-22, 14, 6);  // barrel end
      ctx.fillStyle = "#787878";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(gx, gy, 96, 30, 5); ctx.fill(); }
      else ctx.fillRect(gx, gy, 96, 30);
      ctx.fillStyle = "#929292"; ctx.fillRect(gx+4, gy+3, 65, 13);
      ctx.fillStyle = "#505050"; ctx.fillRect(gx+4, gy+18, 55, 8); // rail
      ctx.fillStyle = "#555";
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(gx+14, gy+26, 24, 20, 3); ctx.fill(); }
      else ctx.fillRect(gx+14, gy+26, 24, 20);
      ctx.fillStyle = "#e00"; ctx.fillRect(gx+38, gy-6, 5, 5); // sight
      if (s.muzzleFlash > 6) {
        ctx.save();
        ctx.shadowColor = "#ffd040"; ctx.shadowBlur = 20;
        ctx.fillStyle = "rgba(255,220,80,0.95)";
        ctx.beginPath(); ctx.arc(gx + 83, gy - 13, 13, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0; ctx.restore();
      }

      // ── MINIMAP ──
      const mm = 4, mmX = 10, mmY = 10;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(mmX-2, mmY-2, MAP_W*mm+4, MAP_H*mm+4);
      for (let my = 0; my < MAP_H; my++)
        for (let mx = 0; mx < MAP_W; mx++) {
          ctx.fillStyle = MAP[my][mx] === "#" ? "rgba(180,180,180,0.75)" : "rgba(20,20,30,0.5)";
          ctx.fillRect(mmX+mx*mm, mmY+my*mm, mm-1, mm-1);
        }
      // FOV cone on minimap
      ctx.strokeStyle = "rgba(0,245,255,0.25)";
      ctx.lineWidth = 1;
      const fovLen = 4 * mm;
      ctx.beginPath();
      ctx.moveTo(mmX+s.px*mm, mmY+s.py*mm);
      ctx.lineTo(mmX+(s.px+Math.cos(s.pangle-FOV/2)*fovLen/mm)*mm, mmY+(s.py+Math.sin(s.pangle-FOV/2)*fovLen/mm)*mm);
      ctx.moveTo(mmX+s.px*mm, mmY+s.py*mm);
      ctx.lineTo(mmX+(s.px+Math.cos(s.pangle+FOV/2)*fovLen/mm)*mm, mmY+(s.py+Math.sin(s.pangle+FOV/2)*fovLen/mm)*mm);
      ctx.stroke();
      ctx.fillStyle = "#00f5ff";
      ctx.beginPath(); ctx.arc(mmX+s.px*mm, mmY+s.py*mm, 3.5, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#00f5ff"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mmX+s.px*mm, mmY+s.py*mm);
      ctx.lineTo(mmX+(s.px+Math.cos(s.pangle)*3.5)*mm, mmY+(s.py+Math.sin(s.pangle)*3.5)*mm);
      ctx.stroke();
      s.bots.forEach(b => {
        if (!b.alive) return;
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color; ctx.shadowBlur = 4;
        ctx.beginPath(); ctx.arc(mmX+b.x*mm, mmY+b.y*mm, 3, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
      });

      // ── HUD ──
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(0, H-40, W, 40);
      // HP bar
      const hpF = Math.max(0, s.health/100);
      ctx.fillStyle = "#333"; ctx.fillRect(12, H-28, 160, 16);
      const hpC = hpF > 0.6 ? "#22c55e" : hpF > 0.3 ? "#eab308" : "#ef4444";
      ctx.fillStyle = hpC; ctx.fillRect(12, H-28, 160*hpF, 16);
      ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth=1; ctx.strokeRect(12, H-28, 160, 16);
      ctx.fillStyle = "white"; ctx.font = "bold 11px monospace"; ctx.textAlign = "left";
      ctx.fillText(`❤️ ${s.health}`, 16, H-15);
      // Ammo
      ctx.textAlign = "right";
      ctx.fillStyle = s.bullets > 8 ? "#ddd" : "#ef4444";
      ctx.font = "bold 14px monospace";
      ctx.fillText(`🔫 ${s.bullets}/30`, W-12, H-15);
      // Kills counter
      ctx.textAlign = "center";
      ctx.fillStyle = "#aaa"; ctx.font = "12px monospace";
      ctx.fillText(`KILLS ${s.kills}/${s.bots.length}`, W/2, H-15);
      ctx.textAlign = "left";

      // Lock overlay
      if (document.pointerLockElement !== canvas && s && s.running) {
        ctx.fillStyle = "rgba(0,0,0,0.62)"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "white"; ctx.font = "bold 18px monospace"; ctx.textAlign = "center";
        ctx.fillText("Click to lock mouse & aim", W/2, H/2 - 10);
        ctx.fillStyle = "#888"; ctx.font = "13px monospace";
        ctx.fillText("ESC to release lock", W/2, H/2 + 18);
        ctx.textAlign = "left";
      }
    };
    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("pointerlockchange", onPLChange);
      canvas.removeEventListener("click", shoot);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
  }, []);

  const startGame = () => {
    stateRef.current = initFPS();
    setAmmo(30); setHealth(100); setKills(0); setGameState("running");
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10, padding:16, background:"#060606", height:"100%", justifyContent:"center" }}>
      <div style={{ display:"flex", justifyContent:"space-between", width:W, alignItems:"center" }}>
        <span style={{ color:"#ef4444", fontSize:"1.1rem", fontWeight:700, fontFamily:"monospace" }}>🔫 BOT BLASTER 3D</span>
        <button onClick={() => { if(document.pointerLockElement)document.exitPointerLock(); onExit(); }} style={{ background:"rgba(255,255,255,0.1)", border:"none", color:"white", padding:"4px 12px", borderRadius:4, cursor:"pointer" }}>← Back</button>
      </div>
      <div style={{ position:"relative" }}>
        <canvas ref={canvasRef} width={W} height={H} style={{ border:"2px solid rgba(239,68,68,0.4)", borderRadius:4, display:"block", cursor:"crosshair" }} />
        {gameState === "running" && (
          <div style={{ position:"absolute", left:"50%", top:"50%", transform:"translate(-50%,-50%)", pointerEvents:"none" }}>
            <div style={{ width:24, height:2, background:crosshairFlash?"#ef4444":"rgba(255,255,255,0.9)", position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)" }} />
            <div style={{ height:24, width:2, background:crosshairFlash?"#ef4444":"rgba(255,255,255,0.9)", position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)" }} />
            <div style={{ width:5, height:5, background:"transparent", border:`1.5px solid ${crosshairFlash?"#ef4444":"rgba(255,255,255,0.7)"}`, borderRadius:"50%", position:"absolute", top:"50%", left:"50%", transform:"translate(-50%,-50%)" }} />
          </div>
        )}
        {gameState === "idle" && (
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.9)", gap:14, borderRadius:4 }}>
            <div style={{ color:"#ef4444", fontSize:"2.2rem", fontWeight:700, textShadow:"0 0 24px rgba(239,68,68,0.8)" }}>🔫 BOT BLASTER 3D</div>
            <div style={{ color:"#bbb", fontSize:"0.85rem", textAlign:"center", lineHeight:2, fontFamily:"monospace" }}>
              <b style={{color:"#00f5ff"}}>W/S</b> — Forward / Back<br/>
              <b style={{color:"#00f5ff"}}>A/D</b> — Strafe Left / Right<br/>
              <b style={{color:"#00f5ff"}}>Mouse</b> — Aim (click canvas to lock)<br/>
              <b style={{color:"#00f5ff"}}>Click / F</b> — Shoot<br/>
              Eliminate all 5 bots!
            </div>
            <button onClick={startGame} style={{ background:"#ef4444", color:"white", border:"none", padding:"12px 36px", borderRadius:6, fontSize:"1rem", fontWeight:700, cursor:"pointer", boxShadow:"0 0 24px rgba(239,68,68,0.6)" }}>DEPLOY</button>
          </div>
        )}
        {gameState === "dead" && (
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.92)", gap:12, borderRadius:4 }}>
            <div style={{ color:"#ef4444", fontSize:"2.5rem", fontWeight:700 }}>YOU DIED</div>
            <div style={{ color:"#aaa" }}>Kills: {kills} / 5</div>
            <button onClick={startGame} style={{ background:"#ef4444", color:"white", border:"none", padding:"10px 30px", borderRadius:6, fontSize:"1rem", fontWeight:700, cursor:"pointer" }}>RESPAWN</button>
          </div>
        )}
        {gameState === "won" && (
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.88)", gap:12, borderRadius:4 }}>
            <div style={{ color:"#22c55e", fontSize:"2rem", fontWeight:700 }}>MISSION COMPLETE! 🏆</div>
            <div style={{ color:"white" }}>All bots down! HP: {health}</div>
            <button onClick={startGame} style={{ background:"#22c55e", color:"#111", border:"none", padding:"10px 30px", borderRadius:6, fontSize:"1rem", fontWeight:700, cursor:"pointer" }}>PLAY AGAIN</button>
          </div>
        )}
      </div>
      <div style={{ color:"#444", fontSize:"0.72rem", fontFamily:"monospace" }}>W/S move • A/D strafe • Mouse look • Click/F shoot</div>
    </div>
  );
}
// ─────────────────────────────────────────────
// GAME: 3D ASTEROID RUNNER
// ─────────────────────────────────────────────
function AsteroidRunner({ onExit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState("idle");
  const W = 600, H = 420;

  const initState = () => ({
    shipX: 0, shipY: 0,
    shipTargetX: 0, shipTargetY: 0,
    speed: 1, distance: 0,
    asteroids: [],
    stars: Array.from({length:80}, () => ({ x:(Math.random()-0.5)*6, y:(Math.random()-0.5)*4, z:Math.random()*12+0.5 })),
    spawnTimer: 0, running: true, frame: 0,
    boost: false, boostCool: 0,
    shields: 3,
  });

  const startGame = useCallback(() => {
    stateRef.current = initState();
    setScore(0); setGameState("running");
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const onMouse = (e) => {
      const s = stateRef.current;
      if (!s || !s.running) return;
      const rect = canvas.getBoundingClientRect();
      s.shipTargetX = ((e.clientX - rect.left) / W - 0.5) * 5;
      s.shipTargetY = ((e.clientY - rect.top) / H - 0.5) * 3;
    };
    canvas.addEventListener("mousemove", onMouse);

    const onKey = (e) => {
      const s = stateRef.current;
      if (!s || !s.running) return;
      if (e.key === " " && s.boostCool <= 0) { s.boost = true; s.boostCool = 120; }
    };
    window.addEventListener("keydown", onKey);

    const project = (x, y, z) => {
      const fov = 400;
      const sx = (x / z) * fov + W / 2;
      const sy = (y / z) * fov + H / 2;
      return { sx, sy, scale: fov / z };
    };

    let animId;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      const s = stateRef.current;

      ctx.fillStyle = "#000010";
      ctx.fillRect(0, 0, W, H);

      if (!s) return;

      // Stars
      s.stars.forEach(star => {
        star.z -= s.speed * 0.08;
        if (star.z <= 0.1) { star.x=(Math.random()-0.5)*6; star.y=(Math.random()-0.5)*4; star.z=12; }
        const { sx, sy, scale } = project(star.x, star.y, star.z);
        if (sx<0||sx>W||sy<0||sy>H) return;
        const size = Math.min(3, scale * 0.015);
        const bright = Math.min(1, 1 - star.z / 12);
        ctx.fillStyle = `rgba(200,220,255,${bright * 0.8})`;
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI*2);
        ctx.fill();
      });

      if (s.running) {
        // Smooth ship movement
        s.shipX += (s.shipTargetX - s.shipX) * 0.08;
        s.shipY += (s.shipTargetY - s.shipY) * 0.08;
        s.frame++;
        s.distance += s.speed;
        s.speed = Math.min(4, 1 + s.distance / 2000);
        if (s.boostCool > 0) s.boostCool--;
        if (s.boost) { s.speed = Math.min(6, s.speed + 2); s.boost = false; }
        setScore(Math.floor(s.distance));

        // Spawn asteroids
        s.spawnTimer--;
        if (s.spawnTimer <= 0) {
          s.spawnTimer = Math.max(20, 60 - s.distance/100);
          const cols = ["#8b7355","#6b5a3e","#9a8468","#a0875f","#7a6347"];
          s.asteroids.push({
            x: (Math.random()-0.5)*5, y: (Math.random()-0.5)*3.5, z: 12,
            size: 0.15 + Math.random()*0.35,
            color: cols[Math.floor(Math.random()*cols.length)],
            rotX: Math.random()*0.05, rotY: Math.random()*0.05,
            craters: Array.from({length:3+Math.floor(Math.random()*3)},()=>({ox:(Math.random()-0.5)*0.6,oy:(Math.random()-0.5)*0.6,r:0.1+Math.random()*0.15}))
          });
        }

        // Move & check asteroids
        s.asteroids = s.asteroids.filter(a => a.z > 0.3);
        s.asteroids.forEach(a => {
          a.z -= s.speed * 0.08;
          // Collision
          const { sx: ax, sy: ay, scale } = project(a.x, a.y, Math.max(0.3, a.z));
          const screenAsteroidR = a.size * scale;
          const sx = (s.shipX / 5 + 0.5) * W;
          const sy = (s.shipY / 3 + 0.5) * H;
          if (a.z < 1.5 && Math.hypot(ax - sx, ay - sy) < screenAsteroidR + 18) {
            a.z = -1;
            s.shields--;
            if (s.shields <= 0) { s.running = false; setGameState("dead"); }
          }
        });
      }

      // Draw asteroids (back to front)
      [...s.asteroids].sort((a,b) => b.z - a.z).forEach(a => {
        const z = Math.max(0.3, a.z);
        const { sx, sy, scale } = project(a.x, a.y, z);
        if (sx < -100 || sx > W+100 || sy < -100 || sy > H+100) return;
        const r = a.size * scale;
        if (r < 1) return;

        // Main body
        const grad = ctx.createRadialGradient(sx - r*0.3, sy - r*0.3, r*0.05, sx, sy, r);
        grad.addColorStop(0, "#c4a882");
        grad.addColorStop(0.6, a.color);
        grad.addColorStop(1, "#2a1e0a");
        ctx.fillStyle = grad;
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = r * 0.4;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Craters
        a.craters.forEach(c => {
          const cx = sx + c.ox * r, cy = sy + c.oy * r;
          const cr = c.r * r;
          if (cr < 1) return;
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI*2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.08)";
          ctx.beginPath();
          ctx.arc(cx - cr*0.2, cy - cr*0.2, cr*0.5, 0, Math.PI*2);
          ctx.fill();
        });
      });

      // Draw ship
      const sx = (s.shipX / 5 + 0.5) * W;
      const sy = (s.shipY / 3 + 0.5) * H;
      const tiltX = (s.shipTargetX - s.shipX) * 8;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(tiltX * 0.04);
      // Engine glow
      const engineGlow = ctx.createRadialGradient(0, 30, 2, 0, 30, 28);
      engineGlow.addColorStop(0, "rgba(100,150,255,0.9)");
      engineGlow.addColorStop(0.4, "rgba(80,100,255,0.4)");
      engineGlow.addColorStop(1, "rgba(0,0,255,0)");
      ctx.fillStyle = engineGlow;
      ctx.beginPath();
      ctx.arc(0, 30, 28, 0, Math.PI*2);
      ctx.fill();
      // Boost effect
      if (s.boostCool > 110 || (s.boostCool > 0 && s.boostCool % 4 < 2)) {
        const boostGlow = ctx.createRadialGradient(0, 40, 2, 0, 40, 45);
        boostGlow.addColorStop(0, "rgba(255,200,50,0.9)");
        boostGlow.addColorStop(1, "rgba(255,100,0,0)");
        ctx.fillStyle = boostGlow;
        ctx.beginPath();
        ctx.arc(0, 40, 45, 0, Math.PI*2);
        ctx.fill();
      }
      // Hull
      const hull = ctx.createLinearGradient(-24, -25, 24, 20);
      hull.addColorStop(0, "#e0e8ff");
      hull.addColorStop(0.5, "#8090cc");
      hull.addColorStop(1, "#303060");
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.bezierCurveTo(20, -10, 26, 10, 18, 24);
      ctx.lineTo(-18, 24);
      ctx.bezierCurveTo(-26, 10, -20, -10, 0, -30);
      ctx.fill();
      // Wings
      ctx.fillStyle = "#5060a0";
      ctx.beginPath(); ctx.moveTo(-18,8); ctx.lineTo(-40,22); ctx.lineTo(-22,22); ctx.fill();
      ctx.beginPath(); ctx.moveTo(18,8); ctx.lineTo(40,22); ctx.lineTo(22,22); ctx.fill();
      // Cockpit
      const cockpit = ctx.createRadialGradient(-4, -12, 2, 0, -8, 12);
      cockpit.addColorStop(0, "rgba(150,220,255,0.9)");
      cockpit.addColorStop(1, "rgba(20,60,120,0.7)");
      ctx.fillStyle = cockpit;
      ctx.beginPath();
      ctx.ellipse(0, -8, 9, 13, 0, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();

      // HUD
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, H - 34, W, 34);
      ctx.fillStyle = "#00f5ff";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`DIST: ${Math.floor(s.distance)} km`, 12, H - 13);
      ctx.textAlign = "center";
      ctx.fillStyle = "#eab308";
      ctx.fillText(`SPEED: ${s.speed.toFixed(1)}x`, W/2, H - 13);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ef4444";
      ctx.fillText(`SHIELDS: ${"🛡️".repeat(Math.max(0,s.shields))}`, W - 10, H - 13);
      ctx.fillStyle = "#888";
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(s.boostCool > 0 ? `BOOST ${Math.ceil(s.boostCool/60)}s` : "SPACE: BOOST", W/2, H - 24);
      ctx.textAlign = "left";
    };
    animId = requestAnimationFrame(loop);

    return () => { cancelAnimationFrame(animId); canvas.removeEventListener("mousemove", onMouse); window.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, padding:20, background:"#000010", height:"100%", justifyContent:"center" }}>
      <div style={{ display:"flex", justifyContent:"space-between", width:W, alignItems:"center" }}>
        <span style={{ color:"#00f5ff", fontSize:"1.1rem", fontWeight:700, fontFamily:"monospace" }}>🚀 ASTEROID RUNNER</span>
        <button onClick={onExit} style={{ background:"rgba(255,255,255,0.1)", border:"none", color:"white", padding:"4px 12px", borderRadius:4, cursor:"pointer" }}>← Back</button>
      </div>
      <div style={{ position:"relative" }}>
        <canvas ref={canvasRef} width={W} height={H} style={{ border:"2px solid rgba(0,245,255,0.3)", borderRadius:4, display:"block", cursor:"none" }} />
        {gameState === "idle" && (
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"rgba(0,0,16,0.88)", gap:14, borderRadius:4 }}>
            <div style={{ color:"#00f5ff", fontSize:"2.2rem", fontWeight:700, textShadow:"0 0 20px rgba(0,245,255,0.6)" }}>🚀 ASTEROID RUNNER</div>
            <div style={{ color:"#aaa", fontSize:"0.85rem", textAlign:"center", lineHeight:1.9 }}>
              Move mouse to steer your ship<br/>
              Dodge asteroids flying toward you<br/>
              Space to activate boost!
            </div>
            <button onClick={startGame} style={{ background:"#00f5ff", color:"#000", border:"none", padding:"12px 32px", borderRadius:6, fontSize:"1rem", fontWeight:700, cursor:"pointer" }}>LAUNCH</button>
          </div>
        )}
        {gameState === "dead" && (
          <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.88)", gap:12, borderRadius:4 }}>
            <div style={{ color:"#ef4444", fontSize:"2rem", fontWeight:700 }}>SHIP DESTROYED!</div>
            <div style={{ color:"white" }}>Distance: {score} km</div>
            <button onClick={startGame} style={{ background:"#00f5ff", color:"#000", border:"none", padding:"10px 28px", borderRadius:6, fontSize:"1rem", fontWeight:700, cursor:"pointer" }}>TRY AGAIN</button>
          </div>
        )}
      </div>
      <div style={{ color:"#555", fontSize:"0.73rem" }}>Move mouse to steer • Space for boost • Survive as long as possible!</div>
    </div>
  );
}


// ─────────────────────────────────────────────
// GAME: DUNGEON CRAWLER (fully rewritten)
// ─────────────────────────────────────────────
function DungeonCrawler({ onExit }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [hp, setHp] = useState(100);
  const [gold, setGold] = useState(0);
  const [keys_held, setKeysHeld] = useState(0);
  const [floorNum, setFloorNum] = useState(1);
  const [gameState, setGameState] = useState("idle");
  const [msg, setMsg] = useState("");
  const W = 640, H = 440;
  const MAP_W = 28, MAP_H = 28;
  const FOV = Math.PI / 2.2;
  const HALF_H = H / 2;

  // Floor themes: different wall colors and ceiling/floor combos
  const FLOOR_THEMES = [
    { name: "Stone Dungeon",   wallR:[130,100,80],  wallG:[100,78,62],   wallB:[80,60,50],   ceilTop:"#08080f", ceilBot:"#141420", flrTop:"#2a1a0e", flrBot:"#100808" },
    { name: "Lava Cavern",     wallR:[180,130,80],  wallG:[60,40,25],    wallB:[40,20,10],   ceilTop:"#0f0500", ceilBot:"#1f0a00", flrTop:"#3f1000", flrBot:"#200800" },
    { name: "Ice Fortress",    wallR:[80,100,130],  wallG:[110,140,170], wallB:[160,190,220],ceilTop:"#000814", ceilBot:"#001828", flrTop:"#001828", flrBot:"#000a14" },
    { name: "Cursed Catacombs",wallR:[90,70,50],    wallG:[80,60,80],    wallB:[40,30,60],   ceilTop:"#0a000a", ceilBot:"#1a001a", flrTop:"#1a0a1a", flrBot:"#0a000a" },
    { name: "Golden Vault",    wallR:[200,160,80],  wallG:[170,130,60],  wallB:[50,35,15],   ceilTop:"#100800", ceilBot:"#201000", flrTop:"#201000", flrBot:"#100800" },
  ];

  // Cellular-automata style map generation
  const generateMap = useCallback((floorN) => {
    const m = Array.from({length:MAP_H}, () => Array(MAP_W).fill("#"));
    const rooms = [];

    const addRoom = (x, y, w, h) => {
      if (x<1||y<1||x+w>=MAP_W-1||y+h>=MAP_H-1) return null;
      for (let ry=y; ry<y+h; ry++)
        for (let rx=x; rx<x+w; rx++) m[ry][rx] = ".";
      const room = {x, y, w, h, cx:x+Math.floor(w/2), cy:y+Math.floor(h/2)};
      rooms.push(room);
      return room;
    };

    const connectRooms = (r1, r2) => {
      let cx=r1.cx, cy=r1.cy;
      while(cx!==r2.cx){m[cy][cx]="."; cx+=cx<r2.cx?1:-1;}
      while(cy!==r2.cy){m[cy][cx]="."; cy+=cy<r2.cy?1:-1;}
      m[cy][cx]=".";
    };

    // Generate 10-14 rooms of varying sizes
    const numRooms = 10 + Math.floor(Math.random()*5);
    for (let attempt=0; attempt<120 && rooms.length<numRooms; attempt++) {
      const rw = 4 + Math.floor(Math.random()*5);
      const rh = 4 + Math.floor(Math.random()*4);
      const rx = 1 + Math.floor(Math.random()*(MAP_W-rw-2));
      const ry = 1 + Math.floor(Math.random()*(MAP_H-rh-2));
      // Check overlap
      let overlaps = false;
      for (const r of rooms) {
        if (rx < r.x+r.w+2 && rx+rw > r.x-2 && ry < r.y+r.h+2 && ry+rh > r.y-2) { overlaps=true; break; }
      }
      if (!overlaps) addRoom(rx, ry, rw, rh);
    }

    // Connect all rooms in order
    for (let i=1; i<rooms.length; i++) connectRooms(rooms[i-1], rooms[i]);
    // Add some extra connections for variety
    if (rooms.length > 4) {
      connectRooms(rooms[0], rooms[Math.floor(rooms.length/2)]);
      connectRooms(rooms[rooms.length-1], rooms[Math.floor(rooms.length/3)]);
    }

    // Secret rooms (small, off the beaten path)
    const secretRooms = [];
    for (let attempt=0; attempt<30; attempt++) {
      const rw=3, rh=3;
      const rx=2+Math.floor(Math.random()*(MAP_W-rw-3));
      const ry=2+Math.floor(Math.random()*(MAP_H-rh-3));
      let ok=true;
      for(const r of rooms){if(rx<r.x+r.w+1&&rx+rw>r.x-1&&ry<r.y+r.h+1&&ry+rh>r.y-1){ok=false;break;}}
      if(ok&&secretRooms.length<3){
        for(let sy=ry;sy<ry+rh;sy++) for(let sx=rx;sx<rx+rw;sx++) m[sy][sx]="S";
        secretRooms.push({x:rx,y:ry,w:rw,h:rh,cx:rx+1,cy:ry+1});
        // Connect to nearest main room
        const nearest=rooms.reduce((best,r)=>Math.hypot(r.cx-rx-1,r.cy-ry-1)<Math.hypot(best.cx-rx-1,best.cy-ry-1)?r:best,rooms[0]);
        let cx2=rx+1,cy2=ry+1;
        while(cx2!==nearest.cx){m[cy2][cx2]=".";cx2+=cx2<nearest.cx?1:-1;}
        while(cy2!==nearest.cy){m[cy2][cx2]=".";cy2+=cy2<nearest.cy?1:-1;}
      }
    }
    // Mark 'S' cells back to '.' but tag them
    const secretCells = new Set();
    for(let sy=0;sy<MAP_H;sy++) for(let sx=0;sx<MAP_W;sx++)
      if(m[sy][sx]==="S"){secretCells.add(`${sx},${sy}`);m[sy][sx]=".";}

    const startRoom = rooms[0];
    const exitRoom = rooms[rooms.length-1];
    m[exitRoom.cy][exitRoom.cx] = "E";

    // Boss room (second to last big room)
    const bossRoom = rooms.length > 3 ? rooms[rooms.length-2] : rooms[Math.floor(rooms.length/2)];
    m[bossRoom.cy][bossRoom.cx] = "B"; // boss spawn marker

    // Items: gold, health, keys, chests
    const items = [];
    const used = new Set();
    const placeItem = (type, room, offsetX=0, offsetY=0) => {
      const x = room.cx + offsetX, y = room.cy + offsetY;
      const key = `${x},${y}`;
      if (!used.has(key) && m[y] && m[y][x] !== "#" && m[y][x] !== "E") {
        used.add(key);
        items.push({x:x+0.5, y:y+0.5, type, collected:false, bobOffset:Math.random()*Math.PI*2});
        return true;
      }
      return false;
    };

    // Place gold in most rooms
    rooms.forEach((r, i) => {
      if (i === 0) return;
      const rnd = Math.random();
      if (rnd < 0.5) placeItem("gold", r, Math.floor(Math.random()*3)-1, Math.floor(Math.random()*3)-1);
      else if (rnd < 0.75) placeItem("health", r, Math.floor(Math.random()*3)-1, Math.floor(Math.random()*3)-1);
    });

    // Chests in specific rooms (need key)
    const chestRooms = rooms.filter((_,i)=>i>0&&i<rooms.length-1).slice(0, 3);
    chestRooms.forEach(r => placeItem("chest", r, 1, 1));

    // Keys to open chests
    const keyRooms = rooms.filter((_,i)=>i>0&&i<rooms.length-1).slice(3, 6);
    keyRooms.forEach(r => placeItem("key", r, -1, -1));

    // Secret room items (best loot)
    secretRooms.forEach(r => {
      placeItem("gold_big", r);
      placeItem("health_big", r, 1, 0);
    });

    // Enemies
    const enemies = [];
    const numEnemies = 4 + floorN * 2;
    for (let i=0; i<numEnemies; i++) {
      const r = rooms[1 + Math.floor(Math.random()*(rooms.length-2))];
      const ox=(Math.random()-0.5)*2, oy=(Math.random()-0.5)*2;
      const types=[
        {r:220,g:50,b:50,  col:"#ef4444",hp:2+floorN,  name:"Grunt",   spd:0.018,dmg:8},
        {r:168,g:85,b:247, col:"#a855f7",hp:3+floorN,  name:"Shade",   spd:0.022,dmg:6},
        {r:234,g:179,b:8,  col:"#eab308",hp:1+floorN,  name:"Specter", spd:0.032,dmg:5},
      ];
      const t=types[i%3];
      enemies.push({x:r.cx+ox+0.5,y:r.cy+oy+0.5,...t,maxHp:t.hp,alive:true,moveTimer:Math.floor(Math.random()*60),isBoss:false});
    }

    // Boss enemy
    const boss = {
      x:bossRoom.cx+0.5, y:bossRoom.cy+0.5,
      r:255,g:30,b:30, col:"#ff1e1e",
      hp:(8+floorN*4), maxHp:(8+floorN*4),
      name:"BOSS",spd:0.012,dmg:20,
      alive:true,moveTimer:0,isBoss:true
    };
    enemies.push(boss);

    return {
      map:m, rooms, secretRooms, items, enemies,
      startX:startRoom.cx+0.5, startY:startRoom.cy+0.5,
      exitX:exitRoom.cx, exitY:exitRoom.cy,
    };
  }, []);

  const isWallD = (map, x, y) => {
    const mx=Math.floor(x), my=Math.floor(y);
    if(mx<0||mx>=MAP_W||my<0||my>=MAP_H) return true;
    return map[my][mx]==="#";
  };

  const initState = useCallback((fNum=1, prevGold=0, prevHp=100, prevKeys=0) => {
    const gen = generateMap(fNum);
    return {
      ...gen, px:gen.startX, py:gen.startY, pangle:0.2,
      hp:Math.min(100, prevHp+20), maxHp:100,
      gold:prevGold, keys:prevKeys, floor:fNum,
      attackCool:0, hitTimer:0, running:true,
      bobPhase:0, swingPhase:0,
      lockedChests: new Set(),
    };
  }, [generateMap]);

  const startGame = useCallback(() => {
    const s = initState(1, 0, 100, 0);
    stateRef.current = s;
    setHp(100); setGold(0); setKeysHeld(0); setFloorNum(1); setGameState("running"); setMsg("");
  }, [initState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const keys = {};

    const onPLC = () => {};
    document.addEventListener("pointerlockchange", onPLC);
    const onMM = (e) => {
      if (document.pointerLockElement !== canvas) return;
      const s = stateRef.current;
      if (s && s.running) s.pangle += e.movementX * 0.0025;
    };
    document.addEventListener("mousemove", onMM);
    canvas.addEventListener("click", () => {
      if (document.pointerLockElement !== canvas) canvas.requestPointerLock();
    });

    const onKD = (e) => {
      keys[e.key.toLowerCase()] = true;
      if ([" ","f","arrowup","arrowdown","arrowleft","arrowright"].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const onKU = (e) => { keys[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", onKD);
    window.addEventListener("keyup", onKU);

    let animId, frame=0;
    const loop = () => {
      animId = requestAnimationFrame(loop);
      frame++;
      const s = stateRef.current;

      ctx.fillStyle="#000";
      ctx.fillRect(0,0,W,H);
      if(!s) return;

      const theme = FLOOR_THEMES[(s.floor-1) % FLOOR_THEMES.length];

      if(s.running){
        const SPEED=0.042, RSPD=0.03;
        if(keys["arrowleft"])  s.pangle -= RSPD;
        if(keys["arrowright"]) s.pangle += RSPD;

        // WASD: W=fwd, S=back, A=strafe left, D=strafe right
        const fwd = (keys["w"]||keys["arrowup"]) ? 1 : (keys["s"]||keys["arrowdown"]) ? -1 : 0;
        const strafe = keys["a"] ? -1 : keys["d"] ? 1 : 0;
        if(fwd!==0){
          const nx=s.px+Math.cos(s.pangle)*SPEED*fwd;
          const ny=s.py+Math.sin(s.pangle)*SPEED*fwd;
          if(!isWallD(s.map,nx,s.py)) s.px=nx;
          if(!isWallD(s.map,s.px,ny)) s.py=ny;
        }
        if(strafe!==0){
          const sa=s.pangle+Math.PI/2;
          const nx=s.px+Math.cos(sa)*SPEED*strafe;
          const ny=s.py+Math.sin(sa)*SPEED*strafe;
          if(!isWallD(s.map,nx,s.py)) s.px=nx;
          if(!isWallD(s.map,s.px,ny)) s.py=ny;
        }

        if(fwd||strafe) s.bobPhase+=0.13;
        if(s.attackCool>0) s.attackCool--;
        if(s.hitTimer>0) s.hitTimer--;

        // Attack (F or Space)
        const attacking = (keys["f"]||keys[" "]) && s.attackCool===0;
        if(attacking){
          s.attackCool=22;
          s.swingPhase=22;
          s.enemies.forEach(en=>{
            if(!en.alive) return;
            const dist=Math.hypot(s.px-en.x,s.py-en.y);
            if(dist<1.85){
              const aToE=Math.atan2(en.y-s.py,en.x-s.px)-s.pangle;
              let ang=aToE; while(ang>Math.PI)ang-=2*Math.PI; while(ang<-Math.PI)ang+=2*Math.PI;
              if(Math.abs(ang)<FOV*0.55){
                const dmg=en.isBoss?3:2;
                en.hp-=dmg;
                if(en.hp<=0){en.alive=false;s.gold+=en.isBoss?(50+s.floor*20):(10+s.floor*5);setGold(s.gold);}
              }
            }
          });
        }
        if(s.swingPhase>0) s.swingPhase--;

        // Item pickup
        s.items.forEach(item=>{
          if(item.collected) return;
          if(Math.hypot(s.px-item.x,s.py-item.y)<0.75){
            item.collected=true;
            if(item.type==="gold"){s.gold+=15+s.floor*5;setGold(s.gold);setMsg("+Gold!");}
            else if(item.type==="gold_big"){s.gold+=50+s.floor*15;setGold(s.gold);setMsg("💰 Secret Gold!");}
            else if(item.type==="health"){s.hp=Math.min(100,s.hp+20);setHp(s.hp);setMsg("+20 HP!");}
            else if(item.type==="health_big"){s.hp=Math.min(100,s.hp+40);setHp(s.hp);setMsg("❤️ Secret Heal!");}
            else if(item.type==="key"){s.keys=(s.keys||0)+1;setKeysHeld(s.keys);setMsg("🔑 Key found!");}
            else if(item.type==="chest"){
              if((s.keys||0)>0){
                s.keys--;setKeysHeld(s.keys);
                const loot=Math.random()<0.5?30:0;
                if(loot>0){s.gold+=loot+s.floor*10;setGold(s.gold);setMsg("📦 Chest: Gold!");}
                else{s.hp=Math.min(100,s.hp+35);setHp(s.hp);setMsg("📦 Chest: Heal!");}
              } else {setMsg("📦 Need a 🔑 key!");}
            }
            setTimeout(()=>setMsg(""),2000);
          }
        });

        // Enemy AI
        s.enemies.forEach(en=>{
          if(!en.alive) return;
          en.moveTimer++;
          const dx=s.px-en.x,dy=s.py-en.y;
          const dist=Math.hypot(dx,dy);
          const toP=Math.atan2(dy,dx);

          if(dist<10&&dist>1.1){
            const nx=en.x+Math.cos(toP)*en.spd;
            const ny=en.y+Math.sin(toP)*en.spd;
            if(!isWallD(s.map,nx,en.y)) en.x=nx;
            else if(!isWallD(s.map,nx,en.y+0.4)){en.x=nx;en.y+=0.2;}
            else if(!isWallD(s.map,nx,en.y-0.4)){en.x=nx;en.y-=0.2;}
            if(!isWallD(s.map,en.x,ny)) en.y=ny;
          }
          const shootInterval=en.isBoss?50:80;
          if(dist<6&&en.moveTimer%shootInterval===0){
            // LOS check
            let los=true;
            const steps=Math.ceil(dist/0.12);
            for(let i=1;i<steps;i++){
              if(isWallD(s.map,en.x+(s.px-en.x)*(i/steps),en.y+(s.py-en.y)*(i/steps))){los=false;break;}
            }
            if(los){
              s.hp-=en.dmg;s.hitTimer=14;setHp(Math.max(0,s.hp));
              if(s.hp<=0){s.running=false;setGameState("dead");}
            }
          }
        });

        // Exit check
        const mx=Math.floor(s.px),my=Math.floor(s.py);
        if(s.map[my]&&(s.map[my][mx]==="E"||s.map[my][mx]==="B")){
          if(s.map[my][mx]==="E"){
            const nf=s.floor+1;
            stateRef.current=initState(nf,s.gold,s.hp,s.keys);
            setFloorNum(nf);setMsg(`Floor ${nf}: ${FLOOR_THEMES[(nf-1)%FLOOR_THEMES.length].name}`);
            setTimeout(()=>setMsg(""),3000);
            return;
          }
        }
      }

      // ── CEILING & FLOOR ──
      const bob=Math.sin(s.bobPhase)*2.8;
      const halfH_b=HALF_H+bob;

      const cg=ctx.createLinearGradient(0,0,0,halfH_b);
      cg.addColorStop(0,theme.ceilTop); cg.addColorStop(1,theme.ceilBot);
      ctx.fillStyle=cg; ctx.fillRect(0,0,W,halfH_b);

      const fg=ctx.createLinearGradient(0,halfH_b,0,H);
      fg.addColorStop(0,theme.flrTop); fg.addColorStop(0.6,theme.flrBot);
      ctx.fillStyle=fg; ctx.fillRect(0,halfH_b,W,H-halfH_b);

      // Floor grid lines for depth perception
      ctx.strokeStyle="rgba(255,255,255,0.035)";
      ctx.lineWidth=1;
      for(let gi=0;gi<10;gi++){
        const t=halfH_b+(H-halfH_b)*(gi/10);
        ctx.beginPath();ctx.moveTo(0,t);ctx.lineTo(W,t);ctx.stroke();
      }
      // Convergence lines for extra depth
      ctx.strokeStyle="rgba(255,255,255,0.02)";
      for(let gi=0;gi<8;gi++){
        const x=W*(gi/8);
        ctx.beginPath();ctx.moveTo(W/2,halfH_b);ctx.lineTo(x,H);ctx.stroke();
        ctx.beginPath();ctx.moveTo(W/2,halfH_b);ctx.lineTo(x,0);ctx.stroke();
      }

      // ── RAYCASTING with smooth gradient shading ──
      const zBuf=new Float32Array(W);
      for(let col=0;col<W;col++){
        const ra=s.pangle-FOV/2+(col/W)*FOV;
        const cosA=Math.cos(ra),sinA=Math.sin(ra);
        let mapX=Math.floor(s.px),mapY=Math.floor(s.py);
        const ddX=Math.abs(1/cosA),ddY=Math.abs(1/sinA);
        const stX=cosA<0?-1:1,stY=sinA<0?-1:1;
        let sdX=cosA<0?(s.px-mapX)*ddX:(mapX+1-s.px)*ddX;
        let sdY=sinA<0?(s.py-mapY)*ddY:(mapY+1-s.py)*ddY;
        let side=0;
        for(let i=0;i<48;i++){
          if(sdX<sdY){sdX+=ddX;mapX+=stX;side=0;}
          else{sdY+=ddY;mapY+=stY;side=1;}
          if(mapX>=0&&mapX<MAP_W&&mapY>=0&&mapY<MAP_H&&s.map[mapY][mapX]==="#") break;
        }
        const pwd=Math.max(0.08,side===0?(mapX-s.px+(1-stX)/2)/cosA:(mapY-s.py+(1-stY)/2)/sinA);
        zBuf[col]=pwd;

        const wallH=Math.min(H*6,H/pwd);
        const wTop=Math.max(0,halfH_b-wallH/2);
        const wBot=Math.min(H,halfH_b+wallH/2);

        // Distance-based shading with theme colors
        const dist01=Math.max(0,Math.min(1,1/(pwd*0.22+0.1)));
        const sideMult=side===0?1.0:0.55;
        const bright=dist01*sideMult;

        // Pick wall color variation based on map position
        const pIdx=((mapX^mapY)&1);
        const wR=Math.floor(theme.wallR[pIdx]*bright);
        const wG=Math.floor(theme.wallG[pIdx]*bright);
        const wB=Math.floor(theme.wallB[pIdx]*bright);

        // Smooth gradient per column
        const wg2=ctx.createLinearGradient(col,wTop,col,wBot);
        const hi=1.2,lo=0.72;
        wg2.addColorStop(0, `rgb(${Math.min(255,Math.floor(wR*hi))},${Math.min(255,Math.floor(wG*hi))},${Math.min(255,Math.floor(wB*hi))})`);
        wg2.addColorStop(0.35,`rgb(${wR},${wG},${wB})`);
        wg2.addColorStop(1, `rgb(${Math.floor(wR*lo)},${Math.floor(wG*lo)},${Math.floor(wB*lo)})`);
        ctx.fillStyle=wg2;
        ctx.fillRect(col,wTop,1,wBot-wTop);
      }

      // ── SPRITES (items + enemies) sorted far→near ──
      const allSprites=[
        ...s.items.filter(i=>!i.collected).map(i=>({...i,isItem:true,dist:Math.hypot(i.x-s.px,i.y-s.py)})),
        ...s.enemies.filter(e=>e.alive).map(e=>({...e,isEnemy:true,dist:Math.hypot(e.x-s.px,e.y-s.py)})),
      ].sort((a,b)=>b.dist-a.dist);

      const torchFlicker=0.82+Math.sin(frame*0.06)*0.10+Math.sin(frame*0.13)*0.05;

      allSprites.forEach(spr=>{
        const dx=spr.x-s.px,dy=spr.y-s.py;
        const dist=spr.dist;
        if(dist<0.28||dist>11) return;
        let sa=Math.atan2(dy,dx)-s.pangle;
        while(sa>Math.PI)sa-=2*Math.PI;
        while(sa<-Math.PI)sa+=2*Math.PI;
        if(Math.abs(sa)>FOV*0.65) return;
        const screenX=Math.floor(W*(0.5+sa/FOV));
        const sprH=Math.min(H*4,H/dist);
        const sprW=spr.isItem?sprH*0.55:sprH*(spr.isBoss?1.1:0.75);
        const dSX=Math.floor(screenX-sprW/2);
        const dSY=Math.floor(halfH_b-sprH*(spr.isBoss?0.55:0.5));

        let anyVis=false;
        for(let sx=Math.max(0,dSX);sx<Math.min(W,dSX+sprW);sx++) if(zBuf[sx]>dist){anyVis=true;break;}
        if(!anyVis) return;

        const fogBright=Math.max(0,Math.min(1,1-dist/9))*torchFlicker;
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.max(0,dSX),0,Math.min(W,dSX+sprW)-Math.max(0,dSX),H);
        ctx.clip();
        ctx.globalAlpha=Math.max(0.15,fogBright*0.95+0.05);

        if(spr.isItem){
          const pulse=0.88+Math.sin(frame*0.08+(spr.bobOffset||0))*0.12;
          const itemColors={gold:"#ffd700",gold_big:"#ffaa00",health:"#22c55e",health_big:"#00ff88",key:"#00f5ff",chest:"#cd853f"};
          const glowColor=itemColors[spr.type]||"#fff";
          ctx.shadowColor=glowColor; ctx.shadowBlur=sprH*0.4;
          ctx.fillStyle=glowColor;

          if(spr.type==="chest"){
            // Draw a chest
            ctx.fillStyle="#8b5e3c";
            ctx.fillRect(dSX+sprW*0.1,dSY+sprH*0.35,sprW*0.8,sprH*0.45);
            ctx.fillStyle="#c8843d";
            ctx.fillRect(dSX+sprW*0.1,dSY+sprH*0.3,sprW*0.8,sprH*0.15);
            ctx.fillStyle="#ffd700";
            ctx.shadowColor="#ffd700"; ctx.shadowBlur=6;
            ctx.beginPath();
            ctx.arc(screenX,dSY+sprH*0.38,sprW*0.08,0,Math.PI*2);ctx.fill();
          } else if(spr.type==="key"){
            ctx.shadowColor="#00f5ff"; ctx.shadowBlur=10;
            ctx.strokeStyle="#00f5ff"; ctx.lineWidth=Math.max(2,sprW*0.1);
            ctx.beginPath();
            ctx.arc(screenX-sprW*0.1,dSY+sprH*0.5,sprW*0.22*pulse,0,Math.PI*2);ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(screenX+sprW*0.12,dSY+sprH*0.5);
            ctx.lineTo(screenX+sprW*0.45,dSY+sprH*0.5);ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(screenX,dSY+sprH*0.52,sprW*0.32*pulse,0,Math.PI*2);ctx.fill();
            ctx.font=`${Math.max(10,sprH*0.35)}px serif`;
            ctx.textAlign="center";
            ctx.fillStyle="rgba(0,0,0,0.7)";
            const icons={gold:"💰",gold_big:"💰",health:"❤️",health_big:"💖"};
            ctx.fillText(icons[spr.type]||"?",screenX,dSY+sprH*0.58+sprH*0.18);
          }
          ctx.shadowBlur=0;
        } else {
          // Enemy
          const er=Math.floor(spr.r*fogBright),eg=Math.floor(spr.g*fogBright),eb=Math.floor(spr.b*fogBright);
          const hR2=sprW*(spr.isBoss?0.24:0.21);
          const hCX=screenX,hCY=dSY+sprH*(spr.isBoss?0.12:0.14);

          // Head
          const hg2=ctx.createRadialGradient(hCX-hR2*0.3,hCY-hR2*0.3,hR2*0.05,hCX,hCY,hR2*1.1);
          hg2.addColorStop(0,`rgba(${Math.min(255,er+70)},${Math.min(255,eg+70)},${Math.min(255,eb+70)},0.95)`);
          hg2.addColorStop(1,`rgba(${er},${eg},${eb},0.85)`);
          ctx.fillStyle=hg2;
          ctx.beginPath();
          ctx.ellipse(hCX,hCY,hR2,hR2*(spr.isBoss?1.25:1.1),0,0,Math.PI*2);ctx.fill();

          // Boss crown
          if(spr.isBoss){
            ctx.fillStyle="#ffd700";
            ctx.shadowColor="#ffd700"; ctx.shadowBlur=10;
            for(let ci=0;ci<3;ci++){
              ctx.beginPath();
              const cx3=hCX+(ci-1)*hR2*0.55,cy3=hCY-hR2;
              ctx.moveTo(cx3-hR2*0.2,hCY-hR2*0.6);
              ctx.lineTo(cx3,cy3-hR2*0.4);
              ctx.lineTo(cx3+hR2*0.2,hCY-hR2*0.6);
              ctx.fill();
            }
            ctx.shadowBlur=0;
          }

          // Glowing eyes (red for enemies)
          ctx.shadowColor=spr.isBoss?"#ff0000":`rgb(${spr.r},${spr.g},${spr.b})`;
          ctx.shadowBlur=spr.isBoss?16:8;
          ctx.fillStyle=spr.isBoss?"#ff3a3a":"rgba(255,80,80,0.9)";
          ctx.beginPath();ctx.arc(hCX-hR2*0.3,hCY-hR2*0.05,hR2*0.14,0,Math.PI*2);ctx.fill();
          ctx.beginPath();ctx.arc(hCX+hR2*0.3,hCY-hR2*0.05,hR2*0.14,0,Math.PI*2);ctx.fill();
          ctx.shadowBlur=0;

          // Body
          const bL2=dSX+sprW*0.15,bT2=dSY+sprH*0.28,bW2=sprW*0.7,bH2=sprH*(spr.isBoss?0.5:0.44);
          const bg2=ctx.createLinearGradient(bL2,bT2,bL2,bT2+bH2);
          bg2.addColorStop(0,`rgba(${er},${eg},${eb},0.95)`);
          bg2.addColorStop(1,`rgba(${Math.floor(er*0.6)},${Math.floor(eg*0.6)},${Math.floor(eb*0.6)},0.85)`);
          ctx.fillStyle=bg2;
          ctx.fillRect(bL2,bT2,bW2,bH2);

          // Armor plates
          ctx.fillStyle=`rgba(${Math.floor(er*0.5)},${Math.floor(eg*0.5)},${Math.floor(eb*0.5)},0.7)`;
          ctx.fillRect(bL2+bW2*0.1,bT2+bH2*0.1,bW2*0.8,bH2*0.12);
          ctx.fillRect(bL2+bW2*0.1,bT2+bH2*0.35,bW2*0.8,bH2*0.12);

          // Arms and weapon
          ctx.fillStyle=`rgba(${er},${eg},${eb},0.8)`;
          ctx.fillRect(bL2-sprW*0.12,bT2+bH2*0.05,sprW*0.12,bH2*0.75);
          ctx.fillRect(bL2+bW2,bT2+bH2*0.05,sprW*0.12,bH2*0.75);
          // Weapon in right hand
          ctx.fillStyle="#888";
          ctx.fillRect(bL2+bW2+sprW*0.06,bT2-bH2*0.3,sprW*0.05,bH2*0.8);

          // Legs
          ctx.fillStyle=`rgba(${Math.floor(er*0.75)},${Math.floor(eg*0.75)},${Math.floor(eb*0.75)},0.8)`;
          ctx.fillRect(bL2+bW2*0.06,bT2+bH2,sprW*0.27,sprH*0.18);
          ctx.fillRect(bL2+bW2*0.57,bT2+bH2,sprW*0.27,sprH*0.18);

          // Boss bigger shadow/glow
          if(spr.isBoss){
            ctx.strokeStyle="rgba(255,0,0,0.4)";
            ctx.lineWidth=3;
            ctx.strokeRect(bL2-2,bT2-hR2*2.5,bW2+4,bH2+sprH*0.25+hR2*2.5);
            ctx.lineWidth=1;
          }

          // HP bar
          const bhW=Math.max(24,sprW*(spr.isBoss?1.1:0.9));
          const bhH=Math.max(4,sprH*(spr.isBoss?0.025:0.02));
          const bhX=screenX-bhW/2,bhY=dSY-bhH-(spr.isBoss?8:3);
          if(bhY>0){
            ctx.fillStyle="#1a1a1a";ctx.fillRect(bhX-1,bhY-1,bhW+2,bhH+2);
            ctx.fillStyle="#333";ctx.fillRect(bhX,bhY,bhW,bhH);
            const hf=spr.hp/spr.maxHp;
            ctx.fillStyle=spr.isBoss?(hf>0.5?"#ff4400":"#ff0000"):hf>0.6?"#22c55e":hf>0.3?"#eab308":"#ef4444";
            ctx.fillRect(bhX,bhY,bhW*hf,bhH);
            if(spr.isBoss){
              ctx.fillStyle="#fff";ctx.font=`bold ${Math.max(8,bhH+4)}px monospace`;ctx.textAlign="center";
              ctx.fillText("👑 BOSS",screenX,bhY-3);ctx.textAlign="left";
            }
          }
        }
        ctx.globalAlpha=1;
        ctx.restore();
      });

      // ── TORCH LIGHT VIGNETTE ──
      const tvign=ctx.createRadialGradient(W/2,H/2,H*0.05,W/2,H/2,H*0.95);
      tvign.addColorStop(0,"rgba(0,0,0,0)");
      tvign.addColorStop(0.55,"rgba(0,0,0,0.15)");
      tvign.addColorStop(1,`rgba(0,0,0,${0.82-torchFlicker*0.12})`);
      ctx.fillStyle=tvign;ctx.fillRect(0,0,W,H);

      // ── TORCH GLOW (warm light at edges) ──
      const tg2=ctx.createRadialGradient(W/2,H*0.85,0,W/2,H*0.85,W*0.8);
      tg2.addColorStop(0,`rgba(255,160,30,${torchFlicker*0.08})`);
      tg2.addColorStop(1,"rgba(255,80,0,0)");
      ctx.fillStyle=tg2;ctx.fillRect(0,0,W,H);

      // ── HIT VIGNETTE ──
      if(s.hitTimer>0){
        const hv=ctx.createRadialGradient(W/2,H/2,H*0.05,W/2,H/2,H);
        hv.addColorStop(0,"rgba(255,0,0,0)");
        hv.addColorStop(0.6,`rgba(255,0,0,${(s.hitTimer/14)*0.25})`);
        hv.addColorStop(1,`rgba(255,0,0,${(s.hitTimer/14)*0.65})`);
        ctx.fillStyle=hv;ctx.fillRect(0,0,W,H);
      }

      // ── SWORD ──
      const swing=s.swingPhase>0;
      const swingRot=swing?((22-s.swingPhase)/22)*1.4:0;
      const swOff=swing?-28:0;
      ctx.save();
      ctx.translate(W*0.64+swOff+(Math.sin(s.bobPhase)*3), H*0.58-swOff*0.5+(bob*1.2));
      ctx.rotate(-0.3+swingRot);
      // Blade
      ctx.fillStyle="#c0c8d8";
      const bldGrad=ctx.createLinearGradient(-3,-65,4,-65);
      bldGrad.addColorStop(0,"#d0d8e8"); bldGrad.addColorStop(0.5,"#a0a8b8"); bldGrad.addColorStop(1,"#606878");
      ctx.fillStyle=bldGrad;
      ctx.beginPath();ctx.moveTo(-3,-70);ctx.lineTo(4,-70);ctx.lineTo(3,0);ctx.lineTo(-2,0);ctx.closePath();ctx.fill();
      // Blade edge shine
      ctx.strokeStyle="rgba(255,255,255,0.5)";ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(3,-65);ctx.lineTo(3,-5);ctx.stroke();
      // Guard
      ctx.fillStyle="#8b7a50";
      ctx.fillRect(-9,-2,20,7);
      ctx.fillStyle="#a09060";
      ctx.fillRect(-7,0,16,3);
      // Grip
      ctx.fillStyle="#6b4a30";ctx.fillRect(-3,5,8,22);
      ctx.fillStyle="#4a3020";
      for(let gi=0;gi<3;gi++) ctx.fillRect(-3,7+gi*6,8,3);
      // Pommel
      ctx.fillStyle="#9a8a60";
      ctx.beginPath();ctx.arc(1,28,5,0,Math.PI*2);ctx.fill();
      // Swing effect
      if(swing&&s.swingPhase>10){
        ctx.strokeStyle=`rgba(200,220,255,${(s.swingPhase-10)/12*0.6})`;
        ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(0,0,55,(-Math.PI*0.5),(-Math.PI*0.1));ctx.stroke();
        ctx.lineWidth=1;
      }
      ctx.restore();

      // ── MINIMAP ──
      const mm2=3,mmX=W-MAP_W*mm2-8,mmY=8;
      ctx.fillStyle="rgba(0,0,0,0.65)";
      ctx.fillRect(mmX-2,mmY-2,MAP_W*mm2+4,MAP_H*mm2+4);
      for(let my=0;my<MAP_H;my++)
        for(let mx=0;mx<MAP_W;mx++){
          const cell=s.map[my][mx];
          if(cell==="#") ctx.fillStyle="rgba(160,140,120,0.7)";
          else if(cell==="E") ctx.fillStyle="rgba(0,255,100,0.9)";
          else ctx.fillStyle="rgba(20,15,10,0.5)";
          ctx.fillRect(mmX+mx*mm2,mmY+my*mm2,mm2-1,mm2-1);
        }
      s.items.filter(i=>!i.collected).forEach(i=>{
        const ic={gold:"#ffd700",gold_big:"#ffaa00",health:"#22c55e",health_big:"#00ff88",key:"#00f5ff",chest:"#cd853f"};
        ctx.fillStyle=ic[i.type]||"#fff";
        ctx.fillRect(mmX+Math.floor(i.x)*mm2,mmY+Math.floor(i.y)*mm2,mm2,mm2);
      });
      s.enemies.filter(e=>e.alive).forEach(e=>{
        ctx.fillStyle=e.isBoss?"#ff0000":e.col;
        ctx.beginPath();ctx.arc(mmX+e.x*mm2,mmY+e.y*mm2,mm2,0,Math.PI*2);ctx.fill();
      });
      ctx.fillStyle="#00f5ff";ctx.shadowColor="#00f5ff";ctx.shadowBlur=4;
      ctx.beginPath();ctx.arc(mmX+s.px*mm2,mmY+s.py*mm2,3,0,Math.PI*2);ctx.fill();
      ctx.shadowBlur=0;
      ctx.strokeStyle="#00f5ff";ctx.lineWidth=1.5;
      ctx.beginPath();
      ctx.moveTo(mmX+s.px*mm2,mmY+s.py*mm2);
      ctx.lineTo(mmX+(s.px+Math.cos(s.pangle)*3)*mm2,mmY+(s.py+Math.sin(s.pangle)*3)*mm2);
      ctx.stroke();

      // ── HUD ──
      ctx.fillStyle="rgba(0,0,0,0.7)";ctx.fillRect(0,H-42,W,42);
      // HP
      const hf2=Math.max(0,s.hp/100);
      ctx.fillStyle="#333";ctx.fillRect(12,H-30,155,16);
      ctx.fillStyle=hf2>0.6?"#22c55e":hf2>0.3?"#eab308":"#ef4444";
      ctx.fillRect(12,H-30,155*hf2,16);
      ctx.strokeStyle="rgba(255,255,255,0.2)";ctx.strokeRect(12,H-30,155,16);
      ctx.fillStyle="white";ctx.font="bold 11px monospace";ctx.textAlign="left";
      ctx.fillText(`❤️ ${s.hp}`,16,H-17);
      // Gold
      ctx.textAlign="center";
      ctx.fillStyle="#ffd700";ctx.font="bold 12px monospace";
      ctx.fillText(`💰 ${s.gold}`,W/2,H-17);
      // Keys
      ctx.fillStyle="#00f5ff";
      ctx.fillText(`🔑 ${s.keys||0}`,W/2+90,H-17);
      // Floor
      ctx.textAlign="right";
      ctx.fillStyle="#a855f7";ctx.font="bold 12px monospace";
      ctx.fillText(`${theme.name} — Floor ${s.floor}`,W-10,H-17);
      ctx.textAlign="left";

      // Message popup
      if(msg){
        ctx.fillStyle="rgba(0,0,0,0.75)";ctx.fillRect(W/2-90,H/2-50,180,36);
        ctx.fillStyle="#ffd700";ctx.font="bold 15px monospace";ctx.textAlign="center";
        ctx.fillText(msg,W/2,H/2-28);ctx.textAlign="left";
      }

      // Pointer lock hint
      if(document.pointerLockElement!==canvas&&s.running){
        ctx.fillStyle="rgba(0,0,0,0.58)";ctx.fillRect(0,0,W,H);
        ctx.fillStyle="white";ctx.font="bold 17px monospace";ctx.textAlign="center";
        ctx.fillText("Click to capture mouse",W/2,H/2-8);
        ctx.fillStyle="#aaa";ctx.font="12px monospace";
        ctx.fillText("ESC to release",W/2,H/2+20);ctx.textAlign="left";
      }
    };
    animId=requestAnimationFrame(loop);

    return()=>{
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown",onKD);
      window.removeEventListener("keyup",onKU);
      document.removeEventListener("mousemove",onMM);
      document.removeEventListener("pointerlockchange",onPLC);
      if(document.pointerLockElement===canvas)document.exitPointerLock();
    };
  }, [msg, generateMap, initState]);

  return (
    <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:10,padding:16,background:"#050302",height:"100%",justifyContent:"center" }}>
      <div style={{ display:"flex",justifyContent:"space-between",width:W,alignItems:"center" }}>
        <span style={{ color:"#ffd700",fontSize:"1.1rem",fontWeight:700,fontFamily:"monospace" }}>⚔️ DUNGEON CRAWLER</span>
        <button onClick={()=>{if(document.pointerLockElement)document.exitPointerLock();onExit();}} style={{ background:"rgba(255,255,255,0.1)",border:"none",color:"white",padding:"4px 12px",borderRadius:4,cursor:"pointer" }}>← Back</button>
      </div>
      <div style={{ position:"relative" }}>
        <canvas ref={canvasRef} width={W} height={H} style={{ border:"2px solid rgba(255,215,0,0.3)",borderRadius:4,display:"block",cursor:"crosshair" }} />
        {/* Dot crosshair */}
        {gameState==="running"&&(
          <div style={{ position:"absolute",left:"50%",top:"50%",transform:"translate(-50%,-50%)",pointerEvents:"none" }}>
            <div style={{ width:6,height:6,background:"rgba(255,255,255,0.6)",borderRadius:"50%",position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",boxShadow:"0 0 4px white" }} />
          </div>
        )}
        {gameState==="idle"&&(
          <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.92)",gap:14,borderRadius:4 }}>
            <div style={{ color:"#ffd700",fontSize:"2.2rem",fontWeight:700,textShadow:"0 0 24px rgba(255,215,0,0.7)" }}>⚔️ DUNGEON CRAWLER</div>
            <div style={{ color:"#bbb",fontSize:"0.85rem",textAlign:"center",lineHeight:2,fontFamily:"monospace" }}>
              <b style={{color:"#00f5ff"}}>W/S</b> — Move Forward / Back<br/>
              <b style={{color:"#00f5ff"}}>A/D</b> — Strafe Left / Right<br/>
              <b style={{color:"#00f5ff"}}>Mouse</b> — Look around (click to lock)<br/>
              <b style={{color:"#00f5ff"}}>F / Space</b> — Attack<br/>
              Find 💰 gold, ❤️ health, 🔑 keys, 📦 chests<br/>
              Defeat the 👑 Boss &amp; find the Exit!
            </div>
            <button onClick={startGame} style={{ background:"#ffd700",color:"#111",border:"none",padding:"12px 36px",borderRadius:6,fontSize:"1rem",fontWeight:700,cursor:"pointer",boxShadow:"0 0 24px rgba(255,215,0,0.5)" }}>ENTER DUNGEON</button>
          </div>
        )}
        {gameState==="dead"&&(
          <div style={{ position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.93)",gap:12,borderRadius:4 }}>
            <div style={{ color:"#ef4444",fontSize:"2rem",fontWeight:700 }}>YOU PERISHED</div>
            <div style={{ color:"#aaa" }}>Floor {floorNum} • Gold: {gold}</div>
            <button onClick={startGame} style={{ background:"#ffd700",color:"#000",border:"none",padding:"10px 30px",borderRadius:6,fontSize:"1rem",fontWeight:700,cursor:"pointer" }}>TRY AGAIN</button>
          </div>
        )}
      </div>
      <div style={{ color:"#444",fontSize:"0.72rem",fontFamily:"monospace" }}>W/S forward/back • A/D strafe • Mouse look • F/Space attack</div>
    </div>
  );
}
// ─────────────────────────────────────────────
// STEAM APP SHELL
// ─────────────────────────────────────────────
const GAMES = [
  {
    id: "snake", title: "Snake Reloaded", genre: "Arcade", rating: 4.3, players: "1P",
    desc: "Classic snake game with glowing neon graphics. Eat food to grow longer. Don't hit the walls or yourself!",
    tags: ["Arcade", "Classic", "Casual"], size: "0.1 MB",
    color: "#22c55e", emoji: "🐍", component: SnakeGame,
  },
  {
    id: "tetris", title: "TetriX", genre: "Puzzle", rating: 4.7, players: "1P",
    desc: "The iconic block-stacking puzzle game. Clear lines, level up, and beat your high score!",
    tags: ["Puzzle", "Classic", "Strategy"], size: "0.1 MB",
    color: "#00f5ff", emoji: "🧱", component: TetrisGame,
  },
  {
    id: "flappy", title: "Flappy Space", genre: "Casual", rating: 4.1, players: "1P",
    desc: "Guide your bird through endless pipe obstacles in this addictive one-tap game. How far can you go?",
    tags: ["Casual", "Endless", "One-Tap"], size: "0.1 MB",
    color: "#ffe066", emoji: "🐦", component: FlappyGame,
  },
  {
    id: "breakout", title: "Brick Blaster", genre: "Arcade", rating: 4.5, players: "1P",
    desc: "Smash all the bricks with your ball and paddle! Power through 6 colorful rows in this timeless arcade classic.",
    tags: ["Arcade", "Classic", "Action"], size: "0.1 MB",
    color: "#f97316", emoji: "🏓", component: BreakoutGame,
  },
  {
    id: "fps", title: "Bot Blaster 3D", genre: "FPS", rating: 4.6, players: "1P vs Bots",
    desc: "Full 3D raycasting first-person shooter with pointer lock mouse aiming! Navigate a maze and eliminate 5 enemy bots.",
    tags: ["FPS", "3D", "Action", "Shooter"], size: "0.2 MB",
    color: "#ef4444", emoji: "🔫", component: FPSGame,
  },
  {
    id: "asteroid", title: "Asteroid Runner", genre: "Space", rating: 4.4, players: "1P",
    desc: "Pilot a sleek spacecraft through an endless asteroid field. Dodge rocks with your mouse, boost with Space, survive!",
    tags: ["3D", "Endless", "Space", "Action"], size: "0.2 MB",
    color: "#00f5ff", emoji: "🚀", component: AsteroidRunner,
  },
  {
    id: "dungeon", title: "Dungeon Crawler", genre: "RPG", rating: 4.5, players: "1P",
    desc: "Explore procedurally-generated dungeons across 5 themed floors! Fight enemies & epic bosses, find keys to unlock chests, discover secret rooms. WASD + mouse look.",
    tags: ["3D", "RPG", "Dungeon", "Action"], size: "0.2 MB",
    color: "#ffd700", emoji: "⚔️", component: DungeonCrawler,
  },
];

export default function SteamApp() {
  const [activeGame, setActiveGame] = useState(null);
  const [tab, setTab] = useState("store");
  const [library] = useState(["snake", "tetris", "flappy", "breakout", "fps", "asteroid", "dungeon"]);
  const [hoveredGame, setHoveredGame] = useState(null);
  const [selectedGame, setSelectedGame] = useState(null);

  const GameComponent = activeGame ? GAMES.find(g => g.id === activeGame)?.component : null;

  if (GameComponent) {
    return <GameComponent onExit={() => setActiveGame(null)} />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "#1b2838", color: "white", fontFamily: "sans-serif", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ background: "linear-gradient(180deg, #171a21 0%, #1b2838 100%)", padding: "0", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", padding: "12px 20px", gap: 20, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ fontSize: "1.6rem" }}>🎮</div>
            <div>
              <div style={{ fontSize: "1.1rem", fontWeight: 900, color: "#c7d5e0", letterSpacing: 2, textTransform: "uppercase" }}>STEAM</div>
              <div style={{ fontSize: "0.6rem", color: "#8f98a0", letterSpacing: 1 }}>GAME PLATFORM</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 2, marginLeft: 20 }}>
            {[{ id: "store", label: "STORE" }, { id: "library", label: "LIBRARY" }].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                background: tab === t.id ? "rgba(102,192,244,0.15)" : "none",
                border: "none", color: tab === t.id ? "#66c0f4" : "#8f98a0",
                padding: "8px 16px", cursor: "pointer", fontSize: "0.8rem", fontWeight: 700,
                letterSpacing: 1, borderBottom: tab === t.id ? "2px solid #66c0f4" : "2px solid transparent",
              }}>{t.label}</button>
            ))}
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ color: "#8f98a0", fontSize: "0.8rem" }}>user@debian</div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: "hidden", display: "flex" }}>
        {tab === "store" && (
          <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
            <div style={{ width: selectedGame ? "42%" : "100%", overflowY: "auto", transition: "width 0.2s", borderRight: selectedGame ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
              <div style={{ padding: "20px 20px 12px", background: "linear-gradient(180deg,rgba(102,192,244,0.08) 0%,transparent 100%)" }}>
                <div style={{ fontSize: "0.75rem", color: "#8f98a0", letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>Featured & Recommended</div>
                <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "#c7d5e0" }}>{GAMES.length} Games Available</div>
              </div>
              <div style={{ padding: "0 12px 20px", display: "flex", flexDirection: "column", gap: 8 }}>
                {GAMES.map(game => (
                  <div
                    key={game.id}
                    onClick={() => setSelectedGame(selectedGame?.id === game.id ? null : game)}
                    onMouseEnter={() => setHoveredGame(game.id)}
                    onMouseLeave={() => setHoveredGame(null)}
                    style={{
                      background: selectedGame?.id === game.id ? "rgba(102,192,244,0.12)" : hoveredGame === game.id ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.03)",
                      border: selectedGame?.id === game.id ? "1px solid rgba(102,192,244,0.4)" : "1px solid rgba(255,255,255,0.06)",
                      borderRadius: 6, padding: 12, cursor: "pointer", transition: "all 0.15s", display: "flex", gap: 14, alignItems: "center",
                    }}
                  >
                    <div style={{ width: 60, height: 60, borderRadius: 8, background: `linear-gradient(135deg, ${game.color}33, ${game.color}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.8rem", flexShrink: 0, border: `1px solid ${game.color}44` }}>
                      {game.emoji}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, color: "#c7d5e0", fontSize: "0.9rem" }}>{game.title}</div>
                      <div style={{ fontSize: "0.72rem", color: "#8f98a0", marginTop: 2 }}>{game.genre} • {game.players}</div>
                      <div style={{ display: "flex", gap: 5, marginTop: 5, flexWrap: "wrap" }}>
                        {game.tags.slice(0, 3).map(tag => (
                          <span key={tag} style={{ fontSize: "0.62rem", background: "rgba(255,255,255,0.07)", padding: "1px 5px", borderRadius: 3, color: "#8f98a0" }}>{tag}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ color: "#ffe066", fontSize: "0.78rem" }}>{"★".repeat(Math.round(game.rating))}{"☆".repeat(5 - Math.round(game.rating))}</div>
                      <div style={{ color: "#22c55e", fontSize: "0.75rem", marginTop: 4, fontWeight: 700 }}>FREE</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selectedGame && (
              <div style={{ flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
                <div style={{ background: `linear-gradient(135deg, ${selectedGame.color}22, ${selectedGame.color}08, #1b2838)`, border: `1px solid ${selectedGame.color}33`, borderRadius: 10, padding: 22, display: "flex", gap: 18, alignItems: "center" }}>
                  <div style={{ fontSize: "3.5rem" }}>{selectedGame.emoji}</div>
                  <div>
                    <div style={{ fontSize: "1.3rem", fontWeight: 900, color: "white" }}>{selectedGame.title}</div>
                    <div style={{ color: "#8f98a0", marginTop: 4, fontSize: "0.82rem" }}>{selectedGame.genre} • {selectedGame.players}</div>
                    <div style={{ color: "#ffe066", marginTop: 5, fontSize: "0.85rem" }}>{"★".repeat(Math.round(selectedGame.rating))} {selectedGame.rating}/5.0</div>
                  </div>
                </div>
                <p style={{ color: "#c7d5e0", fontSize: "0.875rem", lineHeight: 1.65, margin: 0 }}>{selectedGame.desc}</p>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  {selectedGame.tags.map(tag => (
                    <span key={tag} style={{ fontSize: "0.72rem", background: "rgba(102,192,244,0.1)", border: "1px solid rgba(102,192,244,0.2)", padding: "3px 9px", borderRadius: 4, color: "#66c0f4" }}>{tag}</span>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[["Genre", selectedGame.genre],["Players", selectedGame.players],["Size", selectedGame.size],["Rating", `${selectedGame.rating} / 5.0`]].map(([l,v]) => (
                    <div key={l} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 6, padding: "9px 12px" }}>
                      <div style={{ fontSize: "0.62rem", color: "#8f98a0", textTransform: "uppercase", letterSpacing: 1 }}>{l}</div>
                      <div style={{ color: "#c7d5e0", marginTop: 3, fontSize: "0.875rem" }}>{v}</div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setActiveGame(selectedGame.id)}
                  style={{
                    background: `linear-gradient(180deg, ${selectedGame.color} 0%, ${selectedGame.color}bb 100%)`,
                    border: "none", color: selectedGame.color === "#ffe066" || selectedGame.color === "#ffd700" ? "#111" : "white",
                    padding: "14px 0", borderRadius: 6, fontSize: "1rem", fontWeight: 700,
                    cursor: "pointer", width: "100%", boxShadow: `0 4px 20px ${selectedGame.color}44`,
                  }}
                >▶ PLAY NOW</button>
              </div>
            )}
          </div>
        )}

        {tab === "library" && (
          <div style={{ flex: 1, overflowY: "auto" }}>
            <div style={{ padding: "20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ fontSize: "0.75rem", color: "#8f98a0", letterSpacing: 2, textTransform: "uppercase" }}>Your Library</div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#c7d5e0", marginTop: 4 }}>{library.length} Games</div>
            </div>
            <div style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 12 }}>
              {GAMES.filter(g => library.includes(g.id)).map(game => (
                <div
                  key={game.id}
                  onClick={() => setActiveGame(game.id)}
                  style={{
                    background: `linear-gradient(160deg, ${game.color}22, ${game.color}08)`,
                    border: `1px solid ${game.color}33`,
                    borderRadius: 10, padding: 16, cursor: "pointer",
                    transition: "transform 0.15s, box-shadow 0.15s",
                    display: "flex", flexDirection: "column", gap: 8,
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform="translateY(-3px)"; e.currentTarget.style.boxShadow=`0 8px 24px ${game.color}33`; }}
                  onMouseLeave={e => { e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow=""; }}
                >
                  <div style={{ fontSize: "2.2rem", textAlign: "center" }}>{game.emoji}</div>
                  <div style={{ fontWeight: 700, color: "#c7d5e0", fontSize: "0.85rem", textAlign: "center" }}>{game.title}</div>
                  <div style={{ fontSize: "0.7rem", color: "#8f98a0", textAlign: "center" }}>{game.genre}</div>
                  <button
                    onClick={e => { e.stopPropagation(); setActiveGame(game.id); }}
                    style={{ background: game.color, border: "none", color: (game.color==="#ffe066"||game.color==="#ffd700") ? "#111" : "white", padding: "7px 0", borderRadius: 6, fontWeight: 700, cursor: "pointer", fontSize: "0.78rem" }}
                  >▶ PLAY</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
