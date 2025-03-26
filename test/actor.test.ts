import * as A from '#src/actor.js';

describe('Actor Tests', () => {
  let actor: A.actor;
  let anotherActor: A.actor;

  beforeEach(() => {
    actor = A.make_actor({ x: 0, y: 0 }, null);
    anotherActor = A.make_actor({ x: 0, y: 0 }, null);
  });

  test('Initial actor position', () => {
    expect(actor.location).toEqual({ x: 0, y: 0 });
    expect(actor.update(actor)).toStrictEqual(actor);
  });

  test('Single move action', () => {
    const action: A.message = { key: "move", params: [1, 1] };
    actor.send(action);
    expect(actor.update(actor)).not.toBe(actor);
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.location).toEqual({ x: 1, y: 1 });
  });

  test('Multiple move actions', () => {
    const actions: A.message[] = [
      { key: "move", params: [1, 1] },
      { key: "move", params: [2, 2] },
      { key: "move", params: [3, 3] },
    ];

    actions.forEach(action => actor.send(action));
    expect(actor.update(actor)).not.toBe(actor);
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.location).toEqual({ x: 6, y: 6 });
  });

  test('Move action with negative values', () => {
    const action: A.message = { key: "move", params: [-3, -2] };
    actor.send(action);
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.location).toEqual({ x: -3, y: -2 });
  });

  test('Multiple ticks without moves', () => {
    const tickAction: A.message = { key: "tick", params: [] };

    const newActor1 = actor.send(tickAction);
    expect(newActor1?.oldVersion?.location).toStrictEqual(actor?.location);
    expect(newActor1?.oldVersion?.update(actor)).toEqual(actor);
    expect(newActor1?.oldVersion?.oldVersion).toEqual(null);

    const newActor2 = newActor1?.send(tickAction);
    expect(newActor2?.oldVersion?.location).toStrictEqual(newActor1?.location);
    expect(newActor2?.oldVersion?.oldVersion?.location).toStrictEqual(actor.location);
    expect(newActor2?.oldVersion?.update(actor)).toEqual(actor);

    const newActor3 = newActor2?.send(tickAction);
    expect(newActor3?.oldVersion?.location).toStrictEqual(newActor2?.location);
    expect(newActor3?.oldVersion?.update(actor)).toEqual(actor);
  });

  test('Alternating moves and ticks', () => {
    const moveAction: A.message = { key: "move", params: [1, 1] };
    const tickAction: A.message = { key: "tick", params: [] };

    actor.send(moveAction);
    let newActor = actor.send(tickAction);
    expect(newActor?.oldVersion?.location).toEqual({ x: 0, y: 0 });
    expect(newActor?.location).toEqual({ x: 1, y: 1 });
    newActor?.send(moveAction);
    newActor = newActor?.send(tickAction);
    expect(newActor?.location).toEqual({ x: 2, y: 2 });
    expect(newActor?.oldVersion?.location).toEqual({ x: 1, y: 1 });
    expect(newActor?.update(actor)).toStrictEqual(actor);
  });

  test('Move with zero values', () => {
    const action: A.message = { key: "move", params: [0, 0] };
    actor.send(action);
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.location).toEqual({ x: 0, y: 0 });
    expect(newActor?.update(actor)).toStrictEqual(actor);
  });

  test('Multiple moves in different directions', () => {
    const actions: A.message[] = [
      { key: "move", params: [1, 1] },
      { key: "move", params: [-1, 2] },
      { key: "move", params: [3, -3] },
    ];

    actions.forEach(action => actor.send(action));
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.location).toEqual({ x: 3, y: 0 });
    expect(newActor?.update(actor)).toStrictEqual(actor);
  });

  test('Update function identity', () => {
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.update(newActor)).toStrictEqual(newActor);
  });

  test('Collision between two actors', () => {
    const actor1 = A.make_actor({ x: 0, y: 0 }, null);
    const actor2 = A.make_actor({ x: 0, y: 0 }, null, 3);
    
    actor1.send({ key: "collide", params: [actor2] });
    
    const updatedActor = actor1.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(9); 
  });
  
  test('Healing an actor', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null, 5);
    
    actor.send({ key: "heal", params: [5] });
    
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(10);
  });

  test('Actor is dead after collision', () => {
    const actorWithZeroHealth = A.make_actor({ x: 0, y: 0 }, null, 0);
    expect(actorWithZeroHealth.isDead).toBe(true);
  });

  test('Actor dies when health drops to zero', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null, 1);
    
    actor.send({ key: "collide", params: [A.make_actor({ x: 0, y: 0 }, null)] });
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(0);
    expect(updatedActor?.isDead).toBe(true);
  });

  test('Actor health cannot exceed maximum (10)', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null, 8);
    
    actor.send({ key: "heal", params: [5] });
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(10); // Should be capped at 10
  });

  test('Actor preserves health across multiple ticks', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null, 5);
    
    // First tick - no changes
    const firstTick = actor.send({ key: "tick", params: [] });
    expect(firstTick?.health).toBe(5);
    
    // Heal the actor
    firstTick?.send({ key: "heal", params: [2] });
    const secondTick = firstTick?.send({ key: "tick", params: [] });
    expect(secondTick?.health).toBe(7);
    
    // Cause damage through collision
    secondTick?.send({ key: "collide", params: [A.make_actor({ x: 0, y: 0 }, null)] });
    const thirdTick = secondTick?.send({ key: "tick", params: [] });
    expect(thirdTick?.health).toBe(6);
  });

  test('Multiple collisions reduce health accordingly', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null, 10);
    
    actor.send({ key: "collide", params: [A.make_actor({ x: 0, y: 0 }, null)] });
    actor.send({ key: "collide", params: [A.make_actor({ x: 0, y: 0 }, null)] });
    actor.send({ key: "collide", params: [A.make_actor({ x: 0, y: 0 }, null)] });
    
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(7); // 10 - 3 damage from collisions
  });

  test('Combined actions: move, collide, and heal in sequence', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null, 5);
    
    // Move, then collide, then heal
    actor.send({ key: "move", params: [3, 4] });
    actor.send({ key: "collide", params: [A.make_actor({ x: 0, y: 0 }, null)] });
    actor.send({ key: "heal", params: [2] });
    
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.location).toEqual({ x: 3, y: 4 }); // Moved
    expect(updatedActor?.health).toBe(6); // 5 - 1 (collision) + 2 (healing) = 6
  });

  test('Time travel: accessing previous actor states', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null, 10);
    
    // First move and tick
    actor.send({ key: "move", params: [1, 1] });
    const firstMove = actor.send({ key: "tick", params: [] });
    
    // Second move and tick
    firstMove?.send({ key: "move", params: [2, 2] });
    const secondMove = firstMove?.send({ key: "tick", params: [] });
    
    // Third move and tick with health change
    secondMove?.send({ key: "move", params: [3, 3] });
    secondMove?.send({ key: "collide", params: [A.make_actor({ x: 0, y: 0 }, null)] });
    const thirdMove = secondMove?.send({ key: "tick", params: [] });
    
    // Check current state
    expect(thirdMove?.location).toEqual({ x: 6, y: 6 });
    expect(thirdMove?.health).toBe(9);
    
    // Check previous state (second move)
    expect(thirdMove?.oldVersion?.location).toEqual({ x: 3, y: 3 });
    expect(thirdMove?.oldVersion?.health).toBe(10);
    
    // Check state before that (first move)
    expect(thirdMove?.oldVersion?.oldVersion?.location).toEqual({ x: 1, y: 1 });
    expect(thirdMove?.oldVersion?.oldVersion?.health).toBe(10);
  });

  test('Actor dies if created with zero health', () => {
    const actor = A.make_actor({ x: 5, y: 5 }, null, 0);
    expect(actor.isDead).toBe(true);
    expect(actor.health).toBe(0);
  });

  test('Actor with negative health should be marked as dead', () => {
    const actor = A.make_actor({ x: 5, y: 5 }, null, -5);
    expect(actor.isDead).toBe(true);
    expect(actor.health).toBe(-5);
  });

  test("Compte correctement les acteurs du type donné", () => {
        const actors: A.actor[] = [
            A.make_player({ x: 0, y: 0 }),
            A.make_enemy({ x: 1, y: 0 }),
            A.make_enemy({ x: 2, y: 0 }),
            A.make_bullet({ x: 2, y: 0 } , { x: 2, y: 0 }),
        ];
    
        expect(A.count_type(actors, A.actorType.ENEMY)).toBe(2);
        expect(A.count_type(actors, A.actorType.PLAYER)).toBe(1);
        expect(A.count_type(actors, A.actorType.BULLET)).toBe(1);
        expect(A.count_type(actors, A.actorType.ANY)).toBe(0); // Cas où il n'y a aucun acteur du type
    });
    
    test("Retourne 0 pour une liste vide", () => {
        expect(A.count_type([], A.actorType.ENEMY)).toBe(0);
    });
    
});