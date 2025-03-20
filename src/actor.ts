type position = { x: number, y: number };

type message = { key: string; params: any[] };

type actor = {
    location: position;
    actions: { [key: string]: (a: actor, ...rest: any) => actor };
    update: (actor: actor) => actor;
    send: (message: message) => actor | void;
    oldVersion: null | actor;
};

function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}
function paramToPosition(param: any[]): position {
    return { x: param[0], y: param[1] };
}

function make_actor(p: position, old: null | actor): actor {
    const a: actor = {
        location: p,
        actions: {},
        update: (oldActor: actor): actor => {
            const updated = { ...oldActor };  // Create a shallow copy of oldActor
            return (oldActor.oldVersion===null)? updated : oldActor; 
        },
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];
            // console.log("got action : "+k);
            if (k === "tick") {
                const updated : actor = a.update(a);
                if(updated!==null){
                    return make_actor(updated.location, make_actor(a.location,a.oldVersion));
                }  
                return undefined;
            }
            else{
                a.update = (oldActor: actor): actor => {
                    return action(oldUpdate(oldActor), paramToPosition(m.params));
                };
                return undefined;
            }
        },
        oldVersion: old??null
    };
    // move prend oldversion pour le parametre "oldVersion" car vu qu'on a pas recu un nouveau tick il faut garder la version du tick dernier 
    const move = (a: actor, dx: position): actor => make_actor(position_add(a.location, dx), a.oldVersion);
    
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
