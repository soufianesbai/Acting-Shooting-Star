// Define a position type with x and y coordinates
type position = { x: number, y: number };

// Define a message type with a key and parameters
type message = { key: string; params: any[] };

// Define the actor type and its properties and functions
type actor = {
    location: position; // Current position of the actor
    actions: { [key: string]: (a: actor, ...rest: any) => actor }; // Actions the actor can perform
    update: (actor: actor) => actor; // Function to update the actor's state
    send: (message: message) => actor | void; // Function to process a message
    create: (actor: actor) => void; // Function to create a new actor
    oldVersion: actor | null; // Keeps track of the previous version of the actor
};

// Adds two positions together and returns the result
function position_add(p1: position, p2: position): position {
    return { x: p1.x + p2.x, y: p1.y + p2.y };
}
// Converts an array of parameters into a position
function paramToPosition(param: any[]): position {
    return { x: param[0], y: param[1] };
}

// Function to create a new actor
function make_actor(p: position, old: null | actor): actor {
    const a: actor = {
        location: p, // Set initial position
        actions: {},// Initialize empty action list

        // Function to update the actor
        update: (oldActor: actor): actor => oldActor,

        // Function to send a message to the actor
        send: (m: message) => {
            const oldUpdate = a.update;
            const k = m.key;
            const action = a.actions[k];
            // If the message is a "tick", update the actor and store the old version
            if (k === "tick") {
                const updated: actor = a.update(a);
                return make_actor(updated.location, make_actor(a.location, a.oldVersion));
            }
            // Otherwise, modify the update function based on the action received
            else {
                a.update = (oldActor: actor): actor => {
                    return action(oldUpdate(oldActor), paramToPosition(m.params));
                };
                return undefined; // Return nothing if it's not a "tick"
            }
        },

        oldVersion: old ?? null, // Store the previous version of the actor

        create: (actor: actor) => {
            return undefined;
        },
    };

    // Move function: creates a new actor with an updated position
    const move = (a: actor, movement: position): actor => make_actor(position_add(a.location, movement), a.oldVersion);

    // Assign the move function to the actions list
    a.actions.move = move;
    
    // Not yet fully implemented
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
