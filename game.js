// ===== CREATURE CARAVAN - COMPLETE GAME ENGINE =====
// Full turn-based strategy board game with cards, dice, and creatures

const TERRAIN_SETS = ['🍑', '🌲', '🌴', '🌳', '🏔', '🗻', '🌋', '🏛', '🏡', '⛩'];

class Game {
    // Highlight và chọn ô di chuyển
    startMoveSelection(steps) {
        this.moveSelectionSteps = steps;
        this.moveSelectionCount = 0;
        this.highlightMoveTiles();
        this.gameState = 'move_selecting';
        // Lắng nghe click trên map
        const canvas = document.getElementById('mapCanvas');
        if (canvas) {
            canvas.style.cursor = 'pointer';
            canvas.onclick = (e) => {
                this.handleMapClick(e);
            };
        }
    }

    highlightMoveTiles() {
        // Vẽ lại map với các ô xung quanh người chơi được highlight
        this.renderMap(true);
    }

    handleMapClick(e) {
        const canvas = document.getElementById('mapCanvas');
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const cols = GAME_CONFIG.GAME.MAP_COLS;
        const rows = GAME_CONFIG.GAME.MAP_ROWS;
        const cellWidth = canvas.width / cols;
        const cellHeight = canvas.height / rows;
        const col = Math.floor(x / cellWidth);
        const row = Math.floor(y / cellHeight);
        const player = this.getCurrentPlayer();
        const clickedPosition = this.gridToPathPosition(row, col);
        const validMoves = this.getValidMovePositions(player.position);
        if (validMoves.includes(clickedPosition)) {
            // Di chuyển theo quỹ đạo zigzag, chỉ tiến hoặc lùi 1 ô mỗi lần
            player.position = clickedPosition;
            this.moveSelectionCount++;
            if (this.moveSelectionCount >= this.moveSelectionSteps) {
                // Kết thúc chọn di chuyển
                this.moveSelectionSteps = 0;
                this.moveSelectionCount = 0;
                this.gameState = 'choosing_dice';
                canvas.style.cursor = '';
                canvas.onclick = null;
                this.updateUI();
            } else {
                this.highlightMoveTiles();
            }
        }
    }
    constructor() {
        this.gameState = 'setup';
        this.currentRound = 0;
        this.maxRounds = 15;
        this.players = [];
        this.currentPlayerIndex = 0;
        this.playerCount = 1;
        this.connectionMode = 'offline';
        this.difficulty = 'normal';
        this.selectedDice = [];
        this.gameMap = [];
        this.botTurnInProgress = false;
        this.conversionDiceIcons = {}; // Fix 2: always initialize
        // Biến cho phép lặp lại lá bài vô hạn hay không
        this.isLoop = true; // true: lặp vô hạn, false: mỗi lá chỉ xuất hiện 1 lần trên tay các người chơi
        this.usedCardNames = new Set();
        this.handSelectionMode = null;
        this.selectedHandCards = [];
        this.turnLimitedConversionsUsed = {};
    }

    initGame(playerCount = 1, connectionMode = 'offline', difficulty = 'normal') {
        this.playerCount = playerCount;
        this.connectionMode = connectionMode;
        this.difficulty = difficulty;
        this.players = [];
        const player1 = new Player(0, '👤 You');
        this.players.push(player1);
        if (playerCount === 1) {
            const bot = new Player(1, '🤖 Bot');
            bot.isBot = true;
            bot.difficulty = difficulty;
            this.players.push(bot);
        } else {
            for (let i = 1; i < playerCount; i++) {
                const player = new Player(i, `👤 Player ${i + 1}`);
                this.players.push(player);
            }
        }
        // Reset dice for all players
        this.players.forEach(p => { p.dice = []; });
        this.generateMap();
        this.currentRound = 1;
        this.gameState = 'round_start';
        // Fix 7: Gọi dealInitialHand cho từng player
        this.players.forEach(p => this.dealInitialHand(p));
        this.updateUI();
    }

    positionToGrid(position) {
        const cols = GAME_CONFIG.GAME.MAP_COLS;
        const row = Math.floor(position / cols);
        const offset = position % cols;
        const col = row % 2 === 0 ? offset : cols - 1 - offset;

        return { row, col };
    }

    gridToPathPosition(row, col) {
        const cols = GAME_CONFIG.GAME.MAP_COLS;
        const rows = GAME_CONFIG.GAME.MAP_ROWS;

        if (row < 0 || row >= rows || col < 0 || col >= cols) {
            return -1;
        }

        const offset = row % 2 === 0 ? col : cols - 1 - col;
        return row * cols + offset;
    }

    getValidMovePositions(position) {
        const maxPos = GAME_CONFIG.GAME.MAP_COLS * GAME_CONFIG.GAME.MAP_ROWS - 1;
        return [position - 1, position + 1].filter(next => next >= 0 && next <= maxPos);
    }

    generateMap() {
        const cols = 31;
        const rows = 6;
        this.gameMap = [];
        
        for (let i = 0; i < rows * cols; i++) {
            this.gameMap.push(TERRAIN_SETS[Math.floor(Math.random() * TERRAIN_SETS.length)]);
        }
        
        this.gameMap[rows * cols - 1] = '🏆';
    }

    getRandomCard() {
        const cards = window.CARDS || [];
        if (this.isLoop) {
            return cards[Math.floor(Math.random() * cards.length)];
        } else {
            // Lọc các lá chưa được dùng
            let available = cards.filter(card => !this.usedCardNames.has(card.name));
            // Fix 8: Nếu hết bài, reset usedCardNames
            if (available.length === 0) {
                this.usedCardNames.clear();
                available = cards;
            }
            const card = available[Math.floor(Math.random() * available.length)];
            this.usedCardNames.add(card.name);
            return card;
        }
    }

