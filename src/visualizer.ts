import { createRequire } from 'module';
const require = createRequire(import.meta.url);  // Fix the typo
const terminalKit = require('terminal-kit');
const terminal = terminalKit.terminal;
type Timeout = ReturnType<typeof setTimeout>;

import * as At from '#src/attributes.js';
import * as Ac from '#src/actor.js';
import * as W from '#src/runtime.js'; 
import * as C from '#src/caracters.js';
import * as S from '#src/snapshot.js';

// In visualizer.ts, change the import order:


// Dynamically determine terminal size
const GRID_WIDTH: number = 70;  // Default value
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
        if (! world.player.attributes.location) throw new Error('player w/ location.');
        world.player.attributes.location.x = Math.min(world.player.attributes.location.x, GRID_WIDTH - 2);
        world.player.attributes.location.y = Math.min(world.player.attributes.location.y, GRID_HEIGHT);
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
    if (! world.player.attributes.location) throw new Error('player w/ location.');
    if (world.player.attributes.health === undefined) throw new Error('player w/ health.');
    if (world.score.attributes.score === undefined) throw new Error("actor type 'score' w/ score.");

    // Displaying the player
    if (world.player.attributes.hasShield) {
        terminal.moveTo(world.player.attributes.location.x, world.player.attributes.location.y - 1).blue('🛡️');
    }
    terminal.moveTo(world.player.attributes.location.x, world.player.attributes.location.y).green('🚀');

    // Displaying other actors
    world.actors.forEach(actor => {
        // Only render actors that have a location and are within the visible area
        if (actor.attributes.location !== undefined &&
            actor.attributes.location.x >= 1 && actor.attributes.location.x <= GRID_WIDTH &&
            actor.attributes.location.y >= 1 && actor.attributes.location.y <= GRID_HEIGHT) {
            terminal.moveTo(actor.attributes.location.x, actor.attributes.location.y).white(actor.attributes.icon);
        }
    });

    if (world.score.attributes.score! > 1000) stoneSpawnRate = 500;
    if (world.score.attributes.score! > 500) stoneSpawnRate = 700;
    if (world.score.attributes.score! > 200) stoneSpawnRate = 1000;

    // Generate health bar
    const healthBar = renderHealthBar(world.player.attributes.health);

    let statusEffects = '';
    if (world.player.attributes.health < oldHealth) {
        hits += oldHealth - world.player.attributes.health;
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

    if (world.player.attributes.health > oldHealth) {
        heal += world.player.attributes.health - oldHealth;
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

    oldHealth = world.player.attributes.health;

    // Dynamic UI positioning based on terminal size
    const uiStartY = GRID_HEIGHT + 2;
    const uiLeftColumn = 1;
    const uiRightColumn = Math.floor(GRID_WIDTH / 2);

    // Left column UI
    terminal.moveTo(uiLeftColumn, uiStartY).green('╔══════════════════════════╗');
    terminal.moveTo(uiLeftColumn, uiStartY + 1).green('║  Use ← → to move         ║');
    terminal.moveTo(uiLeftColumn, uiStartY + 2).green('║  SPACE to shoot          ║');
    terminal.moveTo(uiLeftColumn, uiStartY + 3).green('║  Q to quit               ║',world.actors.length);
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
    terminal.moveTo(uiRightColumn, uiStartY + 5).red(`║  Score: ${Math.floor(world.score.attributes.score!)}`);
    terminal.moveTo(uiRightColumn + 30, uiStartY + 5).red('║');
    terminal.moveTo(uiRightColumn, uiStartY + 6).red('╚═════════════════════════════╝');

    if (world.player.attributes.hasShield) {
        terminal.moveTo(uiRightColumn, uiStartY + 4).red('║  Shield:');
        terminal.moveTo(uiRightColumn + 11, uiStartY + 4).green('ACTIVE');
    } else {
        terminal.moveTo(uiRightColumn, uiStartY + 4).red('║  Shield: INACTIVE           ║');
    }
    if (world.score.attributes.score! > 2000) {
        const Boss = world.actors.find(actor => actor.attributes.type === At.actorType.BOSS);
        if (Boss) {
            if( ! Boss.attributes.health) throw new Error("Boss w/ health.");
            const bossHealthBar = renderHealthBar(Boss.attributes.health, 100, 15);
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

    if (name === 'LEFT') {world.player.send({ key: 'move', params: [-1, 0] });}
    if (name === 'RIGHT') {world.player.send({ key: 'move', params: [1, 0] });}
    if (name === 'SPACE' || name === ' ') {
        const bullet = C.make_bullet({x:world.player.attributes.location!.x,y:world.player.attributes.location!.y-1},At.actorType.PLAYERBULLET);
        world.player.send({ key: "shoot", params: [bullet]});
    }
    if (name === 't' || name === 'T') {
        world = gameHistory.revert(5);
        renderWorld(world);
    }
});

function count_type(actors: Ac.Actor[], type: At.actorType): number {
    const newFromType: Ac.Actor[] = actors.filter((x) => x.attributes.type === type);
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
    const constrained = world.actors.map((actor: Ac.Actor) => {
        if (actor.attributes.type !== At.actorType.SCORE) {
            if (actor.attributes.location === undefined) throw new Error("actor ,which isnt of type score, w/location");
            if ((actor.attributes.location.y <= 2 && actor.attributes.type === At.actorType.PLAYERBULLET) || (actor.attributes.location.y > GRID_HEIGHT)) {
                console.log(`eliminated : ${actor.attributes.type}`);
                if (actor.attributes.type === At.actorType.STONE) throw new Error("here");
                return Ac.make_actor(actor.attributes.kill(), actor.oldVersion);
            }
            const x = actor.attributes.location.x;
            const shiftX = (x < 2) ? (2 - x) : (x > GRID_WIDTH - 1) ? (GRID_WIDTH - 1 - x) : 0;
            const shiftPos = {x:shiftX,y:0};
            return Ac.make_actor(actor.attributes.changeLocation(shiftPos),actor.oldVersion,actor.update);
        }
        return actor;
    });
    if (world.player.attributes.location === undefined) throw new Error("player w/ locations.");
    const x = world.player.attributes.location.x;
    const shiftX = (x < 2) ? (3 - x) : (x > GRID_WIDTH - 1) ? (GRID_WIDTH - 2 - x) : 0;
    const shiftPos = { x: shiftX, y: 0 };
    const constrainedPlayer = Ac.make_actor(world.player.attributes.changeLocation(shiftPos),world.player.oldVersion,world.player.update);
    return W.make_world(constrainedPlayer,[...constrained,...world.added],world.score);
}

//generates a Stone at the top of the grid with an x close to the player 
function generateStone(world: W.world) {
    const X = world.player.attributes.location!.x + Math.floor(Math.random() * 19) - 9;
    const Y = Math.floor(2);
    const newSTONE = C.make_stone({ x: X, y: Y });
    world.include([newSTONE]);
}

//generates a Shooter at the top of the grid with an x close to the player 
function generateShooter(world: W.world) {
    const X = world.player.attributes.location!.x + Math.floor(Math.random() * 25) - 10;
    const Y = Math.floor(2)+5;
    const newShooter = C.make_foe({ x: X, y: Y },At.actorType.SHOOTER);
    world.include([newShooter]);
}

//generates a ShooterBullet to all all Shooters in the world 
function generate_shooterBullet(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.attributes.type === At.actorType.SHOOTER) {
            if(! actor.attributes.location) throw new Error("Shooter w/location.");
            const bulletPos = { x: actor.attributes.location.x, y: actor.attributes.location.y + 1 };
            const bullet = C.make_bullet(bulletPos, At.actorType.SHOOTERBULLET);
            actor.send({key:"shoot",params:[bullet]});
        }
    });
}

