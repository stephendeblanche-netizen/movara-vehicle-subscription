import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { getVehicleImage } from "@/lib/vehicle-images";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
  StyleSheet,
} from "react-native";

export default function VehicleSelectScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ applicationId?: string }>();
  const applicationId = params.applicationId ? Number(params.applicationId) : undefined;

  const vehiclesQuery = trpc.vehicles.list.useQuery();
  const appQuery = trpc.applications.getById.useQuery(
    { id: applicationId! },
    { enabled: !!applicationId }
  );
  const fallbackQuery = trpc.applications.get.useQuery(undefined, { enabled: !applicationId });
  const app = applicationId ? appQuery.data : fallbackQuery.data;
  const appId = app?.id;

  const updateMutation = trpc.applications.updateStep.useMutation();

  const [selectedId, setSelectedId] = useState<number | null>(app?.vehicleId ?? null);
  const [filter, setFilter] = useState<string>("all");

  const vehicles = vehiclesQuery.data ?? [];
  const categories: string[] = ["all", ...(Array.from(new Set(vehicles.map((v: any) => v.category))) as string[])];
  const filtered = filter === "all" ? vehicles : vehicles.filter((v: any) => v.category === filter);

  const handleSelect = useCallback(
    async (vehicleId: number) => {
      if (!appId) return;
      setSelectedId(vehicleId);
      try {
        const vehicle = vehicles.find((v: any) => v.id === vehicleId);
        await updateMutation.mutateAsync({
          applicationId: appId,
          step: "vehicle",
          data: { vehicleId, preferredColour: vehicle?.colour || "" },
        });
        router.push(`/apply/review?applicationId=${appId}` as any);
      } catch (err) {
        console.error("Failed to save vehicle:", err);
      }
    },
    [appId, vehicles, updateMutation],
  );

  if (vehiclesQuery.isLoading) {
    return (
      <ScreenContainer edges={["left", "right"]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={["left", "right"]}>
      <View style={{ flex: 1 }}>
        <View style={styles.stepRow}>
          <View style={[styles.stepIndicator, { backgroundColor: colors.accent + "18" }]}>
            <Text style={[styles.stepText, { color: colors.accent }]}>Step 4 of 6</Text>
          </View>
        </View>

        <FlatList
          horizontal
          data={categories}
          keyExtractor={(item: string) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setFilter(item as string)}
              style={({ pressed }) => [
                styles.filterChip,
                {
                  backgroundColor: filter === item ? colors.accent : "#0F1629",
                  borderColor: filter === item ? colors.accent : colors.border,
                },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text style={[styles.filterText, { color: filter === item ? "#1B2444" : colors.foreground }]}>
                {(item as string) === "all" ? "All" : (item as string).charAt(0).toUpperCase() + (item as string).slice(1)}
              </Text>
            </Pressable>
          )}
        />

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isSelected = selectedId === item.id;
            const vehicleImg = getVehicleImage(item.make, item.model, item.colour);
            return (
              <Pressable
                onPress={() => handleSelect(item.id)}
                disabled={updateMutation.isPending}
                style={({ pressed }) => [
                  styles.vehicleCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isSelected ? colors.accent : colors.border,
                    borderWidth: isSelected ? 2 : 1,
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                {/* Vehicle Image */}
                {vehicleImg ? (
                  <Image
                    source={vehicleImg}
                    style={styles.vehicleImage}
                    contentFit="cover"
                  />
                ) : (
                  <View style={[styles.vehicleImagePlaceholder, { backgroundColor: "#1B2444" }]}>
                    <IconSymbol name="car.fill" size={40} color={colors.accent} />
                  </View>
                )}

                <View style={styles.cardBody}>
                  <View style={styles.vehicleHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.vehicleName, { color: colors.foreground }]}>
                        {item.make} {item.model}
                      </Text>
                      <Text style={[styles.vehicleDetails, { color: colors.muted }]}>
                        {item.year} · {item.colour} · {item.category}
                      </Text>
                    </View>
                    {isSelected && <IconSymbol name="checkmark.circle.fill" size={24} color={colors.accent} />}
                  </View>
                  <Text style={[styles.vehicleDesc, { color: colors.muted }]}>{item.description}</Text>
                  <View style={[styles.priceRow, { borderTopColor: colors.border }]}>
                    <Text style={[styles.priceLabel, { color: colors.muted }]}>Monthly subscription</Text>
                    <Text style={[styles.priceAmount, { color: colors.accent }]}>R{Number(item.monthlyRate).toLocaleString()}/mo</Text>
                  </View>
                  <Text style={[styles.includes, { color: colors.muted }]}>
                    Includes insurance, maintenance & repairs
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  stepRow: { paddingHorizontal: 20, paddingTop: 12 },
  stepIndicator: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 },
  stepText: { fontSize: 13, fontWeight: "700" },
  filterRow: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: "600" },
  listContent: { padding: 20, paddingTop: 0, gap: 14 },
  vehicleCard: { borderRadius: 16, overflow: "hidden" },
  vehicleImage: { width: "100%", height: 180, backgroundColor: "#1B2444" },
  vehicleImagePlaceholder: { width: "100%", height: 140, justifyContent: "center", alignItems: "center" },
  cardBody: { padding: 16 },
  vehicleHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  vehicleName: { fontSize: 17, fontWeight: "700" },
  vehicleDetails: { fontSize: 13, marginTop: 2 },
  vehicleDesc: { fontSize: 13, lineHeight: 20, marginTop: 10 },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingTop: 12, borderTopWidth: 0.5 },
  priceLabel: { fontSize: 13 },
  priceAmount: { fontSize: 18, fontWeight: "800" },
  includes: { fontSize: 11, marginTop: 4 },
});
