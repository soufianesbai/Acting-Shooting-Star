import * as A from '#src/actor.js';
import * as C from '#src/caracters.js';

const shoot = (a: A.actor): A.actor => {
    // Create a bullet in front of the player
    const bulletPos = { x: a.location.x, y: a.location.y - 1 };
    const bullet = C.make_bullet(bulletPos, { x: 0, y: -1 }, A.actorType.PLAYERBULLET);

    // Use the create function to add the bullet to the world
    a.create(bullet);

    return a;
};

const heal = (a: A.actor, heals: number = 1): A.actor => {
    const newHealth = Math.min(a.health + heals, 10);
    return A.make_actor(a.location, a.oldVersion, newHealth, a.speed, a.type, a.icon, a.actions.collide);
};

const hit = (a: A.actor, damage: number = 1): A.actor => {
    const newHealth = a.health - damage;
    return A.make_actor(a.location, a.oldVersion, newHealth, a.speed, a.type, a.icon, a.actions.collide);
};

const freeze = (a: A.actor): A.actor => {
    if (a.type === A.actorType.STONE || a.type === A.actorType.SHOOTER) {
        return A.make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0 }, a.type, a.icon, a.actions.collide);
    }
    return a;
};

const unfreeze = (a: A.actor): A.actor => {
    if (a.type === A.actorType.STONE) {
        return A.make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0.4 }, a.type, a.icon, a.actions.collide);
    } else if (a.type === A.actorType.SHOOTER) {
        return A.make_actor(a.location, a.oldVersion, a.health, { x: 0, y: 0.3 }, a.type, a.icon, a.actions.collide);
    }
    return a;
};

const SetShield = (a: A.actor, b: boolean): A.actor => {
    const updatedPlayer = A.make_actor(a.location, a.oldVersion, a.health, a.speed, a.type, a.icon, a.actions.collide);
    updatedPlayer.hasShield = b;
    return updatedPlayer;
};