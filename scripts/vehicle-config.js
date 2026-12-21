function parseFiniteNumber(value) {
    if (value === null || value === undefined) return Number.NaN;
    if (typeof value === "string" && value.trim() === "") return Number.NaN;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function toNonNegativeInt(value, fallback = 0) {
    const parsed = parseFiniteNumber(value);
    return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : fallback;
}

function toPositiveInt(value, fallback = 1) {
    const parsed = parseFiniteNumber(value);
    return Number.isFinite(parsed) ? Math.max(1, Math.trunc(parsed)) : fallback;
}

export function isVehicleSourceItem(item) {
    return item?.type === "vehicle";
}

export function hasVehicleSourcePreset(actor, moduleId) {
    if (!actor || typeof actor.getFlag !== "function") return false;
    const uuid = actor.getFlag(moduleId, "sourceItemUuid");
    if (typeof uuid === "string" && uuid.trim()) return true;
    const name = actor.getFlag(moduleId, "sourceItemName");
    return typeof name === "string" && name.trim().length > 0;
}

export function buildVehicleConfigFromItem(item, moduleId) {
    if (!isVehicleSourceItem(item)) return null;

    const name = String(item.name ?? "").trim();
    const img = typeof item.img === "string" && item.img.trim() ? item.img : null;
    const uuid = typeof item.uuid === "string" && item.uuid.trim() ? item.uuid : null;

    const sdp = toPositiveInt(item.system?.sdp, 50);
    const seats = toNonNegativeInt(item.system?.seats, 0);
    const speedCombat = toNonNegativeInt(item.system?.speedCombat, 0);
    const speedNarrative = String(item.system?.speedNarrative ?? "");
    const notes = String(item.system?.description?.value ?? "");

    const baseStats = {
        sdpMax: sdp,
        spMax: 0,
        seats,
        speedCombat,
    };

    const updateData = {
        ...(name ? {name} : {}),
        ...(img ? {img, "prototypeToken.texture.src": img} : {}),
        "system.sdp.value": sdp,
        "system.sdp.max": sdp,
        "system.sp.value": 0,
        "system.sp.max": 0,
        "system.seats": seats,
        "system.speedCombat": speedCombat,
        "system.speedNarrative": speedNarrative,
        "system.vehicleType": name,
        "system.notes": notes,
        [`flags.${moduleId}.baseStats`]: baseStats,
        [`flags.${moduleId}.sourceItemUuid`]: uuid,
        [`flags.${moduleId}.sourceItemName`]: name,
        [`flags.${moduleId}.sourceItemImg`]: img,
    };

    return {updateData, baseStats};
}

export function buildUnlinkSourceVehicleUpdate(moduleId) {
    return {
        "system.vehicleType": "",
        [`flags.${moduleId}.-=sourceItemUuid`]: null,
        [`flags.${moduleId}.-=sourceItemName`]: null,
        [`flags.${moduleId}.-=sourceItemImg`]: null,
    };
}

export function resolveSourceVehicleDisplay({
    sourceItem = null,
    sourceItemUuid = null,
    sourceItemName = null,
    sourceItemImg = null,
} = {}) {
    const cleanUuid =
        typeof sourceItemUuid === "string" && sourceItemUuid.trim() ? sourceItemUuid.trim() : null;
    const liveName = typeof sourceItem?.name === "string" ? sourceItem.name.trim() : "";
    const cachedName = typeof sourceItemName === "string" ? sourceItemName.trim() : "";
    const name = liveName || cachedName || null;

    if (!sourceItem && !cleanUuid && !name) {
        return null;
    }

    const liveImg = typeof sourceItem?.img === "string" && sourceItem.img.trim() ? sourceItem.img : null;
    const cachedImg = typeof sourceItemImg === "string" && sourceItemImg.trim() ? sourceItemImg : null;

    return {
        uuid: sourceItem?.uuid ?? cleanUuid,
        name,
        img: liveImg ?? cachedImg,
        canOpen: Boolean(sourceItem?.sheet),
        isMissing: !sourceItem && !name && Boolean(cleanUuid),
    };
}
