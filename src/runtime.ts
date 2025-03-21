import * as A from '#src/actor.js';

type world = {
  actors: A.actor[]; // List of active actors in the world
  tick: () => world;  // Updates the world and returns a new updated version
  transmit: (messages: A.message[]) => void; // Sends a list of messages to all actors
  include: (newActors: A.actor[]) => void; // Adds new actors to the world
  added: A.actor[]; // Temporarily stores newly added actors before the next tick
}

function make_world(actors: A.actor[]): world {
  const w: world = {
    // Initialize actors and assign a `create` function to each one
    actors: actors.map((actor: A.actor) => {
      actor.create = (a: A.actor) => w.include([a]); // Allows the actor to create other actors
      return actor;
    }),

    // Tick function: updates all actors and returns a new world state
    tick: (): world => {
      const newActors = w.actors.map((actor: A.actor) => {
        const newActor = actor.send({ key: "tick", params: [] });
        return newActor ?? actor; // If `send` returns null, keep the old actor
      });
      return make_world([...newActors, ...w.added]); // Recreate the world with updated actors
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

    added: [], // List of actors waiting to be added in the next tick

    // Include function: adds new actors to the `added` list
    include: (newActors: A.actor[]) => {
      // Stores the old added actors
      const oldAdded = w.added;

      // Create a copy of each actor before adding them to avoid unwanted modifications
      const newActorswithCreate = newActors.map((actor: A.actor) => {
        const copy = A.make_actor(actor.location, actor.oldVersion); // Create a copy of the actor
        copy.create = (b: A.actor) => w.include([b]);  // Ensures the copied actor can create new actors
        return copy; 
      });

      // Update the list of actors to be added in the next tick
      w.added = [...oldAdded, ...newActorswithCreate];
    }
  };
  
  return w;
}

export {
  world,
  make_world,
};