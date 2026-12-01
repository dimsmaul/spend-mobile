import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useAuthStore } from '@/features/auth/store';
import { firstName } from '@/features/auth/user';
import { TransactionItem } from '@/features/transactions/components/transaction-item';
import { useI18n } from '@/i18n';

import { BudgetSummary } from '../components/budget-summary';
import { MenuGrid } from '../components/menu-grid';
import { useDashboard } from '../hooks/use-dashboard';

export function DashboardScreen() {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.session?.user);
  const page = useDashboard();
  const name = firstName(user);

  return (
    <Screen refreshing={page.refreshing} onRefresh={page.refresh}>
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-3xl font-bold tracking-tight" numberOfLines={1}>
          {t('dashboard.hello', { name })}
        </Text>
        <Pressable
          accessibilityLabel={t('nav.profile')}
          role="button"
          onPress={() => router.navigate('/profile')}
          className="bg-primary h-12 w-12 items-center justify-center rounded-full">
          <Text className="text-primary-foreground text-lg font-semibold">
            {name.charAt(0).toUpperCase()}
          </Text>
        </Pressable>
      </View>

      {page.loadError && (
        <Text role="alert" className="text-destructive text-sm">
          {t('common.loadFailed')}
        </Text>
      )}

      {page.isReady ? (
        <>
          <BudgetSummary
            spent={page.spentBudget}
            target={page.targetBudget}
            percentage={page.budgetPercentage}
          />
          <MenuGrid />

          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 text-2xl font-semibold tracking-tight">
              {t('dashboard.recentTitle')}
            </Text>
            <Button variant="ghost" size="sm" onPress={() => router.navigate('/transactions')}>
              <Text>{t('dashboard.viewAll')}</Text>
              <Icon as={ChevronRight} size={16} />
            </Button>
          </View>
          <View className="gap-3">
            {page.recentTransactions.length === 0 ? (
              <Text className="text-muted-foreground py-6 text-center text-sm">
                {t('dashboard.empty')}
              </Text>
            ) : (
              page.recentTransactions.map((tx) => <TransactionItem key={tx.id} transaction={tx} />)
            )}
          </View>
        </>
      ) : (
        !page.loadError && (
          <View className="gap-3">
            <Skeleton className="h-48 rounded-3xl" />
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-20 rounded-3xl" />
          </View>
        )
      )}
    </Screen>
  );
}
