import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { router, useLocalSearchParams } from "expo-router";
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
  required: boolean;
  /** For bank_statement, we need 3 files */
  maxFiles: number;
}

const DOCUMENT_SLOTS: DocSlot[] = [
  {
    type: "id_document",
    label: "ID Document",
    description: "South African ID book, smart ID card, or passport",
    required: true,
    maxFiles: 1,
  },
  {
    type: "payslip",
    label: "Latest Payslip",
    description: "Your most recent payslip from your employer",
    required: true,
    maxFiles: 1,
  },
  {
    type: "bank_statement",
    label: "Bank Statements (3 months)",
    description: "Last 3 months of bank statements",
    required: true,
    maxFiles: 3,
  },
  {
    type: "proof_of_address",
    label: "Proof of Address",
    description: "Utility bill, rates account, or bank statement (not older than 3 months)",
    required: true,
    maxFiles: 1,
  },
];

interface UploadedFile {
  type: DocType;
  fileName: string;
  uploading: boolean;
  uploaded: boolean;
  error?: string;
  url?: string;
}

/** Cross-platform alert that works on web, iOS, and Android */
function showAlert(title: string, message: string) {
  if (Platform.OS === "web") {
    try {
      window.alert(`${title}\n\n${message}`);
    } catch {
      // Fallback: silently ignore if window.alert is unavailable
    }
  } else {
    Alert.alert(title, message);
  }
}

