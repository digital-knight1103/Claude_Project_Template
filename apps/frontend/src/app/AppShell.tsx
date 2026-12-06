import { useMsal } from '@azure/msal-react';
import { Button, makeStyles, Text, tokens } from '@fluentui/react-components';
import { SignOutRegular } from '@fluentui/react-icons';
import { Outlet } from 'react-router';
import { APP_TITLE } from './appInfo.ts';

const useStyles = makeStyles({
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalXL}`,
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
  },
  user: { display: 'flex', alignItems: 'center', gap: tokens.spacingHorizontalS },
  main: { padding: tokens.spacingHorizontalXL },
});

export function AppShell() {
  const styles = useStyles();
  const { instance, accounts } = useMsal();
  const account = instance.getActiveAccount() ?? accounts[0];

  return (
    <>
      <header className={styles.header}>
        <Text weight="semibold" size={400}>
          {APP_TITLE}
        </Text>
        <div className={styles.user}>
          {account !== undefined && <Text>{account.name ?? account.username}</Text>}
          <Button
            appearance="transparent"
            icon={<SignOutRegular />}
            onClick={() => void instance.logoutRedirect()}
          >
            Wyloguj
          </Button>
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </>
  );
}
