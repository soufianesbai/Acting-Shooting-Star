import * as A from '#src/actor.js';
import * as R from '#src/runtime';

describe('make_world function', () => {
  let player: A.actor;
  let testActor1: A.actor;
  let testActor2: A.actor;
  let testActor3: A.actor;
  let world: W.world;

  beforeEach(() => {
    player = A.make_player({ x: 0, y: 0 });
    testActor1 = A.make_actor({ x: 0, y: 0 }, null);
    testActor2 = A.make_actor({ x: 1, y: 1 }, null);
    testActor3 = A.make_actor({ x: 0, y: 0 }, null);
    world = R.make_world(player, [testActor1, testActor2]);
  });

  test('world creation', () => {
    expect(world.actors).toHaveLength(2);
    expect(world.actors).toContain(testActor1);
    expect(world.actors).toContain(testActor2);
  });

  test('world tick function updates actors and creates new world', () => {
    const newWorld = world.tick();
    expect(newWorld).not.toBe(world);
    expect(newWorld.actors).toHaveLength(2);

    expect(newWorld.actors[0]).not.toEqual(testActor1);
    expect(newWorld.actors[0].oldVersion?.location).toEqual(testActor1?.location);
    expect(newWorld.actors[0].oldVersion?.oldVersion).toEqual(null);
    expect(newWorld.actors[0].oldVersion?.update(testActor3)).toEqual(testActor3);

    expect(newWorld.actors[1]).not.toEqual(testActor2);
    expect(newWorld.actors[1].oldVersion?.location).toEqual(testActor2?.location);
    expect(newWorld.actors[1].oldVersion?.oldVersion).toEqual(null);
    expect(newWorld.actors[1].oldVersion?.update(testActor3)).toEqual(testActor3);
  });

  test('world transmit function sends messages', () => {
    const messages: A.message[] = [
      { key: 'move', params: [1, 1] },
      { key: 'move', params: [2, 2] }
    ];
    world.transmit(messages);
    const newWorld = world.tick();
    expect(world.actors[0].location).toEqual({ x: 0, y: 0 });
    expect(world.actors[1].location).toEqual({ x: 1, y: 1 });
    expect(world.actors[0].update(testActor3).location).toEqual({ x: 3, y: 3 });
    expect(world.actors[1].update(testActor3).location).toEqual({ x: 3, y: 3 });

    expect(newWorld.actors[0].location).toEqual({ x: 3, y: 3 });
    expect(newWorld.actors[1].location).toEqual({ x: 4, y: 4 });
    expect(newWorld.actors[0].oldVersion?.location).toEqual({ x: 0, y: 0 });
    expect(newWorld.actors[1].oldVersion?.location).toEqual({ x: 1, y: 1 });
  });

  test('world transmit function throws error for tick message', () => {
    const messages: A.message[] = [{ key: 'tick', params: [] }];
    expect(() => world.transmit(messages)).toThrow('world.transmit called with a \'tick\' in the messages');
  });

  test('world include function adds actors to the world correctly', () => {
    const newActor = A.make_actor({ x: 2, y: 2 }, null);
    world.include([newActor]);

    expect(world.actors).toHaveLength(2);
    expect(world.added).toHaveLength(1);
    expect(world.added[0]?.location).toEqual(newActor.location);
    expect(world.added[0]?.oldVersion).toEqual(newActor.oldVersion);

    const newWorld = world.tick();
    expect(newWorld.actors).toHaveLength(3);
    expect(newWorld.actors[2].location).toEqual(newActor.location);
    expect(newWorld.actors[2].oldVersion).toEqual(newActor.oldVersion);
    expect(newWorld.added).toHaveLength(0);
  });

  test('complex scenario: multiple actions and ticks', () => {
    world.transmit([{ key: 'move', params: [1, 1] }]);
    let newWorld = world.tick();
    expect(newWorld.actors[0].oldVersion?.location).toEqual({ x: 0, y: 0 });
    expect(newWorld.actors[1].oldVersion?.location).toEqual({ x: 1, y: 1 });
    expect(newWorld.actors[0].location).toEqual({ x: 1, y: 1 });
    expect(newWorld.actors[1].location).toEqual({ x: 2, y: 2 });

    newWorld.transmit([{ key: 'move', params: [2, 2] }]);
    newWorld = newWorld.tick();
    expect(newWorld.actors[0].location).toEqual({ x: 3, y: 3 });
    expect(newWorld.actors[1].location).toEqual({ x: 4, y: 4 });
    expect(newWorld.actors[0].oldVersion?.location).toEqual({ x: 1, y: 1 });
    expect(newWorld.actors[1].oldVersion?.location).toEqual({ x: 2, y: 2 });
  });

  test('actor create function adds new actor to world', () => {
    const newActorPosition = { x: 5, y: 5 };
    const newActorPosition1 = { x: 0, y: 5 };
    const newActorPosition2 = { x: 0, y: 3 };

    const actor = A.make_actor(newActorPosition, null);
    world.actors[0].create(actor);

    expect(world.added).toHaveLength(1);
    expect(world.added[0].location).toEqual(newActorPosition);
    expect(world.added[0].oldVersion).toEqual(null);

    const actor1 = A.make_actor(newActorPosition1, null);
    world.actors[1].create(actor1);

    expect(world.added).toHaveLength(2);
    expect(world.added[0].location).toEqual(newActorPosition);
    expect(world.added[0].oldVersion).toEqual(null);
    expect(world.added[1].location).toEqual(newActorPosition1);
    expect(world.added[1].oldVersion).toEqual(null);

    const actor2 = A.make_actor(newActorPosition2, null);
    world.actors[0].create(actor2);

    expect(world.added).toHaveLength(3);
    expect(world.added[0].location).toEqual(newActorPosition);
    expect(world.added[0].oldVersion).toEqual(null);
    expect(world.added[1].location).toEqual(newActorPosition1);
    expect(world.added[1].oldVersion).toEqual(null);
    expect(world.added[2].location).toEqual(newActorPosition2);
    expect(world.added[2].oldVersion).toEqual(null);

    world.transmit([{ key: 'move', params: [1, 1] }]); // testing that the new world added the new actors and updated the previous two ones.
    const newWorld = world.tick();
    expect(newWorld.actors).toHaveLength(5);
    expect(newWorld.actors[0].location).toEqual({ x: 1, y: 1 });
    expect(newWorld.actors[1].location).toEqual({ x: 2, y: 2 });
    expect(newWorld.actors[2].oldVersion).toEqual(actor?.oldVersion);
    expect(newWorld.actors[2].oldVersion).toEqual(actor?.oldVersion);
    expect(newWorld.actors[3].oldVersion).toEqual(actor1?.oldVersion);
    expect(newWorld.actors[3].oldVersion).toEqual(actor1?.oldVersion);
    expect(newWorld.actors[4].oldVersion).toEqual(actor2?.oldVersion);
    expect(newWorld.actors[4].oldVersion).toEqual(actor2?.oldVersion);
  });

  test('actor creates new actors in the correct world', () => {
    const sharedActor = A.make_actor({ x: 0, y: 0 }, null);
    const world1 = R.make_world(player, [A.make_actor({ x: 0, y: 0 }, null)]);
    const world2 = R.make_world(player, [A.make_actor({ x: 0, y: 0 }, null)]);

    world1.actors[0].create(sharedActor);
    world2.actors[0].create(sharedActor);

    expect(world1.added).toHaveLength(1);
    expect(world2.added).toHaveLength(1);
  });

  test("make_world given empty list, makes 0 lenght list 'actors'", () => {
    const world1 = R.make_world(player, []);
    expect(world1.actors).toHaveLength(0);
  });

  test('detectCollisions function identifies actors at the same location', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null);
    const actor2 = A.make_actor({ x: 0, y: 0 }, null);
    const actor3 = A.make_actor({ x: 1, y: 1 }, null);

    const collisions = W.detectCollisions([actor1, actor2, actor3]);

    expect(collisions).toHaveLength(1);
    expect(collisions[0]).toContain(actor1);
    expect(collisions[0]).toContain(actor2);
  });

  test('dead actors are removed during tick', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null);
    const actor2 = A.make_actor({ x: 1, y: 1 }, null);

    const originalSend = actor1.send;
    actor1.send = function (message) {
      if (message.key === 'tick') {
        actor1.isDead = true;
        return actor1;
      }
      return originalSend.call(this, message);
    };

    const world = R.make_world(player, [actor1, actor2]);
    const newWorld = world.tick();

    expect(newWorld.actors).toHaveLength(1);
    expect(newWorld.actors[0]).not.toBe(actor1);
    expect(newWorld.actors[0].location).toEqual(actor2.location);
  });

  test('actors are preserved when send returns undefined', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null);

    const originalSend = actor1.send;
    actor1.send = function (message) {
      if (message.key === 'tick') {
        return undefined;
      }
      return originalSend.call(this, message);
    };

    const world = R.make_world(player, [actor1]);
    const newWorld = world.tick();

    expect(newWorld.actors).toHaveLength(1);
    expect(newWorld.actors[0]).toBe(actor1);
  });

  test('detectCollisions identifies multiple actors at the same location', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null);
    const actor2 = A.make_actor({ x: 0, y: 0 }, null);
    const actor3 = A.make_actor({ x: 0, y: 0 }, null);
  
    
    const collisions = W.detectCollisions([actor1, actor2, actor3]);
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
    const player = A.make_player({ x: 0, y: 0 });
    const shooter = A.make_stone({ x: 0, y: 0 });

    const world = W.make_world(player, [shooter]);
    W.handleCollisions(player, [shooter]);

    const newWorld = world.tick();

    expect(newWorld.actors[0].location).toEqual({ x: 0, y: 0 });
    expect(newWorld.actors[1].location).toEqual({ x: 0, y: 0 });

    expect(newWorld.player.health).toEqual(9); // Player loses 1 health
    expect(newWorld.actors[0].health).toEqual(2); // Shooter does not lose health
  });

  test('handleCollisions handles collisions between player and stone correctly', () => {
    const player = A.make_player({ x: 0, y: 0 });
    const stone = A.make_stone({ x: 0, y: 0 });

    const world = W.make_world(player, [stone]);
    W.handleCollisions(player, [stone]);

    const newWorld = world.tick();

    expect(newWorld.actors[0].location).toEqual({ x: 0, y: 0 });
    expect(newWorld.actors[1].location).toEqual({ x: 0, y: 0 });

    expect(newWorld.player.health).toEqual(9); // Player does not lose health
    expect(newWorld.actors[0].health).toEqual(2); // Stone does lose health
  });

  test('handleCollisions handles collisions between player and shooterBullet correctly', () => {
    const player = A.make_player({ x: 0, y: 0 });
    const bullet = A.make_bullet({ x: 0, y: 0 },  { x: 0, y: 0.8 }, A.actorType.ShooterBullet);

    const world = W.make_world(player, [bullet]);
    W.handleCollisions(player, [bullet]);

    const newWorld = world.tick();


    expect(newWorld.player.health).toEqual(9); // Player loses 1 health
    expect(world.actors).toHaveLength(1);
  });

  test('handleCollisions handles collisions between shooter and stone correctly', () => {
    const player = A.make_player({ x: 0, y: 0 });
    const shooter = A.make_shooter({ x: 1, y: 1 });
    const stone = A.make_stone({ x: 1, y: 1 });

    const world = W.make_world(player, [stone, shooter]);
    W.handleCollisions(player, [stone, shooter]);

    const newWorld = world.tick();


    expect(world.actors[0].health).toEqual(3);
    expect(world.actors[1].health).toEqual(3);
  });

  test('handleCollisions handles collisions between player and magic portion correctly', () => {
    const player = A.make_player({ x: 0, y: 0 });
    const bullet = A.make_bullet({ x: 0, y: 0 }, { x: 0, y: 0.8 }, A.actorType.ShooterBullet);

    const World = W.make_world(player, [bullet]);
    W.handleCollisions(player, [bullet]);
    const newWorld = World.tick();

    expect(World.player.health).toEqual(10);

    const portion = A;A.make_magicPortion({ x: 0, y: 0 })
    const world = W.make_world(player, [portion]);
    W.handleCollisions(player, [portion]);

    expect(world.player.health).toEqual(10);
    expect(world.actors).toHaveLength(1);
  });

  test('handleCollisions handles collisions between ennemies and portions', () => {
    const player = A.make_player({ x: 0, y: 0 });
    const enemy = A.make_stone({ x: 1, y: 1 });
    const portion = A.make_magicPortion({ x: 1, y: 1 });

    const world = W.make_world(player, [portion, enemy]);
    W.handleCollisions(player, [portion, enemy]);

    const newWorld = world.tick();

    expect(world.actors)toHaveLength(2);
    expect(world.actors[0].health).toEqual(3);
    expect(world.actors[1].health).toEqual(1);

});
