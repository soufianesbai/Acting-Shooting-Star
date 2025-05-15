// import * as Ac from '#src/actor.js';
// import * as At from '#src/attributes.js';
// import * as B from '#src/actions.js';

// function typeToDamage(t: At.actorType): number {
//     switch (t) {
//         case At.actorType.STONE:
//             return 1;
//         case At.actorType.SHOOTER:
//             return 1;
//         case At.actorType.SHOOTERBULLET:
//             return 1;
//         case At.actorType.BOSSBULLET:
//             return 2;
//         case At.actorType.BOSSBOMB:
//             return 3;
//         default:
//             return 1;
//     }
// }
// function make_player(p: At.Position): Ac.Actor {
//     const playerCollide = (a: Ac.Actor, t: At.actorType, currentActors: Ac.Actor[]): Ac.Actor => {
//         if (t === At.actorType.POWERUP)
//             return a.attributes.actions.heal(a, 1);
//         if (t === At.actorType.STONE || t === At.actorType.SHOOTER
//             || t === At.actorType.SHOOTERBULLET || t === At.actorType.BOSSBULLET
//             || t === At.actorType.BOSSBOMB) {
//             if (a.attributes.hasShield === true)
//                 return a;
//             return a.attributes.actions.hit(a, typeToDamage(t));
//         }
//         if (t === At.actorType.SHIELD)
//             return a.attributes.actions.setShield(a, true);
//         if (t === At.actorType.FREEZE) {
//             const frozen = currentActors.filter(
//                 (a: Ac.Actor) => (a.attributes.type === At.actorType.SHOOTER || a.attributes.type === At.actorType.STONE)
//             );
//             a.contact({ key: "freeze", params: [] }, frozen);
//             return a;
//         }
//         return a;
//     };
//     const actions : At.Actions<Ac.Actor> = {
//         shoot : B.shoot,
//         heal : B.heal,
//         hit : B.hit,
//         setshield : B.setShield,
//         collide : playerCollide,
//         move : B.move
//     };

//     const att : At.Attributes<Ac.Actor> = At.make_attribute({
//         t: At.actorType.PLAYER,
//         p:p,
//         health : At.health(At.actorType.PLAYER),
//         hasShield :false,
//         a:actions
//     });
//     const player = Ac.make_actor(att,null);
//     return player;
// }

// function make_stone(p: At.Position): Ac.Actor {
//     const stoneCollide = (a: Ac.Actor, t: At.actorType): Ac.Actor => {
//         if (t === At.actorType.PLAYER || t === At.actorType.PLAYERBULLET)
//             return a.attributes.actions.hit(a, 1);
//         return a;
//     };

//     const actions : At.Actions<Ac.Actor> = {
//         hit : B.hit,
//         collide : stoneCollide,
//         freeze: B.freeze,
//         move : B.move
//     };

//     const att : At.Attributes<Ac.Actor> = At.make_attribute({
//         t: At.actorType.STONE,
//         p:p,
//         health : At.health(At.actorType.STONE),
//         speed : At.speed(At.actorType.STONE),
//         a:actions,
//         isDead : false
//     });
//     const stone = Ac.make_actor(att,null);
//     return stone;
// }

// function make_foe(p: At.Position,t:At.actorType): Ac.Actor {
//     const foeCollide = (a: Ac.Actor, ty: At.actorType): Ac.Actor => {
//         if (ty === At.actorType.PLAYER || ty === At.actorType.PLAYERBULLET)
//             return a.attributes.actions.hit(a, 1);
//         return a;
//     };
//     const actions : At.Actions<Ac.Actor> = {
//         hit : B.hit,
//         shoot: B.shoot,
//         freeze : B.freeze,
//         collide : foeCollide,
//         move : B.move
//     };
//     const att : At.Attributes<Ac.Actor> = At.make_attribute({
//         t: t,
//         p:p,
//         health : At.health(t),
//         speed : At.speed(t),
//         a:actions,
//         isDead: false,
//     });
//     const shooter = Ac.make_actor(att,null);
//     return shooter;
// }

// function make_bullet(p: At.Position, t: At.actorType): Ac.Actor {
//     const bulletCollide =
//         (a: Ac.Actor, ty: At.actorType): Ac.Actor => {
//             if (t === At.actorType.PLAYERBULLET) {
//                 if (ty === At.actorType.STONE || ty === At.actorType.BOSSBOMB || ty === At.actorType.BOSSBULLET || ty === At.actorType.BOSS || ty === At.actorType.SHOOTERBULLET || ty === At.actorType.SHOOTER)
//                     return a.attributes.actions.hit(a,1);
//                 return a;
//             }
//             else {
//                 if (ty === At.actorType.PLAYERBULLET || ty === At.actorType.PLAYER)
//                     return a.attributes.actions.hit(a,1);
//                 return a;
//             }
//         };
//     const actions : At.Actions<Ac.Actor> = {
//         hit : B.hit,
//         collide : bulletCollide,
//         move : B.move
//     };
//     const att : At.Attributes<Ac.Actor> = At.make_attribute({
//         t: t,
//         p:p,
//         health : At.health(t),
//         speed : At.speed(t),
//         a:actions,
//         isDead: false
//     });
//     return Ac.make_actor(att, null);
// }

// function make_potion(p: At.Position, t:At.actorType): Ac.Actor {
//     const collide = (a: Ac.Actor, ty: At.actorType): Ac.Actor => {
//         switch (ty) {
//             case (At.actorType.PLAYER):
//                 return Ac.make_actor(a.attributes.kill(),a.oldVersion);
//             default:
//                 return a;
//         }
//     };
//     const actions : At.Actions<Ac.Actor> = {
//         collide : collide,
//         move : B.move,
//     };

//     const att : At.Attributes<Ac.Actor> = At.make_attribute({
//         t: t,
//         p:p,
//         speed : At.speed(t),
//         a:actions,
//         isDead: false
//     });

//     return Ac.make_actor(att, null);
// }


// function make_score(initialScore: number = 0): Ac.Actor {

//     const increment = (a: Ac.Actor): Ac.Actor => {
//         return Ac.make_actor(a.attributes.incScore(),a.oldVersion);
//     };

//     const actions : At.Actions<Ac.Actor> = {
//         increment : increment,
//     };

//     const att : At.Attributes<Ac.Actor> = At.make_attribute({
//         t: At.actorType.SCORE,
//         a:actions,
//         score : initialScore
//     });

//     return Ac.make_actor(att,null);
// }

// export {
//     make_player,
//     make_stone,
//     make_foe,
//     make_bullet,
//     make_potion,
//     make_score,
// };