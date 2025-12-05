// ==========================================
// CONFIGURAÇÕES GLOBAIS
// ==========================================
const CONFIG = {
    CANVAS_WIDTH: 800,
    CANVAS_HEIGHT: 400,
    PLAYER_SPEED: 8,
    PLAYER_WIDTH: 90,
    PLAYER_HEIGHT: 160,
    OBJECT_SIZE: 40,
    OBJECT_FALL_SPEED: 2,
    PHASE_TIME: 60, // segundos por fase
    SPAWN_INTERVAL: 1500, // ms entre spawns de objetos
    
    PHASES: [
        {
            id: 1,
            name: 'QUARTO',
            background: 'fase_1',
            outfit: 'jardineira',
            objectsNeeded: 10,
            objectTypes: ['relogio', 'batom', 'dexter','coffe']
        },
        {
            id: 2,
            name: 'METRÔ',
            background: 'fase_2',
            outfit: 'trabalho',
            objectsNeeded: 12,
            objectTypes: ['pass','relogio', 'chaves', 'celular']
        },
        {
            id: 3,
            name: 'ESCRITÓRIO',
            background: 'fase_3',
            outfit: 'trabalho',
            objectsNeeded: 15,
            objectTypes: ['laptop', 'fone', 'coffe', 'notas']
        }
    ]
};

// ==========================================
// VARIÁVEIS DO JOGO
// ==========================================
let canvas, ctx;
let gameState = 'start'; // 'start', 'playing', 'loading', 'gameover', 'victory'
let currentPhase = 0;

// Player
let player = {
    x: 400,
    y: 500,
    width: CONFIG.PLAYER_WIDTH,
    height: CONFIG.PLAYER_HEIGHT,
    speed: CONFIG.PLAYER_SPEED,
    moveLeft: false,
    moveRight: false,
    mouseX: null,
    sprite: null,
    currentOutfit: 'jardineira',
    isHappy: true
};

// Sprites
let sprites = {
    'feliz-jardineira': null,
    'triste-jardineira': null,
    'feliz-trabalho': null,
    'triste-trabalho': null
};

// Fundos
let backgrounds = {
    'fase_1': null,
    'fase_2': null,
    'fase_3': null
};

// Objetos (sprites)
let objectSprites = {
    'celular': null,
    'bolsa': null,
    'relogio': null,
    'batom': null,
    'dexter': null,
    'chaves': null,
    'pass': null,
    'notas': null,
    'laptop': null,
    'fone': null,
    'coffe': null
};

// Objetos colecionáveis
let objects = [];
let objectsCollected = 0;
let spawnInterval = null;

// Timer
let timeLeft = CONFIG.PHASE_TIME;
let timerInterval = null;

// Eventos aleatórios
let currentEvent = null;
let eventTimeout = null;

// Loading
let loadingStartTime = 0;
let loadingDuration = 2000; // 2 segundos de loading

