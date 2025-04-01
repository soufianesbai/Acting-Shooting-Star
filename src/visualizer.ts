import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const terminalKit = require('terminal-kit');
const terminal = terminalKit.terminal;

import * as A from '../src/actor.js';
import * as W from '../src/runtime.js';

const GRID_WIDTH = 60;
const GRID_HEIGHT = 30;

terminal.clear();
terminal.grabInput(true);

const player = A.make_player({ x: Math.floor(GRID_WIDTH / 2), y: GRID_HEIGHT });
let world = W.make_world(player, []);

let score = 0;
let oldHealth = 10;
let time = 0
let hits = 0
let level = 0

const generateBorder = (width: number, height: number): string =>
    [
        `╔${'═'.repeat(width - 1)}╗`, // Ligne du haut
        ...Array.from({ length: height - 1 }, () => `║${' '.repeat(width - 1)}║`), // Lignes du milieu
        `╚${'═'.repeat(width - 1)}╝` // Ligne du bas
    ].join('\n');

const printBorder = (width: number, height: number): void => {
    terminal.moveTo(1, 1).white(generateBorder(width, height));
};


// Function to render world efficiently (without flickering)
function renderWorld(world: W.world) {
    terminal.clear();
    printBorder(GRID_WIDTH, GRID_HEIGHT);


    // Affichage du joueur
    terminal.moveTo(world.player.location.x, world.player.location.y).green('🚀');

    // Affichage des ennemis
    world.actors.forEach(actor => {
        if (actor.type === A.actorType.ENEMY) {
            terminal.moveTo(actor.location.x, actor.location.y).red('🪨');
        } else if (actor.type === A.actorType.BULLET) {
            terminal.moveTo(actor.location.x, actor.location.y).white("'");
        }else if (actor.type === A.actorType.POWER_UP){
            terminal.moveTo(actor.location.x, actor.location.y).blue('🧪');
        }else if (actor.type === A.actorType.SHIELD){
            terminal.moveTo(actor.location.x, actor.location.y).red('🛡️');
        }else if (actor.type === A.actorType.SHOOTER){
          terminal.moveTo(actor.location.x, actor.location.y).red('👾');
        }
    });

    if (score > 1000) { level = 3 }
    else if (score > 500) { level = 2 }
    else if (score > 200) { level = 1 }

    let healthDisplayer = (world.player.health < 10) ? (`${world.player.health} `) : `${world.player.health}`;
    if (oldHealth !== world.player.health) {
        hits++;//+=oldhealth-world.player.health ???
        time = 10;
        healthDisplayer += ` \x1b[41m\x1b[37mHIT! x${hits}\x1b[0m`;
    }
    else if (time > 0) {
        time--;
        healthDisplayer += ` \x1b[41m\x1b[37mHIT! x ${hits}\x1b[0m`;
    }
    else {
        hits = 0;
        healthDisplayer += ' ';
    }

    oldHealth = world.player.health;
    // output += `\x1b[37m\nHealth: ${healthDisplayer}\n`; // White text for health
    // output += `\x1b[37m\nScore (Time survived): ${Math.floor(score)}s\n`; // White text for health
    // output += 'Use ← → to move | Press T to advance time | Press C to create an actor\n';
    // output += 'Press SPACE to shoot | Press F to freeze enemies\n';
    // output += 'Press CTRL+C to quit\n';
    // terminal(output);
    terminal.moveTo(1, GRID_HEIGHT + 2).green('╔══════════════════════════════╗');
    terminal.moveTo(1, GRID_HEIGHT + 3).green('║  Use ← → to move             ║');
    terminal.moveTo(1, GRID_HEIGHT + 4).green('║  SPACE to shoot              ║');
    terminal.moveTo(1, GRID_HEIGHT + 5).green('║  F to freeze enemies         ║');
    terminal.moveTo(1, GRID_HEIGHT + 6).green('║  Q to quit                   ║');
    terminal.moveTo(1, GRID_HEIGHT + 7).green('╚══════════════════════════════╝');
    terminal.moveTo(GRID_WIDTH - 17, GRID_HEIGHT + 2).red('╔═════════════════╗');
    terminal.moveTo(GRID_WIDTH - 17, GRID_HEIGHT + 3).red(`║  Health: ${healthDisplayer}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 3).red('║');
    terminal.moveTo(GRID_WIDTH - 17, GRID_HEIGHT + 4).red(`║  level: ${level}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 4).red('║');
    terminal.moveTo(GRID_WIDTH - 17, GRID_HEIGHT + 5).red('║                 ║');
    terminal.moveTo(GRID_WIDTH - 17, GRID_HEIGHT + 6).red(`║  Score: ${Math.floor(score)}`);
    terminal.moveTo(GRID_WIDTH + 1, GRID_HEIGHT + 6).red('║');
    terminal.moveTo(GRID_WIDTH - 17, GRID_HEIGHT + 7).red('╚═════════════════╝');
}

