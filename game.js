const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const linesEl = document.getElementById('lines');
const restartBtn = document.getElementById('restart');

const COLS = 10, ROWS = 20, SIZE = 30;
const COLORS = ['#000','#00e5ff','#3dff76','#ff5e57','#ffd166','#8a5cff','#ff9f1c','#5ce1e6'];
const SHAPES = [
  [],
  [[1,1,1,1]],
  [[2,2],[2,2]],
  [[0,3,3],[3,3,0]],
  [[4,4,0],[0,4,4]],
  [[5,0,0],[5,5,5]],
  [[0,0,6],[6,6,6]],
  [[0,7,0],[7,7,7]],
];

let board, piece, score, level, lines, dropCounter, dropInterval, lastTime, paused, gameOver;

function reset() {
  board = Array.from({length: ROWS}, () => Array(COLS).fill(0));
  score = 0; level = 1; lines = 0;
  dropCounter = 0; dropInterval = 700; lastTime = 0;
  paused = false; gameOver = false;
  piece = createPiece();
  updateHud();
}

function createPiece() {
  const type = 1 + Math.floor(Math.random() * 7);
  return { matrix: SHAPES[type].map(r => [...r]), x: 3, y: 0 };
}

function collide(b, p) {
  for (let y=0; y<p.matrix.length; y++) for (let x=0; x<p.matrix[y].length; x++) {
    if (p.matrix[y][x] !== 0 && (b[y+p.y]?.[x+p.x] ?? 1) !== 0) return true;
  }
  return false;
}

function merge() {
  piece.matrix.forEach((row,y) => row.forEach((v,x) => { if (v) board[y+piece.y][x+piece.x]=v; }));
}

function sweep() {
  let rowCount = 0;
  outer: for (let y=ROWS-1; y>=0; y--) {
    for (let x=0; x<COLS; x++) if (board[y][x]===0) continue outer;
    board.splice(y,1); board.unshift(Array(COLS).fill(0)); y++; rowCount++;
  }
  if (rowCount) {
    lines += rowCount;
    score += [0,100,300,500,800][rowCount] * level;
    level = 1 + Math.floor(lines/10);
    dropInterval = Math.max(120, 700 - (level-1)*55);
    updateHud();
  }
}

function rotate(m) {
  return m[0].map((_,i)=>m.map(r=>r[i]).reverse());
}

function playerDrop() {
  piece.y++;
  if (collide(board,piece)) {
    piece.y--;
    merge();
    sweep();
    piece = createPiece();
    if (collide(board,piece)) gameOver = true;
  }
  dropCounter = 0;
}

function hardDrop() { while (!collide(board,piece)) piece.y++; piece.y--; playerDrop(); }

function updateHud() { scoreEl.textContent=score; levelEl.textContent=level; linesEl.textContent=lines; }

function drawMatrix(m, ox, oy) {
  m.forEach((row,y)=>row.forEach((v,x)=>{
    if (!v) return;
    ctx.fillStyle = COLORS[v];
    ctx.fillRect((x+ox)*SIZE,(y+oy)*SIZE,SIZE,SIZE);
    ctx.strokeStyle = '#111'; ctx.strokeRect((x+ox)*SIZE,(y+oy)*SIZE,SIZE,SIZE);
  }));
}

function draw() {
  ctx.fillStyle = '#0a0d18'; ctx.fillRect(0,0,canvas.width,canvas.height);
  drawMatrix(board,0,0); drawMatrix(piece.matrix,piece.x,piece.y);
  if (paused || gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign='center';
    ctx.fillText(gameOver ? 'Game Over' : 'Paused', canvas.width/2, canvas.height/2);
  }
}

function update(t=0){
  const dt = t-lastTime; lastTime=t;
  if (!paused && !gameOver) { dropCounter += dt; if (dropCounter>dropInterval) playerDrop(); }
  draw(); requestAnimationFrame(update);
}

document.addEventListener('keydown', e => {
  if (e.key.toLowerCase()==='p') { paused=!paused; return; }
  if (paused || gameOver) return;
  if (e.key==='ArrowLeft') { piece.x--; if (collide(board,piece)) piece.x++; }
  if (e.key==='ArrowRight'){ piece.x++; if (collide(board,piece)) piece.x--; }
  if (e.key==='ArrowDown') playerDrop();
  if (e.key==='ArrowUp') { const r=rotate(piece.matrix); const old=piece.matrix; piece.matrix=r; if (collide(board,piece)) piece.matrix=old; }
  if (e.code==='Space') { e.preventDefault(); hardDrop(); }
});

restartBtn.onclick = () => reset();

reset(); update();
