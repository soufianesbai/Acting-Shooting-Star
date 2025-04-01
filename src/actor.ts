// Define a position type with x and y coordinates
type position = { x: number, y: number };

// Define a velocity type
type velocity = { x: number, y: number };

// Define a message type with a key and parameters
type message = { key: string; params: any[] };

// Enum for actor types
enum actorType {
    PLAYER = 'Player',
    ENEMY = 'Enemy',
    BULLET = 'Bullet',
    ANY = 'Any'
}

// Define the actor type and its properties and functions
type actor = {
    location: position; // Current position of the actor
    velocity?: velocity; // Optional velocity of the actor
    actions: { [key: string]: (a: actor, ...rest: any) => actor }; // Actions the actor can perform
    update: (actor: actor) => actor; // Function to update the actor's state
    send: (message: message) => actor | void; // Function to process a message
    create: (actor: actor) => void; // Function to create a new actor
    oldVersion: actor | null; // Keeps track of the previous version of the actor
    health: number; // Health points of the actor
    isDead?: boolean; // Indicates if actor should be removed
    type: actorType; // Actor's type
    contact: (message: message, actors: actor[]) => void; //send message to actors 
};

// Adds two positions together and returns the result
function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}

// Converts an array of parameters into a position
function paramToPosition(param: any[]): position {
    return { x: param[0], y: param[1] };
}

// Apply a velocity to a position
function apply_velocity(p: position, v: velocity): position {
    return {
        x: p.x + v.x,
        y: p.y + v.y
    };
}

/**
 * Creates a new actor with the specified position, previous version, and health
 * 
 * @param p - The position of the actor
 * @param oldVersion - The previous version of the actor (for time travel)
 * @param options - Optional parameters (health, velocity)
 * @param type - The type of actor to create (PLAYER, ENEMY, BULLET, ANY)
 * @returns A new actor instance of the specified type
 */
function make_actor(p: position, oldVersion: actor | null, health: number = 10, velocity?: velocity, type: actorType = actorType.ANY): actor {
    const h = health ?? (type === actorType.ENEMY ? 3 : type === actorType.BULLET ? 1 : 10);
    const v = velocity ?? (
        type === actorType.ENEMY ? { x: 0, y: -1 } :
            type === actorType.BULLET ? { x: 0, y: 1 } :
                { x: 0, y: 0 }
    );

    const a: actor = {
        location: p, // Set initial position
        velocity: v, // Set initial velocity if provided
        health: h, // Set initial health
        isDead: health <= 0, 
        type: type, // Actor's type
        actions: {},// Initialize empty action list

        // Function to update the actor
        update: (oldActor: actor): actor => {
            // if the actor has a velocity, we move it automatically
            if (oldActor.velocity && (oldActor.velocity.x !== 0 || oldActor.velocity.y !== 0)) {
                return make_actor(
                    apply_velocity(oldActor.location, oldActor.velocity),
                    oldActor.oldVersion,
                    oldActor.health,
                    oldActor.velocity,
                    oldActor.type
                );
            }
            return oldActor;
        },

        // Function to send a message to the actor
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];

            // If the message is a "tick", update the actor and store the old version
            if (k === "tick") {
                const updated: actor = a.update(a);
                return make_actor(updated.location, make_actor(a.location, a.oldVersion, a.health), updated.health, a.velocity ?? { x: 0, y: 0 }, a.type);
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
                return undefined; // Return nothing if it's not a "tick"
            } else {
                // Action not found - return undefined explicitly
                return undefined;
            }
        },

        oldVersion: oldVersion ?? null, // Store the previous version of the actor

        create: (actor: actor) => {
            return undefined;
        },

        // contact function: allows an actor to contact other actors
        contact: (message: message, actors: actor[]) => {
            actors.forEach(actor => {
                actor.send(message);
            });
        }
    };

    // Move function: creates a new actor with an updated position
    const move = (a: actor, movement: position): actor => {
        // Apply player-specific movement restrictions (only horizontal)
        if (a.type === actorType.PLAYER) {
            movement.y = 0;
        }
        return make_actor(position_add(a.location, movement), a.oldVersion, a.health, a.velocity, a.type);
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
        return make_actor(a.location, a.oldVersion, newHealth, a.velocity, a.type); // Return the updated actor
    };

    // Heal function: increases the actor's health
    const heal = (a: actor, amount: number): actor => {
        const newHealth = Math.min(a.health + amount, 10); // Cap health at 10
        return make_actor(a.location, a.oldVersion, newHealth, a.velocity, a.type); // Return healed actor
    };

    const freeze = (a: actor): actor => {
        return make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0 }, a.type);
    };

    const shoot = (a: actor): actor => {
        // Create a bullet in front of the player
        const bulletPos = { x: a.location.x, y: a.location.y + 1 };
        const bullet = make_actor(bulletPos, null, 3, { x: 0, y: -1 }, actorType.BULLET);

        // Use the create function to add the bullet to the world
        a.create(bullet);

        return a;
    };
    
    const randomMove = (a: actor): actor => {
        if (Math.random() < 0.1) {
            const direction = Math.random() < 0.5 ? -1 : 1;
            const newPos = position_add(a.location, { x: direction, y: 0 });
            return make_actor(newPos, a.oldVersion, a.health, a.velocity, a.type);
        }
        return a;
    };

    const randomShoot = (a: actor): actor => {
        if (Math.random() < 0.05) {
            const bulletPos = { x: a.location.x, y: a.location.y - 1 };
            const bullet = make_actor(bulletPos, null, 3, { x: 0, y: -1 }, actorType.BULLET);
            a.create(bullet);
        }
        return a;
    };

    // Assign common actions to all actor types
    a.actions.move = move;
    a.actions.collide = collide;
    a.actions.heal = heal;
    a.actions.freeze = freeze;

    // Assign type-specific actions
    if (type === actorType.PLAYER || type === actorType.ENEMY) {
        a.actions.shoot = shoot;
    }

    // Optional features to be taken into consideration after testing the initial version
    if (type === actorType.ENEMY) {
        a.actions.randomMove = randomMove;
        a.actions.randomShoot = randomShoot
    }

    return a;
}

function count_type(actors: actor[], type: actorType) {
    const newFromType: actor[] = actors.filter((x) => x.type === type);
    return newFromType.length;
}


function move_enemies(actors: actor[])
{
    actors.forEach(actor => {
        actor.send({ key: 'move' , params: [0 , 1]})
    })
    actors.forEach(actor => {
        actor.send({ key: 'tick' , params: []})
    })
}

export {
    position,
    velocity,
    message,
    actor,
    actorType,
    paramToPosition,
    count_type,
    position_add,
    make_actor,
};