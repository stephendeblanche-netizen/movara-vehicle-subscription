import { Image } from "expo-image";
import { Text, View, StyleSheet } from "react-native";
import { useColors } from "@/hooks/use-colors";

interface MovaraHeaderProps {
  /** Optional subtitle shown below "Movara" */
  subtitle?: string;
  /** Whether to show a compact version (smaller logo + text inline) */
  compact?: boolean;
}

/**
 * Movara branded header bar with logo mark and name.
 * Use on all main tab screens for consistent branding.
 */
export function MovaraHeader({ subtitle, compact = false }: MovaraHeaderProps) {
  const colors = useColors();

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <Image
          source={require("@/assets/images/icon.png")}
          style={styles.compactLogo}
          contentFit="contain"
        />
        <View>
          <Text style={[styles.compactTitle, { color: colors.accent }]}>Movara</Text>
          {subtitle ? (
            <Text style={[styles.compactSubtitle, { color: colors.muted }]}>{subtitle}</Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Image
          source={require("@/assets/images/icon.png")}
          style={styles.logo}
          contentFit="contain"
        />
        <View style={styles.textCol}>
          <Text style={[styles.title, { color: colors.accent }]}>Movara</Text>
          <Text style={[styles.powered, { color: colors.muted }]}>Powered by Sfera</Text>
        </View>
      </View>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>
      ) : null}
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  powered: {
    fontSize: 11,
    letterSpacing: 0.3,
    marginTop: 1,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 8,
  },
  divider: {
    height: 0.5,
    marginTop: 12,
  },
  // Compact variant
  compactContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
  },
  compactLogo: {
    width: 28,
    height: 28,
    borderRadius: 6,
  },
  compactTitle: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  compactSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
});