// ==========================================
// CARREGAR SPRITES
// ==========================================
function loadSprites() {
    return new Promise((resolve, reject) => {
        const imagesToLoad = [
            // Sprites da Clara
            { key: 'feliz-jardineira', src: 'assets/clara-feliz-jardineira.png', type: 'sprite' },
            { key: 'triste-jardineira', src: 'assets/clara-triste-jardineira.png', type: 'sprite' },
            { key: 'feliz-trabalho', src: 'assets/clara-feliz-trabalho.png', type: 'sprite' },
            { key: 'triste-trabalho', src: 'assets/clara-triste-trabalho.png', type: 'sprite' },
            
            // Fundos
            { key: 'fase_1', src: 'assets/fase_1.png', type: 'background' },
            { key: 'fase_2', src: 'assets/fase_2.jpeg', type: 'background' },
            { key: 'fase_3', src: 'assets/fase_3.png', type: 'background' },
            
            // Objetos
            { key: 'celular', src: 'assets/objects/celular.png', type: 'object' },
            { key: 'bolsa', src: 'assets/objects/bolsa.png', type: 'object' },
            { key: 'relogio', src: 'assets/objects/relogio.png', type: 'object' },
            { key: 'batom', src: 'assets/objects/batom.png', type: 'object' },
            { key: 'dexter', src: 'assets/objects/dexter.png', type: 'object' },
            { key: 'chaves', src: 'assets/objects/chaves.png', type: 'object' },
            { key: 'pass', src: 'assets/objects/pass.png', type: 'object' },
            { key: 'notas', src: 'assets/objects/notas.png', type: 'object' },
            { key: 'laptop', src: 'assets/objects/laptop.png', type: 'object' },
            { key: 'fone', src: 'assets/objects/fone.png', type: 'object' },
            { key: 'coffe', src: 'assets/objects/coffe.png', type: 'object' }
        ];
        
        let loaded = 0;
        
        imagesToLoad.forEach(img => {
            const image = new Image();
            image.onload = () => {
                // Salvar na categoria correta
                if (img.type === 'sprite') {
                    sprites[img.key] = image;
                } else if (img.type === 'background') {
                    backgrounds[img.key] = image;
                } else if (img.type === 'object') {
                    objectSprites[img.key] = image;
                }
                
                loaded++;
                console.log(`✅ Carregado: ${img.key} (${loaded}/${imagesToLoad.length})`);
                
                if (loaded === imagesToLoad.length) {
                    console.log('🎨 Todos os assets carregados!');
                    resolve();
                }
            };
            image.onerror = () => {
                console.error(`❌ Erro ao carregar: ${img.src}`);
                reject();
            };
            image.src = img.src;
        });
    });
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================
async function init() {
    console.log('🎮 Inicializando jogo...');
    
    // Canvas
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    canvas.width = CONFIG.CANVAS_WIDTH;
    canvas.height = CONFIG.CANVAS_HEIGHT;
    
    // Carregar sprites (mas não bloquear se falhar)
    try {
        await loadSprites();
        console.log('✅ Assets carregados com sucesso!');
    } catch (error) {
        console.warn('⚠️ Alguns assets não foram carregados. O jogo funcionará com placeholders.');
        console.error('Erro:', error);
        // NÃO retornar aqui - continuar a inicialização
    }
    
    // Botões
    document.getElementById('start-btn').addEventListener('click', startGame);
    document.getElementById('retry-btn').addEventListener('click', resetGame);
    document.getElementById('restart-btn').addEventListener('click', resetGame);
    
    // Controles de teclado
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    
    // Controle de mouse
    canvas.addEventListener('mousemove', handleMouseMove);
    
    console.log('✅ Jogo inicializado!');
}

// ==========================================
// CONTROLES
// ==========================================
function handleKeyDown(e) {
    if (gameState !== 'playing') return;
    
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        player.moveLeft = true;
        player.mouseX = null; // Desativa mouse quando usa teclado
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        player.moveRight = true;
        player.mouseX = null;
    }
}

function handleKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        player.moveLeft = false;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        player.moveRight = false;
    }
}

function handleMouseMove(e) {
    if (gameState !== 'playing') return;
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    player.mouseX = (e.clientX - rect.left) * scaleX;
}

// ==========================================
// CONTROLE DE TELAS
// ==========================================
function showScreen(screenName) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenName + '-screen').classList.add('active');
}

// ==========================================
// INICIAR JOGO
// ==========================================
function startGame() {
    console.log('🚀 Iniciando jogo...');
    
    gameState = 'loading';
    currentPhase = 0;
    
    showScreen('game');
    
    // Iniciar loading visual
    loadingStartTime = Date.now();
    renderLoadingScreen();
    
    // Aguardar loading e então iniciar primeira fase
    setTimeout(() => {
        loadPhase(currentPhase);
        startTimer();
        startObjectSpawner();
        gameState = 'playing';
        startGameLoop();
        scheduleRandomEvent();
    }, loadingDuration);
}

