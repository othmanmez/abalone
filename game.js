// game.js — version corrigée pour Abalone (61 cases) 
// Remplace entièrement le fichier existant par celui-ci.

const gameState = {
    board: {}, // key "q,r" -> 'black' | 'white'
    currentPlayer: 'black',
    selected: [], // array of keys ["q,r", ...] max 3 in straight line
    captures: { black: 0, white: 0 },
    gameOver: false
};

let canvas, ctx;
const HEX_SIZE = 30;           // hex size for drawing
const MARBLE_RADIUS = 18;
const BOARD_RADIUS = 4;       // Abalone standard radius 4 -> 61 cells
let hexes = [];               // array of {q,r,x,y,key}

// Axial directions (pointy-top orientation)
const DIRECTIONS = [
    [1, 0], [1, -1], [0, -1],
    [-1, 0], [-1, 1], [0, 1]
];

function hexKey(q, r) { return `${q},${r}`; }

// axial -> pixel conversion (pointy-top)
function axialToPixel(q, r, size, centerX, centerY) {
    const x = size * Math.sqrt(3) * (q + r / 2) + centerX;
    const y = size * 1.5 * r + centerY;
    return [x, y];
}

// generate hex board (radius 4)
function generateBoardLayout() {
    hexes = [];
    // center of canvas
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2 + 10;
    for (let q = -BOARD_RADIUS; q <= BOARD_RADIUS; q++) {
        for (let r = -BOARD_RADIUS; r <= BOARD_RADIUS; r++) {
            if (Math.abs(q + r) <= BOARD_RADIUS) {
                const [x, y] = axialToPixel(q, r, HEX_SIZE, centerX, centerY);
                hexes.push({ q, r, x, y, key: hexKey(q, r) });
            }
        }
    }
}

// initialize board pieces: standard Abalone starting layout (two opposite sides)
function initBoard() {
    gameState.board = {};
    gameState.captures = { black: 0, white: 0 };
    gameState.currentPlayer = 'black';
    gameState.selected = [];
    gameState.gameOver = false;

    // Clear all cells
    for (const h of hexes) gameState.board[h.key] = null;

    // Standard Abalone starting coordinates (flat representation) —
    // Here we use classic symmetric setup: top area -> black ; bottom -> white
    // List of 14 black coords:
    const blackCoords = [
        // top three rows (relative to axial)
        [0, -4], [1, -4], [2, -4],
        [-1, -3], [0, -3], [1, -3], [2, -3],
        [-2, -2], [-1, -2], [0, -2],
        // add extra to reach 14
        [1, -2], [2, -2], [-3, -1], [-2, -1]
    ];

    // Mirror for white (bottom)
    const whiteCoords = blackCoords.map(([q, r]) => ([-q, -r]));

    // Put black
    for (const [q, r] of blackCoords) {
        const k = hexKey(q, r);
        if (k in gameState.board) gameState.board[k] = 'black';
    }
    // Put white
    for (const [q, r] of whiteCoords) {
        const k = hexKey(q, r);
        if (k in gameState.board) gameState.board[k] = 'white';
    }
}

