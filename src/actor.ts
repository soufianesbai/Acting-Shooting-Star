import { isJSDocReadonlyTag } from "typescript";

// Define a position type with x and y coordinates
type position = { x: number, y: number };

// Define a message type with a key and parameters
type message = { key: string; params: any[] };

// Define the actor type and its properties and functions
type actor = {
    location: position; // Current position of the actor
    actions: { [key: string]: (a: actor, ...rest: any) => actor }; // Actions the actor can perform
    update: (actor: actor) => actor; // Function to update the actor's state
    send: (message: message) => actor | void; // Function to process a message
    create: (actor: actor) => void; // Function to create a new actor
    oldVersion: actor | null; // Keeps track of the previous version of the actor
    health: number; // Health points of the actor
    isDead?: boolean; // Indicates if actor should be removed
};

// We don't need the whole previous version of the enemy, the prev position would be enough since we will just update the position
type enemy = {
    location: position;
    health: number;
    isDead?: boolean;
}

type bullet = {
    location: position;
    health: number;
    isDead?: boolean;
    isActorBullet?: boolean;
}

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
function make_actor(p: position, old: actor | null, health: number = 10): actor {
    const a: actor = {
        location: p, // Set initial position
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
                return make_actor(updated.location, make_actor(a.location, a.oldVersion, a.health), updated.health);
            }

            // Otherwise, modify the update function based on the action received
            else if (action) {
                a.update = (oldActor: actor): actor => {
                    // Adapter les paramètres en fonction du type d'action
                    if (k === "move") {
                        return action(oldUpdate(oldActor), paramToPosition(m.params));
                    } else if (k === "heal") {
                        // Pour heal, on passe directement le montant de healing
                        return action(oldUpdate(oldActor), m.params[0]);
                    } else if (k === "collide") {
                        // Pour collide, on passe directement l'autre acteur
                        return action(oldUpdate(oldActor), m.params[0]);
                    } else if (k === "attack") {
                        // Pour attack, on passe la cible
                        return action(oldUpdate(oldActor), m.params[0]);
                    } else {
                        // Pour les autres cas, on passe les paramètres tels quels
                        return action(oldUpdate(oldActor), ...m.params);
                    }
                };
                return undefined; // Return nothing if it's not a "tick"
            } else {
                // Action not found - return undefined explicitly
                return undefined;
            }
        },

        oldVersion: old ?? null, // Store the previous version of the actor

        create: (actor: actor) => {
            return undefined;
        },

        health: health, // Set initial health
        isDead: health <= 0,
    };

    // Move function: creates a new actor with an updated position
    const move = (a: actor, movement: position): actor => {
        return make_actor(position_add(a.location, movement), a.oldVersion, a.health);
    };

    // Collide function: handles collision with another actor
    const collide = (a: actor, otherActor: actor): actor => {
        // Reduce health on collision
        const newHealth = a.health - 1;

        // Mark the actor as dead
        if (newHealth <= 0) {
            const deadActor = make_actor(a.location, a, 0);
            deadActor.isDead = true;
            return deadActor; // Return the actor after collision
        }

        // Create a new actor at the new position with reduced health
        return make_actor(a.location, a.oldVersion, newHealth); // Return the updated actor
    };

    // Heal function: increases the actor's health
    const heal = (a: actor, amount: number): actor => {
        const newHealth = Math.min(a.health + amount, 10); // Cap health at 10
        return make_actor(a.location, a.oldVersion, newHealth); // Return healed actor
    };

    // Attack function: allows an actor to attack another actor
    const attack = (a: actor, target: actor): actor => {//autre version au dessous
        // To be implemented when we develop the bullet version
        return a;
    };

    // Assign actions to the actor
    a.actions.move = move;
    a.actions.collide = collide;
    a.actions.attack = attack;
    a.actions.heal = heal;

    return a;
}

function make_enemy(p: position , health: number=2)
{
    const e : enemy = {
        location: p,
        health: health,
        isDead: false,
        };
    return e;
}

function move_enemy(enemy : enemy)
{
    const e : enemy = make_enemy(position_add(enemy.location , { x : 0 , y : -1 }) , enemy.health);
    return e;
}

function shoot_enemy(enemy : enemy)
{
    const e : enemy = make_enemy(enemy.location , enemy.health - 1);
    if ( e.health <=0 )
    {
        e.isDead = true;
    }
    return e;
}

// function attack(element : actor | enemy)
// {
//     if (element is actor)
//     {
//         make_bullet(element.position); The bullet by default goes up directly
//     }
//     else
//     {
//         make_bullet(element.position); The bullet goes down by default directly
//     }
// }

export {
    make_actor,
    make_enemy,
    move_enemy,
    shoot_enemy,
    position,
    message,
    actor,
    enemy,
    bullet,
};
