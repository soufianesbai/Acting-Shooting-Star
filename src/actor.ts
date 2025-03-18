

type position={
    x:number;
    y:number;
};

type message = {
    key: string;
    params: any[];
};

type actor = {
    location: position;                                  // Returns the actor location (x,y)
    send: (message: message) => void;                             // Send a message to an actor
    actions: {
      [key: string]: (a: actor, ...rest: any) => actor;  // The actions that the actor will respond to
    };
    update: (actor: actor) => actor;                            // Handles the actor list of messages
                                                         // and returns a new updated actor with an empty mailbox
};

function position_add(p1:position, p2:position):position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}
function make_actor(p: position): actor {
    let a : actor = {
          location: p,
          send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key
            const action = a.actions.k;
            a.update = (oldActor: actor): actor => {
                return action(oldUpdate(oldActor),m.params);
            }
          },
          actions: {},
          update: (oldActor: actor) : actor => oldActor  
    };
    let move = (a:actor, dx: position): actor => make_actor(position_add(a.location, dx));
    a.actions.move = move;
    return a;
}




export {
    position,
    message,
    actor,
}