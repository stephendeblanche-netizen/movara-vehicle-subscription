import { ImageSource } from "expo-image";

/**
 * Maps vehicle make + model + colour to a local image asset.
 * Key format: "make|model|colour" (lowercase).
 * Falls back to make|model if colour not found, then to a generic placeholder.
 */
const VEHICLE_IMAGE_MAP: Record<string, ImageSource> = {
  // Toyota
  "toyota|corolla quest|white": require("@/assets/images/vehicles/toyota-corolla-quest-white.jpg"),
  "toyota|corolla quest|silver": require("@/assets/images/vehicles/toyota-corolla-quest-silver.jpg"),
  "toyota|starlet|silver": require("@/assets/images/vehicles/toyota-starlet-silver.jpg"),
  "toyota|hilux 2.4 gd|silver": require("@/assets/images/vehicles/toyota-hilux-gd-silver.webp"),
  "toyota|hilux sc|white": require("@/assets/images/vehicles/toyota-hilux-sc-white.png"),
  "toyota|urban cruiser|bronze": require("@/assets/images/vehicles/toyota-urban-cruiser-bronze.jpg"),

  // Volkswagen
  "volkswagen|polo vivo|white": require("@/assets/images/vehicles/vw-polo-vivo-white.jpg"),
  "volkswagen|polo vivo|red": require("@/assets/images/vehicles/vw-polo-vivo-red.jpg"),
  "volkswagen|polo|blue": require("@/assets/images/vehicles/vw-polo-blue.jpg"),

  // Hyundai
  "hyundai|creta|grey": require("@/assets/images/vehicles/hyundai-creta-grey.jpg"),
  "hyundai|creta|black": require("@/assets/images/vehicles/hyundai-creta-black.webp"),
  "hyundai|grand i10|white": require("@/assets/images/vehicles/hyundai-grand-i10-white.webp"),
  "hyundai|venue|grey": require("@/assets/images/vehicles/hyundai-venue-grey.webp"),

  // Suzuki
  "suzuki|swift|orange": require("@/assets/images/vehicles/suzuki-swift-orange.jpg"),
  "suzuki|vitara brezza|white": require("@/assets/images/vehicles/suzuki-vitara-brezza-white.jpg"),

  // Nissan
  "nissan|np200|white": require("@/assets/images/vehicles/nissan-np200-white.jpg"),

  // Ford
  "ford|ecosport|blue": require("@/assets/images/vehicles/ford-ecosport-blue.jpg"),

  // Renault
  "renault|kwid|orange": require("@/assets/images/vehicles/renault-kwid-orange.jpg"),
  "renault|kwid|red": require("@/assets/images/vehicles/renault-kwid-red.jpg"),

  // Kia
  "kia|sportage|silver": require("@/assets/images/vehicles/kia-sportage-silver.png"),
  "kia|picanto|yellow": require("@/assets/images/vehicles/kia-picanto-yellow.jpg"),

  // Haval
  "haval|jolion|black": require("@/assets/images/vehicles/haval-jolion-black.jpg"),

  // Honda
  "honda|fit|blue": require("@/assets/images/vehicles/honda-fit-blue.jpg"),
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

  // Try first match for make only (any model)
  const makePrefix = `${m}|`;
  for (const key of Object.keys(VEHICLE_IMAGE_MAP)) {
    if (key.startsWith(makePrefix)) return VEHICLE_IMAGE_MAP[key];
  }

  return undefined;
}

/**
 * List of all available vehicle image keys for testing.
 */
export const VEHICLE_IMAGE_KEYS = Object.keys(VEHICLE_IMAGE_MAP);
