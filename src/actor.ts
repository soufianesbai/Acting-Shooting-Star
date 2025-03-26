// Define a position type with x and y coordinates
type position = { x: number, y: number };

// Define a velocity type (same structure as position but semantically different)
type velocity = { x: number, y: number };

// Define a message type with a key and parameters
type message = { key: string; params: any[] };

// Enum for actor types
enum actorType {
    PLAYER = 'Player',
    ENEMY = 'Enemy',
    BULLET = 'Bullet',
    ANY = 'Any'
}

// Define the actor type and its properties and functions
type actor = {
    location: position; // Current position of the actor
    velocity?: velocity; // Optional velocity of the actor
    actions: { [key: string]: (a: actor, ...rest: any) => actor }; // Actions the actor can perform
    update: (actor: actor) => actor; // Function to update the actor's state
    send: (message: message) => actor | void; // Function to process a message
    create: (actor: actor) => void; // Function to create a new actor
    oldVersion: actor | null; // Keeps track of the previous version of the actor
    health: number; // Health points of the actor
    isDead?: boolean; // Indicates if actor should be removed
   