import * as A from '#src/actor.js';

type world = {
  player: A.actor;
  actors: A.actor[]; // List of active actors in the world
  tick: () => world;  // Updates the world and returns a new updated version
  transmit: (messages: A.message[]) => void; // Sends a list of messages to all actors
  include: (newActors: A.actor[]) => void; // Adds new actors to the world
  added: A.actor[], // Stores newly added actors before the next tick
  score: A.score;
}

type snapshot = {
  worlds: world[];
  count: number;
  current: number;

  save: (w: world) => snapshot;
  revert: (steps?: number) => world;
}

function make_snapshot(initialWorld: world, count: number): snapshot {
  const snap: snapshot = {
    worlds: [initialWorld],
    count: count,
    current: 0,

    save: (w: world): snapshot => {
      if (snap.current < snap.worlds.length - 1) {
        snap.worlds = snap.worlds.slice(0, snap.current + 1);
      }

      snap.worlds.push(w);

      snap.current = snap.worlds.length - 1;

      return snap;
    },

    revert: (steps: number = 1): world => {
      const newIndex = Math.max(0, snap.current - steps);
      snap.current = newIndex;

      return snap.worlds[newIndex];
    }
  };

  return snap;
}

function make_world(player: A.actor, actors: A.actor[], score: A.score, oldWorld: world | null = null): world {
  const w: world = {
    player: player,
    // Initialize actors and assign a `create` function to each one
    actors: actors.map((actor: A.actor) => {
      actor.create = (a: A.actor) => w.include([a]); // Allows the actor to create other actors
      return actor;
    }),

    score: score,

    // Modified tick function to include collision handling
    tick: (): world => {

      const hadShield = w.player.hasShield;

      const updatedPlayer = w.player.send({ key: "tick", params: [] });
      if (updatedPlayer === undefined)
        throw new Error("Player died");

      // Update all actors by sending them the "tick" message
      const updatedActors = w.actors.map(actor => {
        const newActor = actor.send({ key: "tick", params: [] });
        return newActor ?? actor;
      });

      let livingActors = updatedActors.filter(actor => {
        if (actor.isDead) {
          if (actor.type === A.actorType.STONE)
            score.transfer({ key: "add", params: [20] });
          else if (actor.type === A.actorType.SHOOTER)
            score.transfer({ key: "add", params: [50] });
          return false;
        }
        else
          return true;
      });
      // Filter out dead actors
      livingActors = [...livingActors, ...w.added];

      // Handle collisions between actors
      handleCollisions(updatedPlayer, livingActors);

      livingActors.forEach((a => {
        a.send({ key: "move", params: [a.speed.x, a.speed.y] });
      }));

      updatedPlayer.create = (a: A.actor) => w.include([a]);
      livingActors.forEach((a: A.actor) => {
        a.create = (b: A.actor) => w.include([b]);
      });

      const updatedScore: A.score = score.transfer({ key: "tick", params: [] }) ?? score;

      // Create a new world with the living actors and the new ones
      const worldWithUpdatedActors = make_world(updatedPlayer ?? w.player, livingActors, updatedScore);

      const shouldHaveShield = hadShield || updatedPlayer.hasShield;
      worldWithUpdatedActors.player.hasShield = shouldHaveShield;

      return worldWithUpdatedActors;

    },


    // Transmit function: sends messages to all actors
    transmit: (messages: A.message[]) => {
      messages.forEach((m: A.message) => {
        if (m.key === "tick") {
          throw new Error("world.transmit called with a 'tick' in the messages");
        }
        w.actors.forEach((actor: A.actor) => {
          actor.send(m); // Each actor receives the message
        });
      });
    },

    // Include function: adds new actors to the `added` list
    include: (newActors: A.actor[]) => {
      // Stores the old added actors
      const oldAdded = w.added;

      // Create a copy of each actor before adding them to avoid unwanted modifications
      const newActorswithCreate = newActors.map((actor: A.actor) => {
        const copy = A.make_actor(actor.location, actor.oldVersion, actor.health, actor.speed, actor.type, actor.icon, actor.actions.collide); // Create an exact copy of the actor
        copy.create = (b: A.actor) => w.include([b]);  // Ensures the copied actor can create new actors
        return copy;
      });

      // Update the list of actors to be added in the next tick
      w.added = [...oldAdded, ...newActorswithCreate];
    },

    added: [], // List of actors waiting to be added in the next tick
  };

  w.player.create = (b: A.actor) => w.include([b]);

  return w;
}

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
  world,
  snapshot,
  make_snapshot,
  make_world,
  detectCollisions,
  handleCollisions,
};