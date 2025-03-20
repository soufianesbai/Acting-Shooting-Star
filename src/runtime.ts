import * as A from '#src/actor.js';

type world = {
  actors: A.actor[]; // acteurs actifs
  tick: () => world;  // fonction permettant de renvoyer un monde ou les acteurs sont mis à jour
  transmit: (messages : A.message[])=> void; // fonction permettant d'envoyer une liste de messages à tous le acteurs
  include : (newActors: A.actor[]) => void; // fonction permettant d'ajouter une liste d'acteurs au monde
}

function make_world(actors: A.actor[]): world {
  const w : world = {
    actors: actors.map((actor:A.actor) => {
      actor.create = (a:A.actor) => w.include([a]);
      return actor;
    }),
    tick: (): world => {
      const newActors = w.actors.map((actor: A.actor) => {
        const newActor = actor.send({ key: "tick", params: [] });
        if (newActor) {
          return newActor;
        }
        else{
          throw new Error("send didnt return actor");
        }
      });
      return make_world(newActors);
    },
    transmit: (messages: A.message[]) => {
      messages.forEach((m: A.message) => {
        if (m.key === "tick") {
          throw new Error("world.transmit called with a 'tick' in the messages");
        }
        w.actors.forEach((actor: A.actor) => {
          actor.send(m);
        });
      });
    },
    include: (newActors: A.actor[]) => {
      const newActorswithCreate = newActors.map((actor: A.actor) => {
        actor.create = (b: A.actor) => w.include([b]);
        return actor;
      });
      w.actors = [...w.actors, ...newActorswithCreate];
    }
  };
  return w;
}

export{
  world,
  make_world,
};