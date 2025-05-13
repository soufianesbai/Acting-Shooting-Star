import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const terminalKit = require('terminal-kit');
const terminal = terminalKit.terminal;
type Timeout = ReturnType<typeof setTimeout>;

import * as A from '#src/actor.js';
import * as C from '#src/caracters.js';
import * as W from '#src/runtime.js';
import * as S from '#src/snapshot.js';

// Dynamically determine terminal size
let GRID_WIDTH: number = 70;  // Default value
let GRID_HEIGHT: number = 20; // Default value

function updateTerminalSize() {
    GRID_HEIGHT = Math.max(20, terminal.height - 10);  // Minimum height of 20, subtract 10 for UI elements
}

// Initial size calculation
updateTerminalSize();

terminal.clear();
terminal.grabInput(true);

// Attach resize handler
terminal.on('resize', () => {
    updateTerminalSize();

    // Make sure the player stays within the visible area
    if (world.player) {
        world.player.location.x = Math.min(world.player.location.x, GRID_WIDTH - 2);
        world.player.location.y = Math.min(world.player.location.y, GRID_HEIGHT);
    }

    terminal.clear();
    printBorder(GRID_WIDTH, GRID_HEIGHT);
    renderWorld(world);
});

const player = C.make_player({ x: Math.floor(GRID_WIDTH / 2), y: Math.floor(GRID_HEIGHT - 2) });
let score = C.make_score(0);
let world = W.make_world(player, [], score);
let gameHistory = S.make_snapshot(world);

let oldHealth = 10;
let hits = 0;
let heal = 0;
let warningTime = 0;
let healTime = 0;
const level = 0;
const shieldDuration = 20000;
let shieldTimeout: ReturnType<typeof setTimeout> | null = null;
let shieldActive = false;
let freezeActive = false;
const freezeDuration = 5000;
let freezeTimeout: ReturnType<typeof setTimeout> | null = null;
const lives = 3;
let boss = false;
let thereisboss = false;
let counter = 0;
let timer = true;
let gameWon = false;

const generateBorder = (width: number, height: number): string =>
    [
        `╔${'═'.repeat(width - 1)}╗`,
        ...Array.from({ length: height - 1 }, () => `║${' '.repeat(width - 1)}║`),
        `╚${'═'.repeat(width - 1)}╝`
    ].join('\n');

const printBorder = (width: number, height: number): void => {
    terminal.moveTo(0, 0).white(generateBorder(width, height));
};

// Function to render colored health bar
function renderHealthBar(health: number, maxHealth: number = 10, width: number = 10): string {
    const filledCells = Math.max(0, Math.ceil((health / maxHealth) * width));
    const emptyCells = width - filledCells;

    let healthBar = '';

    // Select color based on health percentage
    // Select color based on health percentage
    let color;
    const healthPercent = health / maxHealth;

    if (healthPercent > 0.75) {
        color = '\x1b[42m'; // Green background
    } else if (healthPercent > 0.5) {
        color = '\x1b[43m'; // Yellow background
    } else if (healthPercent > 0.25) {
        color = '\x1b[45m'; // Magenta (used as orange substitute)
    } else {
        color = '\x1b[41m'; // Red background
    }


    // Create filled cells with the appropriate color
    if (filledCells > 0) {
        healthBar += `${color}${'█'.repeat(filledCells)}\x1b[0m`;
    }

    // Add empty cells
    if (emptyCells > 0) {
        healthBar += `\x1b[40m${'▒'.repeat(emptyCells)}\x1b[0m`;
    }

    // Add numerical value
    healthBar += ` ${health}/${maxHealth}`;

    return healthBar;
}