// ==========================================
// CARREGAR FASE
// ==========================================
function loadPhase(phaseIndex) {
    const phase = CONFIG.PHASES[phaseIndex];
    console.log(`📦 Carregando Fase ${phase.id}: ${phase.name}`);
    
    // CRITICAL: Parar tudo primeiro
    stopTimer();
    stopSpawner();
    if (eventTimeout) {
        clearTimeout(eventTimeout);
        eventTimeout = null;
    }
    
    // Resetar variáveis ANTES de atualizar UI
    objects = [];
    objectsCollected = 0;
    timeLeft = CONFIG.PHASE_TIME;
    currentEvent = null;
    
    // Configurar outfit da fase
    player.currentOutfit = phase.outfit;
    player.isHappy = true;
    updatePlayerSprite();
    
    // Resetar posição do player
    player.x = CONFIG.CANVAS_WIDTH / 2 - player.width / 2;
    player.y = CONFIG.CANVAS_HEIGHT - player.height - 0;
    player.moveLeft = false;
    player.moveRight = false;
    player.mouseX = null;
    
    // Remover warning do timer
    document.getElementById('timer').classList.remove('warning');
    
    // Atualizar UI com valores da nova fase
    updateUI();
    
    console.log(`✅ Fase ${phase.id} carregada - Meta: ${phase.objectsNeeded} objetos`);
}

// ==========================================
// ATUALIZAR SPRITE DA CLARA
// ==========================================
function updatePlayerSprite() {
    const phase = CONFIG.PHASES[currentPhase];
    const emotion = player.isHappy ? 'feliz' : 'triste';
    const spriteKey = `${emotion}-${player.currentOutfit}`;
    player.sprite = sprites[spriteKey];
    
    console.log(`🎨 Sprite atual: ${spriteKey}`);
}

// ==========================================
// SPAWNAR OBJETOS
// ==========================================
function startObjectSpawner() {
    if (spawnInterval) clearInterval(spawnInterval);
    
    spawnInterval = setInterval(() => {
        if (gameState === 'playing') {
            spawnFallingObject();
        }
    }, CONFIG.SPAWN_INTERVAL);
    
    // Spawna alguns objetos iniciais
    for (let i = 0; i < 3; i++) {
        setTimeout(() => {
            if (gameState === 'playing') {
                spawnFallingObject();
            }
        }, i * 500);
    }
}

function spawnFallingObject() {
    const phase = CONFIG.PHASES[currentPhase];
    
    const obj = {
        x: Math.random() * (CONFIG.CANVAS_WIDTH - CONFIG.OBJECT_SIZE),
        y: -CONFIG.OBJECT_SIZE,
        emoji: phase.objectTypes[Math.floor(Math.random() * phase.objectTypes.length)],
        size: CONFIG.OBJECT_SIZE,
        speed: CONFIG.OBJECT_FALL_SPEED + Math.random() * 1,
        collected: false,
        wobble: Math.random() * Math.PI * 2
    };
    
    objects.push(obj);
}

// ==========================================
// TIMER
// ==========================================
function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        if (gameState !== 'playing') return;
        
        timeLeft--;
        updateUI();
        
        if (timeLeft === 10) {
            showEventMessage('⚠️ APENAS 10 SEGUNDOS!', 'bad');
            document.getElementById('timer').classList.add('warning');
        }
        
        if (timeLeft <= 0) {
            gameOver();
        }
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function stopSpawner() {
    if (spawnInterval) {
        clearInterval(spawnInterval);
        spawnInterval = null;
    }
}

// ==========================================
// ATUALIZAR UI
// ==========================================
function updateUI() {
    const phase = CONFIG.PHASES[currentPhase];
    
    document.getElementById('current-phase').textContent = phase.id;
    document.getElementById('phase-name').textContent = phase.name;
    document.getElementById('time-left').textContent = timeLeft;
    document.getElementById('objects-collected').textContent = objectsCollected;
    document.getElementById('objects-total').textContent = phase.objectsNeeded;
    
    // Atualizar emoção da Clara baseado no desempenho
    const progress = objectsCollected / phase.objectsNeeded;
    const wasHappy = player.isHappy;
    player.isHappy = progress >= 0.5;
    
    if (wasHappy !== player.isHappy) {
        updatePlayerSprite();
    }
}

