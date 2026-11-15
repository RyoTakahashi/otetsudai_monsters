import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addChild, consumeEvents, pendingCompletions } from './core';
import { localStorageAdapter } from './web/localStorageAdapter';
import { useGame, useToday } from './ui/useGame';
import { Onboarding } from './ui/screens/Onboarding';
import { Home } from './ui/screens/Home';
import { Zukan } from './ui/screens/Zukan';
import { Earth } from './ui/screens/Earth';
import { Parent, PinGate } from './ui/screens/Parent';
import { Celebration } from './ui/screens/Celebration';

type Tab = 'home' | 'zukan' | 'earth' | 'parent';

export default function App() {
  const { state, act, toast, reset } = useGame(localStorageAdapter);
  const today = useToday();
  const [tab, setTab] = useState<Tab>('home');
  const [childId, setChildId] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  // 親の端末で使う前提：暗証番号を入れてから5分間は「その場で承認」で再入力を省略
  const parentAuthAt = useRef(0);
  const parentAuth = useMemo(
    () => ({
      isRecent: () => Date.now() - parentAuthAt.current < 5 * 60_000,
      mark: () => {
        parentAuthAt.current = Date.now();
      },
    }),
    [],
  );

  useEffect(() => {
    if (tab !== 'parent') setUnlocked(false);
  }, [tab]);

  const child = state?.children.find((c) => c.id === childId) ?? state?.children[0];
  const onCelebrationDone = useCallback(() => {
    if (child) act((s) => consumeEvents(s, child.id));
  }, [act, child?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!state) return <div className="loading">よみこみちゅう…</div>;

  if (!child) {
    return (
      <div className="app">
        <Onboarding
          onDone={(name, line) => {
            act((s, now) => addChild(s, name, line, now));
            setTab('home');
          }}
        />
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  const pending = pendingCompletions(state).length;
  const showCelebration = tab === 'home' && child.unseenEvents.length > 0;

  return (
    <div className="app">
      {state.children.length > 1 && tab !== 'parent' && (
        <div className="child-switch">
          {state.children.map((c) => (
            <button key={c.id} className={c.id === child.id ? 'active' : ''} onClick={() => setChildId(c.id)}>
              {c.name}
              {c.unseenEvents.length > 0 && <span className="dot" />}
            </button>
          ))}
        </div>
      )}

      <main className="content">
        {tab === 'home' && <Home state={state} child={child} today={today} act={act} parentAuth={parentAuth} />}
        {tab === 'zukan' && <Zukan child={child} />}
        {tab === 'earth' && <Earth state={state} child={child} />}
        {tab === 'parent' &&
          (unlocked ? (
            <Parent
              state={state}
              today={today}
              act={act}
              onLock={() => setTab('home')}
              onReset={async () => {
                await reset();
                setChildId(null);
                setTab('home');
              }}
            />
          ) : (
            <PinGate state={state} act={act} onUnlock={() => {
                parentAuth.mark();
                setUnlocked(true);
              }} onCancel={() => setTab('home')} />
          ))}
      </main>

      <nav className="tabbar">
        {(
          [
            ['home', '🏠', 'ホーム'],
            ['zukan', '📖', 'ずかん'],
            ['earth', '🌍', 'ちきゅう'],
            ['parent', '🔒', 'おうちのひと'],
          ] as const
        ).map(([id, icon, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            <span className="tab-icon">{icon}</span>
            <span className="tab-label">{label}</span>
            {id === 'parent' && pending > 0 && <span className="badge">{pending}</span>}
          </button>
        ))}
      </nav>

      {showCelebration && <Celebration key={child.id + child.unseenEvents.length} state={state} events={child.unseenEvents} onDone={onCelebrationDone} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