// Function to render world efficiently 
function renderWorld(world: W.world) {
    terminal.clear();
    printBorder(GRID_WIDTH, GRID_HEIGHT);

    // Displaying the player
    if (world.player.hasShield) {
        terminal.moveTo(world.player.location.x, world.player.location.y - 1).blue('🛡️');
    }
    terminal.moveTo(world.player.location.x, world.player.location.y).green('🚀');

    // Displaying other actors
    world.actors.forEach(actor => {
        // Only render actors that are within the visible area
        if (actor.location.x >= 1 && actor.location.x <= GRID_WIDTH &&
            actor.location.y >= 1 && actor.location.y <= GRID_HEIGHT) {
            terminal.moveTo(actor.location.x, actor.location.y).white(actor.icon);
        }
    });

    if (world.score.score > 1000) stoneSpawnRate = 500;
    if (world.score.score > 500) stoneSpawnRate = 700;
    if (world.score.score > 200) stoneSpawnRate = 1000;

    // Generate health bar
    const healthBar = renderHealthBar(world.player.health);

    let statusEffects = '';
    if (world.player.health < oldHealth) {
        hits += oldHealth - world.player.health;
        warningTime = 10;
        statusEffects = ` \x1b[41m\x1b[37mHIT! x${hits}\x1b[0m`;
    }
    else if (warningTime > 0) {
        warningTime--;
        statusEffects = ` \x1b[41m\x1b[37mHIT! x${hits}\x1b[0m`;
    }
    else {
        hits = 0;
    }

    if (world.player.health > oldHealth) {
        heal += world.player.health - oldHealth;
        healTime = 10;
        statusEffects = ` \x1b[42m\x1b[37mHEAL! x${heal}\x1b[0m`;
    }
    else if (healTime > 0) {
        healTime--;
        statusEffects = ` \x1b[42m\x1b[37mHEAL! x${heal}\x1b[0m`;
    }
    else {
        heal = 0;
    }

    oldHealth = world.player.health;

    // Dynamic UI positioning based on terminal size
    const uiStartY = GRID_HEIGHT + 2;
    const uiLeftColumn = 1;
    const uiRightColumn = Math.floor(GRID_WIDTH / 2);

    // Left column UI
    terminal.moveTo(uiLeftColumn, uiStartY).green('╔══════════════════════════╗');
    terminal.moveTo(uiLeftColumn, uiStartY + 1).green('║  Use ← → to move         ║');
    terminal.moveTo(uiLeftColumn, uiStartY + 2).green('║  SPACE to shoot          ║');
    terminal.moveTo(uiLeftColumn, uiStartY + 3).green('║  Q to quit               ║');
    terminal.moveTo(uiLeftColumn, uiStartY + 4).green('╚══════════════════════════╝');

    // Right column UI
    terminal.moveTo(uiRightColumn, uiStartY).red('╔═════════════════════════════╗');
    terminal.moveTo(uiRightColumn, uiStartY + 1).red(`║  Lives: ${renderLives(lives)}`);
    terminal.moveTo(uiRightColumn + 30, uiStartY + 1).red('║');
    terminal.moveTo(uiRightColumn, uiStartY + 2).red(`║  Health: ${healthBar} ${statusEffects}`);
    terminal.moveTo(uiRightColumn + 30, uiStartY + 2).red('║');
    terminal.moveTo(uiRightColumn, uiStartY + 3).red(`║  level: ${level}`);
    terminal.moveTo(uiRightColumn + 30, uiStartY + 3).red('║');
    terminal.moveTo(uiRightColumn, uiStartY + 4).red('║                             ║');
    terminal.moveTo(uiRightColumn, uiStartY + 5).red(`║  Score: ${Math.floor(world.score.score)}`);
    terminal.moveTo(uiRightColumn + 30, uiStartY + 5).red('║');
    terminal.moveTo(uiRightColumn, uiStartY + 6).red('╚═════════════════════════════╝');

    if (world.player.hasShield) {
        terminal.moveTo(uiRightColumn, uiStartY + 4).red('║  Shield:');
        terminal.moveTo(uiRightColumn + 11, uiStartY + 4).green('ACTIVE');
    } else {
        terminal.moveTo(uiRightColumn, uiStartY + 4).red('║  Shield: INACTIVE           ║');
    }

    if (boss) {
        const Boss = world.actors.find(actor => actor.type === A.actorType.BOSS);
        if (Boss) {
            const bossHealthBar = renderHealthBar(Boss.health, 100, 15);
            terminal.moveTo(uiRightColumn, uiStartY + 8).red(`Boss health: ${bossHealthBar}`);
        }
    }
}

// Handle keyboard input
terminal.on('key', (name: string) => {
    if (name === 'CTRL_C' || name === 'q') {
        terminal.grabInput(false);
        terminal.clear();
        terminal.red.bold('\nGAME OVER !\n\n');
        process.exit();
    }

    if (name === 'LEFT') world.player.send({ key: 'move', params: [-1, 0] });
    if (name === 'RIGHT') world.player.send({ key: 'move', params: [1, 0] });
    if (name === 'SPACE' || name === ' ') {
        world.player.send({ key: "shoot", params: [] });
    }
    if (name === 't' || name === 'T') {
        world = gameHistory.revert(5);
        renderWorld(world);
    }
});