// generates potion of type 't' in a random valid location in the grid
function generate_Potion(world: W.world,t:At.actorType) {
    const X = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const Y = Math.floor(2);
    const potion = C.make_potion({ x: X, y: Y },t);
    world.include([potion]);
}

function generate_boss(world: W.world) {
    const X = GRID_WIDTH / 2;
    const Y = 2;
    const boss = C.make_foe({ x: X, y: Y },At.actorType.BOSS);

    // Dynamically adjust boss body parts based on terminal width
    const maxBodyParts = Math.min(10, Math.floor(GRID_WIDTH / 2) - 5); // Limit body parts for smaller screens
    const bodyParts = [];

    for (let i = 1; i <= maxBodyParts / 2; i++) {
        bodyParts.push(C.make_foe({ x: X + i, y: Y },At.actorType.BOSSBODY));
        bodyParts.push(C.make_foe({ x: X - i, y: Y },At.actorType.BOSSBODY));
    }

    world.include([boss, ...bodyParts]);
}

function generate_boss_bullet(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.attributes.type === At.actorType.BOSS) {
            const bullet1Pos = { x: actor.attributes.location!.x, y: actor.attributes.location!.y + 1 };
            const bullet1 = C.make_bullet(bullet1Pos,At.actorType.BOSSBULLET);

            // Only add side bullets if there's enough screen width
            const bullets = [bullet1];
            if (GRID_WIDTH >= 30) {
                const bullet2Pos = { x: actor.attributes.location!.x + 3, y: actor.attributes.location!.y + 1 };
                const bullet2 = C.make_bullet(bullet2Pos,At.actorType.BOSSBULLET);
                const bullet3Pos = { x: actor.attributes.location!.x - 3, y: actor.attributes.location!.y + 1 };
                const bullet3 = C.make_bullet(bullet3Pos, At.actorType.BOSSBULLET);
                bullets.push(bullet2, bullet3);
            }

            bullets.forEach((b) => actor.send({ key: "shoot", params: [b] }));
            return;
        }
    });
}

