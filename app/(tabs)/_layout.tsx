import { t } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import { Tabs, type BottomTabBarButtonProps } from 'expo-router/js-tabs';
import { PlatformPressable } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { useLocale } from '@/context/LocaleContext';
import { colors, createThemedStyles } from '@/theme/tokens';

function MoreTabButton(props: BottomTabBarButtonProps) {
  const { language } = useLocale();
  const [hovered, setHovered] = useState(false);
  const [returning, setReturning] = useState(false);
  const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scale = useRef(new Animated.Value(1)).current;
  const selected = props['aria-selected'];

  const animateTo = (value: number) => {
    scale.stopAnimation();
    Animated.spring(scale, {
      toValue: value,
      speed: 28,
      bounciness: 5,
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    setReturning(false);
    setHovered(false);
    return () => {
      if (returnTimer.current !== null) {
        clearTimeout(returnTimer.current);
        returnTimer.current = null;
      }
    };
  }, [selected]);
  if (!props['aria-selected']) {
    return <PlatformPressable {...props} />;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("Назад")}
      onPress={(event) => {
        if (returnTimer.current !== null) return;
        event.persist();
        setReturning(true);
        returnTimer.current = setTimeout(() => {
          returnTimer.current = null;
          setReturning(false);
          props.onPress?.(event);
        }, 200);
      }}
      onLongPress={props.onLongPress}
      onPressIn={() => animateTo(0.9)}
      onPressOut={() => animateTo(1)}
      onHoverIn={() => { setHovered(true); animateTo(1.05); }}
      onHoverOut={() => { setHovered(false); animateTo(1); }}
      style={[props.style, styles.backButton]}
    >
      {({ pressed }) => (
        <Animated.View style={[styles.backIcon, { transform: [{ scale }] }]}>
          <AppIcon name="arrow-back" color={pressed || hovered || returning ? colors.primary : colors.muted} size={26} />
        </Animated.View>
      )}
    </Pressable>
  );
}

export default function TabsLayout() {
  const { language } = useLocale();
  const insets = useSafeAreaInsets();
  const { isDesktop, tabBarMaxWidth } = useResponsiveLayout();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 12 : 0);

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '500' },
        tabBarItemStyle: { paddingVertical: 4 },
        tabBarStyle: isDesktop ? styles.hiddenTabBar : {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64 + bottomInset,
          paddingTop: 8,
          paddingBottom: bottomInset,
          width: '100%',
          maxWidth: tabBarMaxWidth,
          alignSelf: 'center',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("Главная"),
          tabBarIcon: ({ color, size }) => <AppIcon name="heart-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="dates"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: t("Календарь"),
          tabBarIcon: ({ color, size }) => <AppIcon name="calendar-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="more"
        listeners={({ navigation, route }) => ({
          tabPress: (event) => {
            const state = navigation.getState();
            if (state.routes[state.index].key !== route.key) return;
            event.preventDefault();
            if (navigation.canGoBack()) navigation.goBack();
            else navigation.navigate('index');
          },
        })}
        options={{
          title: t("Ещё"),
          tabBarButton: (props) => <MoreTabButton {...props} />,
          tabBarIcon: ({ color, size }) => <AppIcon name="ellipsis-horizontal" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = createThemedStyles({
  backButton: { alignItems: 'center', justifyContent: 'center' },
  backIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'transparent',
    borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  hiddenTabBar: { display: 'none' },
});
