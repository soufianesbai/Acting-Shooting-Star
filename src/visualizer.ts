import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const terminalKit = require('terminal-kit');
const terminal = terminalKit.terminal;

import * as A from '../src/actor.js';
import * as W from '../src/runtime.js'; 

const GRID_WIDTH = 50;
const GRID_HEIGHT = 20;
const PLAYER_Y_POSITION = GRID_HEIGHT - 2; // Fixed player position at the bottom of the screen

terminal.clear();
terminal.grabInput(true);

// Create player with fixed position at the bottom of the screen
const player = A.make_actor(
  { x: Math.floor(GRID_WIDTH / 2), y: PLAYER_Y_POSITION }, 
  null, 
  10, 
  { x: 0, y: 0 }, 
  A.actorType.PLAYER
);

// Initialize world with player
let world = W.make_world(player, []);

// Function to create a row of enemies at the top of the screen
function createEnemyRow(y: number, count: number) {
  const enemies = [];
  const spacing = Math.floor(GRID_WIDTH / (count + 1));
  
  for (let i = 1; i <= count; i++) {
    const enemy = A.make_actor(
      { x: i * spacing, y }, 
      null, 
      2, // Health points
      { x: 0, y: 0.2 }, // Slow downward speed
      A.actorType.ENEMY
    );
    enemies.push(enemy);
  }
  
  return enemies;
}

// Add multiple rows of enemies at the start of the game
function initializeEnemies() {
  // Create 3 rows of enemies
  const row1 = createEnemyRow(1, 5);
  const row2 = createEnemyRow(3, 7);
  const row3 = createEnemyRow(5, 4);
  
  // Add enemies to the world
  row1.concat(row2, row3).forEach(enemy => {
    world.include([enemy]);
  });
}

// Function to render the world
function renderWorld(world: W.world) {
  terminal.clear();
  
  // Draw the game frame
  for (let x = 0; x <= GRID_WIDTH + 1; x++) {
    terminal.moveTo(x, 0).bgWhite().white(' ');
    terminal.moveTo(x, GRID_HEIGHT + 1).bgWhite().white(' ');
  }
  for (let y = 0; y <= GRID_HEIGHT + 1; y++) {
    terminal.moveTo(0, y).bgWhite().white(' ');
    terminal.moveTo(GRID_WIDTH + 1, y).bgWhite().white(' ');
  }
  
  // Draw the player
  terminal.moveTo(world.player.location.x + 1, world.player.location.y + 1).bgBlue().white(' P ');
  
  // Draw the actors (enemies, bullets, etc.)
  for (const actor of world.actors) {
    let color = 'green';
    let symbol = 'A';
    
    if (actor.type === A.actorType.ENEMY) {
      color = 'red';
      symbol = 'E';
    } else if (actor.type === A.actorType.BULLET) {
      color = 'yellow';
      symbol = '*';
    }
    
    terminal.moveTo(actor.location.x + 1, actor.location.y + 1)[`bg${color.charAt(0).toUpperCase() + color.slice(1)}`]().white(` ${symbol} `);
  }
  
  // Draw the empty grid
  for (let y = 1; y <= GRID_HEIGHT; y++) {
    for (let x = 1; x <= GRID_WIDTH; x++) {
      const isPlayer = world.player.location.x === x && world.player.location.y === y;
      const actor = world.actors.find((a: A.actor) => a.location.x === x && a.location.y === y);
      
      if (!isPlayer && !actor) {
        terminal.moveTo(x + 1, y).bgBlack().white(' ');
      }
    }
  }
  
  // Display game information
  terminal.moveTo(GRID_WIDTH + 4, 2).white('--- SPACE INVADERS ---');
  terminal.moveTo(GRID_WIDTH + 4, 4).white(`Remaining enemies: ${world.actors.filter(a => a.type === A.actorType.ENEMY).length}`);
  terminal.moveTo(GRID_WIDTH + 4, 5).white(`Player's health points: ${world.player.health}`);
  terminal.moveTo(GRID_WIDTH + 4, 7).white('Controls:');
  terminal.moveTo(GRID_WIDTH + 4, 8).white('← → : Move player');
  terminal.moveTo(GRID_WIDTH + 4, 9).white('SPACE : Shoot');
  terminal.moveTo(GRID_WIDTH + 4, 10).white('E : Add an enemy');
  terminal.moveTo(GRID_WIDTH + 4, 11).white('T : Send a tick');
  terminal.moveTo(GRID_WIDTH + 4, 12).white('CTRL+C : Quit');
}

