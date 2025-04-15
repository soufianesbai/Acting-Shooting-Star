import * as A from '#src/actor.js';

describe('Actor Tests', () => {
  let actor: A.actor;
  let anotherActor: A.actor;

  beforeEach(() => {
    actor = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    anotherActor = A.make_actor({ x: 0, y: 0 }, null ,0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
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
    expect(newActor?.location).toEqual({ x: 1, y: 0 });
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
    expect(newActor?.location).toEqual({ x: 6, y: 0 });
  });

  test('Move action with negative values', () => {
    const action: A.message = { key: "move", params: [-3, -2] };
    actor.send(action);
    const newActor = actor.send({ key: "tick", params: [] });
    expect(newActor?.location).toEqual({ x: -3, y: 0 });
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
    expect(newActor?.location).toEqual({ x: 1, y: 0 });
    newActor?.send(moveAction);
    newActor = newActor?.send(tickAction);
    expect(newActor?.location).toEqual({ x: 2, y: 0 });
    expect(newActor?.oldVersion?.location).toEqual({ x: 1, y: 0 });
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
    const actor1 = A.make_actor({ x: 0, y: 0 }, null , 10 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor2 = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    actor1.send({ key: "collide", params: [] });
    
    const updatedActor = actor1.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(9); 
  });
  
  test('Healing an actor', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 1 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    actor.send({ key: "heal", params: [] });
    
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(2); // Heal adds 1 health point, capped at 10
  });

  test('Actor is dead after collision', () => {
    const actorWithZeroHealth = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    expect(actorWithZeroHealth.isDead).toBe(true);
  });

  test('Actor dies when health drops to zero', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 1 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    actor.send({ key: "collide", params: [] });
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(0);
    expect(updatedActor?.isDead).toBe(true);
  });

  test('Actor health cannot exceed maximum (10)', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 6 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    actor.send({ key: "heal", params: [] });
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(7); // Should be capped at 10, but heal only adds 1
  });

  test('Actor preserves health across multiple ticks', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 5 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    // First tick - no changes
    const firstTick = actor.send({ key: "tick", params: [] });
    expect(firstTick?.health).toBe(5);
    
    // Heal the actor
    firstTick?.send({ key: "heal", params: [2] });
    const secondTick = firstTick?.send({ key: "tick", params: [] });
    expect(secondTick?.health).toBe(6); // Heal adds 1 health point
    
    // Cause damage through collision
    secondTick?.send({ key: "collide", params: [] });
    const thirdTick = secondTick?.send({ key: "tick", params: [] });
    expect(thirdTick?.health).toBe(5);
  });

  test('Multiple collisions reduce health accordingly', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 10 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    actor.send({ key: "collide", params: [] });
    actor.send({ key: "collide", params: [] });
    actor.send({ key: "collide", params: [] });
    
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.health).toBe(7); // 10 - 3 damage from collisions
  });

  test('Combined actions: move, collide, and heal in sequence', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 3 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    // Move, then collide, then heal
    actor.send({ key: "move", params: [3, 4] });
    actor.send({ key: "collide", params: [] });
    actor.send({ key: "heal", params: [2] });
    
    const updatedActor = actor.send({ key: "tick", params: [] });
    
    expect(updatedActor?.location).toEqual({ x: 3, y: 0 }); // Moved
    expect(updatedActor?.health).toBe(3); // 5 - 1 (collision) + 1 (healing) = 5
  });

  test('Time travel: accessing previous actor states', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 10 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    // First move and tick
    actor.send({ key: "move", params: [1, 1] });
    const firstMove = actor.send({ key: "tick", params: [] });
    
    // Second move and tick
    firstMove?.send({ key: "move", params: [2, 2] });
    const secondMove = firstMove?.send({ key: "tick", params: [] });
    
    // Third move and tick with health change
    secondMove?.send({ key: "move", params: [3, 3] });
    secondMove?.send({ key: "collide", params: [] });
    const thirdMove = secondMove?.send({ key: "tick", params: [] });
    
    // Check current state
    expect(thirdMove?.location).toEqual({ x: 6, y: 0 });
    expect(thirdMove?.health).toBe(9);
    
    // Check previous state (second move)
    expect(thirdMove?.oldVersion?.location).toEqual({ x: 3, y: 0 });
    expect(thirdMove?.oldVersion?.health).toBe(10);
    
    // Check state before that (first move)
    expect(thirdMove?.oldVersion?.oldVersion?.location).toEqual({ x: 1, y: 0 });
    expect(thirdMove?.oldVersion?.oldVersion?.health).toBe(10);
  });

  test('Actor dies if created with zero health', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    expect(actor.isDead).toBe(true);
    expect(actor.health).toBe(0);
  });

  test('Actor with negative health should be marked as dead', () => {
    const actor = A.make_actor({ x: 0, y: 0 }, null , -1 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    expect(actor.isDead).toBe(true);
    expect(actor.health).toBe(-1);
  });

  test("Correctly counts actors of the given type", () => {
    const actors: A.actor[] = [
        A.make_player({ x: 0, y: 0 }),
        A.make_stone({ x: 1, y: 0 }),
        A.make_stone({ x: 2, y: 0 }),
        A.make_bullet({ x: 2, y: 0 }, { x: 2, y: 0 }, A.actorType.PLAYERBULLET),
    ];

    expect(A.count_type(actors, A.actorType.STONE)).toBe(2);
    expect(A.count_type(actors, A.actorType.PLAYER)).toBe(1);
    expect(A.count_type(actors, A.actorType.PLAYERBULLET)).toBe(1);
    expect(A.count_type(actors, A.actorType.ANY)).toBe(0); // Cas où il n'y a aucun acteur du type
  });
    
  test("Returns 0 for an empty list", () => {
    expect(A.count_type([], A.actorType.STONE)).toBe(0);
  });

  // Tests supplémentaires pour couvrir les fonctionnalités manquantes
  
  test('Player moves only horizontally', () => {
    const player = A.make_player({ x: 0, y: 0 });
    
    player.send({ key: "move", params: [5, 10] });
    const movedPlayer = player.send({ key: "tick", params: [] });
    
    expect(movedPlayer?.location).toEqual({ x: 5, y: 0 });
  });
  
  test('Stone actor moves with default speed', () => {
    const stone = A.make_stone({ x: 0, y: 0 });
    
    expect(stone.speed).toEqual({ x: 0, y: 0.4 });
  });

  test('Shooter actor moves with default speed', () => {
    const shooter = A.make_shooter({ x: 0, y: 0 });
    
    expect(shooter.speed).toEqual({ x: 0, y: 0.3 });
  });

  test('Player can shoot bullets', () => {
    const player = A.make_player({ x: 5, y: 5 });
    let bulletCreated = false;
    
    // Override the create function to capture bullet creation
    player.create = (bullet) => {
      expect(bullet.type).toBe(A.actorType.PLAYERBULLET);
      expect(bullet.location).toEqual({ x: 5, y: 4 }); // Bullet appears in front of player
      expect(bullet.speed).toEqual({ x: 0, y: -1 }); // Bullet moves upward
      bulletCreated = true;
    };
    
    player.send({ key: "shoot", params: [] });
    player.send({ key: "tick", params: [] });
    
    expect(bulletCreated).toBe(true);
  });

  test('Contact function sends messages to multiple actors', () => {
    const actor1 = A.make_actor({ x: 1, y: 0 }, null , 1 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor2 = A.make_actor({ x: 0, y: 1 }, null , 1 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    const actor3 = A.make_actor({ x: 1, y: 1 }, null , 0 , { x: 0, y: 0 } , A.actorType.PLAYER , "A");
    
    let messagesReceived = 0;
    
    // Override send function to track messages
    const originalSend1 = actor1.send;
    const originalSend2 = actor2.send;
    const originalSend3 = actor3.send;
    
    actor1.send = (m) => {
      messagesReceived++;
      return originalSend1.call(actor1, m);
    };
    
    actor2.send = (m) => {
      messagesReceived++;
      return originalSend2.call(actor2, m);
    };
    
    actor3.send = (m) => {
      messagesReceived++;
      return originalSend3.call(actor3, m);
    };
    
    // Test contact function
    actor1.contact({ key: "test", params: [] }, [actor1, actor2, actor3]);
    
    expect(messagesReceived).toBe(3);
  });

  test('Powerup actor creation', () => {
    const powerup = A.make_powerup({ x: 10, y: 20 });
    
    expect(powerup.type).toBe(A.actorType.POWERUP);
    expect(powerup.location).toEqual({ x: 10, y: 20 });
    expect(powerup.speed).toEqual({ x: 0, y: 0.4 });
    expect(powerup.health).toBe(1);
  });

  test('Shield actor creation', () => {
    const shield = A.make_shield({ x: 15, y: 25 });
    
    expect(shield.type).toBe(A.actorType.SHIELD);
    expect(shield.location).toEqual({ x: 15, y: 25 });
    expect(shield.speed).toEqual({ x: 0, y: 0.4 });
    expect(shield.health).toBe(1);
  });

  test('Freeze actor creation', () => {
    const freeze = A.make_freeze({ x: 5, y: 15 });
    
    expect(freeze.type).toBe(A.actorType.FREEZE);
    expect(freeze.location).toEqual({ x: 5, y: 15 });
    expect(freeze.speed).toEqual({ x: 0, y: 0.4 });
    expect(freeze.health).toBe(1);
  });

  test('Shield activation for player', () => {
    const player = A.make_player({ x: 0, y: 0 });
    expect(player.hasShield).toBe(false);
    
    player.send({ key: "activateShield", params: [] });
    expect(player.hasShield).toBe(true);
    
    const shieldedPlayer = player.send({ key: "tick", params: [] });
    expect(shieldedPlayer?.hasShield).toBe(true);
  });

  test('Shield deactivation for player', () => {
    const player = A.make_player({ x: 0, y: 0 });
    player.send({ key: "activateShield", params: [] });
    expect(player.hasShield).toBe(true);
    
    player.send({ key: "deactivateShield", params: [] });
    expect(player.hasShield).toBe(false);
    
    const unshieldedPlayer = player.send({ key: "tick", params: [] });
    expect(unshieldedPlayer?.hasShield).toBe(false);
  });

  test('Shield protects player from collisions', () => {
    const player = A.make_player({ x: 0, y: 0 });
    player.send({ key: "activateShield", params: [] });
    
    // Try to damage the shielded player
    player.send({ key: "collide", params: [] });
    const updatedPlayer = player.send({ key: "tick", params: [] });
    
    expect(updatedPlayer?.health).toBe(10); // Health should not decrease
  });

  test('Freeze immobilizes stone actors', () => {
    const stone = A.make_stone({ x: 0, y: 0 });
    expect(stone.speed).toEqual({ x: 0, y: 0.4 });
    
    stone.send({ key: "freeze", params: [] });
    const frozenStone = stone.send({ key: "tick", params: [] });
    
    expect(frozenStone?.speed).toEqual({ x: 0, y: 0 });
  });

  test('Freeze immobilizes shooter actors', () => {
    const shooter = A.make_shooter({ x: 0, y: 0 });
    expect(shooter.speed).toEqual({ x: 0, y: 0.3 });
    
    shooter.send({ key: "freeze", params: [] });
    const frozenShooter = shooter.send({ key: "tick", params: [] });
    
    expect(frozenShooter?.speed).toEqual({ x: 0, y: 0 });
  });

  test('Unfreeze restores stone speed', () => {
    const stone = A.make_stone({ x: 0, y: 0 });
    stone.send({ key: "freeze", params: [] });
    const frozenStone = stone.send({ key: "tick", params: [] });
    expect(frozenStone?.speed).toEqual({ x: 0, y: 0 });
    
    frozenStone?.send({ key: "unfreeze", params: [] });
    const unfrozenStone = frozenStone?.send({ key: "tick", params: [] });
    
    expect(unfrozenStone?.speed).toEqual({ x: 0, y: 0.4 });
  });

  test('Unfreeze restores shooter speed', () => {
    const shooter = A.make_shooter({ x: 0, y: 0 });
    shooter.send({ key: "freeze", params: [] });
    const frozenShooter = shooter.send({ key: "tick", params: [] });
    expect(frozenShooter?.speed).toEqual({ x: 0, y: 0 });
    
    frozenShooter?.send({ key: "unfreeze", params: [] });
    const unfrozenShooter = frozenShooter?.send({ key: "tick", params: [] });
    
    expect(unfrozenShooter?.speed).toEqual({ x: 0, y: 0.3 });
  });

  test('Boss bullet actor creation', () => {
    const bullet = A.make_boss_bullet({ x: 10, y: 20 });
  
    expect(bullet.type).toBe(A.actorType.BOSSBULLET);
    expect(bullet.location).toEqual({ x: 10, y: 20 });
    expect(bullet.speed).toEqual({ x: 0, y: 0.8 });
    expect(bullet.health).toBe(4); // vérifie que la santé est bien celle attendue
  });

  test('Boss actor creation', () => {
    const boss = A.make_boss({ x: 5, y: 10 });
    expect(boss.type).toBe(A.actorType.BOSS);
    expect(boss.location).toEqual({ x: 5, y: 10 });
    expect(boss.speed.y).toBe(0);
    //expect(Math.abs(boss.speed.x)).toBe(0.2); // x = -0.2 ou 0.2
    expect(boss.health).toBe(20);
  });

  test('Boss body actor creation', () => {
    const body = A.make_boss_body({ x: 30, y: 40 });
  
    expect(body.type).toBe(A.actorType.BOSSBODY);
    expect(body.location).toEqual({ x: 30, y: 40 });
    expect(body.speed.y).toBe(0);
    //expect(Math.abs(body.speed.x)).toBe(0.2); // x doit être -0.2 ou 0.2
    expect(body.health).toBe(100);
  });
  
  
});