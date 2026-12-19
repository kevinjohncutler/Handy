import React from "react";
import { useTranslation } from "react-i18next";
import { Dropdown } from "../ui/Dropdown";
import { SettingContainer } from "../ui/SettingContainer";
import { useSettings } from "../../hooks/useSettings";
import type { TrayIconStyle } from "@/bindings";

const STYLES: TrayIconStyle[] = ["hand", "ear"];

interface TrayIconStyleSettingProps {
  descriptionMode?: "inline" | "tooltip";
  grouped?: boolean;
}

export const TrayIconStyleSetting: React.FC<TrayIconStyleSettingProps> =
  React.memo(({ descriptionMode = "tooltip", grouped = false }) => {
    const { t } = useTranslation();
    const { getSetting, updateSetting, isUpdating } = useSettings();

    // Only meaningful while the icon is shown.
    if (!(getSetting("show_tray_icon") ?? true)) return null;

    const options = STYLES.map((value) => ({
      value,
      label: t(`settings.advanced.trayIconStyle.options.${value}`),
    }));

    return (
      <SettingContainer
        title={t("settings.advanced.trayIconStyle.label")}
        description={t("settings.advanced.trayIconStyle.description")}
        descriptionMode={descriptionMode}
        grouped={grouped}
      >
        <Dropdown
          options={options}
          selectedValue={getSetting("tray_icon_style") ?? "hand"}
          onSelect={(value) =>
            updateSetting("tray_icon_style", value as TrayIconStyle)
          }
          disabled={isUpdating("tray_icon_style")}
        />
      </SettingContainer>
    );
  });

TrayIconStyleSetting.displayName = "TrayIconStyleSetting";
