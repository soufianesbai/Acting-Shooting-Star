type position = { x: number, y: number };

type message = { key: string; params: any[] };

type actor = {
    location: position;
    actions: { [key: string]: (a: actor, ...rest: any) => actor };
    update: (actor: actor) => actor;
    send: (message: message) => actor|void;
    oldVersion : null | actor ;
};

function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}
function paramToPosition(param:any[]):position{
    return { x: param[0], y: param[1]};
}

function make_actor(p: position, oldVersion : null | actor ): actor {
    let a: actor = {
        location: p,
        actions: {},
        update: (oldActor: actor): actor => oldActor,
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];
            console.log("got action : "+k);
            if (k === "tick"){
                return a.update(a);
            }
            else{
                a.update = (oldActor: actor): actor => {
                    return action(oldUpdate(oldActor), paramToPosition(m.params));
                }
                return undefined;
            }
                
        },
        oldVersion: oldVersion
    };

    const move = (a: actor, dx: position): actor => make_actor(position_add(a.location, dx), a);

    a.actions.move = move;

    a.actions.collide = (a: actor): actor => {
        console.log("Collision!");
        return a;
    };
    return a;
}

let action : message = {key : "move",params:[1,1]};
let action1 : message = {key : "move",params:[1,1]};
let action2 : message = {key : "move",params:[1,1]};
let action3 : message = {key : "move",params:[1,1]};
let action4 : message = {key : "tick",params:[]};

let actor1 = make_actor({ x: 0, y: 0 },null);
console.log(actor1.location);
actor1.send(action);
actor1.send(action1);
actor1.send(action2);
actor1.send(action3);

let x = actor1.send(action4);
actor1 = (x)?x:actor1;

console.log(actor1.location); 
console.log(actor1.update(actor1)===actor1); 

x = actor1.send(action4);
actor1 = (x)?x:actor1;
console.log(actor1.location); 
console.log(actor1.update(actor1)===actor1); 




