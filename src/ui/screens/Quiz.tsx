import { useMemo, useState } from 'react';
import { finishQuiz, getAction, getCharacter, getDomain, quizFor, type Child, type QuizQuestion } from '../../core';
import type { Act } from '../useGame';
import { CharacterSprite } from '../components/CharacterSprite';
import { Modal, SpeakButton } from '../components/common';
import { playChorus } from '../sound';

// F2 おやこクイズ：子どもが出題し、おうちのひとが答える。まちがえたら子どもが教える（立場の逆転）。

function prompt(q: QuizQuestion): string {
  switch (q.kind) {
    case 'whichAction':
      return `${getCharacter(q.characterId).name}は どれを やると あえる？`;
    case 'whichCharacter':
      return `「${getAction(q.actionId).subcategory}」で あえるのは だれ？`;
    case 'whichDomain':
      return `${getCharacter(q.characterId).name}は どこの なかま？`;
  }
}

export function Quiz({ child, today, act, onClose }: { child: Child; today: string; act: Act; onClose: () => void }) {
  const [round] = useState(() => child.quiz.rounds);
  const qs = useMemo(() => quizFor(child, today, round), [child.id, today, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(-1);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const q = qs[i];

  if (i === -1) {
    return (
      <Modal onClose={onClose}>
        <div className="celebrate">
          <div className="burst">❓</div>
          <h2>
            おやこ クイズ <SpeakButton text="おうちのひとに クイズを だそう！ スマホを わたしてね" />
          </h2>
          <p className="species-name">おうちのひとに クイズを だそう！</p>
          <p className="small">おうちのかたへ：お子さんが出題者です。答えをタップしてください。まちがえたら、お子さんに教えてもらいましょう。</p>
          <button className="btn primary big" onClick={() => setI(0)}>
            はじめる
          </button>
        </div>
      </Modal>
    );
  }

  if (!q) {
    return (
      <Modal onClose={onClose}>
        <div className="celebrate">
          <div className="burst">🎓</div>
          <h2>
            クイズ おしまい！ <SpeakButton text={`${score}もん せいかい。おしえて くれて ありがとう`} />
          </h2>
          <p className="species-name">
            おうちのひと {score} / {qs.length} せいかい
          </p>
          <p className="small">おしえてくれて ありがとう。きょう はじめての クイズなら かけらが 1つ もらえるよ</p>
          <button
            className="btn primary big"
            onClick={() => {
              const d = qs[0].kind === 'whichCharacter' ? getAction(qs[0].actionId).domain : getCharacter(qs[0].characterId).domain;
              act((s, now) => finishQuiz(s, child.id, d, now));
              onClose();
            }}
          >
            おしまい
          </button>
        </div>
      </Modal>
    );
  }

  const correct = picked !== null && picked === q.answer;
  const next = () => {
    setPicked(null);
    setI(i + 1);
  };
  const answerLabel = () => {
    if (q.kind === 'whichAction') return `${getAction(q.answer).emoji} ${getAction(q.answer).subcategory}`;
    if (q.kind === 'whichCharacter') return getCharacter(q.answer).name;
    return `${getDomain(q.answer).emoji} ${getDomain(q.answer).kidName}`;
  };
  const teach = q.kind === 'whichCharacter' ? getAction(q.actionId) : getAction(getCharacter(q.characterId).actionId);

  return (
    <Modal onClose={onClose}>
      <div className="celebrate quiz">
        <p className="mitemite-count">
          {i + 1} / {qs.length}
        </p>
        <h2>
          {prompt(q)} <SpeakButton text={prompt(q)} />
        </h2>
        {q.kind !== 'whichCharacter' ? (
          <CharacterSprite characterId={q.characterId} size={110} animate />
        ) : (
          <div className="burst">{getAction(q.actionId).emoji}</div>
        )}
        <div className="quiz-choices">
          {(q.choices as string[]).map((c) => {
            const state = picked === null ? '' : c === q.answer ? 'right' : c === picked ? 'wrong' : 'dim';
            return (
              <button
                key={c}
                className={`quiz-choice ${state}`}
                disabled={picked !== null}
                onClick={() => {
                  setPicked(c);
                  if (c === q.answer) {
                    setScore(score + 1);
                    playChorus([getCharacter(q.kind === 'whichCharacter' ? q.answer : q.characterId).id]);
                  }
                }}
              >
                {q.kind === 'whichAction' && (
                  <>
                    <span className="quiz-emoji">{getAction(c).emoji}</span>
                    <small>{getAction(c).subcategory}</small>
                  </>
                )}
                {q.kind === 'whichCharacter' && <CharacterSprite characterId={c} size={64} season={null} />}
                {q.kind === 'whichDomain' && (
                  <>
                    <span className="quiz-emoji">{getDomain(c as never).emoji}</span>
                    <small>{getDomain(c as never).kidName}</small>
                  </>
                )}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <>
            <p className="species-name">{correct ? '⭕ せいかい！' : `🙌 こたえは「${answerLabel()}」。${child.name}が おしえて あげて！`}</p>
            {!correct && (
              <p className="small">
                {teach.card.kid} <SpeakButton text={teach.card.kid} />
              </p>
            )}
            <button className="btn primary big" onClick={next}>
              つぎへ
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