// ==========================================
// EVENTOS ALEATÓRIOS
// ==========================================
function scheduleRandomEvent() {
    if (gameState !== 'playing') return;
    
    const delay = 8000 + Math.random() * 12000; // 8-20 segundos
    
    eventTimeout = setTimeout(() => {
        if (gameState === 'playing') {
            triggerRandomEvent();
            scheduleRandomEvent();
        }
    }, delay);
}

function triggerRandomEvent() {
    const events = [
        { type: 'fastFall', message: '⚡ CHUVA INTENSA! Objetos caindo rápido!', duration: 5000, good: false },
        { type: 'slowFall', message: '🍃 Tempo desacelerou...', duration: 5000, good: true },
        { type: 'timeLoss', message: '⏰ Você se distraiu! -5 segundos', duration: 2000, good: false },
        { type: 'timeBonus', message: '✨ Momento de sorte! +5 segundos', duration: 2000, good: true },
        { type: 'flood', message: '🌊 AVALANCHE DE TAREFAS!', duration: 4000, good: false }
    ];
    
    const badEvents = events.filter(e => !e.good);
    const goodEvents = events.filter(e => e.good);
    const selectedEvents = Math.random() < 0.65 ? badEvents : goodEvents;
    
    const event = selectedEvents[Math.floor(Math.random() * selectedEvents.length)];
    
    applyEvent(event);
}

function applyEvent(event) {
    currentEvent = event;
    showEventMessage(event.message, event.good ? 'good' : 'bad');
    
    switch(event.type) {
        case 'fastFall':
            objects.forEach(obj => obj.speed *= 2);
            break;
        case 'slowFall':
            objects.forEach(obj => obj.speed *= 0.5);
            break;
        case 'timeLoss':
            timeLeft = Math.max(0, timeLeft - 5);
            updateUI();
            break;
        case 'timeBonus':
            timeLeft += 5;
            updateUI();
            break;
        case 'flood':
            for (let i = 0; i < 5; i++) {
                setTimeout(() => {
                    if (gameState === 'playing') {
                        spawnFallingObject();
                    }
                }, i * 200);
            }
            break;
    }
    
    setTimeout(() => {
        currentEvent = null;
        // Normalizar velocidades
        if (event.type === 'fastFall' || event.type === 'slowFall') {
            objects.forEach(obj => {
                obj.speed = CONFIG.OBJECT_FALL_SPEED + Math.random() * 1;
            });
        }
    }, event.duration);
}

function showEventMessage(message, type) {
    const msgElement = document.getElementById('event-message');
    msgElement.textContent = message;
    msgElement.className = type === 'good' ? 'show good' : 'show';
    
    setTimeout(() => {
        msgElement.classList.remove('show');
    }, 3000);
}

// ==========================================
// GAME LOOP
// ==========================================
function startGameLoop() {
    gameLoop();
}

function gameLoop() {
    if (gameState === 'loading') {
        renderLoadingScreen();
        requestAnimationFrame(gameLoop);
        return;
    }
    
    if (gameState !== 'playing') return;
    
    update();
    render();
    
    requestAnimationFrame(gameLoop);
}

// ==========================================
// UPDATE
// ==========================================
function update() {
    // Mover player com teclado
    if (player.moveLeft) {
        player.x -= player.speed;
    }
    if (player.moveRight) {
        player.x += player.speed;
    }
    
    // Mover player com mouse
    if (player.mouseX !== null) {
        const targetX = player.mouseX - player.width / 2;
        const diff = targetX - player.x;
        
        if (Math.abs(diff) > 5) {
            player.x += diff * 0.15; // Suavização
        }
    }
    
    // Limitar player na tela
    player.x = Math.max(0, Math.min(CONFIG.CANVAS_WIDTH - player.width, player.x));
    
    // Atualizar objetos caindo
    objects.forEach(obj => {
        if (obj.collected) return;
        
        obj.y += obj.speed;
        
        // Verificar colisão com player
        if (obj.y + obj.size > player.y &&
            obj.y < player.y + player.height &&
            obj.x + obj.size > player.x &&
            obj.x < player.x + player.width) {
            collectObject(obj);
        }
        
        // Remover se passou da tela
        if (obj.y > CONFIG.CANVAS_HEIGHT) {
            obj.collected = true;
        }
    });
    
    // Limpar objetos coletados/perdidos
    objects = objects.filter(obj => !obj.collected && obj.y < CONFIG.CANVAS_HEIGHT + 100);
    
    // Verificar se completou a fase
    const phase = CONFIG.PHASES[currentPhase];
    if (objectsCollected >= phase.objectsNeeded) {
        completePhase();
    }
}

