import * as A from '#src/actor.js';

function typeToDamage(t: A.actorType): number {
    switch (t) {
        case actorType.STONE:
            return 1;
        case actorType.SHOOTER:
            return 1;
        case actorType.SHOOTERBULLET:
            return 1;
        case actorType.BOSSBULLET:
            return 2;
        case actorType.BOSSBOMB:
            return 3;
        default:
            return 1;
    }
}
function make_player(p: position): A.actor {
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
            a.contact({ key: "freeze", params: [] }, frozen);
            return a;
        }
        return a;
    };
    const player = make_actor(p, null, 10, undefined, actorType.PLAYER, '🚀', playerCollide);
    return player;
}

function make_stone(p: position): actor {
    const stoneCollide = (a: actor, t: actorType): actor => {
        if (t === actorType.PLAYER || t === actorType.PLAYERBULLET)
            return a.actions.hit(a, 1);
        return a;
    };
    const stone = make_actor(p, null, 3, { x: 0, y: 0.4 }, actorType.STONE, '🪨', stoneCollide);
    return stone;
}

function make_shooter(p: position): actor {
    const shooterCollide = (a: actor, t: actorType): actor => {
        if (t === actorType.PLAYER || t === actorType.PLAYERBULLET)
            return a.actions.hit(a, 1);
        return a;
    };
    const shooter = make_actor(p, null, 3, { x: 0, y: 0.3 }, actorType.SHOOTER, '👾', shooterCollide);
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
    const icon = (t === actorType.BOSSBOMB) ? '💣​' : (t === actorType.PLAYERBULLET) ? "-" : "•";

    return make_actor(p, null, health, speed, t, icon, bulletCollide);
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
    const POWERUP = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.POWERUP, '🧪', collide);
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
    const SHIELD = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.SHIELD, '🛡️', collide);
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
    const FREEZE = make_actor(p, null, 1, { x: 0, y: 0.4 }, actorType.FREEZE, '❄️', collide);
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
    const boss = make_actor(p, null, 20, { x: 0, y: 0 }, actorType.BOSS, '🦁', collide);
    return boss;
}

function make_boss_body(p: position) {
    const collide = (a: actor, ty: actorType): actor => {
        if (ty === actorType.PLAYERBULLET)
            return a.actions.hit(a, 1);
        return a;
    };
    const body = make_actor(p, null, 100, { x: 0, y: 0 }, actorType.BOSSBODY, '=', collide);
    return body;
}

function count_type(actors: actor[], type: actorType): number {
    const newFromType: actor[] = actors.filter((x) => x.type === type);
    return newFromType.length;
}

function make_score(initialScore: number = 0): actor {
    const scoreActor = make_actor({ x: 0, y: 0 }, null, 1, { x: 0, y: 0 }, actorType.SCORE, "🎯");

    scoreActor.score = initialScore;

    scoreActor.actions.increment = (a: actor): actor => {
        const updatedScore = { ...a };
        updatedScore.score = (a.score ?? 0) + 1;
        return updatedScore;
    };

    scoreActor.update = (a: actor): actor => {
        return a;
    };

    return scoreActor;
}