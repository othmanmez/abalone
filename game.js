// Jeu Abalone avec Vrai Plateau Hexagonal
document.addEventListener('DOMContentLoaded', function() {
    const canvas = document.getElementById('game-board');
    if (!canvas) {
        console.error("Canvas non trouvé!");
        return;
    }
    
    const ctx = canvas.getContext('2d');
    const HEX_SIZE = 35;
    const MARBLE_RADIUS = 18;
    const BOARD_RADIUS = 4; // Plateau standard Abalone (61 cases)
    
    // État du jeu
    let gameState = {
        board: new Map(), // Clé: "q,r" -> Valeur: 'black' | 'white' | null
        currentPlayer: 'black',
        selectedMarbles: [],
        captures: { black: 0, white: 0 },
        gameOver: false,
        statusMessage: "Cliquez sur vos billes pour les sélectionner"
    };
    
    // Directions hexagonales (coordonnées axiales)
    const DIRECTIONS = [
        { q: 1, r: 0 },   // Est
        { q: 0, r: 1 },   // Sud-Est
        { q: -1, r: 1 },  // Sud-Ouest
        { q: -1, r: 0 },  // Ouest
        { q: 0, r: -1 },  // Nord-Ouest
        { q: 1, r: -1 }   // Nord-Est
    ];
    
    let hexes = [];
    
    // === CONVERSION COORDONNÉES ===
    function hexToPixel(q, r) {
        const x = HEX_SIZE * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
        const y = HEX_SIZE * (3 / 2 * r);
        return {
            x: x + canvas.width / 2,
            y: y + canvas.height / 2
        };
    }
    
    function pixelToHex(x, y) {
        const px = (x - canvas.width / 2) / HEX_SIZE;
        const py = (y - canvas.height / 2) / HEX_SIZE;
        
        const q = (px * Math.sqrt(3) / 3 - py / 3);
        const r = (py * 2 / 3);
        return hexRound(q, r);
    }
    
    function hexRound(q, r) {
        let x = q;
        let y = r;
        let z = -x - y;
        
        let rx = Math.round(x);
        let ry = Math.round(y);
        let rz = Math.round(z);
        
        let x_diff = Math.abs(rx - x);
        let y_diff = Math.abs(ry - y);
        let z_diff = Math.abs(rz - z);
        
        if (x_diff > y_diff && x_diff > z_diff) {
            rx = -ry - rz;
        } else if (y_diff > z_diff) {
            ry = -rx - rz;
        } else {
            rz = -rx - ry;
        }
        return { q: rx, r: ry };
    }
    
    // === OPÉRATIONS HEXAGONALES ===
    function hexAdd(hex1, hex2) {
        return { q: hex1.q + hex2.q, r: hex1.r + hex2.r };
    }
    
    function hexSubtract(hex1, hex2) {
        return { q: hex1.q - hex2.q, r: hex1.r - hex2.r };
    }
    
    function hexDistance(hex1, hex2) {
        return (Math.abs(hex1.q - hex2.q) + Math.abs(hex1.r - hex2.r) + Math.abs(hex1.q + hex1.r - hex2.q - hex2.r)) / 2;
    }
    
    // === GÉNÉRATION DU PLATEAU HEXAGONAL ===
    function generateHexGrid() {
        hexes = [];
        for (let q = -BOARD_RADIUS; q <= BOARD_RADIUS; q++) {
            const r1 = Math.max(-BOARD_RADIUS, -q - BOARD_RADIUS);
            const r2 = Math.min(BOARD_RADIUS, -q + BOARD_RADIUS);
            for (let r = r1; r <= r2; r++) {
                const pixel = hexToPixel(q, r);
                hexes.push({
                    q, r,
                    x: pixel.x,
                    y: pixel.y,
                    key: `${q},${r}`
                });
            }
        }
    }
    
    // === INITIALISATION DU PLATEAU ===
    function initializeBoard() {
        gameState.board.clear();
        gameState.currentPlayer = 'black';
        gameState.selectedMarbles = [];
        gameState.captures = { black: 0, white: 0 };
        gameState.gameOver = false;
        gameState.statusMessage = "Click on your marbles to select them";
        
        // Position initiale officielle Abalone - Billes noires
        const blackStart = [
            { q: 0, r: -4 }, { q: 1, r: -4 }, { q: 2, r: -4 }, { q: 3, r: -4 }, { q: 4, r: -4 },
            { q: 0, r: -3 }, { q: 1, r: -3 }, { q: 2, r: -3 }, { q: 3, r: -3 }, { q: 4, r: -3 }, { q: -1, r: -3 },
            { q: 2, r: -2 }, { q: 3, r: -2 }, { q: 4, r: -2 }
        ];
        
        // Position initiale officielle Abalone - Billes blanches
        const whiteStart = [
            { q: 0, r: 4 }, { q: -1, r: 4 }, { q: -2, r: 4 }, { q: -3, r: 4 }, { q: -4, r: 4 },
            { q: 0, r: 3 }, { q: -1, r: 3 }, { q: -2, r: 3 }, { q: -3, r: 3 }, { q: -4, r: 3 }, { q: 1, r: 3 },
            { q: -2, r: 2 }, { q: -3, r: 2 }, { q: -4, r: 2 }
        ];
        
        // Placer les billes noires
        blackStart.forEach(hex => {
            gameState.board.set(`${hex.q},${hex.r}`, 'black');
        });
        
        // Placer les billes blanches
        whiteStart.forEach(hex => {
            gameState.board.set(`${hex.q},${hex.r}`, 'white');
        });
    }
    
    // === DESSIN DU PLATEAU ===
    function drawHex(hex, color = '#FFFFFF', lineWidth = 2, fill = false) {
        const { x, y } = hex;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle_deg = 60 * i - 30; // Hexagone pointu vers le haut
            const angle_rad = Math.PI / 180 * angle_deg;
            const hx = x + HEX_SIZE * Math.cos(angle_rad);
            const hy = y + HEX_SIZE * Math.sin(angle_rad);
            if (i === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        if (fill) {
            ctx.fillStyle = color;
            ctx.fill();
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
    }
    
    function drawMarble(hex, color) {
        const { x, y } = hex;
        ctx.beginPath();
        ctx.arc(x, y, MARBLE_RADIUS, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = color === 'black' ? '#FFFFFF' : '#000000';
        ctx.lineWidth = 3;
        ctx.stroke();
    }
    
    function drawBoard() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Dessiner tous les hexagones
        hexes.forEach(hex => {
            drawHex(hex, '#FFFFFF', 2);
            
            // Dessiner les billes
            const marbleColor = gameState.board.get(hex.key);
            if (marbleColor) {
                drawMarble(hex, marbleColor);
            }
        });
        
        // Dessiner la sélection
        gameState.selectedMarbles.forEach(key => {
            const hex = hexes.find(h => h.key === key);
            if (hex) {
                drawHex(hex, '#FFFF00', 4); // Bordure jaune pour sélection
            }
        });
        
        updateUI();
    }
    
    // === LOGIQUE DE JEU ===
    function getHexAtPixel(px, py) {
        const hex = pixelToHex(px, py);
        return hexes.find(h => h.q === hex.q && h.r === hex.r);
    }
    
    function handleCanvasClick(event) {
        if (gameState.gameOver) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        const clickedHex = getHexAtPixel(x, y);
        if (!clickedHex) {
            // Cliquer à côté désélectionne tout
            gameState.selectedMarbles = [];
            gameState.statusMessage = "Click on your marbles to select them";
            drawBoard();
            updateUI();
            return;
        }
        
        const marbleColor = gameState.board.get(clickedHex.key);
        
        if (marbleColor === gameState.currentPlayer) {
            // Cliquer sur nos billes : sélectionner/désélectionner
            if (gameState.selectedMarbles.includes(clickedHex.key)) {
                // Désélectionner
                gameState.selectedMarbles = gameState.selectedMarbles.filter(key => key !== clickedHex.key);
                gameState.statusMessage = `${gameState.selectedMarbles.length} marble(s) selected`;
            } else {
                // Sélectionner
                gameState.selectedMarbles.push(clickedHex.key);
                gameState.statusMessage = `${gameState.selectedMarbles.length} marble(s) selected. Click on a position to move.`;
            }
        } else if (gameState.selectedMarbles.length > 0) {
            // Cliquer sur une position vide ou bille adverse : déplacer
            const firstSelectedHex = hexes.find(h => h.key === gameState.selectedMarbles[0]);
            const direction = hexSubtract(clickedHex, firstSelectedHex);
            
            console.log(`🎯 Clic sur ${clickedHex.key}, direction calculée: ${direction.q},${direction.r}`);
            
            // Trouver la direction hexagonale la plus proche
            let actualDirection = null;
            let minDistance = Infinity;
            
            for (let dir of DIRECTIONS) {
                const dist = hexDistance(dir, direction);
                if (dist < minDistance) {
                    minDistance = dist;
                    actualDirection = dir;
                }
            }
            
            // Permettre le mouvement si la direction est raisonnable
            if (actualDirection && minDistance < 1.0) {
                console.log(`✅ Direction trouvée (distance ${minDistance}): ${actualDirection.q},${actualDirection.r}`);
                executeMove(actualDirection);
            } else {
                gameState.statusMessage = "Click closer to your marbles.";
                console.log(`❌ Direction trop éloignée: distance ${minDistance}`);
            }
        } else {
            gameState.statusMessage = "Click on your marbles to select them";
        }
        
        drawBoard();
        updateUI();
    }
    
    function executeMove(direction) {
        const newBoard = new Map(gameState.board);
        const opponentColor = gameState.currentPlayer === 'black' ? 'white' : 'black';
        let moveExecuted = false;
        
        console.log(`🎮 Déplacement de ${gameState.selectedMarbles.length} bille(s) dans la direction ${direction.q},${direction.r}`);
        
        // Déterminer le type de mouvement (inline ou broadside)
        const isInlineMove = determineMoveType(gameState.selectedMarbles, direction);
        console.log(`🔍 Type de mouvement: ${isInlineMove ? 'INLINE (sens de la chaîne)' : 'BROADSIDE (parallèle)'}`);
        
        // Vérifier et préparer tous les mouvements selon le type
        const moves = [];
        let validMoves = 0;
        
        if (isInlineMove) {
            // Mouvement inline : déplacer dans le sens de la chaîne
            validMoves = prepareInlineMoves(moves, direction, newBoard);
        } else {
            // Mouvement broadside : déplacer en parallèle
            validMoves = prepareBroadsideMoves(moves, direction, newBoard);
        }
        
        if (validMoves === 0) {
            console.log(`❌ Aucun mouvement valide`);
            gameState.statusMessage = "Cannot move in this direction. Try another position.";
            return;
        }
        
        // Si seulement quelques billes peuvent bouger, permettre le mouvement partiel
        if (validMoves < gameState.selectedMarbles.length) {
            console.log(`⚠️ Mouvement partiel: ${validMoves}/${gameState.selectedMarbles.length} billes peuvent bouger`);
        }
        
        console.log(`✅ ${validMoves}/${gameState.selectedMarbles.length} mouvements valides`);
        
        // Maintenant exécuter TOUS les mouvements
        moves.forEach(move => {
            const { from, to, targetMarble, targetHex } = move;
            
            // Effacer la position de départ
            newBoard.delete(from);
            
            if (!targetMarble) {
                // Déplacement simple vers case vide
                newBoard.set(to, gameState.currentPlayer);
                console.log(`✅ Déplacement simple de ${from} vers ${to}`);
            } else if (targetMarble === opponentColor) {
                // Poussée d'une bille adverse
                const pushTargetHex = hexAdd(targetHex, direction);
                const pushTargetKey = `${pushTargetHex.q},${pushTargetHex.r}`;
                
                if (!hexes.some(h => h.key === pushTargetKey)) {
                    // Bille poussée hors du plateau
                    gameState.captures[gameState.currentPlayer]++;
                    console.log(`🎯 Capture ! ${opponentColor} éjectée (${gameState.captures[gameState.currentPlayer]}/6)`);
                } else {
                    // Déplacer la bille adverse
                    newBoard.set(pushTargetKey, opponentColor);
                    console.log(`💪 Poussée de ${to} vers ${pushTargetKey}`);
                }
                
                // Placer notre bille
                newBoard.set(to, gameState.currentPlayer);
                console.log(`✅ Déplacement avec poussée de ${from} vers ${to}`);
            }
            
            moveExecuted = true;
        });
        
        if (moveExecuted) {
            // Appliquer les changements
            gameState.board = newBoard;
            
            // Vérifier la fin de partie
            if (gameState.captures.black >= 6 || gameState.captures.white >= 6) {
                gameState.gameOver = true;
                const winner = gameState.captures.black >= 6 ? 'Black' : 'White';
                gameState.statusMessage = `🎉 ${winner} won !`;
                alert(`🎉 ${winner} won ! ${gameState.captures.black >= 6 ? gameState.captures.black : gameState.captures.white} marbles ejected !`);
            } else {
                gameState.currentPlayer = opponentColor;
                gameState.statusMessage = `Turn of ${gameState.currentPlayer === 'black' ? 'Black' : 'White'} - Click on your marbles`;
            }
            
            gameState.selectedMarbles = [];
            console.log(`✅ Mouvement réussi !`);
        } else {
            gameState.statusMessage = "Movement impossible. Try another direction.";
            console.log(`❌ Aucun mouvement possible`);
        }
    }
    
    // === FONCTIONS DE MOUVEMENT ===
    function determineMoveType(selectedMarbles, direction) {
        if (selectedMarbles.length === 1) {
            return true; // Une seule bille = toujours inline
        }
        
        // Pour plusieurs billes, vérifier si elles sont alignées dans la direction
        const marbles = selectedMarbles.map(key => hexes.find(h => h.key === key));
        
        // Vérifier si les billes sont alignées dans la direction de mouvement
        let alignedCount = 0;
        for (let i = 1; i < marbles.length; i++) {
            const lineDirection = hexSubtract(marbles[i], marbles[0]);
            const isAligned = hexDistance(lineDirection, direction) === 0 || 
                             hexDistance(lineDirection, { q: -direction.q, r: -direction.r }) === 0;
            if (isAligned) {
                alignedCount++;
            }
        }
        
        // Si la majorité des billes sont alignées, utiliser inline
        return alignedCount >= marbles.length / 2;
    }
    
    function prepareInlineMoves(moves, direction, newBoard) {
        let validMoves = 0;
        
        // Pour le mouvement inline, déplacer toutes les billes dans la direction
        gameState.selectedMarbles.forEach(key => {
            const hex = hexes.find(h => h.key === key);
            if (!hex) return;
            
            const targetHex = hexAdd(hex, direction);
            const targetKey = `${targetHex.q},${targetHex.r}`;
            const targetMarble = newBoard.get(targetKey);
            
            console.log(`📍 INLINE ${key} → ${targetKey} (${targetMarble || 'vide'})`);
            
            // Vérifier si la case de destination existe
            if (!hexes.some(h => h.key === targetKey)) {
                console.log(`❌ Case ${targetKey} hors plateau`);
                return;
            }
            
            if (targetMarble === gameState.currentPlayer) {
                console.log(`❌ Impossible de pousser notre propre bille à ${targetKey}`);
                return;
            }
            
            moves.push({
                from: key,
                to: targetKey,
                targetMarble: targetMarble,
                hex: hex,
                targetHex: targetHex
            });
            validMoves++;
        });
        
        return validMoves;
    }
    
    function prepareBroadsideMoves(moves, direction, newBoard) {
        let validMoves = 0;
        
        // Pour le mouvement broadside, déplacer toutes les billes en parallèle
        gameState.selectedMarbles.forEach(key => {
            const hex = hexes.find(h => h.key === key);
            if (!hex) return;
            
            const targetHex = hexAdd(hex, direction);
            const targetKey = `${targetHex.q},${targetHex.r}`;
            const targetMarble = newBoard.get(targetKey);
            
            console.log(`📍 BROADSIDE ${key} → ${targetKey} (${targetMarble || 'vide'})`);
            
            // Vérifier si la case de destination existe
            if (!hexes.some(h => h.key === targetKey)) {
                console.log(`❌ Case ${targetKey} hors plateau`);
                return;
            }
            
            if (targetMarble === gameState.currentPlayer) {
                console.log(`❌ Impossible de pousser notre propre bille à ${targetKey}`);
                return;
            }
            
            moves.push({
                from: key,
                to: targetKey,
                targetMarble: targetMarble,
                hex: hex,
                targetHex: targetHex
            });
            validMoves++;
        });
        
        return validMoves;
    }
    
    function restartGame() {
        initializeBoard();
        drawBoard();
        updateUI();
    }
    
    function updateUI() {
        const blackScoreEl = document.getElementById('black-score');
        const whiteScoreEl = document.getElementById('white-score');
        const currentPlayerEl = document.getElementById('current-player');
        const gameStatusEl = document.getElementById('game-status');
        
        if (blackScoreEl) blackScoreEl.textContent = gameState.captures.black;
        if (whiteScoreEl) whiteScoreEl.textContent = gameState.captures.white;
        if (currentPlayerEl) currentPlayerEl.textContent = gameState.currentPlayer === 'black' ? 'Black' : 'White';
        if (gameStatusEl) gameStatusEl.textContent = gameState.statusMessage;
    }
    
    // === INITIALISATION ===
    function init() {
        generateHexGrid();
        initializeBoard();
        drawBoard();
        updateUI();
        
        canvas.addEventListener('click', handleCanvasClick);
        
        const restartBtn = document.getElementById('restart-btn');
        if (restartBtn) {
            restartBtn.addEventListener('click', restartGame);
        }
        
        console.log("🎮 Jeu Abalone hexagonal initialisé avec succès!");
        console.log("Positions hexagonales:", hexes.length);
    }
    
    init();
});