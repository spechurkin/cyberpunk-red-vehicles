import VehicleDataModel from "./vehicle-datamodel.js";
import CPRVehicleActor from "./vehicle-actor.js";
import CPRVehicleSheet from "./vehicle-sheet.js";
import {getActorsCollection, installVehicleActorProxy} from "./foundry-compat.js";

const MODULE_ID = "cyberpunk-red-vehicles";
const VEHICLE_TYPE = `${MODULE_ID}.vehicle`;

Hooks.once("init", () => {
    console.log(`${MODULE_ID} | Initializing CPR Vehicles module`);

    if (!Handlebars.helpers?.eq) {
        Handlebars.registerHelper("eq", function (a, b) {
            return a === b;
        });
    }

    CONFIG.Actor.dataModels[VEHICLE_TYPE] = VehicleDataModel;

    installVehicleActorProxy(CONFIG.Actor, VEHICLE_TYPE, CPRVehicleActor);

    getActorsCollection().registerSheet(MODULE_ID, CPRVehicleSheet, {
        types: [VEHICLE_TYPE],
        makeDefault: true,
        label: "CPRVEHICLES.SheetLabel",
    });

    console.log(`${MODULE_ID} | Data model, actor proxy, and sheet registered`);
});

Hooks.once("ready", () => {
    console.log(`${MODULE_ID} | Module ready. Actor.TYPES:`, Actor.TYPES);

    const vehicleActors = game.actors.filter((actor) => actor.type === VEHICLE_TYPE);
    for (const actor of vehicleActors) {
        if (!game.user?.isGM && !actor.isOwner) continue;
        if (typeof actor.ensureVehicleUpgradeInstallStateMigration === "function") {
            actor.ensureVehicleUpgradeInstallStateMigration();
        }
    }
});
