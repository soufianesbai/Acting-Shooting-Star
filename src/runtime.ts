import * as A from '#src/actor.js';

type world = {
  player: A.actor;
  actors: A.actor[]; // List of active actors in the world
  tick: () => world;  // Updates the world and returns a new updated version
  transmit: (messages: A.message[]) => void; // Sends a list of messages to all actors
  include: (newActors: A.actor[]) => void; // Adds new actors to the world
  revert: (steps?: number) => world;
  added: A.actor[], // Stores newly added actors before the next tick
  oldWorld: world | null;
}

function make_world(player: A.actor, actors: A.actor[], oldWorld: world | null = null): world {
  const w: world = {
    player: player,
    // Initialize actors and assign a `create` function to each one
    actors: actors.map((actor: A.actor) => {
      actor.create = (a: A.actor) => w.include([a]); // Allows the actor to create other actors
      return actor;
    }),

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

      let livingActors = updatedActors.filter(actor => !actor.isDead);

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

      // Create a new world with the living actors and the new ones
      const worldWithUpdatedActors = make_world(updatedPlayer ?? w.player, livingActors, w);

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
        const copy = A.make_actor(actor.location, actor.oldVersion, actor.health, actor.speed, actor.type); // Create a copy of the actor
        copy.create = (b: A.actor) => w.include([b]);  // Ensures the copied actor can create new actors
        return copy;
      });

      // Update the list of actors to be added in the next tick
      w.added = [...oldAdded, ...newActorswithCreate];
    },

    revert: (steps: number = 1): world => {
      let currentWorld: world | null = w;
      for (let i = 0; i < steps; i++) {
        currentWorld = currentWorld?.oldWorld;
        if (currentWorld === null) {
          return w; 
        }
      }

      const revertedWorld = make_world(currentWorld.player, currentWorld.actors);

      revertedWorld.oldWorld = currentWorld.oldWorld;

      return revertedWorld;
    },

    added: [], // List of actors waiting to be added in the next tick
    oldWorld: oldWorld,
  };

  // boss: (): world => {

  // }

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
    if (a1.oldVersion === null || a2.oldVersion === null || a1.type === a2.type) {
      return false;
    }
    if ((a1.location.x === a2.location.x) &&
      ((a1.oldVersion.location.y < a2.oldVersion.location.y && a1.location.y > a2.location.y) ||
        (a1.oldVersion.location.y > a2.oldVersion.location.y && a1.location.y < a2.location.y))) {
      return true;
    }
    if ((a1.location.y === a2.location.y) &&
      ((a1.oldVersion.location.x < a2.oldVersion.location.x && a1.location.x > a2.location.x) ||
        (a1.oldVersion.location.x > a2.oldVersion.location.x && a1.location.x < a2.location.x))) {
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
    // Determine which actor is the player (if any)
    const player = a1.type === A.actorType.PLAYER ? a1 : a2.type === A.actorType.PLAYER ? a2 : null;

    // Determine which actor is the playerBullet (if any)
    const playerBullet = a1.type === A.actorType.PLAYERBULLET ? a1 : a2.type === A.actorType.PLAYERBULLET ? a2 : null;

    if (player) {
      // Determine the other actor
      const otherActor = player === a1 ? a2 : a1;

      if (player.hasShield && (otherActor.type === A.actorType.STONE ||
        otherActor.type === A.actorType.SHOOTER ||
        otherActor.type === A.actorType.SHOOTERBULLET)) {
        otherActor.send({ key: "collide", params: [] });
      } else {
        // Handle player collisions with different types
        switch (otherActor.type) {
          case A.actorType.SHOOTERBULLET:
            // Send collide to both
            player.send({ key: "collide", params: [] });
            otherActor.send({ key: "collide", params: [] });
            break;
          case A.actorType.STONE:
            // Send collide to both
            player.send({ key: "collide", params: [] });
            otherActor.send({ key: "collide", params: [] });
            break;
          case A.actorType.SHOOTER:
            // Send collide to both
            player.send({ key: "collide", params: [] });
            otherActor.send({ key: "collide", params: [] });
            break;

          case A.actorType.POWERUP:
            // Send collide to power up (to remove it) and heal to player
            player.send({ key: "heal", params: [1] }); // heal by 1
            otherActor.send({ key: "collide", params: [] });
            break;

          case A.actorType.SHIELD:
            player.send({ key: "activateShield", params: [] });
            otherActor.send({ key: "collide", params: [] });
            break;

          case A.actorType.FREEZE:
            // Freeze all enemies 
            player.contact({ key: "freeze", params: [] }, actors);
            otherActor.send({ key: "collide", params: [] });
            break;

          case A.actorType.BOSSBULLET:
            // Send collide to both
            player.send({ key: "collide", params: [] });
            otherActor.send({ key: "collide", params: [] });
            break;

          case A.actorType.BOSSBOMB:
            // Send collide to both
            player.send({ key: "collide", params: [3] });
            otherActor.send({ key: "collide", params: [] });
            break;

          default:
            // Default case - no special handling
            break;
        }
      }
    }

    if (playerBullet) {
      // Determine the other actor
      const otherActor = player === a1 ? a2 : a1;
      if (otherActor.type === A.actorType.SHOOTER || otherActor.type === A.actorType.STONE || otherActor.type === A.actorType.SHOOTERBULLET || otherActor.type === A.actorType.BOSS || otherActor.type === A.actorType.BOSSBULLET) {
        // Send collide to both
        playerBullet.send({ key: "collide", params: [] });
        otherActor.send({ key: "collide", params: [] });
      }
      else if (otherActor.type === A.actorType.BOSSBODY) {
        playerBullet.send({ key: "collide", params: [] });
        actors.forEach(actor => {
          if (actor.type === A.actorType.BOSS) {
            actor.send({ key: "collide", params: [] });
          }
        });
      }
    }
  });
}

export {
  world,
  make_world,
  detectCollisions,
  handleCollisions,
};