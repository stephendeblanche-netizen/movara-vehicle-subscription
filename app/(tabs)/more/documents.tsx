import { ScreenContainer } from "@/components/screen-container";
import { MovaraHeader } from "@/components/movara-header";
import { useAuth } from "@/hooks/use-auth";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { router } from "expo-router";
import * as Api from "@/lib/_core/api";
import * as Auth from "@/lib/_core/auth";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";

type DocType = "id_document" | "payslip" | "bank_statement" | "proof_of_address";

interface DocSlot {
  type: DocType;
  label: string;
  description: string;
  maxFiles: number;
}

const DOCUMENT_SLOTS: DocSlot[] = [
  {
    type: "id_document",
    label: "ID Document",
    description: "South African ID book, smart ID card, or passport",
    maxFiles: 1,
  },
  {
    type: "payslip",
    label: "Latest Payslip",
    description: "Your most recent payslip from your employer",
    maxFiles: 1,
  },
  {
    type: "bank_statement",
    label: "Bank Statements (3 months)",
    description: "Last 3 months of bank statements",
    maxFiles: 3,
  },
  {
    type: "proof_of_address",
    label: "Proof of Address",
    description: "Utility bill, rates account, or bank statement (not older than 3 months)",
    maxFiles: 1,
  },
];

function showAlert(title: string, message: string) {
  if (Platform.OS === "web") {
    try { window.alert(`${title}\n\n${message}`); } catch { /* ignore */ }
  } else {
    Alert.alert(title, message);
  }
}

