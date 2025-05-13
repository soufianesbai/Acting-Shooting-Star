import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const terminalKit = require('terminal-kit');
const terminal = terminalKit.terminal;
type Timeout = ReturnType<typeof setTimeout>;

import * as A from '#src/actor.js';
import * as C from '#src/caracters.js';
import * as W from '#src/runtime.js';
import * as S from '#src/snapshot.js';

const GRID_WIDTH = 60;
const GRID_HEIGHT = 34;

terminal.clear();
terminal.grabInput(true);

const player = C.make_player({ x: Math.floor(GRID_WIDTH / 2), y: GRID_HEIGHT });
let score = C.make_score(0);
let world = W.make_world(player, [], score);
let gameHistory = S.make_snapshot(world, 0);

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
        terminal.moveTo(actor.location.x, actor.location.y).white(actor.icon);
    });

    if (world.score.score > 1000) stoneSpawnRate = 500;
    if (world.score.score > 500) stoneSpawnRate = 700;
    if (world.score.score > 200) stoneSpawnRate = 1000;

    let healthDisplayer = (world.player.health < 10) ? (`${world.player.health} `) : `${world.player.health}`;
    if (world.player.health < oldHealth) {
        hits += oldHealth - world.player.health;
        warningTime = 10;
        healthDisplayer += ` \x1b[41m\x1b[37mHIT! x${hits}\x1b[0m`;
    }
    else if (warningTime > 0) {
        warningTime--;
        healthDisplayer += ` \x1b[41m\x1b[37mHIT! x${hits}\x1b[0m`;
    }
    else {
        hits = 0;
    }

    if (world.player.health > oldHealth) {
        heal += world.player.health - oldHealth;
        healTime = 10;
        healthDisplayer += ` \x1b[42m\x1b[37mHEAL! x${heal}\x1b[0m`;
    }
    else if (healTime > 0) {
        healTime--;
        healthDisplayer += ` \x1b[42m\x1b[37mHEAL! x${heal}\x1b[0m`;
    }
    else {
        heal = 0;
    }

    oldHealth = world.player.health;

    terminal.moveTo(1, GRID_HEIGHT + 2).green('╔══════════════════════════╗');
    terminal.moveTo(1, GRID_HEIGHT + 3).green('║  Use ← → to move         ║');
    terminal.moveTo(1, GRID_HEIGHT + 4).green('║  SPACE to shoot          ║');
    terminal.moveTo(1, GRID_HEIGHT + 5).green('║  Q to quit               ║');
    terminal.moveTo(1, GRID_HEIGHT + 6).green('╚══════════════════════════╝');
    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 2).red('╔═════════════════════════════╗');
    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 3).red(`║  Lives: ${renderLives(lives)}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 3).red('║');
    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 4).red(`║  Health: ${healthDisplayer}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 4).red('║');
    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 5).red(`║  level: ${level}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 5).red('║');
    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 6).red('║                             ║');
    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 7).red(`║  Score: ${Math.floor(world.score.score)}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 7).red('║');

    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 8).red('╚═════════════════════════════╝');

    if (world.player.hasShield) {
        terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 6).red('║  Shield:');
        terminal.moveTo(GRID_WIDTH - 18, GRID_HEIGHT + 6).green('ACTIVE');

    } else {
        terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 6).red('║  Shield: INACTIVE           ║');
    }
    if (world.score.score > 100) {
        const Boss = world.actors.find(actor => actor.type === A.actorType.BOSS);
        if (Boss)
            terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 10).red(`Boss health: ${Boss.health}`);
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
    const body1 = C.make_boss_body({ x: X + 1, y: Y });
    const body2 = C.make_boss_body({ x: X + 2, y: Y });
    const body3 = C.make_boss_body({ x: X + 3, y: Y });
    const body4 = C.make_boss_body({ x: X + 4, y: Y });
    const body5 = C.make_boss_body({ x: X + 5, y: Y });
    const body6 = C.make_boss_body({ x: X - 1, y: Y });
    const body7 = C.make_boss_body({ x: X - 2, y: Y });
    const body8 = C.make_boss_body({ x: X - 3, y: Y });
    const body9 = C.make_boss_body({ x: X - 4, y: Y });
    const body10 = C.make_boss_body({ x: X - 5, y: Y });
    world.include([boss, body1, body2, body3, body4, body5, body6, body7, body8, body9, body10]);
}