// drawing helpers
function draw() {
    // background
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // title
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('ABALONE', canvas.width / 2, 36);

    // draw hexes
    for (const hex of hexes) {
        drawHex(hex.x, hex.y, HEX_SIZE);
    }

    // draw marbles
    for (const hex of hexes) {
        const occupant = gameState.board[hex.key];
        if (occupant) {
            const selected = gameState.selected.includes(hex.key);
            drawMarble(hex.x, hex.y, occupant, selected);
        }
    }

    // highlight selection line
    if (gameState.selected.length) {
        for (const key of gameState.selected) {
            const hex = hexes.find(h => h.key === key);
            if (hex) {
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
                ctx.lineWidth = 3;
                ctx.arc(hex.x, hex.y, MARBLE_RADIUS + 6, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
    }
}

function drawHex(x, y, size) {
    ctx.beginPath();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#444';
    for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 180 * (60 * i - 30); // pointy-top
        const px = x + size * Math.cos(angle);
        const py = y + size * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
}

function drawMarble(x, y, color, selected) {
    // shadow
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, MARBLE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();

    // gradient marble
    const g = ctx.createRadialGradient(x - 4, y - 6, 2, x, y, MARBLE_RADIUS);
    if (color === 'black') {
        g.addColorStop(0, '#6b6b6b');
        g.addColorStop(1, '#000');
    } else {
        g.addColorStop(0, '#fff');
        g.addColorStop(1, '#cfcfcf');
    }
    ctx.beginPath();
    ctx.arc(x, y, MARBLE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.lineWidth = selected ? 4 : 1.5;
    ctx.strokeStyle = selected ? '#ffd700' : '#222';
    ctx.stroke();

    // highlight
    ctx.beginPath();
    ctx.arc(x - 5, y - 5, MARBLE_RADIUS * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = color === 'black' ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.35)';
    ctx.fill();
}

// find hex under pixel (closest within threshold)
function getHexFromPixel(px, py) {
    let best = null;
    let minDist = Infinity;
    for (const h of hexes) {
        const d = Math.hypot(px - h.x, py - h.y);
        if (d < minDist && d <= HEX_SIZE * 0.9) {
            minDist = d;
            best = h;
        }
    }
    return best;
}

// utils to get axial neighbor key
function neighborKey(q, r, dir) {
    const [dq, dr] = DIRECTIONS[dir];
    return hexKey(q + dq, r + dr);
}

// check if keys form contiguous straight line (1-3 cells)
function isValidSelection(keys) {
    if (keys.length === 0 || keys.length > 3) return false;
    if (keys.length === 1) return true;

    // convert to coords
    const coords = keys.map(k => k.split(',').map(Number));
    // compute vector between first two
    const [q0, r0] = coords[0];
    const [q1, r1] = coords[1];
    const dq = q1 - q0;
    const dr = r1 - r0;

    // direction must be one of DIRECTIONS
    const validDir = DIRECTIONS.some(([dq2, dr2]) => dq2 === dq && dr2 === dr);
    if (!validDir) return false;

    // if length 3 ensure third is continuation
    if (keys.length === 3) {
        const [q2, r2] = coords[2];
        return q2 - q1 === dq && r2 - r1 === dr;
    }
    return true;
}

// compute aligned run in direction from a start key for given color
function countRun(q, r, dir, color) {
    let cnt = 0;
    let cq = q + DIRECTIONS[dir][0];
    let cr = r + DIRECTIONS[dir][1];
    while (gameState.board[hexKey(cq, cr)] === color) {
        cnt++;
        cq += DIRECTIONS[dir][0];
        cr += DIRECTIONS[dir][1];
    }
    return cnt;
}

// Attempt to move selected group to target hex (target is key string)
function attemptMove(targetKey) {
    if (gameState.selected.length === 0) return false;
    if (gameState.gameOver) return false;

    // parse coords
    const target = targetKey.split(',').map(Number);
    // We'll attempt move by deriving direction and move type.

    // For simplicity: allow two kinds of moves:
    // 1) inline move (move along selection's line direction) — can push
    // 2) side move (move perpendicular) — only if all destination cells empty

    // First compute selection coords ordered
    const coords = gameState.selected.map(k => k.split(',').map(Number));

    // sort selection so that front/back consistent for inline moves:
    // find any ordering that minimizes distance sequence (we'll sort by q then r)
    coords.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
    // but better: if selection length >1, compute actual direction between first two
    let dirVec = null;
    if (coords.length >= 2) {
        dirVec = [coords[1][0] - coords[0][0], coords[1][1] - coords[0][1]];
    }

    // check if move is inline: direction from last to target equals dirVec OR from first to target equals -dirVec
    const first = coords[0];
    const last = coords[coords.length - 1];
    const toFirst = [target[0] - first[0], target[1] - first[1]];
    const toLast = [target[0] - last[0], target[1] - last[1]];

    const isInline = dirVec && (toFirst[0] === -dirVec[0] && toFirst[1] === -dirVec[1] ||
                                toLast[0] === dirVec[0] && toLast[1] === dirVec[1]);

    if (isInline) {
        // identify push direction (dir index)
        let pushDirIndex = DIRECTIONS.findIndex(d => d[0] === dirVec[0] && d[1] === dirVec[1]);
        let movingForward = true;
        // determine which end is moving into target
        if (toFirst[0] === -dirVec[0] && toFirst[1] === -dirVec[1]) {
            // moving towards first (reverse)
            movingForward = false;
            pushDirIndex = (pushDirIndex + 3) % 6; // reverse direction
        }
        const player = gameState.currentPlayer;
        const opponent = player === 'black' ? 'white' : 'black';

        // count our marbles in the moving direction (size of selection)
        const ourCount = coords.length;

        // count contiguous opponent marbles immediately in front of the leading marble
        let lead = movingForward ? last : first;
        let qNext = lead[0] + DIRECTIONS[pushDirIndex][0];
        let rNext = lead[1] + DIRECTIONS[pushDirIndex][1];

        let oppCount = 0;
        while (true) {
            const v = gameState.board[hexKey(qNext, rNext)];
            if (v === opponent) {
                oppCount++;
                qNext += DIRECTIONS[pushDirIndex][0];
                rNext += DIRECTIONS[pushDirIndex][1];
            } else break;
        }

        // check final cell after the opponent run
        const finalKey = hexKey(qNext, rNext);
        const finalOccupied = (finalKey in gameState.board) ? gameState.board[finalKey] : null;

        // can we push?
        if (oppCount === 0) {
            // simple inline move into empty space
            const destKey = hexKey(lead[0] + DIRECTIONS[pushDirIndex][0], lead[1] + DIRECTIONS[pushDirIndex][1]);
            if (!(destKey in gameState.board) || gameState.board[destKey] !== null) return false;
            // move all selected in direction
            moveInline(coords, pushDirIndex, false);
            return true;
        } else {
            // push possible only if ourCount > oppCount
            if (ourCount <= oppCount) return false;
            // if finalOccupied is null (off-board) -> opponent marble is captured (allowed)
            // if finalOccupied is empty cell -> valid push
            if (!(finalKey in gameState.board) || gameState.board[finalKey] === null) {
                // perform push: move opponent run one step forward, move our run one step forward
                // We must move from farthest to nearest to avoid overwrite
                // first move opponent pieces forward
                let oppPositions = [];
                let qc = lead[0] + DIRECTIONS[pushDirIndex][0];
                let rc = lead[1] + DIRECTIONS[pushDirIndex][1];
                for (let i = 0; i < oppCount; i++) {
                    oppPositions.push([qc, rc]);
                    qc += DIRECTIONS[pushDirIndex][0];
                    rc += DIRECTIONS[pushDirIndex][1];
                }
                // move opponent from far to near
                for (let i = oppPositions.length - 1; i >= 0; i--) {
                    const [oq, orr] = oppPositions[i];
                    const from = hexKey(oq, orr);
                    const to = hexKey(oq + DIRECTIONS[pushDirIndex][0], orr + DIRECTIONS[pushDirIndex][1]);
                    // if to is off-board -> capture
                    if (!(to in gameState.board)) {
                        delete gameState.board[from];
                        gameState.captures[player] += 1;
                    } else {
                        gameState.board[to] = gameState.board[from];
                        delete gameState.board[from];
                    }
                }
                // now move our selected run forward (from far to near)
                moveInline(coords, pushDirIndex, true);
                return true;
            } else {
                // blocked by our piece or opponent too many -> forbidden
                return false;
            }
        }
    } else {
        // SIDEWAYS move: each selected marble must have its corresponding neighbor in the direction to target empty.
        // Determine direction for sideways by mapping each selected cell -> target cell vector (they must be identical)
        // For selection of k pieces, target must be displacement vector identical for each piece.
        const selCoords = gameState.selected.map(k => k.split(',').map(Number));
        // compute vector from first selected to target
        const vec = [target[0] - selCoords[0][0], target[1] - selCoords[0][1]];
        // vec must be one of DIRECTIONS
        const isDir = DIRECTIONS.some(d => d[0] === vec[0] && d[1] === vec[1]);
        if (!isDir) return false;
        // for each selected, destination must be empty and on board
        for (const [q, r] of selCoords) {
            const destKey = hexKey(q + vec[0], r + vec[1]);
            if (!(destKey in gameState.board)) return false;
            if (gameState.board[destKey] !== null) return false;
        }
        // perform lateral move: move all selected in same vector (from appropriate ordering to avoid overwrite)
        // choose ordering so we move farthest first (depends on vec)
        selCoords.sort((a, b) => (a[0]*vec[0] + a[1]*vec[1]) - (b[0]*vec[0] + b[1]*vec[1])); 
        // move from back to front
        for (let i = selCoords.length - 1; i >= 0; i--) {
            const [q, r] = selCoords[i];
            const from = hexKey(q, r);
            const to = hexKey(q + vec[0], r + vec[1]);
            gameState.board[to] = gameState.board[from];
            delete gameState.board[from];
        }
        return true;
    }
}

// helper to move inline our selection in dir index; if pushing true then opponents already handled
function moveInline(coords, dirIndex, pushing) {
    const player = gameState.currentPlayer;
    // order moving from far end to near end
    // compute dot product to sort
    const dir = DIRECTIONS[dirIndex];
    coords.sort((a, b) => (a[0]*dir[0] + a[1]*dir[1]) - (b[0]*dir[0] + b[1]*dir[1]));
    for (let i = coords.length - 1; i >= 0; i--) {
        const [q, r] = coords[i];
        const from = hexKey(q, r);
        const to = hexKey(q + dir[0], r + dir[1]);
        if (!(to in gameState.board)) {
            // moved off board? should not normally happen for our move unless pushing into capture (handled earlier)
            delete gameState.board[from];
        } else {
            gameState.board[to] = gameState.board[from];
            delete gameState.board[from];
        }
    }
}

// click handler
function onCanvasClick(e) {
    if (gameState.gameOver) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const hex = getHexFromPixel(x, y);
    if (!hex) return;

    const k = hex.key;
    const occupant = gameState.board[k];

    // If clicking on a friendly marble -> toggle/add to selection
    if (occupant === gameState.currentPlayer) {
        // if not selected, try to add (limit 3)
        if (!gameState.selected.includes(k)) {
            // attempt to add
            const newSel = [...gameState.selected, k];
            // ensure all in selection are same color, contiguous in straight line
            if (isValidSelection(newSel)) {
                if (newSel.length <= 3) gameState.selected = newSel;
            } else {
                // if selection becomes invalid, reset to this new single selection
                gameState.selected = [k];
            }
        } else {
            // already selected -> remove it
            gameState.selected = gameState.selected.filter(s => s !== k);
        }
        draw();
        return;
    }

    // If clicking on empty cell while selection exists -> attempt move
    if (occupant === null && gameState.selected.length > 0) {
        const ok = attemptMove(k);
        if (ok) {
            // a move was made
            gameState.selected = [];
            updateScore();
            checkWin();
            if (!gameState.gameOver) {
                switchPlayer();
            }
            draw();
        } else {
            // invalid move -> flash or deselect
            // here we just deselect for clarity
            // (you can implement a short visual feedback)
            //gameState.selected = [];
            //draw();
        }
    }
}

// UI helpers
function updateScore() {
    const bc = document.getElementById('black-captures');
    const wc = document.getElementById('white-captures');
    if (bc) bc.textContent = gameState.captures.black;
    if (wc) wc.textContent = gameState.captures.white;
}

function updateCurrentPlayer() {
    const el = document.getElementById('current-player');
    if (el) el.textContent = gameState.currentPlayer === 'black' ? 'Noir' : 'Blanc';
}

function showGameStatus(msg) {
    const el = document.getElementById('game-status');
    if (el) {
        el.textContent = msg;
        el.classList.add('show');
    } else {
        alert(msg);
    }
}

function hideGameStatus() {
    const el = document.getElementById('game-status');
    if (el) el.classList.remove('show');
}

function checkWin() {
    if (gameState.captures.black >= 6) {
        gameState.gameOver = true;
        showGameStatus('🎉 Noir gagne !');
    } else if (gameState.captures.white >= 6) {
        gameState.gameOver = true;
        showGameStatus('🎉 Blanc gagne !');
    }
}

function switchPlayer() {
    gameState.currentPlayer = gameState.currentPlayer === 'black' ? 'white' : 'black';
    updateCurrentPlayer();
}

// init & events
function initGame() {
    canvas = document.getElementById('game-canvas');
    if (!canvas) {
        console.error('Canvas #game-canvas introuvable !');
        return;
    }
    ctx = canvas.getContext('2d');
    canvas.width = 700;
    canvas.height = 700;

    generateBoardLayout();
    initBoard();
    updateScore();
    updateCurrentPlayer();
    draw();

    canvas.removeEventListener('click', onCanvasClick);
    canvas.addEventListener('click', onCanvasClick);
}

document.addEventListener('DOMContentLoaded', () => {
    initGame();
    const restart = document.getElementById('restart-btn');
    if (restart) {
        restart.addEventListener('click', () => {
            hideGameStatus();
            generateBoardLayout();
            initBoard();
            updateScore();
            updateCurrentPlayer();
            draw();
        });
    }
});
