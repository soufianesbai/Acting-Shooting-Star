// Define a position type with x and y coordinates
type position = { x: number, y: number };

// Define a speed type 
type speed = { x: number, y: number };

// Define a message type with a key and parameters
type message = { key: string; params: any[] };

// Enum for actor types
enum actorType {
    PLAYER = 'Player',
    STONE = 'Stone',
    SHOOTER = 'Shooter',
    PLAYERBULLET = 'Player Bullet',
    SHOOTERBULLET = 'Shooter Bullet',
    BOSS = 'Boss',
    BOSSBODY = 'Boss Body',
    BOSSBULLET = 'Boss Bullet',
    BOSSBOMB = 'Boss Bomb',
    POWERUP = 'Magic Portion',
    SHIELD = "Shield",
    FREEZE = "Freeze",
    ANY = 'Any'
}

// Define the actor type and its properties and functions
type actor = {
    type: actorType; // Actor's type
    location: position; // Current position of the actor
    speed: speed; // Optional speed of the actor
    actions: { [key: string]: (a: actor, ...rest: any) => actor }; // Actions the actor can perform
    update: (actor: actor) => actor; // Function to update the actor's state
    send: (message: message) => actor | void; // Function to process a message
    create: (actor: actor) => void; // Function to create a new actor
    contact: (message: message, actors: actor[]) => void; // Send message to actors 
    oldVersion: actor | null; // Keeps track of the previous version of the actor
    health: number; // Health points of the actor
    isDead?: boolean; // Indicates if actor should be removed
    hasShield?: boolean;
    icon: string;
};

// Adds two positions together 
function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}

// Converts an array of parameters into a position
function paramToPosition(param: any[]): position {
    return { x: param[0], y: param[1] };
}

// Creates a new actor with the specified position, previous version, and health
function make_actor(p: position, oldVersion: actor | null, health: number = 10,
    v: speed = { x: 0, y: 0 }, type: actorType = actorType.ANY , icon: string): actor {
    const a: actor = {
        type: type,
        location: p, // Set initial position
        speed: v, // Set initial speed if provided
        actions: {},// Initialize empty action list

        icon : icon,
        // Function to update the actor
        update: (oldActor: actor): actor => oldActor,

        // Function to send a message to the actor
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];

            if (k === "activateShield" && a.type === actorType.PLAYER) {
                a.hasShield = true;
                return a;
            }

            if (k === "deactivateShield" && a.type === actorType.PLAYER) {
                a.hasShield = false;
                return a;
            }

            // If the message is a "tick", update the actor and store the old version
            if (k === "tick") {
                const updated: actor = a.update(a);
                const newActor = make_actor(updated.location,
                    a, updated.health, updated.speed, a.type , icon);

                if (a.type === actorType.PLAYER) {
                    newActor.hasShield = a.hasShield;
                }

                return newActor;
            }

            // Otherwise, modify the update function based on the action received
            else if (action) {
                a.update = (oldActor: actor): actor => {
                    let updatedActor;
                    // Special handling for move action to convert params to position
                    if (k === "move") {
                        updatedActor = action(oldUpdate(oldActor), paramToPosition(m.params));
                    } else {
                        // For other actions, pass parameters directly
                        updatedActor = action(oldUpdate(oldActor), ...m.params);
                    }

                    if (a.type === actorType.PLAYER) {
                        updatedActor.hasShield = a.hasShield;

                        // Special handling for shield activation/deactivation
                        if (k === "activateShield") {
                            updatedActor.hasShield = true;
                        } else if (k === "deactivateShield") {
                            updatedActor.hasShield = false;
                        }
                    }

                    return updatedActor;
                };
            }
            return undefined;
        },

        create: (actor: actor) => {
            return actor;
        },

        // contact function: allows an actor to contact other actors
        contact: (message: message, actors: actor[]) => {
            actors.forEach(actor => {
                actor.send(message);
            });
        },

        oldVersion: oldVersion ?? null, // Store the previous version of the actor
        health: health, // Set initial health
        isDead: health <= 0,
        hasShield: type === actorType.PLAYER ? (oldVersion?.hasShield || false) : false,
    };

    // Move function: creates a new actor with an updated position
    const move = (a: actor, movement: position): actor => {
        if (a.type === actorType.PLAYER)
            movement.y = 0;
        return make_actor(position_add(a.location, movement), a, a.health, a.speed, a.type , icon);
    };

    // Collide function: handles collision with another actor
    const collide = (a: actor): actor => {
        if (a.type === actorType.PLAYER && a.hasShield) {
            return a;
        }

        // Reduce health on collision
        const newHealth = a.health - 1;

        // Mark the actor as dead
        if (newHealth <= 0) {
            const deadActor = make_actor(a.location, a, 0, a.speed, a.type , icon);
            deadActor.isDead = true;
            return deadActor; // Return the actor after collision
        }

        // Create a new actor at the new position with reduced health
        return make_actor(a.location, a, newHealth, a.speed, a.type , icon); // Return the updated actor
    };

    const shoot = (a: actor): actor => {
        // Create a bullet in front of the player
        const bulletPos = { x: a.location.x, y: a.location.y - 1 };
        const bullet = make_bullet(bulletPos, { x: 0, y: -1 }, actorType.PLAYERBULLET);

        // Use the create function to add the bullet to the world
        a.create(bullet);

        return a;
    };

    const heal = (a: actor): actor => {
        const newHealth = Math.min(a.health + 1, 10);
        return make_actor(a.location, a, newHealth, a.speed, a.type , icon);
    };

    const freeze = (a: actor): actor => {
        if (a.type === actorType.STONE || a.type === actorType.SHOOTER) {
            return make_actor(a.location, a, a.health, { x: 0, y: 0 }, a.type , icon);
        }
        return a;
    };

    const unfreeze = (a: actor): actor => {
        if (a.type === actorType.STONE) {
            return make_actor(a.location, a, a.health, { x: 0, y: 0.4 }, a.type , icon);
        } else if (a.type === actorType.SHOOTER) {
            return make_actor(a.location, a, a.health, { x: 0, y: 0.3 }, a.type , icon);
        }
        return a;
    };

    const activateShield = (a: actor): actor => {
        const updatedPlayer = make_actor(a.location, a, a.health, a.speed, a.type , icon);
        updatedPlayer.hasShield = true;
        return updatedPlayer;
    };

    const deactivateShield = (a: actor): actor => {
        const updatedPlayer = make_actor(a.location, a, a.health, a.speed, a.type , icon);
        updatedPlayer.hasShield = false;
        return updatedPlayer;
    };

    // Assign actions to the actor
    a.actions.move = move;
    a.actions.collide = collide;
    a.actions.heal = heal;
    a.actions.freeze = freeze;
    a.actions.unfreeze = unfreeze;
    a.actions.shoot = shoot;
    a.actions.activateShield = activateShield;
    a.actions.deactivateShield = deactivateShield;

    return a;
}

