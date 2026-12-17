import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { ApiError } from '@/lib/api';
import { isDecided, unopened, useAct } from '@/lib/queries';
import type { Letter } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('useAct', () => {
  beforeEach(() => useUI.setState({ toast: '' }));

  it.each([
    [0, 'Internet aloqasi yoʻq'],
    [1, 'Нет подключения к интернету'],
    [2, 'No internet connection'],
  ])('shows the (translated) error as a toast for lang %p', async (lang, text) => {
    usePrefs.setState({ lang });
    const fail = () => Promise.reject(new ApiError(0, 'Internet aloqasi yoʻq'));
    const { result } = await renderHook(() => useAct(fail), { wrapper });
    await act(async () => { await result.current.mutateAsync(undefined).catch(() => {}); });
    expect(useUI.getState().toast).toBe(text);
  });

  it('falls back to a generic message for non-Error rejections', async () => {
    usePrefs.setState({ lang: 2 });
    const { result } = await renderHook(() => useAct(() => Promise.reject('nope')), { wrapper });
    await act(async () => { await result.current.mutateAsync(undefined).catch(() => {}); });
    expect(useUI.getState().toast).toBe('Something went wrong');
  });
});

describe('letter helpers', () => {
  const L = (p: Partial<Letter>) => ({ id: 'x', status: 'pending', openedAt: null, ...p }) as unknown as Letter;

  it('isDecided is true only for accepted / rejected', () => {
    expect(isDecided(L({ status: 'accepted' } as Partial<Letter>))).toBe(true);
    expect(isDecided(L({ status: 'rejected' } as Partial<Letter>))).toBe(true);
    expect(isDecided(L({}))).toBe(false);
  });

  it('unopened returns the first decided, not-yet-opened letter', () => {
    const a = L({ id: 'a' });
    const b = L({ id: 'b', status: 'accepted', openedAt: '2026-01-01' } as Partial<Letter>);
    const c = L({ id: 'c', status: 'rejected' } as Partial<Letter>);
    expect(unopened([a, b, c])).toBe(c);
    expect(unopened([a, b])).toBeNull();
    expect(unopened()).toBeNull();
  });
});
