import * as A from '#src/actor.js';

function typeToDamage(t: A.actorType): number {
    switch (t) {
        case A.actorType.STONE:
            return 1;
        case A.actorType.SHOOTER:
            return 1;
        case A.actorType.SHOOTERBULLET:
            return 1;
        case A.actorType.BOSSBULLET:
            return 2;
        case A.actorType.BOSSBOMB:
            return 3;
        default:
            return 1;
    }
}
function make_player(p: A.position): A.actor {
    const playerCollide = (a: A.actor, t: A.actorType, currentActors: A.actor[]): A.actor => {
        if (t === A.actorType.POWERUP)
            return a.actions.heal(a, 1);
        if (t === A.actorType.STONE || t === A.actorType.SHOOTER
            || t === A.actorType.SHOOTERBULLET || t === A.actorType.BOSSBULLET
            || t === A.actorType.BOSSBOMB) {
            if (a.hasShield === true)
                return a;
            return a.actions.hit(a, typeToDamage(t));
        }
        if (t === A.actorType.SHIELD)
            return a.actions.setShield(a, true);
        if (t === A.actorType.FREEZE) {
            const frozen = currentActors.filter(
                (a: A.actor) => (a.type === A.actorType.SHOOTER || a.type === A.actorType.STONE)
            );
            a.contact({ key: "freeze", params: [] }, frozen);
            return a;
        }
        return a;
    };
    const player = A.make_actor(p, null, 10, undefined, A.actorType.PLAYER, '🚀', playerCollide);
    return player;
}

function make_stone(p: A.position): A.actor {
    const stoneCollide = (a: A.actor, t: A.actorType): A.actor => {
        if (t === A.actorType.PLAYER || t === A.actorType.PLAYERBULLET)
            return a.actions.hit(a, 1);
        return a;
    };
    const stone = A.make_actor(p, null, 3, { x: 0, y: 0.4 }, A.actorType.STONE, '🪨', stoneCollide);
    return stone;
}

function make_shooter(p: A.position): A.actor {
    const shooterCollide = (a: A.actor, t: A.actorType): A.actor => {
        if (t === A.actorType.PLAYER || t === A.actorType.PLAYERBULLET)
            return a.actions.hit(a, 1);
        return a;
    };
    const shooter = A.make_actor(p, null, 3, { x: 0, y: 0.3 }, A.actorType.SHOOTER, '👾', shooterCollide);
    return shooter;
}

function make_bullet(p: A.position, speed: A.speed, t: A.actorType): A.actor {
    const bulletCollide =
        (a: A.actor, ty: A.actorType): A.actor => {
            if (t === A.actorType.PLAYERBULLET) {
                if (ty === A.actorType.STONE || ty === A.actorType.BOSSBOMB || ty === A.actorType.BOSSBULLET || ty === A.actorType.BOSS || ty === A.actorType.SHOOTERBULLET || ty === A.actorType.SHOOTER)
                    return a.actions.hit(a, 1);
                return a;
            }
            else {
                if (ty === A.actorType.PLAYERBULLET || ty === A.actorType.PLAYER)
                    return a.actions.hit(a, 1);
                return a;
            }
        };
    let health;
    switch (t) {
        case A.actorType.BOSSBOMB:
            health = 20;
            break;
        case A.actorType.BOSSBULLET:
            health = 2;
            break;
        default:
            health = 1;
            break;

    }
    const icon = (t === A.actorType.BOSSBOMB) ? '💣​' : (t === A.actorType.PLAYERBULLET) ? "-" : "•";

    return A.make_actor(p, null, health, speed, t, icon, bulletCollide);
}

function make_powerup(p: A.position): A.actor {
    const collide = (a: A.actor, ty: A.actorType): A.actor => {
        switch (ty) {
            case (A.actorType.PLAYER):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const POWERUP = A.make_actor(p, null, 1, { x: 0, y: 0.4 }, A.actorType.POWERUP, '🧪', collide);
    return POWERUP;
}

function make_shield(p: A.position): A.actor {
    const collide = (a: A.actor, ty: A.actorType): A.actor => {
        switch (ty) {
            case (A.actorType.PLAYER):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const SHIELD = A.make_actor(p, null, 1, { x: 0, y: 0.4 }, A.actorType.SHIELD, '🛡️', collide);
    return SHIELD;
}

function make_freeze(p: A.position): A.actor {
    const collide = (a: A.actor, ty: A.actorType): A.actor => {
        switch (ty) {
            case (A.actorType.PLAYER):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const FREEZE = A.make_actor(p, null, 1, { x: 0, y: 0.4 }, A.actorType.FREEZE, '❄️', collide);
    return FREEZE;
}

function make_boss(p: A.position): A.actor {
    const collide = (a: A.actor, ty: A.actorType): A.actor => {
        switch (ty) {
            case (A.actorType.PLAYERBULLET):
                return a.actions.hit(a, 1);
            default:
                return a;
        }
    };
    const boss = A.make_actor(p, null, 20, { x: 0, y: 0 }, A.actorType.BOSS, '🦁', collide);
    return boss;
}

function make_boss_body(p: A.position) {
    const collide = (a: A.actor, ty: A.actorType): A.actor => {
        if (ty === A.actorType.PLAYERBULLET)
            return a.actions.hit(a, 1);
        return a;
    };
    const body = A.make_actor(p, null, 100, { x: 0, y: 0 }, A.actorType.BOSSBODY, '=', collide);
    return body;
}

function make_score(initialScore: number = 0): A.actor {
    const scoreActor = A.make_actor({ x: 0, y: 0 }, null, 1, { x: 0, y: 0 }, A.actorType.SCORE, "🎯");

    scoreActor.score = initialScore;

    scoreActor.actions.increment = (a: A.actor): A.actor => {
        const updatedScore = { ...a };
        updatedScore.score = (a.score ?? 0) + 1;
        return updatedScore;
    };

    scoreActor.update = (a: A.actor): A.actor => {
        return a;
    };

    return scoreActor;
}

export {
    make_player,
    make_stone,
    make_shooter,
    make_bullet,
    make_powerup,
    make_shield,
    make_freeze,
    make_boss,
    make_boss_body,
    make_score,
};