//print a boarder of the game

// Handle keyboard input
terminal.on('key', (name: string) => {
    if (name === 'CTRL_C' || name === 'q') {
        terminal.grabInput(false);
        terminal.clear();
        terminal.red.bold('\nGAME OVER !\n\n');
        process.exit();
    }

    // if (name === 'UP') world.player.send({ key: 'move', params: [0, -1] });
    // if (name === 'DOWN') world.player.send({ key: 'move', params: [0, 1] });
    if (name === 'LEFT') world.player.send({ key: 'move', params: [-1, 0] });
    if (name === 'RIGHT') world.player.send({ key: 'move', params: [1, 0] });
    if (name === 'T' || name === 't') world = world.tick();
    if (name === 'C' || name === 'c') {
        const randomX = world.player.location.x;
        const randomY = Math.floor(GRID_HEIGHT - 1);
        const newActor = A.make_enemy({ x: randomX, y: randomY });
        world.include([newActor]);
    }
    if (name === 'F' || name === 'f') {
        world.player.contact({ key: "freeze", params: [] }, world.actors);
    }
    if (name === 'SPACE' || name === ' ') {
        world.player.send({ key: "shoot", params: [] });
    }
});

// Constrain player movement inside the grid
function constrainToGrid(world: W.world): W.world {
    world.actors.forEach((actor: A.actor) => {
        if (actor.location.y <= 2 && actor.type === A.actorType.BULLET) actor.health = 0;
        if (actor.location.y >= GRID_HEIGHT) actor.health = 0;
        actor.location.x = Math.max(2, Math.min(actor.location.x, GRID_WIDTH - 1));
    });
    world.player.location.x = Math.max(2, Math.min(world.player.location.x, GRID_WIDTH - 1));
    return world;
}

//generates an enemy at the top of the grid with an x close to the player 
function generateEnemy(world: W.world) {

    const X = world.player.location.x + Math.floor(Math.random() * 11) - 5;
    const Y = Math.floor(2);
    const newActor = A.make_shooter({ x: X, y: Y });
    world.include([newActor]);

}
//generates magic portion at the top of the grid with an x close to the player 
function generate_power_up_and_shield(world: W.world) {

    // const X = world.player.location.x + Math.floor(Math.random() * 11) - 5;
    // const Y = Math.floor(2);
    // const newActor = A.make_power_up({ x: X, y: Y });
    // world.include([newActor]);
    const X = world.player.location.x + Math.floor(Math.random() * 11) - 5;
    const Y = Math.floor(2);
    const newActor_2 = A.make_shield({ x: X, y: Y });
    world.include([newActor_2]);

}

let enemySpawnRate = 1500; // Temps initial entre les spawns 
//Boucle pour générer les ennemies selon la difficultés avec au plus 10 ennemies au meme tamps
function spawnEnemies() {
    setTimeout(() => {
        // Ne compter que les ennemis (exclure les balles)
        const enemyCount = world.actors.filter(actor => actor.type === A.actorType.ENEMY).length;

        if (enemyCount < 10) {  // Max 10 ennemis simultanés
            generateEnemy(world);
        }

        // Réduire progressivement le temps de spawn pour augmenter la difficulté
        if (score > 200) enemySpawnRate = 1000;
        if (score > 500) enemySpawnRate = 700;
        if (score > 1000) enemySpawnRate = 500;

        spawnEnemies(); // Relancer la boucle de spawn
    }, enemySpawnRate);
}

function spawn_power_up_and_shield(){
    setTimeout(() => {  
        // Ne compter que les ennemis (exclure les balles)
        const powerUpCount = world.actors.filter(actor => actor.type === A.actorType.POWER_UP).length;
        const shieldCount = world.actors.filter(actor => actor.type === A.actorType.SHIELD).length;

        if (powerUpCount < 1 && shieldCount < 1) {  // Max 1 power-up et 1 shield simultanés
            generate_power_up_and_shield(world);
        }

        spawn_power_up_and_shield(); // Relancer la boucle de spawn
    }, 5000); 
}

function gameLoop() {
    world = world.tick();
    score+=0.4; 
    world = constrainToGrid(world);
    renderWorld(world);
    if (world.player.isDead) {
        terminal.grabInput(false);
        terminal.clear();
        terminal.red.bold(`\nGAME OVER !\n`);
        terminal.green.bold(`Your score : ${score}s\n\n`);
        process.exit();
    }

    setTimeout(gameLoop, 50);
}

// Start the game loop
gameLoop();
spawnEnemies();
spawn_power_up_and_shield(); 