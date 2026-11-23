import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addChild, consumeEvents, markTutorialSeen, pendingCompletions } from './core';
import { localStorageAdapter } from './web/localStorageAdapter';
import { useGame, useToday } from './ui/useGame';
import { Onboarding } from './ui/screens/Onboarding';
import { ApproveNowModal, Home } from './ui/screens/Home';
import { CompanionModal, Nakama } from './ui/screens/Nakama';
import { Zukan } from './ui/screens/Zukan';
import { Parent, PinGate } from './ui/screens/Parent';
import { Celebration } from './ui/screens/Celebration';

type Tab = 'home' | 'nakama' | 'zukan' | 'parent';

const PARTY_TUTORIAL = 'party';

export default function App() {
  const { state, act, toast, reset } = useGame(localStorageAdapter);
  const today = useToday();
  const [tab, setTab] = useState<Tab>('home');
  const [childId, setChildId] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [openCompanion, setOpenCompanion] = useState<string | null>(null);
  const [approveActionId, setApproveActionId] = useState<string | null>(null);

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
    setOpenCompanion(null);
  }, [tab]);

  const child = state?.children.find((c) => c.id === childId) ?? state?.children[0];
  const childKey = child?.id;
  const onCelebrationDone = useCallback(() => {
    if (childKey) act((s) => consumeEvents(s, childKey));
  }, [act, childKey]);

  if (!state) return <div className="loading">よみこみちゅう…</div>;

  if (!child) {
    return (
      <div className="app">
        <Onboarding
          onDone={(name, age, domain) => {
            act((s, now) => addChild(s, name, age, domain, now));
            setTab('home');
          }}
        />
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  const pending = pendingCompletions(state).length;
  const showCelebration = tab !== 'parent' && child.unseenEvents.length > 0;
  const showPartyTutorial = !showCelebration && tab !== 'parent' && child.companions.length >= 4 && !child.tutorialsSeen.includes(PARTY_TUTORIAL);
  const onRecorded = (actionId: string) => {
    if (state.settings.requireApproval) setApproveActionId(actionId);
  };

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
        {tab === 'home' && <Home state={state} child={child} today={today} act={act} onOpenCompanion={setOpenCompanion} onRecorded={onRecorded} />}
        {tab === 'nakama' && (
          <Nakama child={child} today={today} act={act} openId={openCompanion} onOpen={setOpenCompanion} tutorial={showPartyTutorial} onTutorialDone={() => act((s) => markTutorialSeen(s, child.id, PARTY_TUTORIAL))} />
        )}
        {tab === 'zukan' && <Zukan state={state} child={child} today={today} act={act} onRecorded={onRecorded} />}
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
            <PinGate
              state={state}
              act={act}
              onUnlock={() => {
                parentAuth.mark();
                setUnlocked(true);
              }}
              onCancel={() => setTab('home')}
            />
          ))}
      </main>

      <nav className="tabbar">
        {(
          [
            ['home', '🏠', 'ホーム'],
            ['nakama', '🐾', 'なかま'],
            ['zukan', '📖', 'ずかん'],
            ['parent', '🔒', 'おうちのひと'],
          ] as const
        ).map(([id, icon, label]) => (
          <button key={id} className={`${tab === id ? 'active' : ''} ${id === 'nakama' && showPartyTutorial ? 'pulse' : ''}`} onClick={() => setTab(id)}>
            <span className="tab-icon">{icon}</span>
            <span className="tab-label">{label}</span>
            {id === 'parent' && pending > 0 && <span className="badge">{pending}</span>}
            {id === 'nakama' && showPartyTutorial && <span className="badge">!</span>}
          </button>
        ))}
      </nav>

      {tab === 'home' && openCompanion && <CompanionModal child={child} characterId={openCompanion} today={today} act={act} onClose={() => setOpenCompanion(null)} />}
      {approveActionId && <ApproveNowModal state={state} child={child} today={today} actionId={approveActionId} act={act} parentAuth={parentAuth} onClose={() => setApproveActionId(null)} />}
      {showCelebration && !approveActionId && <Celebration key={child.id + child.unseenEvents.length} child={child} events={child.unseenEvents} act={act} onDone={onCelebrationDone} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