function make_player(p: position): actor {
    const player = make_actor(p, null, 10, undefined, actorType.PLAYER , '🚀');
    return player;
}

function make_stone(p: position): actor {
    const stone = make_actor(p, null, 3, { x: 0, y: 0.4 }, actorType.STONE , '🪨');
    return stone;
}

function make_shooter(p: position): actor {
    const shooter = make_actor(p, null, 3, { x: 0, y: 0.3 }, actorType.SHOOTER , '👾');
    return shooter;
}

function make_bullet(p: position, speed: speed, t: actorType): actor {
    if (t === actorType.PLAYERBULLET){
        const bullet = make_actor(p, null, 1, speed, t , "'");
        return bullet;
    }
    else{
        const bullet = make_actor(p, null, 1, speed, t , "•");
        return bullet;
    }
}

function make_boss_bullet(p:position): actor {
    const bull = make_actor(p , null , 4 , {x: 0 , y: 0.8} , actorType.BOSSBULLET , '|');
    return bull;
}

function make_powerup(p: position): actor {
    const POWERUP = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.POWERUP , '🧪');
    return POWERUP;
}

function make_shield(p: position): actor {
    const SHIELD = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.SHIELD , '🛡️');
    return SHIELD;
}

function make_freeze(p: position): actor {
    const FREEZE = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.FREEZE , '❄️');
    return FREEZE;
}

function make_boss(p: position): actor {
    const boss = make_actor(p , null , 20 , {x: -0.2 | 0.2 , y: 0} , actorType.BOSS , '🦁');
    return boss;
}

function make_boss_body(p: position){
    const body = make_actor(p , null , 100 , {x: -0.2 | 0.2 , y: 0} , actorType.BOSSBODY , '=');
    return body;
}

function make_boss_bomb(p: position): actor {
    const bomb = make_actor(p , null , 20 , {x: 0 , y: 0.8} , actorType.BOSSBOMB , '💣​');
    return bomb;
}

function count_type(actors: actor[], type: actorType): number {
    const newFromType: actor[] = actors.filter((x) => x.type === type);
    return newFromType.length;
}

function revertActor(a: actor, steps: number): actor {
    if (steps <= 0 || a.oldVersion === null) {
        return a;
    }

    let current = a;
    while (steps > 0 && current.oldVersion !== null) {
        current = current.oldVersion;
        steps--;
    }
    return current;
}

export {
    position,
    speed,
    message,
    actor,
    actorType,
    position_add,
    make_actor,
    make_stone,
    make_player,
    make_shooter,
    make_bullet,
    make_boss_bullet,
    make_boss_bomb,
    make_powerup,
    make_shield,
    make_freeze,
    make_boss,
    make_boss_body,
    count_type,
    revertActor,
};