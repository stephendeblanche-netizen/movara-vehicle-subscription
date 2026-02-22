import { ImageSource } from "expo-image";

/**
 * Maps vehicle make + model + colour to a local image asset.
 * Key format: "make|model|colour" (lowercase).
 * Falls back to make|model if colour not found, then to a generic placeholder.
 */
const VEHICLE_IMAGE_MAP: Record<string, ImageSource> = {
  "toyota|corolla quest|silver": require("@/assets/images/vehicles/toyota-corolla-quest-silver.jpg"),
  "toyota|corolla quest|white": require("@/assets/images/vehicles/toyota-corolla-quest-white.jpg"),
  "volkswagen|polo vivo|white": require("@/assets/images/vehicles/vw-polo-vivo-white.jpg"),
  "volkswagen|polo vivo|red": require("@/assets/images/vehicles/vw-polo-vivo-red.jpg"),
  "hyundai|creta|grey": require("@/assets/images/vehicles/hyundai-creta-grey.jpg"),
  "hyundai|creta|black": require("@/assets/images/vehicles/hyundai-creta-black.webp"),
  "toyota|hilux sc|white": require("@/assets/images/vehicles/toyota-hilux-sc-white.png"),
  "ford|ecosport|blue": require("@/assets/images/vehicles/ford-ecosport-blue.jpg"),
  "renault|kwid|orange": require("@/assets/images/vehicles/renault-kwid-orange.jpg"),
  "kia|sportage|silver": require("@/assets/images/vehicles/kia-sportage-silver.png"),
};

/**
 * Get the local image source for a vehicle by make, model and optional colour.
 * Returns undefined if no image is found.
 */
export function getVehicleImage(
  make: string,
  model: string,
  colour?: string
): ImageSource | undefined {
  const m = make.toLowerCase();
  const mod = model.toLowerCase();
  const c = (colour || "").toLowerCase();

  // Try exact match with colour
  if (c) {
    const exactKey = `${m}|${mod}|${c}`;
    if (VEHICLE_IMAGE_MAP[exactKey]) return VEHICLE_IMAGE_MAP[exactKey];
  }

  // Try first match for make|model (any colour)
  const prefix = `${m}|${mod}|`;
  for (const key of Object.keys(VEHICLE_IMAGE_MAP)) {
    if (key.startsWith(prefix)) return VEHICLE_IMAGE_MAP[key];
  }

  return undefined;
}

/**
 * List of all available vehicle image keys for testing.
 */
export const VEHICLE_IMAGE_KEYS = Object.keys(VEHICLE_IMAGE_MAP);
