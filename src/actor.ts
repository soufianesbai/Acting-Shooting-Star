// Define a position type with x and y coordinates
type position = { x: number, y: number };

// Define a velocity type (same structure as position but semantically different)
type velocity = { x: number, y: number };

// Define a message type with a key and parameters
type message = { key: string; params: any[] };

// Enum for actor types
enum actorType {
    PLAYER = 'Player',
    Stone = 'Stone',
    SHOOTER = 'Shooter',
    PlayerBullet = 'Player Bullet',
    ShooterBullet = 'Shooter Bullet',
    MagicPortion = 'Magic Portion',
    ShieldPortion = "Shield Portion",
    ShieldProtection= "Shield Protection",
    ANY = 'Any'
}

// Define the actor type and its properties and functions
type actor = {
    location: position; // Current position of the actor
    velocity: velocity; // Optional velocity of the actor
    actions: { [key: string]: (a: actor, ...rest: any) => actor }; // Actions the actor can perform
    update: (actor: actor) => actor; // Function to update the actor's state
    send: (message: message) => actor | void; // Function to process a message
    create: (actor: actor) => void; // Function to create a new actor
    oldVersion: actor | null; // Keeps track of the previous version of the actor
    health: number; // Health points of the actor
    isDead?: boolean; // Indicates if actor should be removed
    type: actorType; // Actor's type
    contact: (message: message, actors: actor[]) => void; // Send message to actors 
};

// Adds two positions together and returns the result
function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}

// Converts an array of parameters into a position
function paramToPosition(param: any[]): position {
    return { x: param[0], y: param[1] };
}

/**
 * Creates a new actor with the specified position, previous version, and health
 * 
 * @param p - The position of the actor
 * @param old - The previous version of the actor (for time travel)
 * @param health - The health points of the actor (default: 10)
 * @returns A new actor instance
 */
function make_actor(p: position, old: actor | null, health: number = 10, v: velocity = {x:0,y:0}, type: actorType=actorType.ANY): actor {
    const a: actor = {
        location: p, // Set initial position
        velocity: v, // Set initial velocity if provided
        actions: {},// Initialize empty action list

        // Function to update the actor
        update: (oldActor: actor): actor => oldActor,

        // Function to send a message to the actor
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];

            // If the message is a "tick", update the actor and store the old version
            if (k === "tick") {
                const updated: actor = a.update(a);
                return make_actor(updated.location, make_actor(a.location, a.oldVersion, a.health), updated.health,updated.velocity,a.type);
            }

            // Otherwise, modify the update function based on the action received
            else if (action) {
                a.update = (oldActor: actor): actor => {
                    // Special handling for move action to convert params to position
                    if (k === "move") {
                        return action(oldUpdate(oldActor), paramToPosition(m.params));
                    }
                    // For other actions, pass parameters directly
                    return action(oldUpdate(oldActor), ...m.params);
                };
            }
            return undefined;
        },

        oldVersion: old ?? null, // Store the previous version of the actor

        create: (actor: actor) => {
            return undefined;
        },

        health: health, // Set initial health
        isDead: health <= 0,

        type: type,

        // contact function: allows an actor to contact other actors
        contact: (message: message, actors: actor[]) => {
            actors.forEach(actor => {
                actor.send(message);
            });
        }
    };

    // Move function: creates a new actor with an updated position
    const move = (a: actor, movement: position): actor => {
        if (a.type === actorType.PLAYER)
            movement.y=0;
        return make_actor(position_add(a.location, movement), a.oldVersion, a.health,a.velocity, a.type);
    };

    // Collide function: handles collision with another actor
    const collide = (a: actor): actor => {
        // Reduce health on collision
        const newHealth = a.health - 1;

        // Mark the actor as dead
        if (newHealth <= 0) {
            const deadActor = make_actor(a.location, a, 0, a.velocity, a.type);
            deadActor.isDead = true;
            return deadActor; // Return the actor after collision
        }

        // Create a new actor at the new position with reduced health
        return make_actor(a.location, a.oldVersion, newHealth,a.velocity, a.type); // Return the updated actor
    };

    // Heal function: increases the actor's health
    const heal = (a: actor, amount: number): actor => {
        const newHealth = Math.min(a.health + 1, 10); //  playerHealth vaut au maximum 10
        return make_actor(a.location, a.oldVersion, newHealth, a.velocity, a.type); // Return healed actor
    };

    const freeze = (a: actor): actor => {
        if(a.type === actorType.Stone || a.type === actorType.SHOOTER){
            return make_actor(a.location, a.oldVersion, a.health,{x:0,y:0}, a.type);
        }
        return a;
    };

    const shoot = (a: actor): actor => {
        // Create a bullet in front of the player
        const bulletPos = { x: a.location.x, y: a.location.y - 1};
        const bullet = make_bullet(bulletPos, { x: 0, y: -1}, actorType.PlayerBullet);

        // Use the create function to add the bullet to the world
        a.create(bullet);

        return a;
    };
    
    // const placeShield = (a: actor): actor => {
    //     const shieldPos = { x: a.location.x, y: a.location.y + 1 };
    //     const shield = make_shield(shieldPos);
    //     a.create(shield);
    //     return a;
    // };

    // const moveShield = (p: position, player: actor): actor => {
    //     const shield = make_actor(p, null, 5, { x: 0, y: 0 }, actorType.SHIELD);
        
    //    make_enemy(playerActor, otherActoreld.actions.move = (s: actor): actor => {
    //         const newPos = {
    //             x: player.location.x,
    //             y: player.location.y + 1
    //         };
    //         return make_actor(newPos, s, s.health, s.velocity, s.type);
    //     };
        
    //     return shield;
    // }

    // Assign actions to the actor
    a.actions.freeze = freeze;
    a.actions.shoot = shoot;
    a.actions.move = move;
    a.actions.collide = collide;
    a.actions.heal = heal;
    // a.actions.placeShield = placeShield;
    return a;
}

function make_player(p: position): actor {
    const player = make_actor(p, null, 10,undefined,actorType.PLAYER);
    return player;
}

function make_stone(p: position): actor {
    const stone = make_actor(p, null,3,{ x: 0, y: 0.4 },actorType.Stone);
    return stone;
}

function make_shooter(p:position): actor {
    const shooter = make_actor(p , null , 3 , {x:0 , y:0.3} , actorType.SHOOTER)
    return shooter;
}

function make_bullet(p: position, velocity: velocity, t: actorType): actor {
    const bullet = make_actor(p, null, 1, velocity, t);    
    return bullet;
}

function make_magicPortion(p: position): actor {
    const POWERUP = make_actor(p, null, 1, { x: 0, y: 0.4 },actorType.MagicPortion);
    return POWERUP;
}

function make_shieldPortion(p: position): actor {
    const SHIELD = make_actor(p, null, 1, { x: 0, y: 0.4 },actorType.ShieldPortion);
    return SHIELD;
}

function make_shieldProtection(p: position): actor {
    const SHIELD = make_actor(p, null, 5, { x: 0, y: 0 },actorType.ShieldProtection);
    return SHIELD;
}

function count_type(actors: actor[], type: actorType) {
    const newFromType: actor[] = actors.filter((x) => x.type === type);
    return newFromType.length;
}

export {
    position,
    velocity,
    message,
    actor,
    actorType,
    count_type,
    position_add,
    make_actor,
    make_bullet,
    make_stone,
    make_player,
    paramToPosition,
    make_shieldProtection,
    make_shooter,
    make_magicPortion,
    make_shieldPortion,
};