function generate_boss_bullet(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.BOSS) {
            const bullet1Pos = { x: actor.location.x, y: actor.location.y + 1 };
            const bullet1 = C.make_bullet(bullet1Pos, { x: 0, y: 1 }, A.actorType.BOSSBULLET);
            const bullet2Pos = { x: actor.location.x + 3, y: actor.location.y + 1 };
            const bullet2 = C.make_bullet(bullet2Pos, { x: 0, y: 1 }, A.actorType.BOSSBULLET);
            const bullet3Pos = { x: actor.location.x - 3, y: actor.location.y + 1 };
            const bullet3 = C.make_bullet(bullet3Pos, { x: 0, y: 1 }, A.actorType.BOSSBULLET);
            world.include([bullet1, bullet2, bullet3]);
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
    }, 5000);
}

function moveBoss(world: W.world) {
    const player_pos = world.player.location;
    const boss = world.actors.find(actor => actor.type === A.actorType.BOSS);
    if (!boss)
        return;
    const boss_pos = boss.location;
    const X = boss_pos.x - player_pos.x;
    if (X < 0.6) {
        if (boss_pos.x >= GRID_WIDTH - 6)
            return;
        world.actors.forEach(actor => {
            if (actor.type === A.actorType.BOSS || actor.type === A.actorType.BOSSBODY) {
                actor.send({ key: 'move', params: [0.2, 0] });
            }
        });
    }
    else if (X > 0) {
        if (boss_pos.x <= 6)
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


let stoneSpawnRate = 1500;

function spawnStones() {
    setTimeout(() => {
        const stoneCount = world.actors.filter(actor => actor.type === A.actorType.STONE).length;

        if (!boss && stoneCount < 7) {
            generateStone(world);
        }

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
            const shooterCount = world.actors.filter(actor => actor.type === A.actorType.SHOOTER).length;
            if (shooterCount < 3) {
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
    }, 1500); // Spawn every 15 seconds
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
    const hadShield = world.player.hasShield;

    world = constrainToGrid(world);

    if (hadShield && !world.player.hasShield) {
        world.player.hasShield = true;
    }

    if (world.player.hasShield && !shieldActive) {
        shieldActive = true;
        if (shieldTimeout) clearTimeout(shieldTimeout);

        shieldTimeout = setTimeout(() => {
            world.player.hasShield = false;
            shieldActive = false;
        }, shieldDuration);
    }

    renderWorld(world);

    if (hadShield && !world.player.hasShield && !shieldActive) {
        world.player.hasShield = true;
    }

    if (world.player.isDead) {
        terminal.grabInput(false);
        terminal.clear();
        terminal.red.bold('\nGAME OVER !\n');
        terminal.green.bold(`Your score: ${score}\n\n`);
        process.exit();
    }

    const bossActor = world.actors.find(actor => actor.type === A.actorType.BOSS);
    const bossExists = bossActor !== undefined;
    const bossAlive = bossActor && bossActor.health > 0;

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

    const nbBossBullets = count_type(world.actors, A.actorType.BOSSBULLET);
    const nbBossBombs = count_type(world.actors, A.actorType.BOSSBOMB);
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
        actor.type !== A.actorType.SHOOTER &&
        actor.type !== A.actorType.STONE
    );

    gameHistory = gameHistory.save(world);

    setTimeout(() => bossLoop(new_counter, shoot), 50);
}




function gameLoop() {
    const hadShield = world.player.hasShield;

    if (world.score.score > 2000) {
        bossLoop(0, true);
        return;
    }

    world = constrainToGrid(world);

    if (hadShield && !world.player.hasShield) {
        world.player.hasShield = true;
    }

    if (world.player.hasShield && !shieldActive) {
        shieldActive = true;
        if (shieldTimeout) clearTimeout(shieldTimeout);

        shieldTimeout = setTimeout(() => {
            world.player.hasShield = false;
            shieldActive = false;
        }, shieldDuration);
    }

    renderWorld(world);

    if (hadShield && !world.player.hasShield && !shieldActive) {
        world.player.hasShield = true;
    }

    if (world.player.isDead) {
        terminal.grabInput(false);
        terminal.clear();
        terminal.red.bold('\nGAME OVER !\n');
        terminal.green.bold(`Your score: ${score}\n\n`);
        process.exit();
    }

    world = world.tick();
    score = world.score;
    gameHistory = gameHistory.save(world);

    setTimeout(gameLoop, 50);
}

// Start the game loop
gameLoop();
spawnStones();
spawnShooters();
spawnShootersBullets();
spawnMagicPortions();
spawnShieldPortions();
spawnFreezePortions();