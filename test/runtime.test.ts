import * as A from '#src/actor.js';
import * as R from '#src/runtime.js';

describe('make_world function', () => {
  let testActor1: A.actor;
  let testActor2: A.actor;
  let testActor3: A.actor;
  let world: R.world;

  beforeEach(() => {
    testActor1 = A.make_actor({ x: 0, y: 0 },null);
    testActor2 = A.make_actor({ x: 1, y: 1 },null);
    testActor3 = A.make_actor({ x: 0, y: 0 },null);
    world = R.make_world([testActor1, testActor2]);
  });

  test('world creation', () => {
    expect(world.actors).toHaveLength(2);
    expect(world.actors).toContain(testActor1);
    expect(world.actors).toContain(testActor2);
  });

  test('world tick function', () => {
    const newWorld = world.tick();
    expect(newWorld).not.toBe(world);
    expect(newWorld.actors).toHaveLength(2);

    expect(newWorld.actors[0]).not.toEqual(testActor1);
    // test des 3 elements importants car je ne pouvait pas utiliser un .toEqual direct
    expect(newWorld.actors[0].oldVersion?.location).toEqual(testActor1?.location);
    expect(newWorld.actors[0].oldVersion?.oldVersion).toEqual(null);
    expect(newWorld.actors[0].oldVersion?.update(testActor3)).toEqual(testActor3);

    expect(newWorld.actors[1]).not.toEqual(testActor2); 
    
    expect(newWorld.actors[1].oldVersion?.location).toEqual(testActor2?.location);
    expect(newWorld.actors[1].oldVersion?.oldVersion).toEqual(null);
    expect(newWorld.actors[1].oldVersion?.update(testActor3)).toEqual(testActor3);
  });

  test('world transmit function', () => {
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

  test('world include function', () => {
    const newActor = A.make_actor({ x: 2, y: 2 },null);
    world.include([newActor]);
    expect(world.actors).toHaveLength(2);
    expect(world.added()).toHaveLength(1);
    expect(world.added()[0]?.location).toEqual(newActor.location);
    expect(world.added()[0]?.oldVersion).toEqual(newActor.oldVersion);

    const newWorld = world.tick();
    expect(newWorld.actors).toHaveLength(3);
    expect(newWorld.actors[2].location).toEqual(newActor.location);
    expect(newWorld.actors[2].oldVersion).toEqual(newActor.oldVersion);
    expect(newWorld.added()).toHaveLength(0);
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

    expect(world.added()).toHaveLength(1);
    expect(world.added()[0].location).toEqual(newActorPosition);
    expect(world.added()[0].oldVersion).toEqual(null);

    const actor1 = A.make_actor(newActorPosition1, null);
    world.actors[1].create(actor1);
    
    expect(world.added()).toHaveLength(2);
    expect(world.added()[0].location).toEqual(newActorPosition);
    expect(world.added()[0].oldVersion).toEqual(null);
    expect(world.added()[1].location).toEqual(newActorPosition1);
    expect(world.added()[1].oldVersion).toEqual(null);

    const actor2 = A.make_actor(newActorPosition2, null);
    world.actors[0].create(actor2);
    
    expect(world.added()).toHaveLength(3);
    expect(world.added()[0].location).toEqual(newActorPosition);
    expect(world.added()[0].oldVersion).toEqual(null);
    expect(world.added()[1].location).toEqual(newActorPosition1);
    expect(world.added()[1].oldVersion).toEqual(null);
    expect(world.added()[2].location).toEqual(newActorPosition2);
    expect(world.added()[2].oldVersion).toEqual(null);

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
    const world1 = R.make_world([A.make_actor({ x: 0, y: 0 }, null)]);
    const world2 = R.make_world([A.make_actor({ x: 0, y: 0 }, null)]);

    world1.actors[0].create(sharedActor);
    world2.actors[0].create(sharedActor);

    expect(world1.added()).toHaveLength(1);
    expect(world2.added()).toHaveLength(1);

    // console.log(world1.added(),world2.added());
    sharedActor.location = {x:-1,y:-5};
    // console.log(world1.added(),world2.added());
    sharedActor.create(A.make_actor({ x: 0, y: 0 }, null));
    // console.log(world1.added());
    // console.log(world2.added());

  });

  test("make_world given empty list, makes 0 lenght list 'actors'", () => {
    const world1 = R.make_world([]);
    expect(world1.actors).toHaveLength(0);
  });
});