export default function DocumentsScreen() {
  const colors = useColors();
  const params = useLocalSearchParams<{ applicationId?: string }>();
  const applicationId = params.applicationId ? Number(params.applicationId) : undefined;

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [showSkipModal, setShowSkipModal] = useState(false);

  const uploadMutation = trpc.documents.upload.useMutation();
  const submitMutation = trpc.applications.submit.useMutation();
  const utils = trpc.useUtils();

  const getFilesForType = (type: DocType) => uploadedFiles.filter((f) => f.type === type);

  const pickAndUpload = useCallback(
    async (docType: DocType) => {
      try {
        const slot = DOCUMENT_SLOTS.find((s) => s.type === docType)!;
        const existing = getFilesForType(docType).filter((f) => f.uploaded);
        if (existing.length >= slot.maxFiles) {
          showAlert(
            "Maximum Reached",
            `You've already uploaded ${slot.maxFiles === 1 ? "this document" : `${slot.maxFiles} files for this`}. Remove one first to replace.`
          );
          return;
        }

        const result = await DocumentPicker.getDocumentAsync({
          type: ["application/pdf", "image/jpeg", "image/png", "image/jpg"],
          copyToCacheDirectory: true,
        });

        if (result.canceled) return;

        const asset = result.assets[0];
        const fileName = asset.name;
        const mimeType = asset.mimeType || "application/pdf";

        // Add to list as uploading
        const tempFile: UploadedFile = {
          type: docType,
          fileName,
          uploading: true,
          uploaded: false,
        };
        setUploadedFiles((prev) => [...prev, tempFile]);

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
        const uploadResult = await uploadMutation.mutateAsync({
          type: docType,
          fileName,
          base64Data,
          mimeType,
          applicationId,
        });

        // Mark as uploaded
        setUploadedFiles((prev) =>
          prev.map((f) =>
            f === tempFile
              ? { ...f, uploading: false, uploaded: true, url: uploadResult.url }
              : f
          )
        );
      } catch (err: any) {
        console.error("Upload failed:", err);
        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.uploading && f.type === docType
              ? { ...f, uploading: false, error: err.message || "Upload failed" }
              : f
          )
        );
      }
    },
    [applicationId, uploadMutation, uploadedFiles]
  );

  const removeFile = useCallback((fileName: string, type: DocType) => {
    setUploadedFiles((prev) => prev.filter((f) => !(f.fileName === fileName && f.type === type)));
  }, []);

  const allRequiredUploaded = DOCUMENT_SLOTS.filter((s) => s.required).every((slot) => {
    const uploaded = getFilesForType(slot.type).filter((f) => f.uploaded);
    return uploaded.length >= (slot.type === "bank_statement" ? 3 : 1);
  });

  const doSubmitApplication = useCallback(async () => {
    if (!applicationId) {
      showAlert("Error", "Application ID is missing. Please go back and try again.");
      return;
    }
    setSubmitting(true);
    try {
      await submitMutation.mutateAsync({ applicationId });
      utils.applications.listAll.invalidate();
      utils.applications.get.invalidate();
      router.replace(`/apply/submitted?applicationId=${applicationId}` as any);
    } catch (err: any) {
      const msg = err.message || "Failed to submit application. Please try again.";
      showAlert("Submission Error", msg);
    } finally {
      setSubmitting(false);
    }
  }, [applicationId, submitMutation, utils]);

  const handleSubmit = useCallback(() => {
    doSubmitApplication();
  }, [doSubmitApplication]);

  /** Opens the in-app confirmation modal instead of using browser confirm() */
  const handleSkipAndSubmit = useCallback(() => {
    if (!applicationId) {
      showAlert("Error", "Application ID is missing. Please go back and try again.");
      return;
    }
    // On native, use Alert.alert; on web, show our custom modal
    if (Platform.OS !== "web") {
      Alert.alert(
        "Submit Without Documents?",
        "You can upload remaining documents later from the Documents section.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Submit Anyway", onPress: () => doSubmitApplication() },
        ]
      );
    } else {
      // Show in-app modal on web (avoids broken confirm() in Expo web preview)
      setShowSkipModal(true);
    }
  }, [applicationId, doSubmitApplication]);

  const confirmSkipSubmit = useCallback(() => {
    setShowSkipModal(false);
    doSubmitApplication();
  }, [doSubmitApplication]);

  const sections = [
    { key: "header" },
    ...DOCUMENT_SLOTS.map((slot) => ({ key: `slot_${slot.type}`, slot })),
    { key: "actions" },
  ];

  return (
    <ScreenContainer edges={["left", "right"]}>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          if (item.key === "header") {
            return (
              <View>
                <View style={[styles.stepIndicator, { backgroundColor: colors.accent + "18" }]}>
                  <Text style={[styles.stepText, { color: colors.accent }]}>Step 6 of 6</Text>
                </View>
                <Text style={[styles.title, { color: colors.foreground }]}>Upload Your Documents</Text>
                <Text style={[styles.subtitle, { color: colors.muted }]}>
                  Upload the required documents to complete your application. Accepted formats: PDF, JPG, PNG.
                </Text>
              </View>
            );
          }

          if (item.key.startsWith("slot_") && (item as any).slot) {
            const slot = (item as any).slot as DocSlot;
            const files = getFilesForType(slot.type);
            const uploadedCount = files.filter((f) => f.uploaded).length;
            const isComplete = uploadedCount >= (slot.type === "bank_statement" ? 3 : 1);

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
                    <Text style={[styles.docLabel, { color: colors.foreground }]}>
                      {slot.label}
                      {slot.required && <Text style={{ color: colors.error }}> *</Text>}
                    </Text>
                    <Text style={[styles.docDesc, { color: colors.muted }]}>{slot.description}</Text>
                  </View>
                </View>

                {/* Uploaded files */}
                {files.map((file, idx) => (
                  <View key={`${file.fileName}_${idx}`} style={[styles.fileRow, { borderTopColor: colors.border }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fileName, { color: colors.foreground }]} numberOfLines={1}>
                        {file.fileName}
                      </Text>
                      {file.uploading && (
                        <View style={styles.uploadingRow}>
                          <ActivityIndicator size="small" color={colors.accent} />
                          <Text style={[styles.uploadingText, { color: colors.accent }]}>Uploading...</Text>
                        </View>
                      )}
                      {file.error && (
                        <Text style={[styles.errorText, { color: colors.error }]}>{file.error}</Text>
                      )}
                      {file.uploaded && (
                        <Text style={[styles.successText, { color: colors.success }]}>Uploaded successfully</Text>
                      )}
                    </View>
                    {(file.uploaded || file.error) && (
                      <TouchableOpacity
                        onPress={() => removeFile(file.fileName, file.type)}
                        activeOpacity={0.6}
                        style={styles.removeBtn}
                      >
                        <IconSymbol name="xmark.circle.fill" size={20} color={colors.error} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}

                {/* Upload button */}
                {uploadedCount < slot.maxFiles && (
                  <TouchableOpacity
                    onPress={() => pickAndUpload(slot.type)}
                    disabled={files.some((f) => f.uploading)}
                    activeOpacity={0.7}
                    style={[
                      styles.uploadBtn,
                      { borderColor: colors.accent },
                      files.some((f) => f.uploading) && { opacity: 0.5 },
                    ]}
                  >
                    <IconSymbol name="plus.circle.fill" size={18} color={colors.accent} />
                    <Text style={[styles.uploadBtnText, { color: colors.accent }]}>
                      {uploadedCount > 0
                        ? `Add Another (${uploadedCount}/${slot.maxFiles})`
                        : `Choose File`}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }

          if (item.key === "actions") {
            return (
              <View style={styles.actionsContainer}>
                {/* Main submit button - only enabled when all docs uploaded */}
                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={!allRequiredUploaded || submitting}
                  activeOpacity={0.8}
                  style={[
                    styles.submitBtn,
                    { backgroundColor: allRequiredUploaded ? colors.accent : colors.border },
                    submitting && { opacity: 0.6 },
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator color="#1B2444" />
                  ) : (
                    <Text style={styles.submitBtnText}>Submit Application</Text>
                  )}
                </TouchableOpacity>

                {/* Skip button - shown when not all docs are uploaded */}
                {!allRequiredUploaded && (
                  <TouchableOpacity
                    onPress={handleSkipAndSubmit}
                    disabled={submitting}
                    activeOpacity={0.7}
                    style={[
                      styles.skipBtn,
                      { borderColor: colors.accent },
                      submitting && { opacity: 0.5 },
                    ]}
                  >
                    <Text style={[styles.skipBtnText, { color: colors.accent }]}>
                      Submit Without All Documents
                    </Text>
                  </TouchableOpacity>
                )}

                <Text style={[styles.disclaimer, { color: colors.muted }]}>
                  You can upload remaining documents later from the Documents section in the More tab.
                </Text>
              </View>
            );
          }

          return null;
        }}
      />

      {/* In-app confirmation modal for "Submit Without All Documents" */}
      <Modal
        visible={showSkipModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSkipModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>
              Submit Without Documents?
            </Text>
            <Text style={[styles.modalMessage, { color: colors.muted }]}>
              You can upload remaining documents later from the Documents section.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setShowSkipModal(false)}
                activeOpacity={0.7}
                style={[styles.modalCancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.modalCancelText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={confirmSkipSubmit}
                activeOpacity={0.8}
                style={[styles.modalConfirmBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={styles.modalConfirmText}>Submit Anyway</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: { padding: 20, gap: 16, paddingBottom: 40 },
  stepIndicator: { alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, marginBottom: 12 },
  stepText: { fontSize: 13, fontWeight: "700" },
  title: { fontSize: 24, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 14, lineHeight: 22, marginTop: 6 },
  docCard: { borderRadius: 16, padding: 16, borderWidth: 1 },
  docCardHeader: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  docIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  docLabel: { fontSize: 16, fontWeight: "700" },
  docDesc: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  fileRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10, paddingTop: 10, borderTopWidth: 0.5 },
  fileName: { fontSize: 13, fontWeight: "500" },
  uploadingRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  uploadingText: { fontSize: 12 },
  errorText: { fontSize: 12, marginTop: 2 },
  successText: { fontSize: 12, marginTop: 2 },
  removeBtn: { padding: 8 },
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
  actionsContainer: { gap: 12, marginTop: 8 },
  submitBtn: { height: 54, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  submitBtnText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
  skipBtn: { height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center", borderWidth: 1.5 },
  skipBtnText: { fontSize: 15, fontWeight: "600" },
  disclaimer: { fontSize: 12, textAlign: "center", lineHeight: 18, paddingHorizontal: 10 },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 20,
    padding: 24,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: "600",
  },
  modalConfirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  modalConfirmText: {
    color: "#1B2444",
    fontSize: 15,
    fontWeight: "700",
  },
});