function count_type(actors: A.actor[], type: A.actorType): number {
    const newFromType: A.actor[] = actors.filter((x) => x.type === type);
    return newFromType.length;
}

function renderLives(lives: number): string {
    const fullHeart = '❤️';
    const emptyHeart = ' ';
    let hearts = '';
    for (let i = 1; i <= 3; i++) {
        hearts += (i <= lives) ? fullHeart : emptyHeart;
        hearts += ' ';
    }
    return hearts.trim();
}

// Constrain player movement inside the grid
function constrainToGrid(world: W.world): W.world {
    world.actors.forEach((actor: A.actor) => {
        if (actor.location.y <= 2 && actor.type === A.actorType.PLAYERBULLET) actor.health = 0;
        if (actor.location.y > GRID_HEIGHT) actor.health = 0;
        actor.location.x = Math.max(2, Math.min(actor.location.x, GRID_WIDTH - 1));
    });
    world.player.location.x = Math.max(2, Math.min(world.player.location.x, GRID_WIDTH - 1));
    return world;
}

//generates a Stone at the top of the grid with an x close to the player 
function generateStone(world: W.world) {
    const X = world.player.location.x + Math.floor(Math.random() * 19) - 9;
    const Y = Math.floor(2);
    const newSTONE = C.make_stone({ x: X, y: Y });
    world.include([newSTONE]);
}

//generates a Shooter at the top of the grid with an x close to the player 
function generateShooter(world: W.world) {
    const X = world.player.location.x + Math.floor(Math.random() * 25) - 12;
    const Y = Math.floor(2);
    const newShooter = C.make_shooter({ x: X, y: Y });
    world.include([newShooter]);
}

//generates a ShooterBullet to all all Shooters in the world 
function generate_shooterBullet(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.SHOOTER) {
            const bulletPos = { x: actor.location.x, y: actor.location.y + 1 };
            const bullet = C.make_bullet(bulletPos, { x: 0, y: 0.8 }, A.actorType.SHOOTERBULLET);
            world.include([bullet]);
        }
    });
}

//generates power up at the top of the grid with a random x
function generate_magicPortion(world: W.world) {
    const X = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const Y = Math.floor(2);
    const newmagicPortion = C.make_powerup({ x: X, y: Y });
    world.include([newmagicPortion]);
}

//generates shield at the top of the grid with a random x 
function generate_shieldPortion(world: W.world) {
    const X = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const Y = Math.floor(2);
    const newshieldPortion = C.make_shield({ x: X, y: Y });
    world.include([newshieldPortion]);
}

function generate_freezePortion(world: W.world) {
    const X = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const Y = Math.floor(2);
    const newFreezePortion = C.make_freeze({ x: X, y: Y });
    world.include([newFreezePortion]);
}

function generate_boss(world: W.world) {
    const X = GRID_WIDTH / 2;
    const Y = 2;
    const boss = C.make_boss({ x: X, y: Y });

    // Dynamically adjust boss body parts based on terminal width
    const maxBodyParts = Math.min(10, Math.floor(GRID_WIDTH / 2) - 5); // Limit body parts for smaller screens
    const bodyParts = [];

    for (let i = 1; i <= maxBodyParts / 2; i++) {
        bodyParts.push(C.make_boss_body({ x: X + i, y: Y }));
        bodyParts.push(C.make_boss_body({ x: X - i, y: Y }));
    }

    world.include([boss, ...bodyParts]);
}

function generate_boss_bullet(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.BOSS) {
            const bullet1Pos = { x: actor.location.x, y: actor.location.y + 1 };
            const bullet1 = C.make_bullet(bullet1Pos, { x: 0, y: 1 }, A.actorType.BOSSBULLET);

            // Only add side bullets if there's enough screen width
            let bullets = [bullet1];
            if (GRID_WIDTH >= 30) {
                const bullet2Pos = { x: actor.location.x + 3, y: actor.location.y + 1 };
                const bullet2 = C.make_bullet(bullet2Pos, { x: 0, y: 1 }, A.actorType.BOSSBULLET);
                const bullet3Pos = { x: actor.location.x - 3, y: actor.location.y + 1 };
                const bullet3 = C.make_bullet(bullet3Pos, { x: 0, y: 1 }, A.actorType.BOSSBULLET);
                bullets.push(bullet2, bullet3);
            }

            world.include(bullets);
        }
    });
}

