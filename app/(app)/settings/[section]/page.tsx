import { notFound } from "next/navigation";
import { isValidSettingsSection } from "@/components/orbit/settings-config";
import { SettingsSectionView } from "@/components/orbit/settings-views";

export default async function SettingsSectionPage({
  params
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isValidSettingsSection(section)) {
    notFound();
  }
  return <SettingsSectionView section={section} />;
}
