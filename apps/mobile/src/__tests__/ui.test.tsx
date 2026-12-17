import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { Btn, Chip, Row, Status, Toggle, Toast } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: jest.fn(() => false), replace: jest.fn(), push: jest.fn() },
}));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const SafeArea = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);
/** Most primitives do not read insets; render them bare so `screen.root` is the component itself. */
const ui = (el: React.ReactElement) => render(el);
const spinners = () => screen.container.queryAll((n) => n.type === 'ActivityIndicator');
const withInsets = (el: React.ReactElement) => render(el, { wrapper: SafeArea });

beforeEach(() => {
  jest.clearAllMocks();
  usePrefs.setState({ lang: 0 });
});

describe('Btn', () => {
  it('renders the label and fires onPress with a haptic tick', async () => {
    const onPress = jest.fn();
    await ui(<Btn label="DAVOM ETISH" onPress={onPress} />);
    await userEvent.setup().press(screen.getByText('DAVOM ETISH'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });

  it('does not fire when disabled', async () => {
    const onPress = jest.fn();
    await ui(<Btn label="YUBORISH" disabled onPress={onPress} />);
    await userEvent.setup().press(screen.getByText('YUBORISH'));
    expect(onPress).not.toHaveBeenCalled();
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });

  it('shows a spinner instead of the label and does not fire while loading', async () => {
    const onPress = jest.fn();
    await ui(<Btn label="TOʻLASH" loading onPress={onPress} />);
    expect(screen.queryByText('TOʻLASH')).not.toBeOnTheScreen();
    expect(spinners()).toHaveLength(1);
    await userEvent.setup().press(screen.root!);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('Chip', () => {
  it('renders and toggles via onPress', async () => {
    const onPress = jest.fn();
    await ui(<Chip label="Oshxona" on={false} onPress={onPress} />);
    await userEvent.setup().press(screen.getByText('Oshxona'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('Toggle', () => {
  it('calls onPress when tapped (on and off)', async () => {
    const onPress = jest.fn();
    await ui(<Toggle on={false} onPress={onPress} />);
    const user = userEvent.setup();
    await user.press(screen.root!);
    await screen.rerender(<Toggle on onPress={onPress} />);
    await user.press(screen.root!);
    expect(onPress).toHaveBeenCalledTimes(2);
  });
});

describe('Row', () => {
  it('shows title, sub and badge, and fires onPress', async () => {
    const onPress = jest.fn();
    await ui(<Row icon="bell" title="Bildirishnomalar" sub="Yoqilgan" badge={3} onPress={onPress} />);
    expect(screen.getByText('Bildirishnomalar')).toBeOnTheScreen();
    expect(screen.getByText('Yoqilgan')).toBeOnTheScreen();
    expect(screen.getByText('3')).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByText('Bildirishnomalar'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('hides the badge when it is 0 / missing and renders a custom right slot', async () => {
    await ui(<Row title="Til" badge={0} right={<Text>Русский</Text>} />);
    expect(screen.queryByText('0')).not.toBeOnTheScreen();
    expect(screen.getByText('Русский')).toBeOnTheScreen();
  });
});

describe('Status', () => {
  it('renders nothing when idle', async () => {
    await ui(<Status />);
    expect(screen.toJSON()).toBeNull();
  });

  it('shows a spinner while loading', async () => {
    await ui(<Status loading error={new Error('x')} />);
    expect(spinners()).toHaveLength(1);
    expect(screen.queryByText('x')).not.toBeOnTheScreen();
  });

  it('shows the error message and a retry button', async () => {
    const onRetry = jest.fn();
    await ui(<Status error={new ApiError(404, 'Eshik topilmadi')} onRetry={onRetry} />);
    expect(screen.getByText('Eshik topilmadi')).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByText('Qayta urinish'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('uses a generic message for non-Error values and hides retry without onRetry', async () => {
    await ui(<Status error="oops" />);
    expect(screen.getByText('Xatolik yuz berdi')).toBeOnTheScreen();
    expect(screen.queryByText('Qayta urinish')).not.toBeOnTheScreen();
  });

  it('translates the generic and client-side error messages', async () => {
    usePrefs.setState({ lang: 2 });
    await ui(<Status error={new ApiError(0, 'Internet aloqasi yoʻq')} onRetry={() => {}} />);
    expect(screen.getByText('No internet connection')).toBeOnTheScreen();
    expect(screen.getByText('Try again')).toBeOnTheScreen();
  });
});

describe('Toast', () => {
  it('renders nothing without a toast, and the text when one is set', async () => {
    useUI.setState({ toast: '' });
    await withInsets(<Toast />);
    expect(screen.queryByText('Saqlandi')).not.toBeOnTheScreen();
    await act(() => useUI.setState({ toast: 'Saqlandi' }));
    expect(screen.getByText('Saqlandi')).toBeOnTheScreen();
  });
});