    // Roll dice for bot, only if bot has no dice or all dice are used
    rollBotDice() {
        const diceCount = 6;
        const bot = this.players[1];
        if (!bot || !bot.isBot) return;
        // Nếu bot chưa có dice hoặc tất cả dice đã dùng thì mới roll lại
        if (!bot.dice || bot.dice.length === 0 || bot.dice.every(d => d.used)) {
            this.rollDiceForPlayer(bot, diceCount);
        }
        this.updateUI();
    }

    rollDiceForPlayer(player, diceCount = 6) {
        player.dice = [];

        for (let i = 0; i < diceCount; i++) {
            const randomIndex = Math.floor(Math.random() * GAME_CONFIG.DICE_FACES.length);
            const randomFace = GAME_CONFIG.DICE_FACES[randomIndex];
            player.dice.push({
                id: i,
                face: randomFace.face,
                symbol: randomFace.symbol,
                used: false
            });
        }
    }

    convertDice(diceId, conversionType) {
        const player = this.getCurrentPlayer();
        const dice = (player.dice||[]).find(d => d.id === diceId);
        if (!dice || dice.used) return;
        const conversions = {
            'food': () => { player.resources.food += 2; },
            'magic': () => { player.resources.magic += 2; },
            'gold': () => { player.resources.gold += 2; },
            'move': () => { player.movementPoints += 3; },
            'trade': () => this.tradeResources(player)
        };
        if (conversions[conversionType]) {
            const applied = conversions[conversionType]();
            if (applied === false) return;
            dice.used = true;
            this.updateUI();
        }
    }

    tradeResources(player) {
        if (player.resources.gold < 2) {
            return false;
        }

        player.resources.gold -= 2;
        player.resources.magic += 1;
        return true;
    }

    summonCreature(cardIndex) {
        const player = this.getCurrentPlayer();
        if (cardIndex >= player.hand.length) return;

        const card = player.hand[cardIndex];

        // ✅ Kiểm tra đủ tài nguyên (KHÔNG chia magic riêng nữa)
        const canAfford =
            player.resources.food >= (card.cost.food || 0) &&
            player.resources.gold >= (card.cost.gold || 0) &&
            player.resources.magic >= (card.cost.magic || 0);

        if (!canAfford) return;

        // ✅ Giới hạn caravan
        if (player.creatures.length >= GAME_CONFIG.GAME.CARAVAN_SIZE) {
            return;
        }

        // ✅ Trừ tài nguyên (đúng đủ 3 loại)
        player.resources.food -= (card.cost.food || 0);
        player.resources.gold -= (card.cost.gold || 0);
        player.resources.magic -= (card.cost.magic || 0);

        // ✅ Thêm creature (clone để tránh reference bug)
        player.creatures.push({ ...card });

        // ✅ Xóa khỏi hand
        player.hand.splice(cardIndex, 1);

        this.updateUI();
    }

    moveForward(steps = 1) {
        const player = this.getCurrentPlayer();
        const maxPos = GAME_CONFIG.GAME.MAP_COLS * GAME_CONFIG.GAME.MAP_ROWS - 1;
        
        player.position = Math.max(0, Math.min(player.position + steps, maxPos));

        if (player.position >= maxPos - 1) {
            player.stars += 1;
            player.position = maxPos;
        }

        this.updateUI();
    }