// ==========================================
// COLETAR OBJETO
// ==========================================
function collectObject(obj) {
    obj.collected = true;
    objectsCollected++;
    updateUI();
    
    console.log(`✅ Objeto coletado! (${objectsCollected}/${CONFIG.PHASES[currentPhase].objectsNeeded})`);
}

// ==========================================
// RENDER
// ==========================================
function render() {
    const phase = CONFIG.PHASES[currentPhase];
    
    // Desenhar fundo
    if (phase.background && backgrounds[phase.background]) {
        // Fundo é imagem
        ctx.drawImage(backgrounds[phase.background], 0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    } else {
        // Fundo é cor sólida (fallback)
        ctx.fillStyle = phase.bgColor || '#2d4059';
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    }
    
    // Linha do chão
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, player.y + player.height);
    ctx.lineTo(CONFIG.CANVAS_WIDTH, player.y + player.height);
    ctx.stroke();
    
    // Desenhar objetos caindo
    objects.forEach(obj => {
        if (obj.collected) return;
        
        const wobbleOffset = Math.sin(Date.now() / 200 + obj.wobble) * 3;
        
        // Verificar se é sprite ou emoji
        if (objectSprites[obj.emoji]) {
            // Desenhar sprite
            ctx.drawImage(
                objectSprites[obj.emoji], 
                obj.x + wobbleOffset, 
                obj.y, 
                obj.size, 
                obj.size
            );
        } else {
            // Desenhar emoji (fallback)
            ctx.font = `${obj.size}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(obj.emoji, obj.x + obj.size/2 + wobbleOffset, obj.y + obj.size/2);
        }
    });
    
    // Desenhar Clara (sprite ou placeholder)
    if (player.sprite) {
        // Manter proporção original da sprite
        const aspectRatio = player.sprite.width / player.sprite.height;
        const renderHeight = player.height;
        const renderWidth = renderHeight * aspectRatio;
        
        ctx.drawImage(player.sprite, player.x, player.y, renderWidth, renderHeight);
    } else {
        // Fallback se sprite não carregar
        ctx.fillStyle = player.isHappy ? '#ff6b9d' : '#7f5a83';
        ctx.fillRect(player.x, player.y, player.width, player.height);
        
        ctx.fillStyle = '#fff';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('CLARA', player.x + player.width/2, player.y + player.height/2);
    }
}

// ==========================================
// RENDER LOADING SCREEN
// ==========================================
function renderLoadingScreen() {
    const phase = CONFIG.PHASES[currentPhase];
    
    // Fundo com gradiente suave
    const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS_HEIGHT);
    gradient.addColorStop(0, '#1e3c72');
    gradient.addColorStop(1, '#2a5298');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    
    // Calcular progresso do loading
    const elapsed = Date.now() - loadingStartTime;
    const progress = Math.min(elapsed / loadingDuration, 1);
    
    // Título da fase com sombra
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`FASE ${phase.id}`, CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 - 100);
    
    // Nome da fase
    ctx.font = 'bold 40px Arial';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(phase.name, CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 - 30);
    
    // Resetar sombra
    ctx.shadowBlur = 0;
    
    // Objetivo
    ctx.font = '22px Arial';
    ctx.fillStyle = '#64B5F6';
    ctx.fillText(`Colete ${phase.objectsNeeded} objetos em ${CONFIG.PHASE_TIME} segundos!`, 
                 CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 + 30);
    
    // Barra de loading moderna
    const barWidth = 500;
    const barHeight = 40;
    const barX = (CONFIG.CANVAS_WIDTH - barWidth) / 2;
    const barY = CONFIG.CANVAS_HEIGHT / 2 + 90;
    const barRadius = 20;
    
    // Fundo da barra com cantos arredondados
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRect(ctx, barX, barY, barWidth, barHeight, barRadius);
    ctx.fill();
    
    // Progresso da barra com gradiente
    const progressGradient = ctx.createLinearGradient(barX, 0, barX + barWidth, 0);
    progressGradient.addColorStop(0, '#667eea');
    progressGradient.addColorStop(1, '#764ba2');
    ctx.fillStyle = progressGradient;
    
    const progressWidth = barWidth * progress;
    if (progressWidth > 0) {
        roundRect(ctx, barX, barY, progressWidth, barHeight, barRadius);
        ctx.fill();
    }
    
    // Borda da barra
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 3;
    roundRect(ctx, barX, barY, barWidth, barHeight, barRadius);
    ctx.stroke();
    
    // Porcentagem dentro da barra
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Arial';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 5;
    ctx.fillText(`${Math.floor(progress * 100)}%`, CONFIG.CANVAS_WIDTH / 2, barY + barHeight / 2 + 7);
    ctx.shadowBlur = 0;
    
    // Texto animado
    const dots = '.'.repeat(Math.floor((elapsed / 300) % 4));
    ctx.font = '18px Arial';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(`PREPARANDO${dots}`, CONFIG.CANVAS_WIDTH / 2, barY + barHeight + 45);
}

// Função auxiliar para desenhar retângulos com cantos arredondados
function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

// ==========================================
// COMPLETAR FASE
// ==========================================
function completePhase() {
    console.log('🎉 Fase completada!');
    
    // Mudar para estado de loading
    gameState = 'loading';
    
    stopTimer();
    stopSpawner();
    if (eventTimeout) {
        clearTimeout(eventTimeout);
        eventTimeout = null;
    }
    
    // Verificar se tem próxima fase
    if (currentPhase < CONFIG.PHASES.length - 1) {
        currentPhase++;
        showEventMessage('✅ FASE COMPLETA! Próxima fase...', 'good');
        
        // Iniciar loading da próxima fase
        loadingStartTime = Date.now();
        
        setTimeout(() => {
            loadPhase(currentPhase);
            gameState = 'playing';
            startTimer();
            startObjectSpawner();
            scheduleRandomEvent();
        }, loadingDuration);
    } else {
        // Completou todas as fases
        gameState = 'victory';
        showVictoryScreen();
    }
}

function showVictoryScreen() {
    showScreen('victory');
    
    const stats = `
        <div>🎉 Você sobreviveu ao dia!</div>
        <div>✅ Todas as ${CONFIG.PHASES.length} fases completadas</div>
        <div>📦 Total de objetos: ${objectsCollected}</div>
    `;
    
    document.getElementById('final-stats').innerHTML = stats;
}

// ==========================================
// GAME OVER
// ==========================================
function gameOver() {
    console.log('💀 Game Over!');
    
    stopTimer();
    stopSpawner();
    if (eventTimeout) clearTimeout(eventTimeout);
    
    gameState = 'gameover';
    
    // Atualizar estatísticas finais
    const phase = CONFIG.PHASES[currentPhase];
    document.getElementById('final-phase').textContent = phase.id;
    document.getElementById('final-objects').textContent = objectsCollected;
    
    showScreen('gameover');
}

// ==========================================
// RESETAR JOGO
// ==========================================
function resetGame() {
    console.log('🔄 Resetando jogo...');
    
    stopTimer();
    stopSpawner();
    if (eventTimeout) clearTimeout(eventTimeout);
    
    document.getElementById('timer').classList.remove('warning');
    
    showScreen('start');
    gameState = 'start';
}

// ==========================================
// INICIAR QUANDO CARREGAR
// ==========================================
window.addEventListener('load', init);