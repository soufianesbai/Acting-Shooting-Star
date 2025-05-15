import * as Ac from '#src/actor.js';
import * as At from '#src/attributes.js';


const shoot = (a: Ac.Actor, bullet : Ac.Actor): Ac.Actor => {
    // Create a bullet in front of the player
    if(a.attributes.location === undefined){
        throw new Error("shoot called on player with undefined location.");
    }
    // Use the create function to add the bullet to the world
    a.create(bullet);

    return a;
};

const heal = (a: Ac.Actor, heals: number = 1): Ac.Actor => {
    if(a.attributes.health === undefined){
        throw new Error("heal called on actor w/ health");
    }
    const newHealth : number = (a.attributes.health < 10) ? 1 : 0;
    return Ac.make_actor(a.attributes.changeHealth(newHealth), a.oldVersion,undefined, a.create);
};

const hit = (a: Ac.Actor, damage: number = 1): Ac.Actor => {
    if(a.attributes.health === undefined){
        throw new Error("hit called on actor w/ health");
    }
    return Ac.make_actor(a.attributes.changeHealth(-damage), a.oldVersion,undefined, a.create);
};

const freeze = (a: Ac.Actor, b : boolean): Ac.Actor => {
    if(!(a.attributes.type === At.actorType.STONE || a.attributes.type === At.actorType.SHOOTER)){
        throw new Error(`freeze called on invalid type : ${a.attributes.type}`);
    }
    return Ac.make_actor(a.attributes.freeze(b), a.oldVersion,undefined, a.create);
};

const setShield = (a: Ac.Actor, b: boolean): Ac.Actor => {
   return Ac.make_actor(a.attributes.shield(b), a.oldVersion,undefined, a.create);
};

const move = (a: Ac.Actor, x:number,y:number): Ac.Actor => {
    // console.log(`Moving by dx: ${params[0]}, dy: ${params[1]} from ${a.attributes.location}`); // Debug log
    const pos = {x:x, y:y}; 
    const newAtt = a.attributes.changeLocation(pos);
    // console.log(`Moving by dx: ${params[0]}, dy: ${params[1]} from ${newAtt.location}`); 
   return Ac.make_actor(newAtt, a.oldVersion,undefined, a.create);
};

export{
    move,shoot, heal, freeze, setShield, hit
};