function generate_boss_bomb(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.attributes.type === At.actorType.BOSS) {
            const bombPos = { x: actor.attributes.location!.x, y: actor.attributes.location!.y + 1 };
            const Bomb = C.make_bullet(bombPos, At.actorType.BOSSBOMB);
            actor.send({ key: "shoot", params: [Bomb] });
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
        const BombCount = count_type(world.actors, At.actorType.BOSSBOMB);
        if (BombCount < 1)
            generate_boss_bomb(world);
        spawnBossBomb();
    }, 5000);
}

function moveBoss(world: W.world) {
    const player_pos = world.player.attributes.location!;
    const boss = world.actors.find(actor => actor.attributes.type === At.actorType.BOSS);
    if (!boss)
        return;
    const boss_pos = boss.attributes.location!;
    const X = boss_pos.x - player_pos.x;

    // Calculate edge limits dynamically
    const rightEdge = GRID_WIDTH - 6;
    const leftEdge = 6;

    if (X < 0.6) {
        if (boss_pos.x >= rightEdge)
            return;
        world.actors.forEach(actor => {
            if (actor.attributes.type === At.actorType.BOSS || actor.attributes.type === At.actorType.BOSSBODY) {
                actor.send({ key: 'move', params: [0.2, 0] });
            }
        });
    }
    else if (X > 0) {
        if (boss_pos.x <= leftEdge)
            return;
        world.actors.forEach(actor => {
            if (actor.attributes.type === At.actorType.BOSS || actor.attributes.type === At.actorType.BOSSBODY) {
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
        const stoneCount = world.actors.filter(actor => actor.attributes.type === At.actorType.STONE).length;

        if (!boss && stoneCount < maxStones) {
            generateStone(world);
        }

        // Adjust spawn rates based on score
        if (world.score.attributes.score! > 1000) stoneSpawnRate = 500;
        if (world.score.attributes.score! > 500) stoneSpawnRate = 700;
        if (world.score.attributes.score! > 200) stoneSpawnRate = 1000;

        spawnStones();
    }, stoneSpawnRate);
}

let shooterSpawnRate = 1500;

function spawnShooters() {
    setTimeout(() => {
        if (!boss && world.score.attributes.score! > 500) {
            // Adjust max shooters based on screen width
            const maxShooters = Math.max(1, Math.floor(GRID_WIDTH / 20));
            const shooterCount = world.actors.filter(actor => actor.attributes.type === At.actorType.SHOOTER).length;

            if (shooterCount < maxShooters) {
                generateShooter(world);
            }

            if (world.score.attributes.score! > 1000) shooterSpawnRate = 1000;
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
        const magicPortionCount = count_type(world.actors, At.actorType.POWERUP);

        if (!boss && magicPortionCount < 1) {
            generate_Potion(world,At.actorType.POWERUP);
        }

        spawnMagicPortions();
    }, 10000);
}

function spawnShieldPortions() {
    setTimeout(() => {
        const shieldCount = count_type(world.actors, At.actorType.SHIELD);

        if (!boss && shieldCount < 1) {
            generate_Potion(world,At.actorType.SHIELD);
        }
        spawnShieldPortions();
    }, 20000);
}

function spawnFreezePortions() {
    setTimeout(() => {
        const freezeCount = count_type(world.actors, At.actorType.FREEZE);

        if (!boss && freezeCount < 1) {  // Max 1 freeze portion at a time
            generate_Potion(world,At.actorType.POWERUP);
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

function bossLoop(counter: number, shoot: boolean) {
    const hadShield = world.player.attributes.hasShield!;

    world = constrainToGrid(world);

    if (hadShield && !world.player.attributes.hasShield!) {
        world.player.attributes.hasShield! = true;
    }

    if (world.player.attributes.hasShield! && !shieldActive) {
        shieldActive = true;
        if (shieldTimeout) clearTimeout(shieldTimeout);

        shieldTimeout = setTimeout(() => {
            world.player.attributes.hasShield! = false;
            shieldActive = false;
        }, shieldDuration);
    }

    renderWorld(world);

    if (hadShield && !world.player.attributes.hasShield! && !shieldActive) {
        world.player.attributes.hasShield! = true;
    }

    if (world.player.attributes.isDead!) {
        return;
    }

    const bossActor = world.actors.find(actor => actor.attributes.type === At.actorType.BOSS);
    const bossExists = bossActor !== undefined;
    const bossAlive = bossActor && bossActor.attributes.health! > 0;

    if (!bossExists && !boss) {
        generate_boss(world);
        boss = true;
    } else if (!bossAlive && boss) {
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

        bigMessage.forEach((line, index) => {
            terminal.moveTo(1, index + 5).cyan.bold(line);
        });
        terminal.cyan.bold('\n');
        process.exit();
    }

    const new_counter = (counter + 1) % 60;

    const nbBossBullets = count_type(world.actors, At.actorType.BOSSBULLET);
    const nbBossBombs = count_type(world.actors, At.actorType.BOSSBOMB);
    const totalProjectiles = nbBossBullets + nbBossBombs;
    const maxBossProjectiles = 20;

    if (totalProjectiles < maxBossProjectiles) {
        if (new_counter % 10 === 0) {
            spawnBossBullets();
        }
        if (new_counter % 30 === 0) {
            spawnBossBomb();
        }
    }

    moveBoss(world);

    world = world.tick();
    score = world.score;

    // Supprime seulement les entités inutiles
    world.actors = world.actors.filter(actor =>
        actor.attributes.type !== At.actorType.SHOOTER &&
        actor.attributes.type !== At.actorType.STONE
    );

    gameHistory = gameHistory.save(world);

    setTimeout(() => bossLoop(new_counter, shoot), 50);
}




function gameLoop() {
    const hadShield = world.player.attributes.hasShield!;

    if (world.score.attributes.score! > 2000) {
        bossLoop(0, true);
        return;
    }

    world = constrainToGrid(world);

    if (hadShield && !world.player.attributes.hasShield!) {
        world.player.attributes.hasShield! = true;
    }

    if (world.player.attributes.hasShield! && !shieldActive) {
        shieldActive = true;
        if (shieldTimeout) clearTimeout(shieldTimeout);

        shieldTimeout = setTimeout(() => {
            world.player.attributes.hasShield! = false;
            shieldActive = false;
        }, shieldDuration);
    }

    renderWorld(world);

    if (hadShield && !world.player.attributes.hasShield! && !shieldActive) {
        world.player.attributes.hasShield! = true;
    }

    if (world.player.attributes.isDead!) {
        terminal.grabInput(false);
        terminal.clear();
        terminal.red.bold('\nGAME OVER !\n');
        terminal.green.bold(`Your score: ${score}\n\n`);
        process.exit();
    }

    const nworld = world.tick();
    world = nworld;
    score = world.score;
    gameHistory = gameHistory.save(nworld);

    setTimeout(gameLoop, 50);
}

gameLoop();
spawnStones();
spawnShooters();
spawnShootersBullets();
spawnMagicPortions();
spawnShieldPortions();
spawnFreezePortions();