import { Host, List, ListItem, Switch } from "@expo/ui";
import { StatusBar } from "expo-status-bar";
import { useSettings } from "@/contexts/SettingsContext";

export default function Settings() {
  const { occlusionEnabled, setOcclusionEnabled, occlusionSupported } =
    useSettings();

  const occlusionUnsupported = occlusionSupported === false;

  return (
    <>
      <StatusBar style="auto" />
      <Host style={{ flex: 1 }} useViewportSizeMeasurement>
        <List>
          <ListItem
            supportingText={
              occlusionUnsupported
                ? "جهازك لا يدعم هذه الميزة"
                : "تختفي الكلمات والدوائر خلف الأثاث والأشخاص كما في الواقع"
            }
            trailing={
              <Switch
                value={occlusionEnabled}
                onValueChange={setOcclusionEnabled}
                disabled={occlusionUnsupported}
              />
            }
          >
            إخفاء الكلمات خلف الأشياء
          </ListItem>
        </List>
      </Host>
    </>
  );
}
