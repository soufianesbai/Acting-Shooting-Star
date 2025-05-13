import * as A from '#src/actor.js';

function detectCollisions(actors: A.actor[]): [A.actor, A.actor][] {
  // Generate all possible pairs of actors
  const generatePairs = (xs: A.actor[]): [A.actor, A.actor][] =>
    xs.flatMap((a1, i) =>
      xs.slice(i + 1).map(a2 => [a1, a2] as [A.actor, A.actor])
    );

  // Filter pairs where actors are at the same position
  const areColliding = ([a1, a2]: [A.actor, A.actor]): boolean =>
    a1.location.x === a2.location.x && a1.location.y === a2.location.y;

  const haveCollided = ([a1, a2]: [A.actor, A.actor]): boolean => {
    if ((a1.oldVersion === null && a2.oldVersion === null) || a1.type === a2.type) {
      return false;
    }
    const a1Old = a1.oldVersion?.location ?? a1.location;
    const a2Old = a2.oldVersion?.location ?? a2.location;
    if ((a1.location.x === a2.location.x) &&
      ((a1Old.y < a2Old.y && a1.location.y > a2.location.y) ||
        (a1Old.y > a2Old.y && a1.location.y < a2.location.y))) {
      return true;
    }
    if ((a1.location.y === a2.location.y) &&
      ((a1Old.x < a2Old.x && a1.location.x > a2.location.x) ||
        (a1Old.x > a2Old.x && a1.location.x < a2.location.x))) {
      return true;
    }
    return false;
  };

  const collision = ([a1, a2]: [A.actor, A.actor]): boolean =>
    haveCollided([a1, a2]) || areColliding([a1, a2]);

  // Return the final collisions
  return generatePairs(actors).filter(collision);
}

function handleCollisions(player: A.actor, actors: A.actor[]) {
  // First, detect collisions between actors
  const collisions = detectCollisions([...actors, player]);

  // Process all collisions
  collisions.forEach(([a1, a2]) => {
    a1.send({ key: "collide", params: [a2.type, actors] });
    a2.send({ key: "collide", params: [a1.type, actors] });
  });
}

export {
    detectCollisions,
    handleCollisions,
  };