// Handle keyboard input
terminal.on('key', (name: string, matches: string[], data: any) => {
  if (name === 'CTRL_C') {
    terminal.grabInput(false);
    terminal.clear();
    terminal.moveTo(1, 1).white('Thanks for playing!');
    process.exit();
  }
  
  // Horizontal player movement only
  if (name === 'LEFT') {
    world.player = world.player.send({ key: 'move', params: [{ x: -1, y: 0 }] }) || world.player;
  } else if (name === 'RIGHT') {
    world.player = world.player.send({ key: 'move', params: [{ x: 1, y: 0 }] }) || world.player;
  } else if (name === 'SPACE') {
    // Shoot a bullet
    world.player = world.player.send({ key: 'shoot', params: [] }) || world.player;
  } else if (name === 'E' || name === 'e') {
    // Add a random enemy
    const randomX = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const enemy = A.make_actor({ x: randomX, y: 1 }, null, 2, { x: 0, y: 0.2 }, A.actorType.ENEMY);
    world.include([enemy]);
  } else if (name === 'T' || name === 't') {
    // Manually advance time
    world = world.tick();
  }
  
  renderWorld(world);
});

// Function to constrain actors to the grid
function constrainToGrid(world: W.world): W.world {
  // Limit player to horizontal axis at the bottom of the screen
  const player = world.player;
  player.location.x = Math.max(1, Math.min(GRID_WIDTH, player.location.x));
  player.location.y = PLAYER_Y_POSITION; // Force player Y position
  
  // Handle other actors
  world.actors = world.actors.filter((actor: A.actor) => {
    // Remove actors that go outside the grid
    if (
      actor.location.x < 1 || 
      actor.location.x > GRID_WIDTH || 
      actor.location.y < 1 || 
      actor.location.y > GRID_HEIGHT
    ) {
      // Remove bullets and enemies that go off screen
      return false;
    }
    
    // If the actor is an enemy that has reached the player's level
    if (actor.type === A.actorType.ENEMY && actor.location.y >= PLAYER_Y_POSITION) {
      // Reduce player's health
      world.player = world.player.send({ key: 'collide', params: [] }) || world.player;
      return false; // Remove the enemy
    }
    
    return true;
  });
  
  return world;
}

// Check if the game is over
function isGameOver(world: W.world): boolean {
  return world.player.health <= 0;
}

// Function to display game over screen
function showGameOver() {
  terminal.clear();
  terminal.moveTo(Math.floor(GRID_WIDTH / 2) - 5, Math.floor(GRID_HEIGHT / 2)).white('GAME OVER');
  terminal.moveTo(Math.floor(GRID_WIDTH / 2) - 10, Math.floor(GRID_HEIGHT / 2) + 2).white('Press CTRL+C to quit');
}

// Main game loop
function gameLoop() {
  if (isGameOver(world)) {
    showGameOver();
    return;
  }
  
  world = constrainToGrid(world);
  renderWorld(world);
  world = world.tick(); // Automatically advance time
  
  // Random enemy addition
  if (Math.random() < 0.01 && world.actors.filter(a => a.type === A.actorType.ENEMY).length < 20) {
    const randomX = Math.floor(Math.random() * GRID_WIDTH) + 1;
    const enemy = A.make_actor({ x: randomX, y: 1 }, null, 2, { x: 0, y: 0.2 }, A.actorType.ENEMY);
    world.include([enemy]);
  }
  
  // Random enemy shooting
  world.actors.forEach(actor => {
    if (actor.type === A.actorType.ENEMY && Math.random() < 0.01) {
      actor.send({ key: 'shoot', params: [] });
    }
  });
  
  setTimeout(gameLoop, 200); // Game speed
}

// Initialize enemies and start the game
initializeEnemies();
gameLoop();