export default function DocumentsManagementScreen() {
  const colors = useColors();
  const { isAuthenticated, loading: authLoading, refresh } = useAuth();
  const docsQuery = trpc.documents.list.useQuery(undefined, { enabled: isAuthenticated });
  const appQuery = trpc.applications.get.useQuery(undefined, { enabled: isAuthenticated });
  const uploadMutation = trpc.documents.upload.useMutation();

  const docs = docsQuery.data ?? [];
  const app = appQuery.data;

  const [uploading, setUploading] = useState<DocType | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

  const getDocsForType = (type: DocType) =>
    docs.filter((d: any) => d.type === type);

  const pickAndUpload = useCallback(
    async (docType: DocType) => {
      const slot = DOCUMENT_SLOTS.find((s) => s.type === docType)!;
      const existing = getDocsForType(docType);
      if (existing.length >= slot.maxFiles) {
        showAlert(
          "Maximum Reached",
          `You've already uploaded ${slot.maxFiles === 1 ? "this document" : `${slot.maxFiles} files`}. The new upload will be added alongside existing ones.`
        );
      }

      try {
        const result = await DocumentPicker.getDocumentAsync({
          type: ["application/pdf", "image/jpeg", "image/png", "image/jpg"],
          copyToCacheDirectory: true,
        });

        if (result.canceled) return;

        const asset = result.assets[0];
        const fileName = asset.name;
        const mimeType = asset.mimeType || "application/pdf";

        setUploading(docType);

        // Read file as base64
        let base64Data: string;
        if (Platform.OS === "web") {
          const response = await fetch(asset.uri);
          const blob = await response.blob();
          base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const r = reader.result as string;
              resolve(r.split(",")[1] || r);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        } else {
          base64Data = await FileSystem.readAsStringAsync(asset.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
        }

        // Upload via tRPC
        await uploadMutation.mutateAsync({
          type: docType,
          fileName,
          base64Data,
          mimeType,
          applicationId: app?.id,
        });

        // Refresh the documents list
        docsQuery.refetch();
        showAlert("Success", `${fileName} uploaded successfully.`);
      } catch (err: any) {
        console.error("Upload failed:", err);
        showAlert("Upload Failed", err.message || "Failed to upload document. Please try again.");
      } finally {
        setUploading(null);
      }
    },
    [docs, app, uploadMutation, docsQuery]
  );

  if (authLoading) {
    return (
      <ScreenContainer>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </ScreenContainer>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenContainer>
        <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
            <IconSymbol name="arrow.left" size={22} color={colors.accent} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Documents</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.center}>
          <IconSymbol name="doc.fill" size={48} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Sign in to manage documents</Text>
          <TouchableOpacity
            onPress={async () => {
              try {
                const result = await Api.guestLogin();
                if (result) {
                  await Auth.setSessionToken(result.sessionToken);
                  if (result.user) {
                    await Auth.setUserInfo({
                      id: result.user.id, openId: result.user.openId, name: result.user.name,
                      email: result.user.email, loginMethod: result.user.loginMethod,
                      lastSignedIn: new Date(result.user.lastSignedIn || Date.now()),
                    });
                  }
                  refresh();
                }
              } catch (e) { console.error(e); }
            }}
            activeOpacity={0.8}
            style={[styles.ctaBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.ctaBtnText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  const sections = [
    { key: "header" },
    ...DOCUMENT_SLOTS.map((slot) => ({ key: `slot_${slot.type}`, slot })),
  ];

  return (
    <ScreenContainer>
      {/* Navigation header */}
      <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7} style={styles.backBtn}>
          <IconSymbol name="arrow.left" size={22} color={colors.accent} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>My Documents</Text>
        <View style={{ width: 36 }} />
      </View>

      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          if (item.key === "header") {
            return (
              <View>
                <Text style={[styles.subtitle, { color: colors.muted }]}>
                  Upload and manage your application documents. You can add or replace documents at any time.
                </Text>
              </View>
            );
          }

          if (item.key.startsWith("slot_") && (item as any).slot) {
            const slot = (item as any).slot as DocSlot;
            const typeDocs = getDocsForType(slot.type);
            const isComplete = typeDocs.length >= (slot.type === "bank_statement" ? 3 : 1);
            const isUploading = uploading === slot.type;

            return (
              <View style={[styles.docCard, { backgroundColor: colors.surface, borderColor: isComplete ? colors.accent + "60" : colors.border }]}>
                <View style={styles.docCardHeader}>
                  <View style={[styles.docIcon, { backgroundColor: isComplete ? colors.accent + "20" : colors.border + "40" }]}>
                    {isComplete ? (
                      <IconSymbol name="checkmark.circle.fill" size={22} color={colors.accent} />
                    ) : (
                      <IconSymbol name="doc.fill" size={22} color={colors.muted} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.docLabel, { color: colors.foreground }]}>{slot.label}</Text>
                    <Text style={[styles.docDesc, { color: colors.muted }]}>{slot.description}</Text>
                  </View>
                </View>

                {/* Existing uploaded documents */}
                {typeDocs.map((doc: any) => (
                  <View key={doc.id} style={[styles.fileRow, { borderTopColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fileName, { color: colors.foreground }]} numberOfLines={1}>
                        {doc.fileName}
                      </Text>
                      <View style={styles.fileMetaRow}>
                        <Text style={[styles.fileMeta, { color: colors.success }]}>
                          Uploaded {new Date(doc.uploadedAt).toLocaleDateString("en-ZA")}
                        </Text>
                        {doc.status && (
                          <View style={[styles.statusBadge, { backgroundColor: doc.status === "verified" ? colors.success + "20" : doc.status === "rejected" ? colors.error + "20" : colors.accent + "15" }]}>
                            <Text style={[styles.statusText, { color: doc.status === "verified" ? colors.success : doc.status === "rejected" ? colors.error : colors.accent }]}>
                              {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                ))}

                {/* Upload / Replace button */}
                <TouchableOpacity
                  onPress={() => pickAndUpload(slot.type)}
                  disabled={isUploading}
                  activeOpacity={0.7}
                  style={[
                    styles.uploadBtn,
                    { borderColor: colors.accent },
                    isUploading && { opacity: 0.5 },
                  ]}
                >
                  {isUploading ? (
                    <>
                      <ActivityIndicator size="small" color={colors.accent} />
                      <Text style={[styles.uploadBtnText, { color: colors.accent }]}>Uploading...</Text>
                    </>
                  ) : (
                    <>
                      <IconSymbol name="arrow.up.doc.fill" size={18} color={colors.accent} />
                      <Text style={[styles.uploadBtnText, { color: colors.accent }]}>
                        {typeDocs.length > 0 ? "Upload Another" : "Upload Document"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            );
          }

          return null;
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 16, padding: 24 },
  emptyTitle: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  ctaBtn: { height: 48, paddingHorizontal: 32, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  ctaBtnText: { color: "#1B2444", fontSize: 16, fontWeight: "700" },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
  },
  backBtn: { width: 36, height: 36, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "700" },
  listContent: { padding: 20, gap: 16, paddingBottom: 40 },
  subtitle: { fontSize: 14, lineHeight: 22 },
  docCard: { borderRadius: 16, padding: 16, borderWidth: 1 },
  docCardHeader: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  docIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  docLabel: { fontSize: 16, fontWeight: "700" },
  docDesc: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10, paddingTop: 10, borderTopWidth: 0.5 },
  fileName: { fontSize: 13, fontWeight: "500" },
  fileMetaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  fileMeta: { fontSize: 11 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: "700" },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  uploadBtnText: { fontSize: 14, fontWeight: "600" },
});
