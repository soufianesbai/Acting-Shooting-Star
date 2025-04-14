import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const terminalKit = require('terminal-kit');
const terminal = terminalKit.terminal;
type Timeout = ReturnType<typeof setTimeout>;

import * as A from '#src/actor.js';
import * as W from '#src/runtime.js';
import { exit } from 'process';

const GRID_WIDTH = 60;
const GRID_HEIGHT = 34;

terminal.clear();
terminal.grabInput(true);

const player = A.make_player({ x: Math.floor(GRID_WIDTH / 2), y: GRID_HEIGHT });
let world = W.make_world(player, []);

let score = 0;
let oldHealth = 10;
let hits = 0;
let heal = 0;
let warningTime = 0;
let healTime = 0;
let level = 0;
const shieldDuration = 20000;
let shieldTimeout: ReturnType<typeof setTimeout> | null = null;
let shieldActive = false;
let freezeActive = false;
const freezeDuration = 5000;
let freezeTimeout: ReturnType<typeof setTimeout> | null = null;
let lives = 3;
let boss = false;
let thereisboss = false;
let counter = 0;
let timer = true;
let gameWon = false;

type Checkpoint = {
    world: W.world;
    score: number;
    level: number;
};

let checkpoint: Checkpoint | null = null;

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
        terminal.moveTo(world.player.location.x, world.player.location.y).blue('🛡️🚀');
    } else {
        terminal.moveTo(world.player.location.x, world.player.location.y).green('🚀');
    }

    // Displaying other actors
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.STONE) {
            terminal.moveTo(actor.location.x, actor.location.y).red('🪨');
        } else if (actor.type === A.actorType.PLAYERBULLET) {
            terminal.moveTo(actor.location.x, actor.location.y).white("'");
        } else if (actor.type === A.actorType.SHOOTERBULLET) {
            terminal.moveTo(actor.location.x, actor.location.y).white("•");
        } else if (actor.type === A.actorType.POWERUP) {
            terminal.moveTo(actor.location.x, actor.location.y).blue('🧪');
        } else if (actor.type === A.actorType.SHIELD) {
            terminal.moveTo(actor.location.x, actor.location.y).red('🛡️');
        } else if (actor.type === A.actorType.SHOOTER) {
            terminal.moveTo(actor.location.x, actor.location.y).red('👾');
        } else if (actor.type === A.actorType.FREEZE) {
            terminal.moveTo(actor.location.x, actor.location.y).cyan('❄️');
        } else if (actor.type === A.actorType.BOSS){
            terminal.moveTo(actor.location.x, actor.location.y).cyan('👽');
        } else if (actor.type === A.actorType.BOSSBODY){
            terminal.moveTo(actor.location.x, actor.location.y).cyan('=');
        } else if (actor.type === A.actorType.BOSSBULLET) {
            terminal.moveTo(actor.location.x, actor.location.y).white('|');
        }else if (actor.type === A.actorType.BOSSBOMB) {
            terminal.moveTo(actor.location.x, actor.location.y).white('💣​');
        }});

    if (score > 1000) { level = 3; }
    else if (score > 500) { level = 2; }
    else if (score > 200) { level = 1; }

    if (!checkpoint || level > checkpoint.level) {
        checkpoint = {
            world: world,
            score: score,
            level: level
        };
    }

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
    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 7).red(`║  Score: ${Math.floor(score)}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 7).red('║');

    terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 8).red('╚═════════════════════════════╝');

    if (world.player.hasShield) {
        terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 6).red('║  Shield:');
        terminal.moveTo(GRID_WIDTH - 18, GRID_HEIGHT + 6).green('ACTIVE');

    } else {
        terminal.moveTo(GRID_WIDTH - 29, GRID_HEIGHT + 6).red('║  Shield: INACTIVE           ║');
    }
    if (boss){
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
        world = world.revert(5);
        renderWorld(world);
    }
});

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
    const newSTONE = A.make_stone({ x: X, y: Y });
    world.include([newSTONE]);
}

//generates a Shooter at the top of the grid with an x close to the player 
function generateShooter(world: W.world) {
    const X = world.player.location.x + Math.floor(Math.random() * 25) - 12;
    const Y = Math.floor(2);
    const newShooter = A.make_shooter({ x: X, y: Y });
    world.include([newShooter]);
}

//generates a ShooterBullet to all all Shooters in the world 

function generate_shooterBullet(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.SHOOTER) {
            const bulletPos = { x: actor.location.x, y: actor.location.y + 1 };
            const bullet = A.make_bullet(bulletPos, { x: 0, y: 0.8 }, A.actorType.SHOOTERBULLET);
            world.include([bullet]);
        }
    });
}

//generates power up at the top of the grid with a random x
function generate_magicPortion(world: W.world) {
    const X = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const Y = Math.floor(2);
    const newmagicPortion = A.make_powerup({ x: X, y: Y });
    world.include([newmagicPortion]);
}

//generates shield at the top of the grid with a random x 
function generate_shieldPortion(world: W.world) {
    const X = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const Y = Math.floor(2);
    const newshieldPortion = A.make_shield({ x: X, y: Y });
    world.include([newshieldPortion]);
}

function generate_freezePortion(world: W.world) {
    const X = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const Y = Math.floor(2);
    const newFreezePortion = A.make_freeze({ x: X, y: Y });
    world.include([newFreezePortion]);
}

function generate_boss(world: W.world) {
    const X = GRID_WIDTH / 2;
    const Y = 2;
    const boss = A.make_boss({ x: X, y: Y });
    const body1 = A.make_boss_body({ x: X+1, y: Y });
    const body2 = A.make_boss_body({ x: X+2, y: Y });
    const body3 = A.make_boss_body({ x: X+3, y: Y });
    const body4 = A.make_boss_body({ x: X+4, y: Y });
    const body5 = A.make_boss_body({ x: X+5, y: Y });
    const body6 = A.make_boss_body({ x: X-1, y: Y });
    const body7 = A.make_boss_body({ x: X-2, y: Y });
    const body8 = A.make_boss_body({ x: X-3, y: Y });
    const body9 = A.make_boss_body({ x: X-4, y: Y });
    const body10 = A.make_boss_body({ x: X-5, y: Y });
    world.include([boss , body1 , body2 , body3 , body4 , body5 , body6 , body7 , body8 , body9 , body10]);
}

function generate_boss_bullet(world: W.world) {
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.BOSS) {
            const bullet1Pos = { x: actor.location.x, y: actor.location.y + 1 };
            const bullet1 = A.make_boss_bullet(bullet1Pos);
            const bullet2Pos = { x: actor.location.x + 3, y: actor.location.y + 1 };
            const bullet2 = A.make_bullet(bullet2Pos, { x: 0, y: 0.8 }, A.actorType.SHOOTERBULLET);
            const bullet3Pos = { x: actor.location.x - 3, y: actor.location.y + 1 };
            const bullet3 = A.make_bullet(bullet3Pos, { x: 0, y: 0.8 }, A.actorType.SHOOTERBULLET);
            world.include([bullet1, bullet2, bullet3]);
        }
    });
}

function generate_boss_bomb(world: W.world){
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.BOSS) {
            const bombPos = { x: actor.location.x, y: actor.location.y + 1 };
            const Bomb = A.make_boss_bomb(bombPos);
            world.include([Bomb]);
        }
    });
}

function spawnBossBullets() {
    setTimeout(() => {
        generate_boss_bullet(world);
        spawnBossBullets();
    }, 880);
}

function spawnBossBomb(){
    setTimeout(() => {
        const BombCount = A.count_type(world.actors, A.actorType.BOSSBOMB);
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
    if (X < 0.6) {
        world.actors.forEach(actor => {
            if (actor.type === A.actorType.BOSS || actor.type === A.actorType.BOSSBODY) {
                actor.send({ key: 'move', params: [0.2, 0] });
            }
        });
    }
    else if (X > 0) {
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

        if (stoneCount < 7) {
            generateStone(world);
        }

        if (score > 1000) stoneSpawnRate = 500;
        if (score > 500) stoneSpawnRate = 700;
        if (score > 200) stoneSpawnRate = 1000;

        spawnStones();
    }, stoneSpawnRate);
}

let shooterSpawnRate = 1500;

function spawnShooters() {
    setTimeout(() => {

        if (score > 500) {
            const shooterCount = world.actors.filter(actor => actor.type === A.actorType.SHOOTER).length;
            if (shooterCount < 3) {
                generateShooter(world);
            }
            if (score > 1000) shooterSpawnRate = 1000;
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
        const magicPortionCount = A.count_type(world.actors, A.actorType.POWERUP);

        if (magicPortionCount < 1) {
            generate_magicPortion(world);
        }

        spawnMagicPortions();
    }, 10000);
}

function spawnShieldPortions() {
    setTimeout(() => {
        const shieldCount = A.count_type(world.actors, A.actorType.SHIELD);

        if (shieldCount < 1) {
            generate_shieldPortion(world);
        }
        spawnShieldPortions();
    }, 20000);
}

function spawnFreezePortions() {
    setTimeout(() => {
        const freezeCount = A.count_type(world.actors, A.actorType.FREEZE);

        if (freezeCount < 1) {  // Max 1 freeze portion at a time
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



function gameLoop() {

    // Get the shield state before tick
    const hadShield = world.player.hasShield;

    if (score > 50) 
    {
        boss = true;
    }

    // Update the world state

    const freezeCollided = world.actors.some(actor => actor.type === A.actorType.FREEZE && actor.isDead);
    if (freezeCollided) {
        handleFreezeActivation(world);
    }

    score += 0.4;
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
        if (lives > 1 && checkpoint && checkpoint.level > 0) {
            lives--;
            terminal.grabInput(false);
            terminal.clear();
            terminal.red.bold(`\nRESTARTING FROM LEVEL ${checkpoint.level} CHECKPOINT...\n`);
            terminal.yellow.bold(`Lives remaining: ${lives}\n`);
            world = checkpoint.world;
            score = checkpoint.score;
            world.player.health = 10;
            setTimeout(gameLoop, 1000);
            return;
        } else {
            terminal.grabInput(false);
            terminal.clear();
            terminal.red.bold('\nGAME OVER !\n');
            terminal.green.bold(`Your score: ${score}\n\n`);
            process.exit();
        }
    }

    if (boss) {
        if (gameWon) {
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
            terminal.cyan.bold(`\n`);
            process.exit();
        }
        world = world.tick();
        const existBoss = A.count_type(world.actors , A.actorType.BOSS);
        if (existBoss === 1){
            moveBoss(world);
            if (counter <= 10 && timer){
                spawnBossBullets();
                spawnBossBomb();
                counter++;
            }
            else if (counter === 11){
                timer = false;
                counter--;
            }
            else if (counter < 0){
                counter = 0;
                timer = true;
            }
        }
        else{
            if (thereisboss){
                gameWon = true;
                setTimeout(gameLoop , 50);
            }
            else{
                generate_boss(world);
                thereisboss = true;
            }
        }
        const filteredActors = world.actors.filter(actor => {
            return actor.type === A.actorType.BOSS || actor.type === A.actorType.SHOOTERBULLET || actor.type === A.actorType.PLAYERBULLET || actor.type === A.actorType.BOSSBULLET || actor.type === A.actorType.BOSSBODY || actor.type === A.actorType.BOSSBOMB;
        });
        world.actors = filteredActors;
        setTimeout(gameLoop , 50);
    }
    else {
        world = world.tick();
        setTimeout(gameLoop , 50);
    }
}

// Start the game loop
gameLoop();
spawnStones();
spawnShooters();
spawnShootersBullets();
spawnMagicPortions();
spawnShieldPortions();
spawnFreezePortions();