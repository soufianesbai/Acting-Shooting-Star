import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const terminalKit = require('terminal-kit');
const terminal = terminalKit.terminal;

import * as A from '../src/actor.js';
import * as W from '../src/runtime.js';

const GRID_WIDTH = 50;
const GRID_HEIGHT = 20;

terminal.clear();
terminal.grabInput(true);

const player = A.make_actor({ x: 10, y: 5 }, null);
const enemy1 = A.make_enemy({ x: 15, y: 15 });
const enemy2 = A.make_enemy({ x: 8, y: 5 });
const enemy3 = A.make_enemy({ x: 6, y: 3 });
const enemy4 = A.make_enemy({ x: 11, y: 9 });

const enemies = []
enemies.push(enemy1);
enemies.push(enemy2);
enemies.push(enemy3);
enemies.push(enemy4);

let world = W.make_world(player, enemies);

function renderWorld(world: W.world) {
    terminal.clear();
    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            const actor = world.actors.find((a: A.actor) => a.location.x === x && a.location.y === y);
            if (actor) {
                terminal.moveTo(x + 1, y + 1).bgRed().white(' A ');
            } else if (world.player.location.x === x && world.player.location.y === y) {
                terminal.moveTo(x + 1, y + 1).bgGreen().white(' A ');
            }
            else {
                terminal.moveTo(x + 1, y + 1).bgBlack().white(' . ');
            }
        }
    }

    terminal.moveTo(1, GRID_HEIGHT + 2);
    terminal.white('Number of actors: ' + world.actors.length);
    terminal.moveTo(1, GRID_HEIGHT + 3);
    terminal.white('Use arrow keys to send movement messages');
    terminal.moveTo(1, GRID_HEIGHT + 4);
    terminal.white('Press T to advance time (tick)');
    terminal.moveTo(1, GRID_HEIGHT + 5);
    terminal.white('Press C to create a new actor at a random position');
    terminal.moveTo(1, GRID_HEIGHT + 6);
    terminal.white('Press CTRL+C to quit');
}

terminal.on('key', (name: string, matches: string[], data: any) => {
    if (name === 'CTRL_C') {
        terminal.grabInput(false);
        terminal.moveTo(1, GRID_HEIGHT + 8).white('Exiting...');
        process.exit();
    }

    if (name === 'UP') {
        world.player.send({ key: 'move', params: [0, -1] });
    } else if (name === 'DOWN') {
        world.player.send({ key: 'move', params: [0, 1] });
    } else if (name === 'LEFT') {
        world.player.send({ key: 'move', params: [-1, 0] });
    } else if (name === 'RIGHT') {
        world.player.send({ key: 'move', params: [1, 0] });
    } else if (name === 'T' || name === 't') {
        world = world.tick();
    } else if (name === 'C' || name === 'c') {
        // const randomX = Math.floor(Math.random() * GRID_WIDTH);
        // const randomY = Math.floor(Math.random() * GRID_HEIGHT);
        // const newActor = A.make_actor({ x: randomX, y: randomY }, null);
        // world.include([newActor]);
    }

    renderWorld(world);
});

function constrainToGrid(world: W.world): W.world {
    world.actors.forEach((actor: A.actor) => {
        if (actor.location.x < 0) actor.location.x = 0;
        if (actor.location.x >= GRID_WIDTH) actor.location.x = GRID_WIDTH - 1;
        if (actor.location.y < 0) actor.location.y = 0;
        if (actor.location.y >= GRID_HEIGHT) actor.location.y = GRID_HEIGHT - 1;
    });

    return world;
}

function gameLoop() {
    world = constrainToGrid(world);
    renderWorld(world);
    world = world.tick();
    setTimeout(gameLoop, 100);
}

gameLoop();