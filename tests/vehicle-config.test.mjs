import test from "node:test";
import assert from "node:assert/strict";

import {
    buildUnlinkSourceVehicleUpdate,
    buildVehicleConfigFromItem,
    hasVehicleSourcePreset,
    isVehicleSourceItem,
    resolveSourceVehicleDisplay,
} from "../scripts/vehicle-config.js";

const MODULE_ID = "cyberpunk-red-vehicles";

test("isVehicleSourceItem accepts only vehicle items", () => {
    assert.equal(isVehicleSourceItem({type: "vehicle"}), true);
    assert.equal(isVehicleSourceItem({type: "weapon"}), false);
    assert.equal(isVehicleSourceItem({type: "itemUpgrade"}), false);
    assert.equal(isVehicleSourceItem(null), false);
    assert.equal(isVehicleSourceItem(undefined), false);
});

test("hasVehicleSourcePreset detects configured vehicles and ignores fresh/unlinked ones", () => {
    const makeActor = (flags = {}) => ({
        getFlag: (scope, key) => (scope === MODULE_ID ? flags[key] : undefined),
    });

    assert.equal(hasVehicleSourcePreset(makeActor(), MODULE_ID), false);
    assert.equal(hasVehicleSourcePreset(makeActor({sourceItemUuid: "", sourceItemName: "   "}), MODULE_ID), false);
    assert.equal(hasVehicleSourcePreset(makeActor({sourceItemUuid: "Item.v1"}), MODULE_ID), true);
    assert.equal(hasVehicleSourcePreset(makeActor({sourceItemName: "Superbike"}), MODULE_ID), true);
    assert.equal(hasVehicleSourcePreset(null, MODULE_ID), false);
});

test("buildVehicleConfigFromItem maps vehicle item fields, flags, and baseStats", () => {
    const item = {
        type: "vehicle",
        uuid: "Compendium.cyberpunk-red-core.core_vehicles.Item.av4",
        name: "AV-4 Multipurpose Aerodyne",
        img: "icons/vehicles/av4.webp",
        system: {
            sdp: 100,
            seats: 6,
            speedCombat: 40,
            speedNarrative: "200 MPH / 322 KPH",
            description: {value: "<p>Armored aerodyne.</p>"},
        },
    };

    const config = buildVehicleConfigFromItem(item, MODULE_ID);
    assert.ok(config);
    assert.deepEqual(config.baseStats, {
        sdpMax: 100,
        spMax: 0,
        seats: 6,
        speedCombat: 40,
    });
    assert.deepEqual(config.updateData, {
        name: "AV-4 Multipurpose Aerodyne",
        img: "icons/vehicles/av4.webp",
        "prototypeToken.texture.src": "icons/vehicles/av4.webp",
        "system.sdp.value": 100,
        "system.sdp.max": 100,
        "system.sp.value": 0,
        "system.sp.max": 0,
        "system.seats": 6,
        "system.speedCombat": 40,
        "system.speedNarrative": "200 MPH / 322 KPH",
        "system.vehicleType": "AV-4 Multipurpose Aerodyne",
        "system.notes": "<p>Armored aerodyne.</p>",
        "flags.cyberpunk-red-vehicles.baseStats": {
            sdpMax: 100,
            spMax: 0,
            seats: 6,
            speedCombat: 40,
        },
        "flags.cyberpunk-red-vehicles.sourceItemUuid":
            "Compendium.cyberpunk-red-core.core_vehicles.Item.av4",
        "flags.cyberpunk-red-vehicles.sourceItemName": "AV-4 Multipurpose Aerodyne",
        "flags.cyberpunk-red-vehicles.sourceItemImg": "icons/vehicles/av4.webp",
    });
});

test("buildVehicleConfigFromItem sanitizes missing or invalid stats and omits blank img", () => {
    const item = {
        type: "vehicle",
        uuid: "Item.drone1",
        name: "Scout Drone",
        img: "",
        system: {
            sdp: 0,
            seats: "0",
            speedCombat: -5,
            speedNarrative: null,
            description: {},
        },
    };

    const config = buildVehicleConfigFromItem(item, MODULE_ID);
    assert.equal(config.updateData["system.sdp.max"], 1);
    assert.equal(config.updateData["system.sdp.value"], 1);
    assert.equal(config.updateData["system.seats"], 0);
    assert.equal(config.updateData["system.speedCombat"], 0);
    assert.equal(config.updateData["system.speedNarrative"], "");
    assert.equal(config.updateData["system.notes"], "");
    assert.equal("img" in config.updateData, false);
    assert.equal("prototypeToken.texture.src" in config.updateData, false);

    const fallbackSdp = buildVehicleConfigFromItem(
        {type: "vehicle", name: "Bare", system: {sdp: ""}},
        MODULE_ID
    );
    assert.equal(fallbackSdp.updateData["system.sdp.max"], 50);
    assert.equal(buildVehicleConfigFromItem({type: "weapon", name: "Gun"}, MODULE_ID), null);
});

test("buildUnlinkSourceVehicleUpdate clears vehicleType and source item flags", () => {
    assert.deepEqual(buildUnlinkSourceVehicleUpdate(MODULE_ID), {
        "system.vehicleType": "",
        "flags.cyberpunk-red-vehicles.-=sourceItemUuid": null,
        "flags.cyberpunk-red-vehicles.-=sourceItemName": null,
        "flags.cyberpunk-red-vehicles.-=sourceItemImg": null,
    });
});

test("resolveSourceVehicleDisplay handles empty, live, cached, and missing legacy states", () => {
    assert.equal(resolveSourceVehicleDisplay({}), null);

    assert.deepEqual(
        resolveSourceVehicleDisplay({
            sourceItem: {
                uuid: "Item.v1",
                name: "Compact Groundcar",
                img: "car.png",
                sheet: {render() {}},
            },
            sourceItemUuid: "Item.v1",
            sourceItemName: "Old Name",
            sourceItemImg: "old.png",
        }),
        {
            uuid: "Item.v1",
            name: "Compact Groundcar",
            img: "car.png",
            canOpen: true,
            isMissing: false,
        }
    );

    assert.deepEqual(
        resolveSourceVehicleDisplay({
            sourceItem: null,
            sourceItemUuid: "Compendium.pack.Item.deleted",
            sourceItemName: "Superbike",
            sourceItemImg: "bike.png",
        }),
        {
            uuid: "Compendium.pack.Item.deleted",
            name: "Superbike",
            img: "bike.png",
            canOpen: false,
            isMissing: false,
        }
    );

    assert.deepEqual(
        resolveSourceVehicleDisplay({
            sourceItem: null,
            sourceItemUuid: "Item.legacyMissing",
            sourceItemName: null,
            sourceItemImg: null,
        }),
        {
            uuid: "Item.legacyMissing",
            name: null,
            img: null,
            canOpen: false,
            isMissing: true,
        }
    );
});
