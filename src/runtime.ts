import * as A from '#src/actor.js';

type world = {
  actors: A.actor[]; // acteurs actifs
  tick: () => world;  // fonction permettant de renvoyer un monde ou les acteurs sont mis à jour
  transmit: (messages : A.message[])=> void; // fonction permettant d'envoyer une liste de messages à tous le acteurs
  include : (newActors: A.actor[]) => void; // fonction permettant d'ajouter une liste d'acteurs au monde
  added: () => A.actor[]; // fonction permettant de stocker les listes fourni à include dans l'intervalle du temps entre 2 ticks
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
      return make_world([...newActors,...w.added()]);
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
    added: () => [],
    include: (newActors: A.actor[]) => {
      const oldAdded = w.added;
      const newActorswithCreate = newActors.map((actor: A.actor) => {
        const copy = A.make_actor(actor.location, actor.oldVersion); // ce code crée une copie 
        copy.create = (b: A.actor) => w.include([b]); // et donc si on modifie l acteur ajouté au dehors du world ce ne modifie pas celui du world
        return copy;
        // actor.create = (b: A.actor) => w.include([b]);
        // return actor; //ce code agit sur le meme acteur et lui met dans added 
      });
      w.added = () => [...oldAdded(),...newActorswithCreate];
    }
  };
  return w;
}

export{
  world,
  make_world,
};