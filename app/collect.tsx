import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import { AppIcon } from "@/components/app-icon";
import { ActionButton } from "@/components/action-button";
import { CATEGORIES, type Category, type ObservationPayload } from "@/domain/observation";
import { getObservation, saveObservation } from "@/storage/database";
import { palette, radius, space } from "@/theme";

const fieldStyle = {
  minHeight: 50,
  paddingHorizontal: space.md,
  paddingVertical: space.sm,
  borderWidth: 1,
  borderColor: palette.line,
  borderRadius: radius.sm,
  borderCurve: "continuous" as const,
  backgroundColor: palette.white,
  color: palette.ink,
  fontSize: 15,
};

export default function CollectScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = typeof params.id === "string" ? params.id : undefined;
  const [title, setTitle] = useState("");
  const [locality, setLocality] = useState("");
  const [category, setCategory] = useState<Category>("Santé");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!id) {
      setLoading(false);
      return;
    }
    void getObservation(db, id)
      .then((record) => {
        if (!active) return;
        if (!record) {
          setError("Cette fiche n’existe plus sur l’appareil.");
          return;
        }
        if (record.syncStatus === "conflict") {
          setError("Cette fiche a un conflit. Résous-le avant de la modifier.");
          return;
        }
        setTitle(record.title);
        setLocality(record.locality);
        setCategory(record.category);
        setNotes(record.notes);
      })
      .catch(() => {
        if (active) setError("La fiche n’a pas pu être ouverte.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [db, id]);

  async function handleSave() {
    const cleanTitle = title.trim();
    const cleanLocality = locality.trim();
    if (!cleanTitle || !cleanLocality) {
      setError("Ajoute un intitulé et une localité pour enregistrer la fiche.");
      return;
    }
    const payload: ObservationPayload = {
      title: cleanTitle,
      locality: cleanLocality,
      category,
      notes: notes.trim(),
    };
    setSaving(true);
    setError(null);
    try {
      await saveObservation(db, payload, id);
      router.back();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "La fiche n’a pas été enregistrée.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: id ? "Modifier la fiche" : "Nouvelle enquête" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: space.lg,
          paddingBottom: space.xxl,
          gap: space.lg,
        }}
      >
        {loading ? (
          <View style={{ minHeight: 280, alignItems: "center", justifyContent: "center", gap: space.sm }}>
            <ActivityIndicator color={palette.forest} />
            <Text style={{ color: palette.muted }}>Ouverture de la fiche…</Text>
          </View>
        ) : (
          <>
            <View style={{ gap: space.xs }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: radius.sm,
                    backgroundColor: palette.mint,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <AppIcon name="edit" color={palette.forest} size={19} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: palette.ink, fontSize: 20, fontWeight: "700" }}>
                    {id ? "Mettre à jour la fiche" : "Nouvelle fiche terrain"}
                  </Text>
                  <Text style={{ color: palette.muted, fontSize: 12, marginTop: 3 }}>
                    Enregistrée sur l’appareil avant toute synchronisation
                  </Text>
                </View>
              </View>
            </View>

            <View style={{ gap: space.sm }}>
              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: "700" }}>
                Intitulé de l’enquête <Text style={{ color: palette.coral }}>*</Text>
              </Text>
              <TextInput
                accessibilityLabel="Intitulé de l’enquête"
                value={title}
                onChangeText={setTitle}
                placeholder="Ex. Disponibilité des soins"
                placeholderTextColor={palette.faint}
                maxLength={100}
                style={fieldStyle}
                returnKeyType="next"
              />
            </View>

            <View style={{ gap: space.sm }}>
              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: "700" }}>
                Localité <Text style={{ color: palette.coral }}>*</Text>
              </Text>
              <TextInput
                accessibilityLabel="Localité"
                value={locality}
                onChangeText={setLocality}
                placeholder="Commune, quartier ou site"
                placeholderTextColor={palette.faint}
                maxLength={100}
                style={fieldStyle}
                returnKeyType="next"
              />
            </View>

            <View style={{ gap: space.sm }}>
              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: "700" }}>
                Domaine
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.xs }}>
                {CATEGORIES.map((item) => {
                  const selected = item === category;
                  return (
                    <Pressable
                      key={item}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setCategory(item)}
                      style={({ pressed }) => ({
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        borderRadius: radius.capsule,
                        borderCurve: "continuous",
                        backgroundColor: selected ? palette.forest : palette.white,
                        borderColor: selected ? palette.forest : palette.line,
                        borderWidth: 1,
                        opacity: pressed ? 0.75 : 1,
                      })}
                    >
                      <Text style={{ color: selected ? palette.white : palette.muted, fontSize: 13, fontWeight: "700" }}>
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: space.sm }}>
              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: "700" }}>
                Observations
              </Text>
              <TextInput
                accessibilityLabel="Observations"
                value={notes}
                onChangeText={setNotes}
                placeholder="Note les informations utiles à la consolidation…"
                placeholderTextColor={palette.faint}
                maxLength={800}
                multiline
                textAlignVertical="top"
                style={[fieldStyle, { minHeight: 124, paddingTop: space.md }]}
              />
              <Text style={{ color: palette.faint, fontSize: 11 }}>
                Évite d’inscrire des informations personnelles sensibles.
              </Text>
            </View>

            {error ? (
              <View
                style={{
                  padding: space.md,
                  borderRadius: radius.sm,
                  backgroundColor: palette.coralSoft,
                }}
              >
                <Text style={{ color: palette.coral, fontSize: 13, lineHeight: 19 }}>
                  {error}
                </Text>
              </View>
            ) : null}

            <ActionButton
              title={saving ? "Enregistrement…" : "Enregistrer hors ligne"}
              onPress={() => void handleSave()}
              loading={saving}
              disabled={saving || Boolean(error?.includes("conflit"))}
            />
            <Text style={{ color: palette.muted, fontSize: 12, textAlign: "center", lineHeight: 18 }}>
              Tu retrouveras cette fiche dans le carnet, même sans connexion.
            </Text>
          </>
        )}
      </ScrollView>
    </>
  );
}
