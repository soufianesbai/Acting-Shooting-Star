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
    expect(actor.update(actor)).toBe(actor);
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
    expect(newActor1?.oldVersion).toBe(actor);
    
    const newActor2 = newActor1?.send(tickAction);
    expect(newActor2?.oldVersion).toBe(newActor1);

    const newActor3 = newActor2?.send(tickAction);
    expect(newActor3?.oldVersion).toBe(newActor2);

  });

  test('Alternating moves and ticks', () => {
    const moveAction: A.message = { key: "move", params: [1, 1] };
    const tickAction: A.message = { key: "tick", params: [] };
    
    actor.send(moveAction);
    let newActor = actor.send(tickAction);
    console.log(newActor);
    console.log(newActor?.oldVersion);
    expect(newActor?.oldVersion?.location).toEqual({ x: 0, y: 0 });
    newActor?.send(moveAction);
    newActor = newActor?.send(tickAction);
    expect(newActor?.location).toEqual({ x: 2, y: 2 });
    expect(newActor?.update(actor)).toBe(actor); // si update est initailisé à l'identité
  });

  test('Move with zero values', () => {
    const action: A.message = { key: "move", params: [0, 0] };
    actor.send(action);
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.location).toEqual({ x: 0, y: 0 });
    expect(newActor?.update(actor)).toBe(actor);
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
    expect(newActor?.update(actor)).toBe(actor);
  });

  test('Update function identity', () => {
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.update(newActor)).toBe(newActor);
  });

});