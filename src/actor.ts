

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
