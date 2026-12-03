import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addChild, addPlayTime, canClaimDaily, claimDaily, consumeEvents, goodnight, isAsleep, isOverLimit, markTutorialSeen, pendingCompletions } from './core';
import { localStorageAdapter } from './web/localStorageAdapter';
import { useGame, useToday } from './ui/useGame';
import { Onboarding } from './ui/screens/Onboarding';
import { ApproveNowModal, Home } from './ui/screens/Home';
import { CompanionModal, Nakama } from './ui/screens/Nakama';
import { Zukan } from './ui/screens/Zukan';
import { Parent, PinGate } from './ui/screens/Parent';
import { Celebration } from './ui/screens/Celebration';
import { GoodnightModal, SleepScreen } from './ui/screens/Goodnight';
import { Sumika } from './ui/screens/Sumika';
import { setSoundEnabled } from './ui/sound';

type Tab = 'home' | 'nakama' | 'sumika' | 'zukan' | 'parent';

const PARTY_TUTORIAL = 'party';
/** 遊んだ時間を記録する間隔（秒） */
const PLAY_TICK = 30;

export default function App() {
  const { state, act, toast, reset } = useGame(localStorageAdapter);
  const today = useToday();
  const [tab, setTab] = useState<Tab>('home');
  const [childId, setChildId] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [openCompanion, setOpenCompanion] = useState<string | null>(null);
  const [approveActionId, setApproveActionId] = useState<string | null>(null);
  const [goodnightOpen, setGoodnightOpen] = useState(false);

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
    if (childKey) act((s, now) => consumeEvents(s, childKey, now));
  }, [act, childKey]);

  // 演出を弱める設定（auto は CSS の prefers-reduced-motion に任せる）
  const motion = state?.settings.reduceMotion ?? 'auto';
  useEffect(() => {
    document.documentElement.dataset.motion = motion;
  }, [motion]);
  const soundOn = state?.settings.sound ?? true;
  useEffect(() => setSoundEnabled(soundOn), [soundOn]);

  // G1 きょうのひとつ：その日はじめて子どもの画面を開いたとき
  const asleep = child ? isAsleep(child, today) : false;
  const claimable = !!child && tab !== 'parent' && canClaimDaily(child, today);
  useEffect(() => {
    if (claimable && childKey) act((s, now) => claimDaily(s, childKey, now));
  }, [claimable, childKey, act]);

  // G2 遊んだ時間：子どもの画面が見えている間だけ数える
  const counting = !!childKey && tab !== 'parent' && !asleep;
  useEffect(() => {
    if (!counting || !childKey) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') act((s, now) => addPlayTime(s, childKey, PLAY_TICK, now));
    }, PLAY_TICK * 1000);
    return () => clearInterval(id);
  }, [counting, childKey, act]);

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
  const overLimit = !asleep && tab !== 'parent' && isOverLimit(state, child, today);
  const showCelebration = tab !== 'parent' && !asleep && child.unseenEvents.length > 0;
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
        {tab !== 'parent' && asleep && <SleepScreen state={state} child={child} today={today} act={act} />}
        {tab === 'home' && !asleep && <Home state={state} child={child} today={today} act={act} onOpenCompanion={setOpenCompanion} onRecorded={onRecorded} onGoodnight={() => setGoodnightOpen(true)} />}
        {tab === 'nakama' && !asleep && (
          <Nakama child={child} today={today} act={act} openId={openCompanion} onOpen={setOpenCompanion} tutorial={showPartyTutorial} onTutorialDone={() => act((s) => markTutorialSeen(s, child.id, PARTY_TUTORIAL))} />
        )}
        {tab === 'sumika' && !asleep && <Sumika child={child} act={act} />}
        {tab === 'zukan' && !asleep && <Zukan state={state} child={child} today={today} act={act} onRecorded={onRecorded} />}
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
            ['sumika', '🏞', 'すみか'],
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
      {(goodnightOpen || (overLimit && !showCelebration && !approveActionId)) && (
        <GoodnightModal
          state={state}
          child={child}
          today={today}
          reason={overLimit ? 'limit' : 'button'}
          onSleep={() => {
            act((s, now) => goodnight(s, child.id, now));
            setGoodnightOpen(false);
            setOpenCompanion(null);
            setTab('home');
          }}
          onCancel={overLimit ? undefined : () => setGoodnightOpen(false)}
        />
      )}
      {showCelebration && !approveActionId && !goodnightOpen && <Celebration key={child.id + child.unseenEvents.length} child={child} events={child.unseenEvents} act={act} onDone={onCelebrationDone} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
