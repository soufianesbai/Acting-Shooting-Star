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
    const a: actor = {
        location: p,
        actions: {},
        update: (oldActor: actor): actor => oldActor,
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];
            // console.log("got action : "+k);
            if (k === "tick"){
                return a.update(a);
            }
            else{
                a.update = (oldActor: actor): actor => {
                    return action(oldUpdate(oldActor), paramToPosition(m.params));
                };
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

export {
    make_actor,
    position,
    message,
    actor,
};
