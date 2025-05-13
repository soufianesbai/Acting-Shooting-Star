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
    SCORE = "Score",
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
    score: number;
};

// Adds two positions together 
function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}

// Creates a new actor with the specified position, previous version, and health
function make_actor(p: position, oldVersion: actor | null, health: number = 10,
    v: speed = { x: 0, y: 0 }, type: actorType = actorType.ANY, i: string = "O", customCollide?: (a: actor, ...rest: any) => actor): actor {
    const a: actor = {
        type: type,
        location: p, // Set initial position
        speed: v, // Set initial speed if provided
        actions: {},// Initialize empty action list

        icon: i, // 'O' if the icon is uninitialized
        // Function to update the actor
        update: (oldActor: actor): actor => oldActor,

        // Function to send a message to the actor
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];

            // If the message is a "tick", update the actor and store the old version
            if (k === "tick") {
                const updated = oldUpdate(a);
                if (updated === a) {
                    return make_actor(a.location, a, a.health, a.speed, a.type);
                } else {
                    updated.oldVersion = a;
                }
                return updated;
            }

            // Otherwise, modify the update function based on the action received
            else if (action) {
                a.update = (oldActor: actor): actor => {
                    return action(oldUpdate(oldActor), ...m.params);
                };
            }
            return undefined;
        },

        create: (actor: actor) => {
            return;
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
        score: 0,
    };

    // Move function: creates a new actor with an updated position
    const move = (a: actor, x: number, y: number): actor => {
        if (a.type === actorType.PLAYER)
            y = 0;
        return make_actor(position_add(a.location, { x: x, y: y }), a.oldVersion, a.health, a.speed, a.type, a.icon, a.actions.collide);
    };

    // Collide function: handles collision with another actor it ll be customized depeneding on actor type
    // if this custom collide is never initialized it will return 'a'
    // if(customCollide===undefined && (oldVersion===undefined || oldVersion?.actions.collide===undefined))
    //     throw new Error("collide function un initialized "+type);
    const collide = (customCollide) ?? (oldVersion?.actions.collide) ?? ((a: actor): actor => { return a; });

    const shoot = (a: actor): actor => {
        const bulletPos = { x: a.location.x, y: a.location.y - 1 };
        const bullet = make_bullet(bulletPos, { x: 0, y: -1 }, actorType.PLAYERBULLET);
        a.create(bullet);
        return a;
    };
    
    const heal = (a: actor, heals: number = 1): actor => {
        const newHealth = Math.min(a.health + heals, 10);
        return make_actor(a.location, a.oldVersion, newHealth, a.speed, a.type, a.icon, a.actions.collide);
    };
    
    const hit = (a: actor, damage: number = 1): actor => {
        const newHealth = a.health - damage;
        return make_actor(a.location, a.oldVersion, newHealth, a.speed, a.type, a.icon, a.actions.collide);
    };
    
    const freeze = (a: actor): actor => {
        if (a.type === actorType.STONE || a.type === actorType.SHOOTER) {
            return make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0 }, a.type, a.icon, a.actions.collide);
        }
        return a;
    };
    
    const unfreeze = (a: actor): actor => {
        if (a.type === actorType.STONE) {
            return make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0.4 }, a.type, a.icon, a.actions.collide);
        } else if (a.type === actorType.SHOOTER) {
            return make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0.3 }, a.type, a.icon, a.actions.collide);
        }
        return a;
    };
    
    const SetShield = (a: actor, b: boolean): actor => {
        const updatedPlayer = make_actor(a.location, a.oldVersion, a.health, a.speed, a.type, a.icon, a.actions.collide);
        updatedPlayer.hasShield = b;
        return updatedPlayer;
    };
    
    // Assign actions to the actor
    a.actions.move = move;
    a.actions.collide = collide;
    a.actions.heal = heal;
    a.actions.hit = hit;
    a.actions.freeze = freeze;
    a.actions.unfreeze = unfreeze;
    a.actions.shoot = shoot;
    a.actions.setShield = SetShield;

    return a;
}

function make_bullet(p: position, speed: speed, t: actorType): actor {
    const bulletCollide =
        (a: actor, ty: actorType): actor => {
            if (t === actorType.PLAYERBULLET) {
                if (ty === actorType.STONE || ty === actorType.BOSSBOMB || ty === actorType.BOSSBULLET || ty === actorType.BOSS || ty === actorType.SHOOTERBULLET || ty === actorType.SHOOTER)
                    return a.actions.hit(a, 1);
                return a;
            }
            else {
                if (ty === actorType.PLAYERBULLET || ty === actorType.PLAYER)
                    return a.actions.hit(a, 1);
                return a;
            }
        };
    let health;
    switch (t) {
        case actorType.BOSSBOMB:
            health = 20;
            break;
        case actorType.BOSSBULLET:
            health = 2;
            break;
        default:
            health = 1;
            break;

    }
    const icon = (t === actorType.BOSSBOMB) ? '💣​' : (t === actorType.PLAYERBULLET) ? "-" : "•";

    return make_actor(p, null, health, speed, t, icon, bulletCollide);
}

function count_type(actors: actor[], type: actorType): number {
    const newFromType: actor[] = actors.filter((x) => x.type === type);
    return newFromType.length;
}

export {
    position,
    speed,
    message,
    actor,
    actorType,
    position_add,
    make_actor,
    count_type,
};