    endTurn() {
        const player = this.getCurrentPlayer();
        player.movementPoints = 0;
        // Đánh dấu tất cả dice chưa dùng là used khi end turn
        if (player.dice && player.dice.length > 0) {
            player.dice.forEach(d => { if (!d.used) d.used = true; });
        }
        // Reset diceIcons for conversions at end of round (when turn returns to player 0)
        if (this.currentPlayerIndex === this.players.length - 1) {
            this.conversionDiceIcons = {};
            // Reset turnDamage for all players
            this.players.forEach(p => { p.turnDamage = 0; });
        }
        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
        if (this.currentPlayerIndex === 0) {
            this.currentRound++;
            if (this.currentRound > this.maxRounds) {
                this.endGame();
                return;
            }
        }
        this.gameState = 'round_start';
        // Không reset dice của player/bot ở đây!
        this.botTurnInProgress = false;
        this.clearHandSelectionMode(false);
        this.turnLimitedConversionsUsed = {};
        this.pendingConversionType = null;
        this.selectedDice = [];
        this.updateUI();
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayerIndex];
    }

    getVisiblePrivatePlayer() {
        const currentPlayer = this.getCurrentPlayer();
        if (!currentPlayer || !currentPlayer.isBot) {
            return currentPlayer;
        }

        return this.players.find(player => !player.isBot) || currentPlayer;
    }

    clearHandSelectionMode(shouldRender = true) {
        this.handSelectionMode = null;
        this.selectedHandCards = [];
        this.hideCardTooltip();

        if (shouldRender) {
            this.renderHandCards();
            this.renderShopGrid();
        }
    }

    toggleHandSelectionMode(type) {
        const player = this.getCurrentPlayer();
        if (!player || player.isBot) return;

        if (this.turnLimitedConversionsUsed[type]) {
            return;
        }

        const requiredCards = type === 'gold3' ? 3 : 1;
        if (this.handSelectionMode === type) {
            this.clearHandSelectionMode();
            return;
        }

        if (player.hand.length < requiredCards) {
            return;
        }

        this.handSelectionMode = type;
        this.selectedHandCards = [];
        this.pendingConversionType = null;
        this.selectedDice = [];
        this.hideCardTooltip();
        this.renderDiceArea();
        this.renderHandCards();
        this.renderShopGrid();
    }

    discardCardsFromHand(player, cardIndexes) {
        const uniqueIndexes = [...new Set(cardIndexes)]
            .filter(index => index >= 0 && index < player.hand.length)
            .sort((left, right) => right - left);

        uniqueIndexes.forEach(index => {
            player.hand.splice(index, 1);
        });
    }

    handleHandCardClick(cardIndex) {
        const currentPlayer = this.getCurrentPlayer();
        const visiblePlayer = this.getVisiblePrivatePlayer();

        if (!currentPlayer || currentPlayer.isBot || !visiblePlayer || currentPlayer.id !== visiblePlayer.id) {
            return;
        }

        if (!this.handSelectionMode) {
            this.summonCreature(cardIndex);
            return;
        }

        if (this.handSelectionMode === 'food1') {
            this.discardCardsFromHand(visiblePlayer, [cardIndex]);
            visiblePlayer.resources.food += 1;
            this.turnLimitedConversionsUsed.food1 = true;
            this.clearHandSelectionMode(false);
            this.updateUI();
            return;
        }

        if (this.handSelectionMode !== 'gold3') {
            return;
        }

        const selectedIndex = this.selectedHandCards.indexOf(cardIndex);
        if (selectedIndex !== -1) {
            this.selectedHandCards.splice(selectedIndex, 1);
        } else if (this.selectedHandCards.length < 3) {
            this.selectedHandCards.push(cardIndex);
        }

        if (this.selectedHandCards.length === 3) {
            this.discardCardsFromHand(visiblePlayer, this.selectedHandCards);
            visiblePlayer.resources.gold += 1;
            this.turnLimitedConversionsUsed.gold3 = true;
            this.clearHandSelectionMode(false);
            this.updateUI();
            return;
        }

        this.hideCardTooltip();
        this.renderHandCards();
        this.renderShopGrid();
    }

    getCardDisplayParts(card) {
        let costHTML = '';
        if (card.cost.magic > 0 && card.cost.food === 0 && card.cost.gold === 0) {
            costHTML = `<span>✨${card.cost.magic}</span>`;
        } else {
            if (card.cost.food > 0) costHTML += `<span>🍖${card.cost.food}</span>`;
            if (card.cost.gold > 0) costHTML += `<span>💰${card.cost.gold}</span>`;
            if (card.cost.magic > 0) costHTML += `<span>✨${card.cost.magic}</span>`;
        }

        let typesHTML = '';
        if (Array.isArray(card.types)) {
            typesHTML = `<div class="card-types">${card.types.map(type => `<span class='type-tag'>${type}</span>`).join(' ')}</div>`;
        }

        let effectHTML = '';
        if (Array.isArray(card.effect) && card.effect.length > 0) {
            effectHTML = `<div class="card-effect">${card.effect.map(effect => `<span>${effect}</span>`).join('<br>')}</div>`;
        }

        return { costHTML, typesHTML, effectHTML };
    }

    renderCardTooltipContent(event, card) {
        if (!card) return;

        const tooltip = document.getElementById('cardTooltip');
        if (!tooltip) return;

        const typesHTML = card.types 
            ? `<div class="tooltip-section"><b>Types:</b> ${card.types.join(', ')}</div>` 
            : '';

        const effectsHTML = Array.isArray(card.effect)
            ? `<div class="tooltip-section"><b>Effects:</b> ${card.effect.join('<br>')}</div>`
            : '';

        const effectNeedHTML = Array.isArray(card.effectNeed) && card.effectNeed.length > 0
            ? `<div class="tooltip-section"><b>Need:</b> ${card.effectNeed.join('<br>')}</div>`
            : '';

        const victoryHTML = card.victoryCondition 
            ? `<div class="tooltip-section"><b>Victory:</b> ${card.victoryCondition}</div>` 
            : '';

        const discountHTML = card.costDiscounts 
            ? `<div class="tooltip-section"><b>Discount:</b> ${card.costDiscounts}</div>` 
            : '';

        tooltip.innerHTML = `
            <div class="tooltip-title"><b>${card.name || 'Unknown Card'}</b></div>

            <div class="tooltip-section">
                <div class="tooltip-label">VP:</div>
                ⭐ ${card.vp || 0}
            </div>

            ${typesHTML}
            ${effectsHTML}
            ${effectNeedHTML}
            ${victoryHTML}
            ${discountHTML}
        `;

        tooltip.style.display = 'block';

        const tooltipRect = tooltip.getBoundingClientRect();

        let left = event.pageX - tooltipRect.width / 2;
        let top = event.pageY - tooltipRect.height - 15;

        if (left + tooltipRect.width > window.innerWidth) {
            left = window.innerWidth - tooltipRect.width - 10;
        }

        if (left < 10) {
            left = 10;
        }

        if (top < 10) {
            top = event.pageY + 10;
        }

        if (top + tooltipRect.height > window.innerHeight) {
            top = window.innerHeight - tooltipRect.height - 10;
        }

        tooltip.style.left = left + 'px';
        tooltip.style.top = top + 'px';
    }

    canAffordCard(player, card) {
        return player.resources.food >= (card.cost.food || 0)
            && player.resources.gold >= (card.cost.gold || 0)
            && player.resources.magic >= (card.cost.magic || 0);
    }

    findBestSummonIndex(player) {
        if (player.creatures.length >= GAME_CONFIG.GAME.CARAVAN_SIZE) {
            return -1;
        }

        let bestIndex = -1;
        let bestScore = -Infinity;

        player.hand.forEach((card, index) => {
            if (!this.canAffordCard(player, card)) {
                return;
            }

            const totalCost = (card.cost.food || 0) + (card.cost.gold || 0) + (card.cost.magic || 0);
            const score = (card.vp || 0) * 10 - totalCost;

            if (score > bestScore) {
                bestScore = score;
                bestIndex = index;
            }
        });

        return bestIndex;
    }

    performBotMove(bot) {
        const availableDice = (bot.dice || [])
            .filter(dice => !dice.used)
            .sort((left, right) => parseInt(left.face, 10) - parseInt(right.face, 10));

        const specialDie = availableDice.find(dice => parseInt(dice.face, 10) >= 3);
        if (specialDie) {
            specialDie.used = true;
            this.conversionDiceIcons.special = [specialDie];
            this.moveForward(1);
            return true;
        }

        if (availableDice.length >= 2) {
            const moveDice = availableDice.slice(0, 2);
            moveDice.forEach(dice => {
                dice.used = true;
            });
            this.conversionDiceIcons.move2 = moveDice;
            this.moveForward(1);
            return true;
        }

        return false;
    }

    performBotResourceConversion(bot) {
        const availableDice = (bot.dice || [])
            .filter(dice => !dice.used)
            .sort((left, right) => parseInt(left.face, 10) - parseInt(right.face, 10));

        const conversionOptions = [];

        if (bot.resources.food < 5) {
            conversionOptions.push({
                type: 'food2',
                minFace: 5,
                apply: () => {
                    bot.resources.food += 2;
                    return true;
                }
            });
        }

        if (bot.resources.magic < 3) {
            conversionOptions.push({
                type: 'magic',
                minFace: 4,
                apply: () => {
                    bot.resources.magic += 1;
                    return true;
                }
            });
        }

        if (bot.resources.gold >= 2) {
            conversionOptions.push({
                type: 'trade',
                minFace: 2,
                apply: () => this.tradeResources(bot)
            });
        }

        for (const option of conversionOptions) {
            const matchingDie = availableDice.find(dice => parseInt(dice.face, 10) >= option.minFace);
            if (!matchingDie) {
                continue;
            }

            const applied = option.apply();
            if (applied === false) {
                continue;
            }

            matchingDie.used = true;
            this.conversionDiceIcons[option.type] = [matchingDie];
            this.updateUI();
            return true;
        }

        return false;
    }

    executeBotTurn() {
        const bot = this.getCurrentPlayer();
        if (!bot || !bot.isBot) {
            this.botTurnInProgress = false;
            return;
        }

        this.pendingConversionType = null;
        this.selectedDice = [];

        if (!bot.dice || bot.dice.length === 0 || bot.dice.every(dice => dice.used)) {
            this.rollDiceForPlayer(bot);
        }

        this.gameState = 'choosing_dice';
        this.updateUI();

        let acted = this.performBotMove(bot);

        if (this.performBotResourceConversion(bot)) {
            acted = true;
        }

        const summonIndex = this.findBestSummonIndex(bot);
        if (summonIndex !== -1) {
            this.summonCreature(summonIndex);
            acted = true;
        }

        if (!acted) {
            const fallbackIndex = this.findBestSummonIndex(bot);
            if (fallbackIndex !== -1) {
                this.summonCreature(fallbackIndex);
            }
        }

        this.endTurn();
    }

    

    // Phát ngẫu nhiên 5 lá bài cho mỗi người chơi khi khởi tạo
    dealInitialHand(player) {
        player.hand = [];
        for (let i = 0; i < 5; i++) {
            const card = this.getRandomCard();
            if (card) player.hand.push(JSON.parse(JSON.stringify(card)));
        }
    }
      
    

    getBestConversion(bot) {
        if (bot.resources.food < 5) return 'food';
        if (bot.resources.gold < 3) return 'gold';
        if (bot.resources.magic < 3) return 'magic';
        return 'move';
    }

    endGame() {
        this.gameState = 'game_over';
        
        const winner = this.players.reduce((a, b) => 
            a.stars > b.stars ? a : b
        );

        this.showWinModal(winner);
    }

    showWinModal(winner) {
        const modal = document.getElementById('winModal');
        const title = document.getElementById('winTitle');
        const message = document.getElementById('winMessage');

        title.textContent = '🎉 ' + winner.name + ' Wins!';
        message.textContent = 'Stars: ' + winner.stars + '\nPosition: ' + winner.position;
        modal.style.display = 'flex';
    }

    updateUI() {
        this.renderPlayerPanel();
        this.renderMap();
        this.renderDiceArea();
        this.renderShopGrid();
        this.renderHandCards();
        this.renderSummonedCreatures();
        this.updateRoundInfo();
        
        // Auto-play if current player is a bot
        const currentPlayer = this.getCurrentPlayer();
        if (currentPlayer.isBot && this.gameState === 'round_start' && !this.botTurnInProgress) {
            this.botTurnInProgress = true;
            setTimeout(() => {
                this.executeBotTurn();
            }, 800);
        }
    }

    renderPlayerPanel() {
        const playersPanel = document.getElementById('playersPanel');
        if (!playersPanel) return;
        playersPanel.innerHTML = this.players.map((player, idx) => {
            let diceHTML = '';
            if (player.dice && player.dice.length === 6) {
                diceHTML = `<div class="player-dice-section">
                    <div class="player-dice-display fixed-dice-width">
                        ${player.dice.map(d => `<span class="dice-symbol-small${d.used ? ' used' : ''}">${d.symbol}</span>`).join('')}
                    </div>
                </div>`;
            } else {
                const defaultFaces = ['⚀','⚁','⚂','⚃','⚄','⚅'];
                diceHTML = `<div class="player-dice-section">
                    <div class="player-dice-display fixed-dice-width">
                        ${defaultFaces.map(f => `<span class="dice-symbol-small used">${f}</span>`).join('')}
                    </div>
                </div>`;
            }

            // Tính damage và zombie chưa giết trong lượt này (giả sử lưu tạm trên player)
            // Nếu chưa có biến, mặc định là 0
            const damage = player.turnDamage || 0;
            const zombies = player.turnZombies || 0;

            return `
            <div class="player-box ${player.id === this.currentPlayerIndex ? 'active' : ''}">
                <div class="player-name">${player.name}</div>
                <div class="player-resources player-resources-3col">
                    <div>
                        <div class="resource-item">🍖 ${player.resources.food}</div>
                        <div class="resource-item">✨ ${player.resources.magic}</div>
                        <div class="resource-item">💰 ${player.resources.gold}</div>
                    </div>
                    <div>
                        <div class="resource-item">⭐ ${player.stars}</div>
                        <div class="resource-item">👣 ${player.position}</div>
                        <div class="resource-item">🎲 ${(player.dice||[]).filter(d => !d.used).length}</div>
                    </div>
                    <div>
                        <div class="resource-item">⚔️ ${damage}</div>
                        <div class="resource-item">💀 ${zombies}</div>
                    </div>
                </div>
                ${diceHTML}
            </div>
            `;
        }).join('');
    }

    renderMap(highlightMove = false) {
        const canvas = document.getElementById('mapCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const cols = GAME_CONFIG.GAME.MAP_COLS;
        const rows = GAME_CONFIG.GAME.MAP_ROWS;
        
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;

        const cellWidth = canvas.width / cols;
        const cellHeight = canvas.height / rows;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const x = col * cellWidth;
                const y = row * cellHeight;
                const tileIndex = this.gridToPathPosition(row, col);
                let highlight = false;
                if (highlightMove) {
                    const player = this.getCurrentPlayer();
                    const validMoves = this.getValidMovePositions(player.position);
                    highlight = validMoves.includes(tileIndex);
                }
                ctx.fillStyle = highlight ? 'rgba(255, 215, 0, 0.35)' : ((row + col) % 2 === 0 ? 'rgba(50,50,100,0.15)' : 'rgba(50,50,100,0.05)');
                ctx.fillRect(x, y, cellWidth, cellHeight);
                ctx.strokeStyle = highlight ? '#ffd700' : 'rgba(102, 126, 234, 0.2)';
                ctx.lineWidth = 1;
                ctx.strokeRect(x, y, cellWidth, cellHeight);
                if (this.gameMap[tileIndex]) {
                    ctx.fillStyle = '#fff';
                    ctx.font = Math.floor(cellHeight * 0.6) + 'px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(this.gameMap[tileIndex], x + cellWidth/2, y + cellHeight/2);
                }
            }
        }

        this.players.forEach((player) => {
            const { row, col } = this.positionToGrid(player.position);
            const x = col * cellWidth + cellWidth / 2;
            const y = row * cellHeight + cellHeight / 2;

            ctx.fillStyle = player.id === this.currentPlayerIndex ? '#ffd700' : '#aaa';
            ctx.beginPath();
            ctx.arc(x, y, cellWidth * 0.25, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#000';
            ctx.font = 'bold ' + Math.floor(cellHeight * 0.4) + 'px Arial';
            ctx.fillText(player.name.charAt(0), x, y);
        });
    }

    renderDiceArea() {
        const diceArea = document.getElementById('diceArea');
        if (!diceArea) return;
        // Fix 9: dùng getCurrentPlayer thay vì this.players[0]
        const player = this.getCurrentPlayer();

        // Top 6 cells: real rolled dice (or default dimmed faces before roll)
        let topHTML;
        if (player.dice && player.dice.length === 6) {
            topHTML = player.dice.map((d) => {
                const isSelected = this.selectedDice && this.selectedDice.includes(d.id);
                return `
                    <div class="dice-item${d.used ? ' used' : ''}${isSelected ? ' selected' : ''}"
                         onclick="game.selectDice(${d.id})"
                         title="${d.face}">
                        ${d.symbol}
                    </div>
                `;
            }).join('');
        } else {
            const defaultFaces = ['⚀','⚁','⚂','⚃','⚄','⚅'];
            topHTML = defaultFaces.map((f) => `
                <div class="dice-item used" title="${f}">${f}</div>
            `).join('');
        }

        // Bottom 3 cells: bonus placeholder dice (value 1 = ⚀)
        // They are dimmed until a condition is satisfied (no condition yet → always dimmed)
        const bonusActive = this.checkBonusDiceCondition(player);
        const bonusHTML = [0, 1, 2].map(() => `
            <div class="dice-item bonus-dice${bonusActive ? ' active' : ''}"
                 title="Bonus dice">
                ⚀
            </div>
        `).join('');

        diceArea.innerHTML = topHTML + bonusHTML;
    }

    // Returns true when the bonus bottom dice should light up.
    // Add your condition logic here when needed.
    checkBonusDiceCondition(player) {
        // Example placeholder: never active until a real condition is defined
        return false;
    }

    // When player rolls, roll for both player and bot immediately
    rollDice() {
        if (this.gameState !== 'round_start') return;

        this.clearHandSelectionMode(false);

        // Roll for player
        const player = this.getCurrentPlayer();
        this.rollDiceForPlayer(player);
        // Roll for bot (if present)
        if (this.players.length > 1 && this.players[1].isBot && !player.isBot) {
            const bot = this.players[1];
            if (!bot || !bot.isBot) return;
            this.rollDiceForPlayer(bot);
        }
        this.gameState = 'choosing_dice';
        this.updateUI();
    }

    selectDice(diceId) {
        const player = this.getCurrentPlayer();
        const dice = (player.dice||[]).find(d => d.id === diceId);
        if (!dice || dice.used) return;
        this.clearHandSelectionMode(false);
        // Nếu conversion hiện tại cần 2 dice (move2), cho phép chọn tối đa 2 dice
        if (this.pendingConversionType === 'move2') {
            if (this.selectedDice.includes(diceId)) {
                this.selectedDice = this.selectedDice.filter(id => id !== diceId);
            } else if (this.selectedDice.length < 2) {
                this.selectedDice.push(diceId);
            }
        } else {
            // Chỉ chọn 1 dice cho các conversion khác
            if (this.selectedDice.includes(diceId)) {
                this.selectedDice = [];
            } else {
                this.selectedDice = [diceId];
            }
        }
        this.renderDiceArea();
        this.renderShopGrid();
    }

    showConversionOptions(diceId) {
        const dice = (this.players[0].dice||[]).find(d => d.id === diceId);
        if (dice && !dice.used) {
            // Conversion options are in shop grid
        }
    }

    renderShopGrid() {
        const shopGrid = document.getElementById('shopGrid');
        if (!shopGrid) return;
        const conversions = [
            { from: '1▯', to: ' 🍖', type: 'food1' },
            { from: '⚀', to: ' 1▯', type: 'dice1' },
            { from: '⚃', to: ' ✨', type: 'magic' },
            { from: '⚂', to: ' 👨‍🦽', type: 'special' },
            { from: '▢', to: ' ⚔️', type: 'damage' },
            { from: '⚀', to: ' 1▯', type: 'dice1b' },
            { from: '⚄', to: ' 🍖🍖', type: 'food2' },
            { from: '3▯', to: ' 💰', type: 'gold3' },
            { from: '⚁', to: 'Trade', type: 'trade' },
            { from: '⚄', to: ' 1/3▯', type: 'dice13' },
            { from: '⚀⚀', to: ' 👣', type: 'move2' },
            { from: '', to: '', type: '' },
        ];
        const player = this.getCurrentPlayer();
        // diceIcons persistence: keep diceIcons until round changes
        if (!this.conversionDiceIcons) this.conversionDiceIcons = {};
        // Show diceIcons for each conversion type
        shopGrid.innerHTML = conversions.map((c, i) => {
            const isSmall = c.from === '1▯' || c.from === '3▯';
            let diceIcons = '';
            const iconCount = (this.conversionDiceIcons[c.type] && this.conversionDiceIcons[c.type].length) || 0;
            const isCardDiscardMode = c.type === 'food1' || c.type === 'gold3';
            const isActiveCardDiscardMode = this.handSelectionMode === c.type;
            if (iconCount > 0) {
                diceIcons = this.conversionDiceIcons[c.type].map((d, idx) => `<span class='dice-symbol-small converted-dice-icon' style="right:${2 + idx*16}px">${d.symbol}</span>`).join('');
            }
            // move2: mờ đi nếu đã đủ 2 diceIcons
            // damage: mờ đi nếu đã đủ 3 diceIcons
            // các conversion khác: mờ đi nếu đã có diceIcons
            let clickable = false;
            if (isCardDiscardMode) {
                const requiredCards = c.type === 'gold3' ? 3 : 1;
                clickable = !player.isBot && (isActiveCardDiscardMode || (!this.turnLimitedConversionsUsed[c.type] && player.hand.length >= requiredCards));
            } else if (c.type === 'move2') {
                clickable = iconCount < 2;
            } else if (c.type === 'damage') {
                clickable = iconCount < 3;
            } else if (c.type === 'trade') {
                clickable = iconCount === 0;
            } else if (c.type) {
                clickable = iconCount === 0;
            }

            const slotClickHandler = isCardDiscardMode
                ? `game.convertSelectedDice('${c.type}')`
                : (clickable ? `game.convertSelectedDice('${c.type}')` : '');

            const slotClassName = `conversion-slot${isActiveCardDiscardMode ? ' selection-active' : ''}`;
            return `
                <div class="${slotClassName}" onclick="${slotClickHandler}" 
                     style="${clickable ? '' : 'opacity:0.3;cursor:not-allowed'}">
                    <div class="conversion-from${isSmall ? ' small' : ''}">${c.from}</div>
                    <div class="conversion-to">${c.to}${diceIcons}</div>
                </div>
            `;
        }).join('');
    }

    // Quy đổi dice đã chọn, xử lý từng conversion đúng quy tắc
    convertSelectedDice(type) {
        const player = this.getCurrentPlayer();

        if (type === 'food1' || type === 'gold3') {
            this.toggleHandSelectionMode(type);
            return;
        }

        if (this.handSelectionMode) {
            this.clearHandSelectionMode(false);
        }

        this.pendingConversionType = type;
        if (!this.conversionDiceIcons) this.conversionDiceIcons = {};
        let convertedDice = [];
        let conversionSuccess = false;
        // Quy tắc conversion đặc biệt
        if (type === 'move2') {
            const availableDice = player.dice.filter(d => !d.used).sort((a, b) => parseInt(a.face) - parseInt(b.face));
            const selectedObjs = this.selectedDice.map(id => player.dice.find(d => d.id === id && !d.used)).filter(Boolean);
            if (!this.conversionDiceIcons['move2']) this.conversionDiceIcons['move2'] = [];
            // Nếu đã đủ 2 diceIcons thì không cho thêm nữa
            if (this.conversionDiceIcons['move2'].length >= 2) {
                this.selectedDice = [];
                this.renderShopGrid();
                return;
            }
            // Nếu đã chọn 1 dice hợp lệ, ấn ô này thì thêm diceIcons cho dice đó (không cần phải là 1)
            if (selectedObjs.length === 1) {
                const d = selectedObjs[0];

                if (!this.conversionDiceIcons['move2'].some(x => x.id === d.id)) {
                    d.used = true;
                    this.conversionDiceIcons['move2'].push(d);
                }

                this.selectedDice = [];

                // nếu đã đủ 2 dice → kích hoạt move
                if (this.conversionDiceIcons['move2'].length === 2) {
                    const sorted = [...this.conversionDiceIcons['move2']]
                        .sort((a, b) => parseInt(a.face) - parseInt(b.face));

                    this.conversionDiceIcons['move2'] = sorted;
                    conversionSuccess = true;
                    this.startMoveSelection(1);
                }

                this.renderDiceArea();
                this.renderShopGrid();
                return;
            }
            // Nếu đã chọn 2 dice nhỏ nhất, thực hiện conversion
            if (this.conversionDiceIcons['move2'].length === 2) {
                const sorted = [...this.conversionDiceIcons['move2']]
                    .sort((a, b) => parseInt(a.face) - parseInt(b.face));

                this.conversionDiceIcons['move2'] = sorted;
                convertedDice = sorted;
                this.startMoveSelection(1);
                conversionSuccess = true;
            }
            this.renderDiceArea();
            this.renderShopGrid();
            return;
        }
        // Special: highlight move tiles like move2
        if (type === 'special') {
            const dice = player.dice.find(d => d.id === this.selectedDice[0] && !d.used);
            if (dice && parseInt(dice.face) >= 3) {
                dice.used = true;
                convertedDice = [dice];
                this.selectedDice = [];
                if (!this.conversionDiceIcons['special']) this.conversionDiceIcons['special'] = [];
                this.conversionDiceIcons['special'] = [dice];
                this.startMoveSelection(1);
                conversionSuccess = true;
                this.renderDiceArea();
                this.renderShopGrid();
                return;
            }
        }
        // Damage: cho phép cộng dồn tối đa 3 dice
        if (type === 'damage') {
            if (!this.conversionDiceIcons['damage']) this.conversionDiceIcons['damage'] = [];
            if (this.conversionDiceIcons['damage'].length >= 3) {
                this.selectedDice = [];
                this.renderShopGrid();
                return;
            }
            const dice = player.dice.find(d => d.id === this.selectedDice[0] && !d.used);
            if (dice) {
                player.turnDamage = (player.turnDamage || 0) + parseInt(dice.face);
                dice.used = true;
                this.conversionDiceIcons['damage'].push(dice);
                this.selectedDice = [];
                this.renderDiceArea();
                this.renderShopGrid();
                this.updateUI();
                return;
            }
        }
        if (this.selectedDice.length < 1) return;
        const dice = player.dice.find(d => d.id === this.selectedDice[0] && !d.used);
        if (!dice) return;

        const singleDieConversions = {
            magic: {
                minFace: 4,
                apply: () => {
                    player.resources.magic += 1;
                    return true;
                }
            },
            food2: {
                minFace: 5,
                apply: () => {
                    player.resources.food += 2;
                    return true;
                }
            },
            trade: {
                minFace: 2,
                apply: () => this.tradeResources(player)
            }
        };

        if (singleDieConversions[type]) {
            const conversion = singleDieConversions[type];

            if (!this.conversionDiceIcons[type]) {
                this.conversionDiceIcons[type] = [];
            }

            if (this.conversionDiceIcons[type].length >= 1) {
                this.selectedDice = [];
                this.renderShopGrid();
                return;
            }

            if (parseInt(dice.face, 10) < conversion.minFace) {
                return;
            }

            const applied = conversion.apply();
            if (applied === false) {
                return;
            }

            dice.used = true;
            this.conversionDiceIcons[type] = [dice];
            this.selectedDice = [];
            this.pendingConversionType = null;
            this.renderDiceArea();
            this.renderShopGrid();
            this.updateUI();
            return;
        }

        // dice1 / dice1b: chọn 1 dice >=1 → rút thêm 1 lá bài ngẫu nhiên lên tay
        if (type === 'dice1' || type === 'dice1b') {
            if (!this.conversionDiceIcons[type]) this.conversionDiceIcons[type] = [];
            // chỉ cho 1 dice
            if (this.conversionDiceIcons[type].length >= 1) {
                this.selectedDice = [];
                this.renderShopGrid();
                return;
            }
            const dice = player.dice.find(d => d.id === this.selectedDice[0] && !d.used);
            if (dice && parseInt(dice.face) >= 1) {
                dice.used = true; // làm mờ dice
                this.conversionDiceIcons[type] = [dice];
                // EFFECT: rút thêm 1 lá bài ngẫu nhiên lên tay
                const newCard = this.getRandomCard();
                if (newCard) player.drawCard(newCard);
                this.selectedDice = [];
                this.renderDiceArea();
                this.renderShopGrid();
                this.updateUI();
                return;
            }
        }
        // dice13: chọn 1 dice >=5 → hiện popup 3 lá ngẫu nhiên, chọn 1 lá để thêm vào tay
        if (type === 'dice13') {
            if (!this.conversionDiceIcons['dice13']) this.conversionDiceIcons['dice13'] = [];
            if (this.conversionDiceIcons['dice13'].length >= 1) {
                this.selectedDice = [];
                this.renderShopGrid();
                return;
            }
            const dice = player.dice.find(d => d.id === this.selectedDice[0] && !d.used);
            if (dice && parseInt(dice.face) >= 5) {
                dice.used = true; // làm mờ dice
                this.conversionDiceIcons['dice13'] = [dice];
                // EFFECT: hiện popup 3 lá ngẫu nhiên, chọn 1 lá để thêm vào tay
                const options = [this.getRandomCard(), this.getRandomCard(), this.getRandomCard()];
                this.showCardChoicePopup(options, (chosenCard) => {
                    if (chosenCard) player.drawCard(chosenCard);
                    this.selectedDice = [];
                    this.renderDiceArea();
                    this.renderShopGrid();
                    this.updateUI();
                });
                return;
            }
        }
    }
    // Hiện popup chọn 1 trong 3 lá bài
    showCardChoicePopup(cards, onChoose) {
        let popup = document.getElementById('cardChoicePopup');
        if (!popup) {
            popup = document.createElement('div');
            popup.id = 'cardChoicePopup';
            popup.className = 'modal';
            popup.innerHTML = `<div class="modal-content" id="cardChoicePopupContent"></div>`;
            document.body.appendChild(popup);
        }
        const content = popup.querySelector('#cardChoicePopupContent');
        content.innerHTML = `<h3>Chọn 1 lá bài</h3><div class="card-choice-list">${cards.map((card, idx) => `
            <div class="hand-card card-choice" style="cursor:pointer;display:inline-block;margin:8px;" onclick="game._chooseCardFromPopup(${idx})">
                <div class="card-name-stars">${card.name}<br>⭐${card.vp}</div>
                <div class="card-types">${(card.types||[]).map(t => `<span class='type-tag'>${t}</span>`).join(' ')}</div>
                <div class="card-effect">${(card.effect||[]).map(e => `<span>${e}</span>`).join('<br>')}</div>
            </div>`).join('')}</div>`;
        popup.style.display = 'flex';
        this._cardChoicePopupCards = cards;
        this._cardChoicePopupCallback = onChoose;
    }

    _chooseCardFromPopup(idx) {
        const popup = document.getElementById('cardChoicePopup');
        if (popup) popup.style.display = 'none';
        if (this._cardChoicePopupCallback && this._cardChoicePopupCards) {
            this._cardChoicePopupCallback(this._cardChoicePopupCards[idx]);
        }
        this._cardChoicePopupCallback = null;
        this._cardChoicePopupCards = null;
    }
        

    renderHandCards() {
        const handCards = document.getElementById('handCards');
        if (!handCards) return;

        const handTitle = document.querySelector('.hand-title');

        const currentPlayer = this.getCurrentPlayer();
        const player = this.getVisiblePrivatePlayer();
        const canInteract = !currentPlayer.isBot && currentPlayer.id === player.id;
        const isDiscardMode = canInteract && (this.handSelectionMode === 'food1' || this.handSelectionMode === 'gold3');

        if (handTitle) {
            if (this.handSelectionMode === 'food1' && canInteract) {
                handTitle.textContent = 'Hand Cards - Chọn 1 lá để bỏ (+1 food)';
            } else if (this.handSelectionMode === 'gold3' && canInteract) {
                handTitle.textContent = `Hand Cards - Chọn 3 lá để bỏ (${this.selectedHandCards.length}/3)`;
            } else {
                handTitle.textContent = 'Hand Cards';
            }
        }

        handCards.innerHTML = player.hand.map((card, i) => {
            const { costHTML, typesHTML, effectHTML } = this.getCardDisplayParts(card);

            const selectionOrder = this.selectedHandCards.indexOf(i) + 1;
            const handCardClasses = [
                'hand-card',
                isDiscardMode ? 'discard-mode-active' : '',
                selectionOrder > 0 ? 'discard-selected' : ''
            ].filter(Boolean).join(' ');

            const clickHandler = canInteract ? `onclick="game.handleHandCardClick(${i})"` : '';
            const selectionBadge = selectionOrder > 0
                ? `<div class="discard-order-badge">${selectionOrder}</div>`
                : '';

            return `
                <div class="${handCardClasses}"
                     ${clickHandler}
                     onmouseover="game.showCardTooltip(event, ${i})" 
                     onmouseout="game.hideCardTooltip()">
                    ${selectionBadge}
                    <div class="card-resources">${costHTML}</div>
                    <div class="card-name-stars">${card.name}<br>⭐${card.vp}</div>
                    ${typesHTML}
                    ${effectHTML}
                </div>
            `;
        }).join('');
    }

    showCardTooltip(event, cardIndex) {
        const player = this.getVisiblePrivatePlayer();
        if (!player || !player.hand) return;

        const card = player.hand[cardIndex];
        this.renderCardTooltipContent(event, card);
    }

    showSummonedCardTooltip(event, creatureIndex) {
        const player = this.getVisiblePrivatePlayer();
        if (!player || !player.creatures) return;

        const card = player.creatures[creatureIndex];
        this.renderCardTooltipContent(event, card);
    }

    hideCardTooltip() {
        const tooltip = document.getElementById('cardTooltip');
        if (tooltip) tooltip.style.display = 'none';
    }

    updateRoundInfo() {
        const roundDiv = document.getElementById('roundInfo');
        if (roundDiv) {
            roundDiv.textContent = 'Round ' + this.currentRound + ' / ' + this.maxRounds + ' | ' + this.getCurrentPlayer().name + "'s Turn";
        }
    }
    renderSummonedCreatures() {
        const container = document.getElementById('summonedCreatures');
        if (!container) return;

        const player = this.getVisiblePrivatePlayer();

        container.innerHTML = player.creatures.map((card, index) => {
            const { costHTML, typesHTML, effectHTML } = this.getCardDisplayParts(card);

            return `
                <div class="hand-card summoned-card"
                     onmouseover="game.showSummonedCardTooltip(event, ${index})"
                     onmouseout="game.hideCardTooltip()">
                    <div class="card-resources">${costHTML}</div>
                    <div class="card-name-stars">${card.name}<br>⭐${card.vp}</div>
                    ${typesHTML}
                    ${effectHTML}
                </div>
            `;
        }).join('');
    }
}