function generate_boss_bomb(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.BOSS) {
            const bombPos = { x: actor.location.x, y: actor.location.y + 1 };
            const Bomb = C.make_bullet(bombPos, { x: 0, y: 0.3 }, A.actorType.BOSSBOMB);
            world.include([Bomb]);
        }
    });
}

function spawnBossBullets() {
    setTimeout(() => {
        generate_boss_bullet(world);
        spawnBossBullets();
    }, 5000);
}

function spawnBossBomb() {
    setTimeout(() => {
        const BombCount = count_type(world.actors, A.actorType.BOSSBOMB);
        if (BombCount < 1)
            generate_boss_bomb(world);
        spawnBossBomb();
    }, 500);
}

function moveBoss(world: W.world) {
    const player_pos = world.player.location;
    const boss = world.actors.find(actor => actor.type === A.actorType.BOSS);
    if (!boss)
        return;
    const boss_pos = boss.location;
    const X = boss_pos.x - player_pos.x;

    // Calculate edge limits dynamically
    const rightEdge = GRID_WIDTH - 6;
    const leftEdge = 6;

    if (X < 0.6) {
        if (boss_pos.x >= rightEdge)
            return;
        world.actors.forEach(actor => {
            if (actor.type === A.actorType.BOSS || actor.type === A.actorType.BOSSBODY) {
                actor.send({ key: 'move', params: [0.2, 0] });
            }
        });
    }
    else if (X > 0) {
        if (boss_pos.x <= leftEdge)
            return;
        world.actors.forEach(actor => {
            if (actor.type === A.actorType.BOSS || actor.type === A.actorType.BOSSBODY) {
                actor.send({ key: 'move', params: [-0.2, 0] });
            }
        });
    }
    else
        return;
}

// Stone spawn rate adjusts based on terminal size
let stoneSpawnRate = 1500;

function spawnStones() {
    setTimeout(() => {
        // Adjust max stones based on screen width
        const maxStones = Math.max(3, Math.floor(GRID_WIDTH / 8));
        const stoneCount = world.actors.filter(actor => actor.type === A.actorType.STONE).length;

        if (!boss && stoneCount < maxStones) {
            generateStone(world);
        }

        // Adjust spawn rates based on score
        if (world.score.score > 1000) stoneSpawnRate = 500;
        if (world.score.score > 500) stoneSpawnRate = 700;
        if (world.score.score > 200) stoneSpawnRate = 1000;

        spawnStones();
    }, stoneSpawnRate);
}

let shooterSpawnRate = 1500;

function spawnShooters() {
    setTimeout(() => {
        if (!boss && world.score.score > 500) {
            // Adjust max shooters based on screen width
            const maxShooters = Math.max(1, Math.floor(GRID_WIDTH / 20));
            const shooterCount = world.actors.filter(actor => actor.type === A.actorType.SHOOTER).length;

            if (shooterCount < maxShooters) {
                generateShooter(world);
            }

            if (world.score.score > 1000) shooterSpawnRate = 1000;
        }

        spawnShooters();
    }, shooterSpawnRate);
}

//generate shootersBullets 
function spawnShootersBullets() {
    setTimeout(() => {
        generate_shooterBullet(world);
        spawnShootersBullets();
    }, 800);
}

//generate MagicPortions 
function spawnMagicPortions() {
    setTimeout(() => {
        const magicPortionCount = count_type(world.actors, A.actorType.POWERUP);

        if (!boss && magicPortionCount < 1) {
            generate_magicPortion(world);
        }

        spawnMagicPortions();
    }, 10000);
}

function spawnShieldPortions() {
    setTimeout(() => {
        const shieldCount = count_type(world.actors, A.actorType.SHIELD);

        if (!boss && shieldCount < 1) {
            generate_shieldPortion(world);
        }
        spawnShieldPortions();
    }, 20000);
}

function spawnFreezePortions() {
    setTimeout(() => {
        const freezeCount = count_type(world.actors, A.actorType.FREEZE);

        if (!boss && freezeCount < 1) {  // Max 1 freeze portion at a time
            generate_freezePortion(world);
        }

        spawnFreezePortions();
    }, 15000); // Spawn every 15 seconds
}

