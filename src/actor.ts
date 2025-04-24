import { error } from "console";
import { TypePredicateKind } from "typescript";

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

type score = {
    total: number; // Actual score
    bosstime: boolean; // True if time to activate boss
    actions: { [key: string]: (s: score, ...rest: any) => score }; // Actions the score can perform
    update: (score: score) => score; // Function to update the actor's state
    transfer: (message: message) => score | void; // Function to process a message
    oldScore: score | null; // Stocks the previous score
    isBossDead?: boolean; // Indicates if the boss is dead
}

// Adds two positions together 
function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}


// Creates a new actor with the specified position, previous version, and health
function make_actor(p: position, oldVersion: actor | null, health: number = 10,
    v: speed = { x: 0, y: 0 }, type: actorType = actorType.ANY, i: string="O", customCollide?: (a: actor, ...rest: any) => actor): actor {
    const a: actor = {
        type: type,
        location: p, // Set initial position
        speed: v, // Set initial speed if provided
        actions: {},// Initialize empty action list

        icon : i, // 'O' if the icon is uninitialized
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
                if(updated === a){
                    return make_actor(a.location,a,a.health,a.speed,a.type);
                }else{
                    updated.oldVersion = a;
                }
                return updated;
            }

            // Otherwise, modify the update function based on the action received
            else if (action) {
                a.update = (oldActor: actor): actor => {
                    return  action(oldUpdate(oldActor), ...m.params);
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
    };

    // Move function: creates a new actor with an updated position
    const move = (a: actor, x:number, y:number): actor => {
        if (a.type === actorType.PLAYER)
            y = 0;
        return make_actor(position_add(a.location, {x:x,y:y}), a.oldVersion, a.health, a.speed, a.type , a.icon,a.actions.collide);
    };

    // Collide function: handles collision with another actor it ll be customized depeneding on actor type
    // if this custom collide is never initialized it will return 'a'
    // if(customCollide===undefined && (oldVersion===undefined || oldVersion?.actions.collide===undefined))
    //     throw new Error("collide function un initialized "+type);
    const collide = (customCollide)??(oldVersion?.actions.collide)??((a: actor):actor => {return a;});

    const shoot = (a: actor): actor => {
        // Create a bullet in front of the player
        const bulletPos = { x: a.location.x, y: a.location.y - 1 };
        const bullet = make_bullet(bulletPos, { x: 0, y: -1 }, actorType.PLAYERBULLET);

        // Use the create function to add the bullet to the world
        a.create(bullet);

        return a;
    };

    const heal = (a: actor,heals:number=1): actor => {
        const newHealth = Math.min(a.health + heals, 10);
        return make_actor(a.location, a.oldVersion, newHealth, a.speed, a.type , a.icon,a.actions.collide);
    };

    const hit = (a: actor,damage:number=1): actor => {
        const newHealth = a.health - damage;
        return make_actor(a.location, a.oldVersion, newHealth, a.speed, a.type , a.icon,a.actions.collide);
    };

    const freeze = (a: actor): actor => {
        if (a.type === actorType.STONE || a.type === actorType.SHOOTER) {
            return make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0 }, a.type , a.icon,a.actions.collide);
        }
        return a;
    };

    const unfreeze = (a: actor): actor => {
        if (a.type === actorType.STONE) {
            return make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0.4 }, a.type , a.icon,a.actions.collide);
        } else if (a.type === actorType.SHOOTER) {
            return make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0.3 }, a.type , a.icon,a.actions.collide);
        }
        return a;
    };

    const SetShield = (a: actor,b:boolean): actor => {
        const updatedPlayer = make_actor(a.location, a.oldVersion, a.health, a.speed, a.type , a.icon,a.actions.collide);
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

function typeToDamage(t:actorType):number{
    switch(t){
        case actorType.STONE:
            return 1;
        case actorType.SHOOTER:
            return 1;
        case actorType.SHOOTERBULLET:
            return 1;
        case actorType.BOSSBULLET: 
            return 2;
        case  actorType.BOSSBOMB:
            return 3;
        default:
            return 1;
    }
}
function make_player(p: position): actor {
    const playerCollide = (a: actor, t: actorType, currentActors: actor[]): actor => {
        if (t === actorType.POWERUP)
            return a.actions.heal(a, 1);
        if (t === actorType.STONE || t === actorType.SHOOTER 
            || t === actorType.SHOOTERBULLET || t === actorType.BOSSBULLET 
            || t === actorType.BOSSBOMB) {
            if (a.hasShield === true)
                return a;
            return a.actions.hit(a, typeToDamage(t));
        }
        if (t === actorType.SHIELD)
            return a.actions.setShield(a, true);
        if (t === actorType.FREEZE) {
            const frozen = currentActors.filter(
                (a: actor) => (a.type === actorType.SHOOTER || a.type === actorType.STONE)
            );
            a.contact({ key: "freeze", params: [] },frozen);
            return a;
        }
        return a;
    };
    const player = make_actor(p, null, 10, undefined, actorType.PLAYER, '🚀', playerCollide);
    return player;
}

function make_stone(p: position): actor {
    const stoneCollide = (a : actor,t:actorType): actor =>{
        if(t===actorType.PLAYER || t === actorType.PLAYERBULLET)
            return a.actions.hit(a,1);
        return a;
    };
    const stone = make_actor(p, null, 3, { x: 0, y: 0.4 }, actorType.STONE , '🪨',stoneCollide);
    return stone;
}

function make_shooter(p: position): actor {
    const shooterCollide = (a : actor,t:actorType): actor =>{
        if(t===actorType.PLAYER || t=== actorType.PLAYERBULLET)
            return a.actions.hit(a,1);
        return a;
    };
    const shooter = make_actor(p, null, 3, { x: 0, y: 0.3 }, actorType.SHOOTER , '👾',shooterCollide);
    return shooter;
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
    const icon = (t === actorType.BOSSBOMB) ? '💣​' : (t===actorType.PLAYERBULLET)? "-" : "•";

    return make_actor(p, null, health, speed, t , icon ,bulletCollide); 
}

function make_powerup(p: position): actor {
    const collide = (a: actor, ty: actorType): actor => {
        switch (ty) {
            case (actorType.PLAYER):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const POWERUP = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.POWERUP , '🧪',collide);
    return POWERUP;
}

function make_shield(p: position): actor {
    const collide = (a: actor, ty: actorType): actor => {
        switch (ty) {
            case (actorType.PLAYER):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const SHIELD = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.SHIELD , '🛡️',collide);
    return SHIELD;
}

function make_freeze(p: position): actor {
    const collide = (a: actor, ty: actorType): actor => {
        switch (ty) {
            case (actorType.PLAYER):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const FREEZE = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.FREEZE , '❄️',collide);
    return FREEZE;
}

function make_boss(p: position): actor {
    const collide = (a: actor, ty: actorType): actor => {
        switch (ty) {
            case (actorType.PLAYERBULLET):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const boss = make_actor(p , null , 20 , {x: 0 , y: 0} , actorType.BOSS , '🦁',collide);
    return boss;
}

function make_boss_body(p: position){
    const collide = (a: actor, ty: actorType): actor => {
        if (ty === actorType.PLAYERBULLET)
            return a.actions.hit(a, 1);
        return a;
    };
    const body = make_actor(p , null , 100 , {x: 0, y: 0} , actorType.BOSSBODY , '=',collide);
    return body;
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

// type score = {
//     total: number; // Actual score
//     bosstime: boolean; // True if time to activate boss
//     actions: { [key: string]: () => score }; // Actions the score can perform
//     update: (score: score) => score; // Function to update the actor's state
//     send: (message: message) => score | void; // Function to process a message
//     oldScore: score | null; // Stocks the previous score
//     isBossDead?: boolean; // Indicates if the boss is dead
// }

function make_score(total: number , oldScore: score | null , isBossDead: boolean = false): score{
    const s: score = {
        total: total,
        bosstime : (total > 600) ? true : false,
        oldScore : oldScore,
        actions : {},
        isBossDead : isBossDead,
        update: (oldScore: score): score => oldScore,

        transfer: (m: message) => {
            const oldUpdate = s.update;
            const k = m.key;
            const action = s.actions[k];
            // If the message is a "tick", update the actor and store the old version
            if (k === "tick") {
                const updated = oldUpdate(s); 
                if(updated === s){
                    return make_score(s.total , s);
                }else{
                    updated.oldScore = s;
                }
                return updated;
            }

            // Otherwise, modify the update function based on the action received
            else if (action) {
                s.update = (oldScore: score): score => {
                    return action(oldUpdate(oldScore), ...m.params);
                };
            }
            return undefined;
        },
    };

    const add = (s: score , total:number): score => {
        const newTotal = s.total + total;
        return make_score(newTotal , s);
    };

    const kill_boss = (s: score): score => {
        return make_score(s.total , s , true);
    };

    s.actions.add = add,
    s.actions.kill_boss = kill_boss;

    return s;
}

export {
    position,
    speed,
    message,
    actor,
    score,
    actorType,
    position_add,
    make_actor,
    make_stone,
    make_player,
    make_shooter,
    make_bullet,
    make_powerup,
    make_shield,
    make_freeze,
    make_boss,
    make_boss_body,
    make_score,
    count_type,
    revertActor,
};