import * as A from '#src/actor.js';
import * as W from '#src/runtime.js';
import * as CO from '#src/collisions.js';
import * as CA from '#src/caracters.js';

describe('make_world function', () => {
  let player: A.actor;
  let testActor1: A.actor;
  let testActor2: A.actor;
  let testActor3: A.actor;
  let world: W.world;
  let score: A.actor;

  beforeEach(() => {
    player = CA.make_player({ x: 0, y: 0 });
    testActor1 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    testActor2 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    testActor3 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    score = CA.make_score(0);
    world = W.make_world(player, [testActor1, testActor2] , CA.make_score(0));
  });

  test('world creation', () => {
    expect(world.actors).toHaveLength(2);
    expect(world.actors).toContain(testActor1);
    expect(world.actors).toContain(testActor2);
  });

  test('world transmit function throws error for tick message', () => {
    const messages: A.message[] = [{ key: 'tick', params: [] }];
    expect(() => world.transmit(messages)).toThrow('world.transmit called with a \'tick\' in the messages');
  });

  test('actor create function adds new actor to world', () => {
    const newActorPosition = { x: 5, y: 0 };
    const newActorPosition1 = { x: 0, y: 0 };

    const actor = A.make_actor(newActorPosition, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    world.actors[0].create(actor);

    expect(world.added).toHaveLength(1);
    expect(world.added[0].location).toEqual(newActorPosition);
    expect(world.added[0].oldVersion).toEqual(null);

    const actor1 = A.make_actor(newActorPosition1, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    world.actors[1].create(actor1);

    expect(world.added).toHaveLength(2);
    expect(world.added[0].location).toEqual(newActorPosition);
    expect(world.added[0].oldVersion).toEqual(null);
    expect(world.added[1].location).toEqual(newActorPosition1);
    expect(world.added[1].oldVersion).toEqual(null);

    world.transmit([{ key: 'move', params: [1, 1] }]); // testing that the new world added the new actors and updated the previous two ones.
    const newWorld = world.tick();
    expect(newWorld.actors).toHaveLength(2);
    expect(newWorld.actors[0].location).toEqual({ x: 5, y: 0 });
    expect(newWorld.actors[1].location).toEqual({ x: 0, y: 0 });
  });

  test("make_world given empty list, makes 0 lenght list 'actors'", () => {
    const world1 = W.make_world(player, [], CA.make_score(0));
    expect(world1.actors).toHaveLength(0);
  });

  test('detectCollisions function identifies actors at the same location', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor2 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor3 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");

    const collisions = CO.detectCollisions([actor1, actor2, actor3]);

    expect(collisions).toHaveLength(3);
    expect(collisions[0]).toContain(actor1);
    expect(collisions[0]).toContain(actor2);
  });

  test('dead actors are removed during tick', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor2 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");

    const originalSend = actor1.send;
    actor1.send = function (message) {
      if (message.key === 'tick') {
        actor1.isDead = true;
        return actor1;
      }
      return originalSend.call(this, message);
    };

    const world = W.make_world(player, [actor1, actor2], CA.make_score(0));
    const newWorld = world.tick();

    expect(newWorld.actors).toHaveLength(0);
    expect(newWorld.actors[0]).not.toBe(actor1);
  });

  test('actors are preserved when send returns undefined', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");

    const originalSend = actor1.send;
    actor1.send = function (message) {
      if (message.key === 'tick') {
        return undefined;
      }
      return originalSend.call(this, message);
    };

    const world = W.make_world(player, [actor1], CA.make_score(0));
    const newWorld = world.tick();

    expect(newWorld.actors).toHaveLength(0);
  });

  test('detectCollisions identifies multiple actors at the same location', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor2 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor3 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
  
    
    const collisions = CO.detectCollisions([actor1, actor2, actor3]);
    expect(collisions).toHaveLength(3);
    
    expect(collisions).toEqual(
      expect.arrayContaining([
        expect.arrayContaining([actor1, actor2]),
        expect.arrayContaining([actor1, actor3]),
        expect.arrayContaining([actor2, actor3])
      ])
    );
  });


  test('handleCollisions handles collisions between player and shooter correctly', () => {
    const player = CA.make_player({ x: 0, y: 0 });
    const shooter = CA.make_shooter({ x: 0, y: 0 });

    const world = W.make_world(player, [shooter], CA.make_score(0));
    
    CO.handleCollisions(world.player,world.actors);
    const newWorld = world.tick();

    expect(newWorld.player.location).toEqual({ x: 0, y: 0 });
    expect(newWorld.actors[0].location).toEqual({ x: 0, y: 0}); // moved once 

    expect(newWorld.player.health).toEqual(9); // Player loses 1 health
    expect(newWorld.actors[0].health).toEqual(2); // Shooter does not lose health
  });

  test('handleCollisions handles collisions between player and stone correctly', () => {
    const player = CA.make_player({ x: 0, y: 0 });
    const stone = CA.make_stone({ x: 0, y: 0 });

    const world = W.make_world(player, [stone], CA.make_score(0));
    CO.handleCollisions(player, [stone]);

    const newWorld = world.tick();

    expect(newWorld.player.location).toEqual({ x: 0, y: 0 });
    expect(newWorld.actors[0].location).toEqual({ x: 0, y: 0 });

    expect(newWorld.player.health).toEqual(9); // Player does not lose health
    expect(newWorld.actors[0].health).toEqual(2); // Stone does lose health
  });

  test('handleCollisions handles collisions between player and shooterBullet correctly', () => {
    const player = CA.make_player({ x: 0, y: 0 });
    const bullet = CA.make_bullet({ x: 0, y: 0 },  { x: 0, y: 0.8 }, A.actorType.SHOOTERBULLET);

    const world = W.make_world(player, [bullet], CA.make_score(0));
    CO.handleCollisions(player, [bullet]);

    const newWorld = world.tick();


    expect(newWorld.player.health).toEqual(9); // Player loses 1 health
    expect(world.actors).toHaveLength(1);
  });

  test('handleCollisions handles collisions between shooter and stone correctly', () => {
    const player = CA.make_player({ x: 0, y: 0 });
    const shooter = CA.make_shooter({ x: 1, y: 1 });
    const stone = CA.make_stone({ x: 1, y: 1 });

    const world = W.make_world(player, [stone, shooter], CA.make_score(0));
    CO.handleCollisions(player, [stone, shooter]);

    const newWorld = world.tick();


    expect(world.actors[0].health).toEqual(3);
    expect(world.actors[1].health).toEqual(3);
  });

  test('handleCollisions handles collisions between player and magic portion correctly', () => {
    const player = CA.make_player({ x: 0, y: 0 });
    const bullet = CA.make_bullet({ x: 0, y: 0 }, { x: 0, y: 0.8 }, A.actorType.SHOOTERBULLET);

    const World = W.make_world(player, [bullet], CA.make_score(0));
    CO.handleCollisions(player, [bullet]);
    const newWorld = World.tick();

    expect(World.player.health).toEqual(10);

    const portion = CA.make_powerup({ x: 0, y: 0 });
    const world = W.make_world(player, [portion], CA.make_score(0));
    CO.handleCollisions(player, [portion]);

    expect(world.player.health).toEqual(10);
    expect(world.actors).toHaveLength(1);
  });

  test('handleCollisions handles collisions between ennemies and portions', () => {
    const player = CA.make_player({ x: 0, y: 0 });
    const enemy = CA.make_stone({ x: 1, y: 1 });
    const portion = CA.make_powerup({ x: 1, y: 1 });

    const world = W.make_world(player, [portion, enemy], CA.make_score(0));
    CO.handleCollisions(player, [portion, enemy]);

    const newWorld = world.tick();

    expect(world.actors).toHaveLength(2);
    expect(world.actors[0].health).toEqual(1);
    expect(world.actors[1].health).toEqual(3);
  });
});
