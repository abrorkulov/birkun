import * as SecureStore from 'expo-secure-store';
import { usePrefs, useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const uiInitial = useUI.getState();
const sessionInitial = useSession.getState();
const prefsInitial = usePrefs.getState();

beforeEach(() => {
  useUI.setState(uiInitial, true);
  useSession.setState(sessionInitial, true);
  usePrefs.setState(prefsInitial, true);
});

describe('store/ui', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('say() shows a toast and clears it after 2s', () => {
    useUI.getState().say('Saqlandi');
    expect(useUI.getState().toast).toBe('Saqlandi');
    jest.advanceTimersByTime(1999);
    expect(useUI.getState().toast).toBe('Saqlandi');
    jest.advanceTimersByTime(1);
    expect(useUI.getState().toast).toBe('');
  });

  it('a new say() replaces the toast and restarts the timer', () => {
    useUI.getState().say('Birinchi');
    jest.advanceTimersByTime(1500);
    useUI.getState().say('Ikkinchi');
    expect(useUI.getState().toast).toBe('Ikkinchi');
    jest.advanceTimersByTime(1500); // first timer would have fired here
    expect(useUI.getState().toast).toBe('Ikkinchi');
    jest.advanceTimersByTime(500);
    expect(useUI.getState().toast).toBe('');
  });

  it('setHome merges partial home state', () => {
    expect(useUI.getState()).toMatchObject({ homeMode: 'premium', homeIdx: 0 });
    useUI.getState().setHome({ homeIdx: 3 });
    expect(useUI.getState()).toMatchObject({ homeMode: 'premium', homeIdx: 3 });
    useUI.getState().setHome({ homeMode: 'job' });
    expect(useUI.getState()).toMatchObject({ homeMode: 'job', homeIdx: 3 });
  });

  it('setCat / setFilters / clearFilters', () => {
    useUI.getState().setCat(4);
    useUI.getState().setFilters({ query: 'oshxona', ftype: 2, fdate: 1, fcity: 3, fsort: 2 });
    expect(useUI.getState()).toMatchObject({ cat: 4, query: 'oshxona', ftype: 2, fdate: 1, fcity: 3, fsort: 2 });
    useUI.getState().clearFilters();
    // query and catalog chip are not part of the filter sheet
    expect(useUI.getState()).toMatchObject({ cat: 4, query: 'oshxona', ftype: 0, fdate: -1, fcity: 0, fsort: 0 });
  });

  it('keeps letter drafts per door', () => {
    const s = useUI.getState();
    s.setDraftDate('d1', 2);
    s.setDraftDate('d2', 0);
    s.setDraftLetter('d1', 'Salom');
    s.setDraftDate('d1', 1);
    expect(useUI.getState().draftDate).toEqual({ d1: 1, d2: 0 });
    expect(useUI.getState().draftLetter).toEqual({ d1: 'Salom' });
  });
});

describe('store/session', () => {
  it('starts signed out', () => {
    expect(useSession.getState().token).toBeNull();
  });

  it('setToken / signOut', () => {
    useSession.getState().setToken('abc');
    expect(useSession.getState().token).toBe('abc');
    useSession.getState().signOut();
    expect(useSession.getState().token).toBeNull();
  });

  it('persists only the token to SecureStore on native', async () => {
    useSession.getState().setToken('persist-me');
    await Promise.resolve();
    const calls = (SecureStore.setItemAsync as jest.Mock).mock.calls;
    const [key, value] = calls[calls.length - 1];
    expect(key).toBe('birkun-session');
    expect(JSON.parse(value).state).toEqual({ token: 'persist-me' });
  });

  it('prefs: setLang / setSeenIntro / setReg', () => {
    const p = usePrefs.getState();
    expect(p.lang).toBe(0);
    p.setLang(2);
    p.setSeenIntro(true);
    p.setReg({ regName: 'Ali', regPhone: '+998901234567' });
    expect(usePrefs.getState()).toMatchObject({
      lang: 2, langPicked: true, seenIntro: true, regName: 'Ali', regPhone: '+998901234567', regInvite: '',
    });
  });
});
