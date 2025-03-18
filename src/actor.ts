type position = {x : number, y : number};

type message = { key: string; params: any[] };

type actor = {
    location: position;
    actions: { [key: string]: (a: actor, ...rest: any) => actor };
    update: (actor: actor) => actor;
    send: (message: message) => void;
};

function position_add(p1: position, p2: position) : position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}

// function make_actor(p: position): actor {
//     let actor: actor = {
//         location: p,
//         actions: {},
//         update: function(actor: actor): actor {
//             // To be defined later
//             return actor;
//         },
//         send: function(message: message) {
//             // To be defined later
//         }
//     };

//     let move = (a: actor, movement: position): actor => make_actor(position_add(a.location, movement));

//     actor.actions.move = move;
    
//     return actor;
// }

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

let actor1 = make_actor({x: 0, y: 0});
console.log(actor1.location); // { x: 0, y: 0 }

let actor2 = actor1.actions["move"](actor1, {x: 1, y: 0});
console.log(actor2.location); // { x: 1, y: 0 }

export {
    position,
    message,
    actor,
}






