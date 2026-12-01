import AccountSettingsPage from "@/components/account/AccountSettingsPage";

export const instant = false;

export default function Page() {
  return <AccountSettingsPage accountType="customer" allowAccountDeletion />;
}