class Player {
    constructor(id, name) {
        this.id = id;
        this.name = name;
        this.isBot = false;
        this.difficulty = 'normal';
        
        this.resources = {
            food: GAME_CONFIG.GAME.STARTING_RESOURCES.food,
            magic: GAME_CONFIG.GAME.STARTING_RESOURCES.magic,
            gold: GAME_CONFIG.GAME.STARTING_RESOURCES.gold
        };

        this.position = 0;
        this.stars = 0;
        this.movementPoints = 0;

        this.hand = [];
        this.creatures = [];
    }

    drawCard(card) {
        if (this.hand.length < GAME_CONFIG.GAME.HAND_SIZE_MAX) {
            this.hand.push(JSON.parse(JSON.stringify(card)));
        }
    }
}

let game;
let gameSettings = {
    connectionMode: 'offline',
    playerCount: 1,
    difficulty: 'normal'
};

function setConnectionMode(mode, event) {
    gameSettings.connectionMode = mode;

    document.querySelectorAll('.count-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    if (event) event.target.classList.add('active');

    const difficultySelector = document.getElementById('difficultySelector');

    if (gameSettings.playerCount === 1) {
        difficultySelector.style.display = 'flex';
    } else {
        difficultySelector.style.display = 'none';
    }
}

function startGame() {
    const startupScreen = document.getElementById('startupScreen');
    const gameScreen = document.getElementById('gameScreen');

    startupScreen.style.display = 'none';
    gameScreen.style.display = 'grid';

    gameSettings.difficulty = document.getElementById('difficulty').value;
    
    game = new Game();
    game.initGame(gameSettings.playerCount, gameSettings.connectionMode, gameSettings.difficulty);
    window.game = game; // Expose game instance globally
}

function quitGame() {
    location.reload();
}

// Expose UI functions to window for HTML onclick compatibility
window.setConnectionMode = setConnectionMode;
window.setPlayerCount = setPlayerCount;
window.startGame = startGame;
window.quitGame = quitGame;

document.addEventListener('DOMContentLoaded', () => {
    const mapCanvas = document.getElementById('mapCanvas');
    if (mapCanvas) {
        const container = mapCanvas.parentElement;
        mapCanvas.width = container.offsetWidth - 16;
        mapCanvas.height = container.offsetHeight - 16;
    }

    window.addEventListener('resize', () => {
        if (game) {
            game.updateUI();
        }
    });
});
function setPlayerCount(count, event) {
    gameSettings.playerCount = count;

    document.querySelectorAll('.count-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    if (event) event.target.classList.add('active');

    const difficultySelector = document.getElementById('difficultySelector');
    difficultySelector.style.display = count === 1 ? 'flex' : 'none';
}