import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import { formatKeyCombination } from "../../lib/utils/keyboard";
import { ResetButton } from "../ui/ResetButton";
import { SettingContainer } from "../ui/SettingContainer";
import { useSettings } from "../../hooks/useSettings";
import { useOsType } from "../../hooks/useOsType";
import { useShortcutCapture } from "../../hooks/useShortcutCapture";
import { usePressAway } from "../../hooks/usePressAway";
import { notify } from "@/stores/noticeStore";

interface ShortcutInputProps {
  descriptionMode?: "inline" | "tooltip";
  grouped?: boolean;
  shortcutId: string;
  disabled?: boolean;
}

/**
 * A binding's shortcut; click to record a new one. Clicking elsewhere cancels;
 * Escape is recorded like any key (Cancel's default is Escape).
 */
export const ShortcutInput: React.FC<ShortcutInputProps> = ({
  descriptionMode = "tooltip",
  grouped = false,
  shortcutId,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const {
    getSetting,
    resetBinding,
    updateExtraBindings,
    isUpdating,
    isLoading,
  } = useSettings();
  const osType = useOsType();
  const { capturing, partial, start, cancel } = useShortcutCapture(
    shortcutId,
    osType,
  );
  const shortcutRef = useRef<HTMLDivElement | null>(null);

  const bindings = getSetting("bindings") || {};
  const extras: string[] = bindings[shortcutId]?.extra_bindings ?? [];

  // A second recorder that appends an extra shortcut instead of replacing
  // the primary one.
  const adder = useShortcutCapture(shortcutId, osType, {
    onCommit: (recorded) =>
      updateExtraBindings(shortcutId, [...extras, recorded]),
  });
  const addRef = useRef<HTMLDivElement | null>(null);

  usePressAway(capturing, shortcutRef, cancel);
  usePressAway(adder.capturing, addRef, adder.cancel);

  const removeExtra = (extra: string) =>
    updateExtraBindings(
      shortcutId,
      extras.filter((e) => e !== extra),
    ).catch((error) =>
      notify({
        title: t("settings.general.shortcut.errors.set", {
          error: String(error),
        }),
      }),
    );

  // If still loading, show loading state
  if (isLoading) {
    return (
      <SettingContainer
        title={t("settings.general.shortcut.title")}
        description={t("settings.general.shortcut.description")}
        descriptionMode={descriptionMode}
        grouped={grouped}
      >
        <div className="text-sm text-ink-3">
          {t("settings.general.shortcut.loading")}
        </div>
      </SettingContainer>
    );
  }

  // If no bindings are loaded, show empty state
  if (Object.keys(bindings).length === 0) {
    return (
      <SettingContainer
        title={t("settings.general.shortcut.title")}
        description={t("settings.general.shortcut.description")}
        descriptionMode={descriptionMode}
        grouped={grouped}
      >
        <div className="text-sm text-ink-3">
          {t("settings.general.shortcut.none")}
        </div>
      </SettingContainer>
    );
  }

  const binding = bindings[shortcutId];
  if (!binding) {
    return (
      <SettingContainer
        title={t("settings.general.shortcut.title")}
        description={t("settings.general.shortcut.notFound")}
        descriptionMode={descriptionMode}
        grouped={grouped}
      >
        <div className="text-sm text-ink-3">
          {t("settings.general.shortcut.none")}
        </div>
      </SettingContainer>
    );
  }

  // Get translated name and description for the binding
  const translatedName = t(
    `settings.general.shortcut.bindings.${shortcutId}.name`,
    binding.name,
  );
  const translatedDescription = t(
    `settings.general.shortcut.bindings.${shortcutId}.description`,
    binding.description,
  );

  return (
    <SettingContainer
      title={translatedName}
      description={translatedDescription}
      descriptionMode={descriptionMode}
      grouped={grouped}
      disabled={disabled}
      layout="horizontal"
    >
      <div className="flex flex-wrap items-center justify-end gap-1">
        {capturing ? (
          <div
            ref={shortcutRef}
            className="px-2 py-1 text-sm font-semibold border border-logo-primary bg-logo-primary/20 rounded-md"
          >
            {partial
              ? formatKeyCombination(partial, osType)
              : t("settings.general.shortcut.pressKeys")}
          </div>
        ) : (
          <div
            className="px-2 py-1 text-sm font-semibold bg-wash border border-line-strong hover:bg-logo-primary/10 rounded-md cursor-pointer hover:border-logo-primary"
            onClick={start}
          >
            {formatKeyCombination(binding.current_binding, osType)}
          </div>
        )}
        {extras.map((extra) => (
          <div
            key={extra}
            className="flex items-center gap-1 pl-2 pr-1 py-1 text-sm font-semibold bg-wash border border-line-strong rounded-md"
          >
            {formatKeyCombination(extra, osType)}
            <button
              type="button"
              aria-label={t("settings.general.shortcut.removeExtra", {
                defaultValue: "Remove this shortcut",
              })}
              title={t("settings.general.shortcut.removeExtra", {
                defaultValue: "Remove this shortcut",
              })}
              className="px-1 leading-none text-ink-3 hover:text-text rounded cursor-pointer"
              onClick={() => removeExtra(extra)}
              disabled={isUpdating(`binding_${shortcutId}`)}
            >
              ×
            </button>
          </div>
        ))}
        {adder.capturing ? (
          <div
            ref={addRef}
            className="px-2 py-1 text-sm font-semibold border border-logo-primary bg-logo-primary/20 rounded-md"
          >
            {adder.partial
              ? formatKeyCombination(adder.partial, osType)
              : t("settings.general.shortcut.pressKeys")}
          </div>
        ) : (
          <button
            type="button"
            aria-label={t("settings.general.shortcut.addExtra", {
              defaultValue: "Add another shortcut",
            })}
            title={t("settings.general.shortcut.addExtra", {
              defaultValue: "Add another shortcut",
            })}
            className="px-2 py-1 text-sm font-semibold border border-dashed border-line-strong hover:bg-logo-primary/10 hover:border-logo-primary rounded-md cursor-pointer"
            onClick={() => adder.start()}
            disabled={capturing || isUpdating(`binding_${shortcutId}`)}
          >
            +
          </button>
        )}
        <ResetButton
          ariaLabel={t("common.resetSetting", { setting: translatedName })}
          onClick={() => resetBinding(shortcutId)}
          disabled={isUpdating(`binding_${shortcutId}`)}
        />
      </div>
    </SettingContainer>
  );
};
