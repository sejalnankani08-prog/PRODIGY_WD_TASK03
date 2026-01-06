(() => {
  const boardEl = document.getElementById("board");
  const cells = Array.from(document.querySelectorAll(".cell"));
  const statusEl = document.getElementById("status");
  const xWinsEl = document.getElementById("xWins");
  const oWinsEl = document.getElementById("oWins");
  const drawsEl = document.getElementById("draws");
  const resetBtn = document.getElementById("reset");
  const clearScoreBtn = document.getElementById("clearScore");
  const modeRadios = document.querySelectorAll('input[name="mode"]');

  // Game State
  let board = Array(9).fill(null); // 'X' | 'O' | null
  let xTurn = true;
  let gameOver = false;

  // Score (persist in localStorage)
  const SCORE_KEY = "ttt-score-v1";
  const score = loadScore();
  renderScore();

  function loadScore(){
    try{
      const s = JSON.parse(localStorage.getItem(SCORE_KEY));
      return s ?? { X:0, O:0, D:0 };
    }catch{
      return { X:0, O:0, D:0 };
    }
  }
  function saveScore(){ localStorage.setItem(SCORE_KEY, JSON.stringify(score)); }
  function renderScore(){
    xWinsEl.textContent = score.X;
    oWinsEl.textContent = score.O;
    drawsEl.textContent = score.D;
  }

  // Helpers
  const LINES = [
    [0,1,2],[3,4,5],[6,7,8], // rows
    [0,3,6],[1,4,7],[2,5,8], // cols
    [0,4,8],[2,4,6]          // diags
  ];
  function getWinner(b){
    for (const [a, c, d] of LINES){
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player:b[a], line:[a,c,d] };
    }
    if (b.every(Boolean)) return { player:null, line:[] }; // draw
    return null; // ongoing
  }

  function setStatus(text){ statusEl.textContent = text; }

  function renderBoard(){
    board.forEach((val, i) => {
      cells[i].textContent = val ?? "";
      cells[i].disabled = !!val || gameOver;
      cells[i].classList.remove("win");
    });
  }

  function highlightLine(line){
    line.forEach(i => cells[i].classList.add("win"));
  }

  function currentMode(){
    const r = Array.from(modeRadios).find(r => r.checked);
    return r?.value ?? "pvp";
  }

  function playMove(i){
    if (gameOver || board[i]) return;
    board[i] = xTurn ? "X" : "O";
    xTurn = !xTurn;
    updateAfterMove();
  }

  function updateAfterMove(){
    renderBoard();
    const res = getWinner(board);
    if (res){
      gameOver = true;
      if (res.player){ // win
        setStatus(`${res.player} wins!`);
        highlightLine(res.line);
        if (res.player === "X") score.X++; else score.O++;
      } else {
        setStatus(`It's a draw.`);
        score.D++;
      }
      saveScore(); renderScore();
      disableAll();
    } else {
      setStatus(`${xTurn ? "X" : "O"}'s turn`);
      // CPU turn if enabled and it's O's (CPU) turn
      if (currentMode() === "cpu" && !xTurn && !gameOver){
        // slight delay for UX
        setTimeout(cpuMoveUnbeatable, 250);
      }
    }
  }

  function disableAll(){
    cells.forEach(c => c.disabled = true);
  }

  function resetBoard(keepTurn=false){
    board = Array(9).fill(null);
    gameOver = false;
    if (!keepTurn) xTurn = true;
    renderBoard();
    setStatus(`${xTurn ? "X" : "O"}'s turn`);
    if (currentMode() === "cpu" && !xTurn){
      setTimeout(cpuMoveUnbeatable, 300);
    }
  }

  // Unbeatable CPU using minimax
  function cpuMoveUnbeatable(){
    // CPU always plays 'O'
    const best = minimax(board, false); // false because next player is O (since xTurn === false)
    if (best.index != null){
      board[best.index] = "O";
      xTurn = true;
      updateAfterMove();
    }
  }

  function availableMoves(b){
    const arr = [];
    for (let i=0; i<9; i++) if (!b[i]) arr.push(i);
    return arr;
  }

  // Return { score, index }
  function minimax(b, isMaximizing){ 
    const res = getWinner(b);
    if (res){
      if (res.player === "X") return { score:  1 };
      if (res.player === "O") return { score: -1 };
      return { score: 0 };
    }

    // Player to move: X if isMaximizing, O if minimizing
    const moves = availableMoves(b);
    let best = { score: isMaximizing ? -Infinity : Infinity, index: null };

    for (const idx of moves){
      b[idx] = isMaximizing ? "X" : "O";
      const reply = minimax(b, !isMaximizing);
      b[idx] = null;

      if (isMaximizing){
        if (reply.score > best.score){
          best = { score: reply.score, index: idx };
        }
      } else {
        if (reply.score < best.score){
          best = { score: reply.score, index: idx };
        }
      }
    }
    return best;
  }

  // Events
  cells.forEach(cell => {
    cell.addEventListener("click", e => {
      const i = Number(e.currentTarget.dataset.index);
      playMove(i);
    });
  });

  resetBtn.addEventListener("click", () => resetBoard());
  clearScoreBtn.addEventListener("click", () => {
    score.X = 0; score.O = 0; score.D = 0;
    saveScore(); renderScore();
  });

  modeRadios.forEach(r => {
    r.addEventListener("change", () => {
      // when switching to CPU and it's CPU's turn, let CPU play
      resetBoard(true); // keep current turn, just clear board
    });
  });

  // Keyboard shortcut: R to reset
  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "r") resetBoard();
  });

  // Initial render
  renderBoard();
  setStatus("X's turn");
})();
