import * as A from '#src/actor.js';
import * as C from '#src/collisions.js';

type world = {
  player: A.actor;
  actors: A.actor[]; // List of active actors in the world
  score: A.actor;
  tick: () => world;  // Updates the world and returns a new updated version
  transmit: (messages: A.message[]) => void; // Sends a list of messages to all actors
  include: (newActors: A.actor[]) => void; // Adds new actors to the world
  added: A.actor[], // Stores newly added actors before the next tick
}

function make_world(player: A.actor, actors: A.actor[], score: A.actor): world {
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
      w.score.send({ key: "increment", params: [] });

      const updatedScore = w.score.send({ key: "tick", params: [] }) as A.actor;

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
      C.handleCollisions(updatedPlayer, livingActors);

      livingActors.forEach((a => {
        a.send({ key: "move", params: [a.speed.x, a.speed.y] });
      }));

      updatedPlayer.create = (a: A.actor) => w.include([a]);
      livingActors.forEach((a: A.actor) => {
        a.create = (b: A.actor) => w.include([b]);
      });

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
        const copy = A.make_actor(actor.location, actor.oldVersion,
          actor.health, actor.speed, actor.type, actor.icon, actor.actions.collide); // Create an exact copy of the actor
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

export {
  world,
  make_world,
};