function handleFreezeActivation(world: W.world) {
    world.player.contact({ key: "freeze", params: [] }, world.actors);

    if (freezeTimeout) {
        clearTimeout(freezeTimeout);
    }

    freezeActive = true;

    freezeTimeout = setTimeout(() => {
        world.player.contact({ key: "unfreeze", params: [] }, world.actors);
        freezeActive = false;
    }, freezeDuration);
}

function showGameOver() {
    terminal.grabInput(false);
    terminal.clear();
    terminal.red.bold('\nGAME OVER !\n');
    terminal.green.bold(`Your score: ${world.score.score}\n\n`);
    process.exit();
}

function showGameWon() {
    terminal.clear();

    const bigMessage = [
        ' __     ______  _    _  __              __  ______   __     _',
        ' \\ \\   / / __ \\| |  | | \\ \\            / / /  __  \\ |  \\   | |',
        '  \\ \\_/ / |  | | |  | |  \\ \\    __    / /  | |  | | |   \\  | |',
        '   \\   /| |  | | |  | |   \\ \\  /  \\  / /   | |  | | | |\\ \\ | |',
        '    | | | |__| | |__| |    \\ \\/ /\\ \\/ /    | |__| | | | \\ \\| |',
        '    |_|  \\____/ \\____/      \\__/  \\__/     \\______/ |_|  \\___|',
        '                                           ',
        '               🎉 YOU WON! 🎉              '
    ];

    // Center the message if possible
    const startY = Math.max(1, Math.floor((GRID_HEIGHT - bigMessage.length) / 2));

    bigMessage.forEach((line, index) => {
        const lineLength = line.length;
        const startX = Math.max(1, Math.floor((GRID_WIDTH - lineLength) / 2));
        terminal.moveTo(startX, startY + index).cyan.bold(line);
    });

    terminal.cyan.bold(`\n`);
    process.exit();
}

function gameLoop() {
    // Get the shield state before tick
    const hadShield = world.player.hasShield;

    if (world.score.score > 1000 && !boss) {
        boss = true;
        const filteredActors = world.actors.filter(
            actor => (actor.type === A.actorType.SHOOTERBULLET || actor.type === A.actorType.PLAYERBULLET)
        );
        world = W.make_world(world.player, filteredActors, score);
    }

    // Ensure player stays within the visible boundaries of the resized screen
    world.player.location.x = Math.max(2, Math.min(world.player.location.x, GRID_WIDTH - 1));
    world.player.location.y = Math.min(world.player.location.y, GRID_HEIGHT - 1);

    world = constrainToGrid(world);

    // Ensure shield state is consistent
    if (hadShield && !world.player.hasShield) {
        world.player.hasShield = true;
    }

    // Handle shield activation and timer
    if (world.player.hasShield && !shieldActive) {
        shieldActive = true;

        if (shieldTimeout) {
            clearTimeout(shieldTimeout);
        }

        shieldTimeout = setTimeout(() => {
            // Deactivate shield directly on the player object
            world.player.hasShield = false;
            shieldActive = false;
        }, shieldDuration);
    }

    renderWorld(world);

    // Additional check in case shield state was changed during render
    if (hadShield && !world.player.hasShield && !shieldActive) {
        world.player.hasShield = true;
    }

    if (world.player.isDead) {
        showGameOver();
        return;
    }

    if (boss) {
        if (gameWon) {
            showGameWon();
            return;
        }

        const existBoss = count_type(world.actors, A.actorType.BOSS);
        const wait = 20;

        if (existBoss === 1) {
            moveBoss(world);
            if (counter <= wait && timer) {
                spawnBossBullets();
                spawnBossBomb();
                counter++;
            }
            else if ((counter === (wait + 1)) || !timer) {
                timer = false;
                counter--;
            }
            else if (counter < -500) {
                counter = 0;
                timer = true;
            }
        }
        else {
            if (thereisboss) {
                gameWon = true;
                setTimeout(gameLoop, 50);
                return;
            }
            else {
                generate_boss(world);
                thereisboss = true;
            }
        }

        world = world.tick();
        score = world.score;
        gameHistory = gameHistory.save(world);
        setTimeout(gameLoop, 50);
    }
    else {
        world = world.tick();
        score = world.score;
        gameHistory = gameHistory.save(world);
        setTimeout(gameLoop, 50);
    }
}

gameLoop();
spawnStones();
spawnShooters();
spawnShootersBullets();
spawnMagicPortions();
spawnShieldPortions();
spawnFreezePortions();