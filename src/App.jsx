import React, { useEffect, useRef, useState } from 'react';
import { startDuplexLiveCall } from './services/duplexWebRtcClient.js';

const LEO_SKINS = {
  default: {
    closed: '/assets/leo_base_closed.jpg',
    mid_o: '/assets/leo_base_mid.jpg',
    wide_a: '/assets/leo_base_open.jpg',
    jump: '/assets/leo_jump_cheer.jpg',
  },
  hat_dino_cap: {
    closed: '/assets/leo_dino_closed.jpg',
    mid_o: '/assets/leo_dino_open.jpg',
    wide_a: '/assets/leo_dino_open.jpg',
    jump: '/assets/leo_jump_cheer.jpg',
  },
  outfit_wizard: {
    closed: '/assets/leo_wizard_closed.jpg',
    mid_o: '/assets/leo_wizard_open.jpg',
    wide_a: '/assets/leo_wizard_open.jpg',
    jump: '/assets/leo_jump_cheer.jpg',
  },
};

const SHOP_ITEMS = [
  { id: 'hat_dino_cap', name: '공룡 탐험 모자', tier: 'Tier 1 · 1~2회 완주', price: 120, icon: '/assets/item_dino_cap.jpg', skinKey: 'hat_dino_cap' },
  { id: 'glasses_star', name: '별빛 골드 안경', tier: 'Tier 1 · 1회 완주', price: 100, icon: '/assets/item_star_glasses.jpg', skinKey: 'default' },
  { id: 'outfit_wizard', name: '별빛 마법사 모자·망토', tier: 'Tier 3 · 4~5회 완주', price: 360, icon: '/assets/item_wizard_hat.jpg', skinKey: 'outfit_wizard' },
];

const PEDAGOGY_PROFILES = {
  K1: {
    wpmLabel: 'K1 · 75~90 WPM (아주 천천히)',
    speechRate: 0.68,
    shadowRate: 0.75,
    zeroShame: true,
    dualSpeed: false,
    sampleSpeech: 'Hi! Look! A big green dinosaur! Do you like it?',
    stage3: [
      { orig: 'I go park.', chunks: ['I went', 'to the park.'], full: 'I went to the park.', why: 'Leo와 마법의 메아리처럼 두 단어씩 천천히 따라 말해요!' },
      { orig: 'Big green tail.', chunks: ['It has', 'a big tail.'], full: 'It has a big tail.', why: 'It has를 붙이면 멋진 문장이 돼요!' },
      { orig: 'I like dino.', chunks: ['I like', 'green dinos!'], full: 'I like green dinos!', why: '천천히 또박또박 말해서 정말 멋져요!' },
    ],
  },
  K2: {
    wpmLabel: 'K2 · 90~110 WPM (천천히)',
    speechRate: 0.78,
    shadowRate: 0.75,
    zeroShame: true,
    dualSpeed: false,
    sampleSpeech: 'Wow, I love your green dinosaur! Does it roar loud or jump high?',
    stage3: [
      { orig: 'Yesterday I go to park.', chunks: ['Yesterday...', 'I went...', 'to the park.'], full: 'Yesterday I went to the park.', why: '어제 있었던 일은 go 대신 went로 부드럽게 이어 말해요.' },
      { orig: 'It have big green tail.', chunks: ['It has...', 'a big...', 'green tail.'], full: 'It has a big green tail.', why: '하나일 때는 have 대신 has와 a를 함께 말해요.' },
      { orig: 'I play with dino.', chunks: ['I love...', 'playing with...', 'my green dino.'], full: 'I love playing with my green dino.', why: '좋아하는 놀이는 I love playing with~로 표현해요.' },
    ],
  },
  K3: {
    wpmLabel: 'K3 · 110~130 WPM (또박또박)',
    speechRate: 0.88,
    shadowRate: 0.80,
    zeroShame: false,
    dualSpeed: false,
    sampleSpeech: 'Your Lego Mars rover sounds awesome! How did you fix the tricky wheels?',
    stage3: [
      { orig: 'Wheels keep fall off.', chunks: ['The wheels...', 'kept falling off...', 'when it moved.'], full: 'The wheels kept falling off when it moved.', why: '과거 진행 느낌은 kept + -ing로 자연스럽게 연결해요.' },
      { orig: 'I turn knob ladder up.', chunks: ['When I turn...', 'the side knob...', 'the ladder rises.'], full: 'When I turn the side knob, the ladder rises.', why: '원인과 결과는 When I ~ 구문으로 말하면 깔끔해요.' },
      { orig: 'I like rescue play.', chunks: ['I enjoy...', 'playing rescue missions...', 'after school.'], full: 'I enjoy playing rescue missions after school.', why: 'enjoy 뒤에는 동명사(-ing)를 써요.' },
    ],
  },
  K4: {
    wpmLabel: 'K4 · 130~150 WPM (자연스럽게)',
    speechRate: 0.95,
    shadowRate: 0.85,
    zeroShame: false,
    dualSpeed: false,
    sampleSpeech: 'That is a clever engineering fix. What would you upgrade next if you had extra parts?',
    stage3: [
      { orig: 'It works good for me.', chunks: ['It works...', 'really well...', 'for my setup.'], full: 'It works really well for my setup.', why: '동사 work는 good 대신 부사 well로 수식해요.' },
      { orig: 'Because it is light.', chunks: ['I chose it...', 'because it is...', 'light and sturdy.'], full: 'I chose it because it is light and sturdy.', why: '이유를 완전한 문장으로 이어 말해보세요.' },
      { orig: 'I want try again.', chunks: ['I want to...', 'try building...', 'a bigger version.'], full: 'I want to try building a bigger version.', why: 'want to + 동사원형 리듬을 살려보세요.' },
    ],
  },
  ADULT_B1: {
    wpmLabel: 'Adult B1 · 130~150 WPM',
    speechRate: 0.94,
    shadowRate: 0.85,
    zeroShame: false,
    dualSpeed: true,
    sampleSpeech: 'Sounds like a productive morning pitch! What part got the strongest reaction from the client?',
    stage3: [
      { orig: 'I use for drink coffee.', chunks: ['I use it...', 'to keep my coffee...', 'warm on the train.'], full: 'I use it to keep my coffee warm on the train.', why: 'use + 목적어 + to부정사로 용도를 명확하게 표현해요.' },
      { orig: 'Lid not leak in bag.', chunks: ['The leak-proof lid...', 'lets me toss it...', 'straight into my bag.'], full: 'The leak-proof lid lets me toss it straight into my bag.', why: '형용사 leak-proof와 사역동사 let을 쓰면 훨씬 원어민다워요.' },
      { orig: 'I pick this than mug.', chunks: ['I picked it...', 'over a ceramic mug...', 'for my daily commute.'], full: 'I picked it over a ceramic mug for my daily commute.', why: '비교 선택은 pick A over B 표현이 가장 자연스럽습니다.' },
    ],
  },
  ADULT_B2: {
    wpmLabel: 'Adult B2+ · 155~180 WPM',
    speechRate: 1.04,
    shadowRate: 0.88,
    zeroShame: false,
    dualSpeed: true,
    sampleSpeech: 'Great framing during the presentation. How did you handle their pushback on timeline trade-offs?',
    stage3: [
      { orig: 'We need more fast launch.', chunks: ['We need to...', 'accelerate the rollout...', 'without sacrificing quality.'], full: 'We need to accelerate the rollout without sacrificing quality.', why: '비즈니스 맥락에서는 accelerate the rollout이 간결하고 정확해요.' },
      { orig: 'It help us save time.', chunks: ['It streamlines...', 'our daily workflow...', 'by cutting manual steps.'], full: 'It streamlines our daily workflow by cutting manual steps.', why: 'streamline + by -ing로 임팩트를 압축해 보세요.' },
      { orig: 'Let us talk next week.', chunks: ['Let us circle back...', 'early next week...', 'once the metrics are in.'], full: 'Let us circle back early next week once the metrics are in.', why: '조건절 once를 붙여 다음 액션을 분명히 합니다.' },
    ],
  },
};

const DEFAULT_PROFILES = [
  {
    id: 'prof_mina',
    name: '민아',
    type: 'kid',
    sr: 2.5,
    tier: 'K2',
    levelLabel: '유아 · SR 2.5 (K2)',
    coins: 140,
    weeklySessions: 2,
    ownedIds: [],
    equippedSkin: 'default',
    avatarImg: '/assets/user_avatar_512.jpg',
    memory: { displayName: 'Mina', interests: ['dinosaurs', 'drawing cats'], recentSmallTalk: [{ topic: 'Painting a T-Rex', openLoop: 'Ask what color she painted the T-Rex' }] },
    stage1Replies: ['I painted my T-Rex green and mint!', 'Yes! I also played with my dog Bori.', 'Can we show toys now?'],
    stage2Replies: ['It is a soft green dinosaur!', 'It can roar loud and jump.', 'He says I want strawberries!'],
  },
  {
    id: 'prof_joon',
    name: '준서',
    type: 'kid',
    sr: 5.5,
    tier: 'K3',
    levelLabel: '초등 · SR 5.5 (K3)',
    coins: 380,
    weeklySessions: 1,
    ownedIds: ['hat_dino_cap'],
    equippedSkin: 'hat_dino_cap',
    avatarImg: '/assets/user_avatar_512.jpg',
    memory: { displayName: 'Joon', interests: ['Lego Technic', 'rockets'], recentSmallTalk: [{ topic: 'Lego space station', openLoop: 'Ask if he added a Mars rover' }] },
    stage1Replies: ['I built a tiny Mars rover for my space station!', 'The wheels were tricky because they kept falling off.', 'Let us move to Stage 2 now!'],
    stage2Replies: ['This is my red fire truck with an extending ladder.', 'When I turn the side knob, the ladder goes up smoothly.', 'I like playing rescue missions with it after school.'],
  },
  {
    id: 'prof_mom',
    name: '엄마',
    type: 'adult',
    cefr: 'B1',
    tier: 'ADULT_B1',
    levelLabel: '성인 · CEFR B1',
    coins: 450,
    weeklySessions: 2,
    ownedIds: ['hat_dino_cap', 'outfit_wizard'],
    equippedSkin: 'outfit_wizard',
    avatarImg: '/assets/user_avatar_512.jpg',
    memory: { displayName: 'Grace', interests: ['pour-over coffee', 'UX design'], recentSmallTalk: [{ topic: 'Morning client pitch', openLoop: 'Ask how the presentation went' }] },
    stage1Replies: ['The pitch went really well this morning!', 'I treated myself to a warm flat white afterward.', 'Let us jump into showing an object on my desk.'],
    stage2Replies: ['This is my insulated mint tumbler I carry every morning.', 'The leak-proof lid lets me toss it right into my bag.', 'I picked it over a ceramic mug because I commute daily.'],
  },
];

const STORAGE_KEY = 'duplex_talk_aistudio_profiles_v1';

function mapSrToTier(sr) {
  if (sr < 2.0) return 'K1';
  if (sr < 4.5) return 'K2';
  if (sr < 7.0) return 'K3';
  return 'K4';
}
function mapCefrToTier(cefr) {
  return cefr === 'B2' || cefr === 'C1' ? 'ADULT_B2' : 'ADULT_B1';
}

function textToVisemeSequence(text) {
  const seq = [];
  const clean = text.toLowerCase();
  for (let i = 0; i < clean.length; i += 2) {
    const pair = clean.slice(i, i + 2);
    if (/[ouw]/.test(pair)) seq.push('mid_o');
    else if (/[aeiy]/.test(pair)) seq.push('wide_a');
    else if (/[\s.,!?]/.test(pair)) seq.push('closed');
    else seq.push(seq[seq.length - 1] === 'wide_a' ? 'mid_o' : 'closed');
  }
  if (seq.length < 6) seq.push('mid_o', 'wide_a', 'mid_o', 'closed');
  seq.push('closed');
  return seq;
}

export default function App() {
  const [profiles, setProfiles] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_PROFILES;
  });
  const [selectedProfileId, setSelectedProfileId] = useState(profiles[0]?.id || 'prof_mina');
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [inCall, setInCall] = useState(false);
  const [stage, setStage] = useState(1);
  const [turn, setTurn] = useState(0);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [activeChunkIdx, setActiveChunkIdx] = useState(-1);
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const [viseme, setViseme] = useState('closed');
  const [motion, setMotion] = useState('idle');
  const [reactionPill, setReactionPill] = useState('');
  const [waitLabel, setWaitLabel] = useState('천천히 말해도 돼요');
  const [liveStatus, setLiveStatus] = useState('simulation'); // 'connected' | 'connecting' | 'simulation'
  const [serverHasKey, setServerHasKey] = useState(false);
  const [cameraMode, setCameraMode] = useState(null);

  const [showAddProf, setShowAddProf] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDemoDrawer, setShowDemoDrawer] = useState(false);
  const [toast, setToast] = useState('');

  // Add profile form state
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('kid');
  const [newSr, setNewSr] = useState(2.5);
  const [newCefr, setNewCefr] = useState('B1');
  const [newInterest, setNewInterest] = useState('');

  // API Settings state
  const [connMode, setConnMode] = useState('ai_studio_managed');
  const [byokKey, setByokKey] = useState('');

  const audioRef = useRef(null);
  const videoRef = useRef(null);
  const liveSessionRef = useRef(null);
  const localStreamRef = useRef(null);
  const lipTimerRef = useRef(null);
  const motionTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const chunkTimersRef = useRef([]);

  const prof = profiles.find((p) => p.id === selectedProfileId) || profiles[0];
  const ped = PEDAGOGY_PROFILES[prof.tier] || PEDAGOGY_PROFILES.K2;
  const skin = LEO_SKINS[prof.equippedSkin] || LEO_SKINS.default;

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles)); } catch (_) {}
  }, [profiles]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setServerHasKey(Boolean(d.hasServerKey)))
      .catch(() => setServerHasKey(false));
  }, []);

  function notify(msg) {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2500);
  }

  function triggerMotion(nextMotion, pill = '') {
    clearTimeout(motionTimerRef.current);
    setMotion(nextMotion);
    setReactionPill(pill);
    if (nextMotion === 'jump_cheer') {
      setViseme('jump');
      motionTimerRef.current = setTimeout(() => {
        setViseme('closed');
        setMotion('idle');
        setReactionPill('');
      }, 1350);
    } else if (nextMotion === 'listening_nod' || nextMotion === 'idle') {
      setViseme('closed');
    }
  }

  function animateLeoSpeaking(text, { rateOverride = null, speakAudio = true } = {}) {
    clearInterval(lipTimerRef.current);
    const rate = rateOverride || ped.speechRate;
    const seq = textToVisemeSequence(text);
    const tickMs = Math.max(85, Math.round(135 / rate));
    let idx = 0;

    setMotion('speaking');
    setReactionPill('');
    lipTimerRef.current = setInterval(() => {
      if (idx >= seq.length) {
        clearInterval(lipTimerRef.current);
        setViseme('closed');
        setMotion('idle');
        return;
      }
      setViseme(seq[idx]);
      idx += 1;
    }, tickMs);

    if (speakAudio && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text.replace(/\.\.\./g, ', '));
        u.lang = 'en-US';
        u.rate = Math.max(0.62, Math.min(1.15, rate));
        u.pitch = 1.08;
        u.onend = () => {
          clearInterval(lipTimerRef.current);
          setViseme('closed');
          setMotion('idle');
        };
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }
  }

  function pushCaption(source, text, opts = {}) {
    setCaptions((prev) => [...prev.slice(-2), { id: `${Date.now()}-${Math.random()}`, source, text }]);
    if (source === 'model') animateLeoSpeaking(text, opts);
  }

  function stopLocalCamera() {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setCameraMode(null);
  }

  async function startLocalPreviewCamera(facingMode) {
    stopLocalCamera();
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: 640, height: 360 },
        audio: false,
      });
      localStreamRef.current = stream;
      setCameraMode(facingMode);
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (_) {
      setCameraMode(null);
    }
  }

  function playSlowShadowing(item, rate) {
    chunkTimersRef.current.forEach(clearTimeout);
    chunkTimersRef.current = [];
    const chunkMs = Math.round(920 / rate);
    item.chunks.forEach((_, idx) => {
      chunkTimersRef.current.push(setTimeout(() => setActiveChunkIdx(idx), idx * chunkMs));
    });
    chunkTimersRef.current.push(setTimeout(() => setActiveChunkIdx(-1), item.chunks.length * chunkMs + 350));
    pushCaption('model', `Listen slowly and echo me: ${item.chunks.join(' ')}`, { rateOverride: rate, speakAudio: true });
  }

  async function startVideoCall() {
    setInCall(true);
    setStage(1);
    setTurn(0);
    setCaptions([]);
    setReviewIdx(0);
    setRewardClaimed(false);
    setWaitLabel('천천히 말해도 돼요');

    const effectiveByok = connMode === 'byok_user_key' && byokKey.trim().length >= 16 ? byokKey.trim() : null;
    const canTryLive = serverHasKey || Boolean(effectiveByok);

    if (canTryLive) {
      try {
        setLiveStatus('connecting');
        const session = await startDuplexLiveCall({
          tier: prof.tier,
          memory: prof.memory,
          audioElement: audioRef.current,
          videoElement: videoRef.current,
          byokApiKey: effectiveByok,
          enableCamera: true,
          facingMode: 'user',
          reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
          onCaptionsChange: (rows) => setCaptions(rows.map((r, i) => ({ id: `${i}-${r.text}`, source: r.source, text: r.text }))),
          onMotionChange: (m) => {
            setViseme(m.viseme);
            setMotion(m.motion);
          },
          onStatusChange: (s) => setLiveStatus(s),
          onError: () => notify('실시간 연결에 문제가 있어 시뮬레이션 모드로 전환합니다.'),
        });
        liveSessionRef.current = session;
        setCameraMode('user');
        notify('gemini-live-duplex-1 실시간 WebRTC 통화가 연결되었습니다.');
        return;
      } catch (_) {
        setLiveStatus('simulation');
      }
    } else {
      setLiveStatus('simulation');
    }

    await startLocalPreviewCamera('user');
    const topic = prof.memory.recentSmallTalk?.[0]?.topic || 'your day';
    pushCaption('model', `Hi ${prof.memory.displayName}! So happy to see you! Tell me about ${topic}.`);
  }

  async function endVideoCall() {
    clearInterval(lipTimerRef.current);
    clearTimeout(motionTimerRef.current);
    chunkTimersRef.current.forEach(clearTimeout);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    if (liveSessionRef.current) {
      await liveSessionRef.current.stop();
      liveSessionRef.current = null;
    }
    stopLocalCamera();
    setInCall(false);
    setMotion('idle');
    setViseme('closed');
    setReactionPill('');
    notify('영상통화가 종료되었습니다.');
  }

  async function advanceStageAutomatically() {
    if (stage === 1) {
      setStage(2);
      setTurn(0);
      pushCaption('model', 'Awesome! Now let us play Show-and-Tell! Show me something fun in front of you!');
      if (liveSessionRef.current) {
        try {
          await liveSessionRef.current.switchCamera('environment', videoRef.current);
          setCameraMode('environment');
        } catch (_) {}
      } else {
        await startLocalPreviewCamera('environment');
      }
      notify('Leo가 2단계로 자동 전환하며 후면 카메라를 켰습니다.');
    } else if (stage === 2) {
      setStage(3);
      setReviewIdx(0);
      stopLocalCamera();
      const first = ped.stage3[0];
      playSlowShadowing(first, ped.shadowRate);
      notify('3단계 천천히 따라 말하기 교정으로 자동 전환되었습니다.');
    }
  }

  function updateCurrentProfile(updater) {
    setProfiles((prev) => prev.map((p) => (p.id === prof.id ? updater(p) : p)));
  }

  function handleAddProfile(e) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (profiles.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
      notify('이미 같은 이름의 프로필이 있어요.');
      return;
    }
    const tier = newType === 'kid' ? mapSrToTier(newSr) : mapCefrToTier(newCefr);
    const levelLabel = newType === 'kid' ? `유아·초등 · SR ${newSr.toFixed(1)} (${tier})` : `성인 · CEFR ${newCefr}`;
    const interest = newInterest.trim() || 'favorite stories';
    const created = {
      id: `prof_${Date.now().toString(36)}`,
      name: trimmed,
      type: newType,
      sr: newType === 'kid' ? newSr : null,
      cefr: newType === 'adult' ? newCefr : null,
      tier,
      levelLabel,
      coins: 100,
      weeklySessions: 0,
      ownedIds: [],
      equippedSkin: 'default',
      avatarImg: '/assets/user_avatar_512.jpg',
      memory: { displayName: trimmed, interests: [interest], recentSmallTalk: [{ topic: interest, openLoop: `Ask about ${interest}` }] },
      stage1Replies: [`I really like ${interest}!`, 'Today was super fun!', 'Can we show something now?'],
      stage2Replies: ['Look at my favorite item here!', 'I use it almost every day.', 'It makes me smile!'],
    };
    setProfiles((prev) => [...prev, created]);
    setSelectedProfileId(created.id);
    setNewName('');
    setNewInterest('');
    setShowAddProf(false);
    notify(`${trimmed} 프로필이 추가되었습니다! (웰컴 100 코인 지급)`);
  }

  function handleDeleteProfile(id) {
    if (profiles.length <= 1) {
      notify('최소 1개의 프로필은 남겨두어야 해요.');
      return;
    }
    const remaining = profiles.filter((p) => p.id !== id);
    setProfiles(remaining);
    if (selectedProfileId === id) setSelectedProfileId(remaining[0].id);
    setPendingDeleteId(null);
    notify('프로필을 삭제했습니다.');
  }

  function handleBuyOrEquip(item) {
    const owned = prof.ownedIds.includes(item.id);
    if (!owned) {
      if (prof.coins < item.price) {
        notify(`코인이 ${item.price - prof.coins}개 더 필요해요!`);
        return;
      }
      updateCurrentProfile((p) => ({
        ...p,
        coins: p.coins - item.price,
        ownedIds: [...p.ownedIds, item.id],
        equippedSkin: item.skinKey,
      }));
      notify(`${item.name} 구매 완료! Leo에게 바로 입혔어요.`);
    } else {
      const nextSkin = prof.equippedSkin === item.skinKey ? 'default' : item.skinKey;
      updateCurrentProfile((p) => ({ ...p, equippedSkin: nextSkin }));
      notify(nextSkin === 'default' ? '기본 의상으로 변경했어요.' : `${item.name} 착용 완료!`);
    }
  }

  function handleDemoUserReply() {
    if (stage === 1) {
      const reply = prof.stage1Replies[turn % prof.stage1Replies.length];
      pushCaption('user', reply);
      triggerMotion('jump_cheer', '🎉 우와, 정말 멋지게 말했어요!');
      const nextTurn = turn + 1;
      setTurn(nextTurn);
      setTimeout(() => {
        if (nextTurn >= 3) advanceStageAutomatically();
        else pushCaption('model', 'Ooh, that sounds so fun! Tell me one more thing about it.');
      }, 1400);
    } else if (stage === 2) {
      const reply = prof.stage2Replies[turn % prof.stage2Replies.length];
      pushCaption('user', reply);
      triggerMotion('jump_cheer', '🌟 훌륭한 설명이에요!');
      const nextTurn = turn + 1;
      setTurn(nextTurn);
      setTimeout(() => {
        if (nextTurn >= 3) advanceStageAutomatically();
        else pushCaption('model', nextTurn === 1 ? 'Cool! What can you do with it?' : 'If it could talk, what would it say?');
      }, 1400);
    } else {
      notify('3단계에서는 화면의 "따라 말했어요"를 눌러 완료해보세요.');
    }
  }

  const stageLabel = stage === 1 ? '1단계 · 스몰토크' : stage === 2 ? '2단계 · 사물 보여주기' : '3단계 · 천천히 따라 말하기';
  const currentReviewItem = ped.stage3[reviewIdx % ped.stage3.length];
  const motionClass =
    motion === 'jump_cheer' ? 'motion-jump' :
    motion === 'listening_nod' ? 'motion-nod' :
    motion === 'speaking' || motion === 'talking' ? 'motion-speaking' : 'motion-idle';

  return (
    <div className="h-[100dvh] w-screen overflow-hidden relative">
      <audio ref={audioRef} autoPlay playsInline className="hidden" />

      {/* Portrait Orientation Guard */}
      <div id="portrait-guard" className="fixed inset-0 z-50 bg-[#162032] text-white flex-col items-center justify-center p-8 text-center">
        <div className="text-5xl mb-4" aria-hidden="true">📱↻</div>
        <h1 className="text-2xl font-bold mb-2">가로 화면으로 돌려주세요</h1>
        <p className="text-sm text-slate-300 max-w-xs leading-relaxed">Leo와의 50:50 영상통화 화면은 가로 모드에 맞춰 설계되었습니다.</p>
      </div>

      {/* SCREEN 1: INITIAL PROFILE LAUNCHER */}
      {!inCall && (
        <section className="h-full w-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#F4FBF9] via-[#FAF7F2] to-[#FFF5EE] relative overflow-y-auto">
          <button onClick={() => setShowSettings(true)} className="btn-tactile absolute top-5 right-5 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur border border-slate-200/80 text-xs font-semibold text-[var(--ink-dark)] shadow-sm cursor-pointer">
            학부모 · API 설정
          </button>

          <div className="max-w-4xl w-full mx-auto text-center space-y-6">
            <div className="space-y-1.5">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-dark)]">오늘 누가 Leo와 이야기할까요?</h1>
              <p className="text-sm text-[var(--ink-muted)]">프로필을 선택하거나 새로 추가하면 레벨에 맞는 말하기 속도와 어휘로 영상통화가 시작됩니다.</p>
            </div>

            <div className="flex flex-wrap items-stretch justify-center gap-4">
              {profiles.map((p) => {
                const selected = p.id === selectedProfileId;
                const pSkin = LEO_SKINS[p.equippedSkin] || LEO_SKINS.default;
                return (
                  <div
                    key={p.id}
                    onClick={() => { setSelectedProfileId(p.id); setPendingDeleteId(null); }}
                    className={`relative w-44 sm:w-48 p-3.5 rounded-3xl text-left border-2 cursor-pointer transition-colors ${
                      selected ? 'bg-white border-[#18A999] shadow-lg' : 'bg-white/75 border-transparent hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      title="프로필 삭제"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (profiles.length <= 1) { notify('최소 1개의 프로필은 남겨두어야 해요.'); return; }
                        setPendingDeleteId(p.id);
                      }}
                      className="absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-full bg-white/90 hover:bg-rose-50 text-slate-400 hover:text-rose-600 text-xs font-bold flex items-center justify-center shadow-sm cursor-pointer"
                    >
                      ×
                    </button>
                    <div className="aspect-square rounded-2xl overflow-hidden mb-2.5 bg-[#E9F6F4]">
                      <img src={pSkin.closed} alt={`${p.name} partner Leo`} className="w-full h-full object-cover" />
                    </div>
                    <div className="text-base font-extrabold text-[var(--ink-dark)] truncate">{p.name}</div>
                    <div className="text-[11px] font-semibold text-[var(--ink-muted)] mt-0.5">{p.levelLabel}</div>
                    <div className="text-[11px] font-bold text-amber-700 tabular-nums mt-1.5">🪙 {p.coins} · 주 {p.weeklySessions}/3회</div>

                    {pendingDeleteId === p.id && (
                      <div className="mt-2.5 pt-2 border-t border-rose-100 flex items-center justify-between gap-1 text-[11px]" onClick={(e) => e.stopPropagation()}>
                        <span className="text-rose-600 font-bold">삭제할까요?</span>
                        <div className="flex gap-1">
                          <button type="button" onClick={() => handleDeleteProfile(p.id)} className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-bold cursor-pointer">확인</button>
                          <button type="button" onClick={() => setPendingDeleteId(null)} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold cursor-pointer">취소</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => setShowAddProf(true)}
                className="btn-tactile w-44 sm:w-48 min-h-[248px] p-4 rounded-3xl border-2 border-dashed border-slate-300/90 bg-white/45 hover:bg-white/85 hover:border-[var(--mint)] flex flex-col items-center justify-center gap-2 text-[var(--ink-muted)] hover:text-[var(--ink-dark)] cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-2xl font-light text-[var(--mint)]">+</div>
                <div className="text-sm font-extrabold">프로필 추가</div>
                <div className="text-[11px] leading-snug text-center">아이(SR) · 성인(CEFR)<br />새 학습자 등록</div>
              </button>
            </div>

            <div className="pt-1">
              <button type="button" onClick={startVideoCall} className="btn-tactile px-8 py-3.5 rounded-full bg-[var(--mint)] text-white text-sm font-bold shadow-md hover:opacity-95 cursor-pointer">
                선택한 프로필로 영상통화 시작
              </button>
            </div>
          </div>
        </section>
      )}

      {/* SCREEN 2: FULL-BLEED 50:50 LANDSCAPE VIDEO CALL */}
      {inCall && (
        <section className="h-full w-full relative bg-[#121926]">
          <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
            <button type="button" onClick={() => notify('통화 종료(✕) 후 프로필 화면으로 돌아갈 수 있어요.')} className="btn-tactile w-9 h-9 rounded-full bg-white/88 backdrop-blur border border-white/60 flex items-center justify-center text-sm shadow-sm cursor-pointer">
              ←
            </button>
            <div className="px-4 py-2 rounded-full bg-white/90 backdrop-blur border border-white/60 shadow-sm flex items-center gap-2.5">
              <span className={`w-2.5 h-2.5 rounded-full ${liveStatus === 'connected' ? 'bg-emerald-500' : 'bg-[var(--mint)]'}`} />
              <span className="text-xs font-bold text-[var(--ink-dark)]">{stageLabel}</span>
              <span className="text-xs text-[var(--ink-muted)] tabular-nums">{ped.wpmLabel}</span>
            </div>
          </div>

          <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
            <button type="button" onClick={() => setShowShop(true)} className="btn-tactile px-3.5 py-2 rounded-full bg-[#FFF7E6]/95 backdrop-blur border border-amber-200/80 text-amber-900 text-xs font-bold tabular-nums shadow-sm flex items-center gap-1.5 cursor-pointer">
              <span>🪙</span>
              <span>{prof.coins}</span>
              <span>상점</span>
            </button>
            <button type="button" onClick={() => setShowSettings(true)} className="btn-tactile w-9 h-9 rounded-full bg-white/88 backdrop-blur border border-white/60 flex items-center justify-center text-sm shadow-sm cursor-pointer">
              ⚙
            </button>
          </div>

          <div className="h-full w-full grid grid-cols-2 gap-1.5 p-1.5 bg-[#121926]">
            {/* LEFT HALF: 3D Leo with 3-State Lip-Sync & Expressive Motions */}
            <div className="relative h-full w-full rounded-2xl overflow-hidden bg-[#E7F4F2]">
              <div className={`${motionClass} relative w-full h-full`}>
                <img src={skin.closed} alt="Leo closed" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-75 ${viseme === 'closed' ? 'opacity-100' : 'opacity-0'}`} />
                <img src={skin.mid_o} alt="Leo mid vowel" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-75 ${viseme === 'mid_o' ? 'opacity-100' : 'opacity-0'}`} />
                <img src={skin.wide_a} alt="Leo wide vowel" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-75 ${viseme === 'wide_a' ? 'opacity-100' : 'opacity-0'}`} />
                <img src={skin.jump} alt="Leo jump cheer" className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-150 ${viseme === 'jump' ? 'opacity-100' : 'opacity-0'}`} />
              </div>

              {reactionPill && (
                <div className="absolute top-16 left-4 z-10 px-3 py-1 rounded-full bg-white/90 backdrop-blur text-xs font-bold text-[var(--ink-dark)] shadow-sm">
                  {reactionPill}
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#121926]/82 via-[#121926]/38 to-transparent pointer-events-none" />
              <div className="absolute inset-x-4 bottom-16 z-10 space-y-1 text-xs sm:text-sm text-white drop-shadow">
                {captions.map((r) => (
                  <div key={r.id} className="leading-snug">
                    <span className={`font-bold ${r.source === 'model' ? 'text-[#5EEAD4]' : 'text-[#FDBA74]'}`}>
                      {r.source === 'model' ? 'Leo' : prof.name}
                    </span>
                    <span className="ml-1.5">{r.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT HALF: Stage 1 / Stage 2 / Stage 3 */}
            <div className="relative h-full w-full rounded-2xl overflow-hidden bg-[#F7F4EE]">
              {stage === 1 && (
                cameraMode === 'user' ? (
                  <>
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
                    <div className="absolute bottom-16 left-4 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur text-white text-xs font-semibold">
                      {prof.name} · 전면 카메라 자동 연결됨
                    </div>
                  </>
                ) : (
                  <>
                    <img src={prof.avatarImg} alt={`${prof.name} avatar`} className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#121926]/65 to-transparent pointer-events-none" />
                    <div className="absolute bottom-16 left-4 text-white text-xs font-semibold drop-shadow">
                      {prof.name} 아바타 미러 · 이어지는 기억: {prof.memory.recentSmallTalk?.[0]?.topic || '오늘 이야기'}
                    </div>
                  </>
                )
              )}

              {stage === 2 && (
                cameraMode === 'environment' ? (
                  <>
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    <div className="absolute top-16 left-4 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur text-white text-xs font-semibold">
                      후면 카메라 자동 전환 · 1 FPS 사물 인식
                    </div>
                  </>
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#EDF8F2] to-[#FFFDF9] text-center">
                    <div className="text-7xl mb-3">🦖</div>
                    <div className="text-base font-extrabold text-[var(--ink-dark)]">앞에 있는 사물을 비춰보세요</div>
                    <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-xs">
                      Leo가 1 FPS 카메라로 사물을 보며 관찰 → 기능 → 경험 순서로 2~3개 사물을 질문합니다.
                    </p>
                  </div>
                )
              )}

              {stage === 3 && (
                <div className="h-full w-full flex flex-col justify-center p-6 sm:p-8 bg-[#FAF7F2] space-y-4">
                  <div className="text-xs font-bold text-[var(--mint)]">
                    {ped.zeroShame ? '✨ 마법의 메아리' : '⚡ Power Upgrade'} · 문장 {reviewIdx + 1} / 3 ({ped.shadowRate}x 느린 낭독)
                  </div>
                  {ped.zeroShame ? (
                    <div className="text-xs font-semibold text-[var(--ink-muted)]">Leo처럼 천천히 끊어서 따라 말해보세요!</div>
                  ) : (
                    <div className="text-sm text-slate-400 line-through">{currentReviewItem.orig}</div>
                  )}
                  <div className="flex flex-wrap gap-2 text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-dark)] leading-snug">
                    {currentReviewItem.chunks.map((c, idx) => (
                      <span key={c} className={`inline-block px-3 py-1 rounded-2xl bg-white border border-slate-200 transition-all duration-150 ${activeChunkIdx === idx ? 'chunk-active' : ''}`}>
                        {c}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">{currentReviewItem.why}</p>
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button type="button" onClick={() => playSlowShadowing(currentReviewItem, ped.shadowRate)} className="btn-tactile px-4 py-2.5 rounded-full bg-[var(--ink-dark)] text-white text-xs font-bold cursor-pointer">
                      🐢 느리게 듣기 ({ped.shadowRate}x)
                    </button>
                    {ped.dualSpeed && (
                      <button type="button" onClick={() => playSlowShadowing(currentReviewItem, 1.0)} className="btn-tactile px-4 py-2.5 rounded-full bg-white border border-slate-200 text-[var(--ink-dark)] text-xs font-bold cursor-pointer">
                        ▶ 자연 속도 (1.0x)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        pushCaption('user', currentReviewItem.full);
                        triggerMotion('jump_cheer', '🎉 또박또박 완벽해요!');
                        if (reviewIdx < 2) {
                          const nextIdx = reviewIdx + 1;
                          setReviewIdx(nextIdx);
                          setTimeout(() => playSlowShadowing(ped.stage3[nextIdx], ped.shadowRate), 1400);
                        } else if (!rewardClaimed) {
                          setRewardClaimed(true);
                          const nextWeekly = prof.weeklySessions + 1;
                          const bonus = nextWeekly % 3 === 0 ? 50 : 0;
                          const total = 95 + bonus;
                          updateCurrentProfile((p) => ({ ...p, weeklySessions: nextWeekly, coins: p.coins + total }));
                          notify(bonus ? `+${total} 코인 적립! (주 3회 보너스 +50 포함)` : `+${total} 코인 적립 완료!`);
                        }
                      }}
                      className="btn-tactile px-5 py-2.5 rounded-full bg-[var(--mint)] text-white text-xs font-bold cursor-pointer"
                    >
                      {reviewIdx < 2 ? '따라 말했어요 ✓' : rewardClaimed ? '완료 · +95 코인 적립됨' : '완료하고 +95 코인 받기 🪙'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Floating Bottom-Center Call Controls */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-full bg-[#162032]/78 backdrop-blur-md border border-white/15 shadow-lg">
            <div className="flex items-center gap-2 pr-2 border-r border-white/15">
              <span className="w-2.5 h-2.5 rounded-full bg-[#34D399] wait-orb" />
              <span className="text-[11px] font-medium text-white/90 whitespace-nowrap">{waitLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                liveSessionRef.current?.setMuted(next);
                setWaitLabel(next ? '마이크 음소거됨' : '천천히 말해도 돼요');
              }}
              className="btn-tactile w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-sm cursor-pointer"
            >
              {muted ? '🔇' : '🎙'}
            </button>
            <button
              type="button"
              onClick={() => setWaitLabel(stage === 1 ? '힌트: "I feel happy because..."' : '힌트: "It is green and soft!"')}
              className="btn-tactile w-10 h-10 rounded-full bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 flex items-center justify-center text-sm cursor-pointer"
            >
              💡
            </button>
            <button type="button" onClick={endVideoCall} className="btn-tactile w-10 h-10 rounded-full bg-[#FF6B57] hover:opacity-95 text-white flex items-center justify-center text-sm font-bold cursor-pointer">
              ✕
            </button>
          </div>

          {/* Discreet Voice & Motion Simulation Drawer */}
          <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2">
            {showDemoDrawer && (
              <div className="p-3 rounded-2xl bg-white/95 backdrop-blur border border-slate-200 shadow-xl space-y-1.5 w-60 text-xs">
                <div className="font-bold text-[var(--ink-dark)] px-1 pb-0.5">음성 · 모션 시뮬레이션</div>
                <button type="button" onClick={handleDemoUserReply} className="btn-tactile w-full text-left px-2.5 py-1.5 rounded-lg bg-[#F2F7F6] hover:bg-teal-50 font-semibold text-[var(--ink-dark)] cursor-pointer">
                  🗣 영어로 대답하기 (칭찬 점프)
                </button>
                <button type="button" onClick={() => { triggerMotion('listening_nod', '🙂 고개 끄덕이며 경청 중...'); notify('Leo가 고개를 끄덕이며 기다리고 있어요.'); }} className="btn-tactile w-full text-left px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 font-semibold text-[var(--ink-dark)] cursor-pointer">
                  🙂 고개 끄덕이며 경청하기
                </button>
                <button type="button" onClick={() => { pushCaption('model', ped.sampleSpeech, { rateOverride: ped.speechRate, speakAudio: true }); notify(`${ped.wpmLabel} 속도로 말하고 있어요.`); }} className="btn-tactile w-full text-left px-2.5 py-1.5 rounded-lg bg-indigo-50/70 hover:bg-indigo-50 font-semibold text-indigo-900 cursor-pointer">
                  🐢 현재 레벨 속도로 말하기
                </button>
                <button type="button" onClick={() => { pushCaption('user', 'Leo, let us go to the next step!'); setTimeout(() => advanceStageAutomatically(), 450); }} className="btn-tactile w-full text-left px-2.5 py-1.5 rounded-lg bg-[#FFF5EE] hover:bg-orange-50 font-semibold text-[#C2410C] cursor-pointer">
                  ✨ "다음 단계 가자" 말하기
                </button>
              </div>
            )}
            <button type="button" onClick={() => setShowDemoDrawer((v) => !v)} className="btn-tactile px-3 py-1.5 rounded-full bg-white/88 backdrop-blur border border-white/60 text-[11px] font-bold text-[var(--ink-dark)] shadow cursor-pointer">
              음성 테스트 ▾
            </button>
          </div>
        </section>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#162032]/92 text-white text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}

      {/* ADD PROFILE MODAL */}
      {showAddProf && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-[var(--ink-dark)]">새 학습자 프로필 추가</h2>
                <p className="text-xs text-[var(--ink-muted)]">유아·초등 SR 또는 성인 CEFR 등급에 맞춰 속도가 자동 설정됩니다.</p>
              </div>
              <button type="button" onClick={() => setShowAddProf(false)} className="btn-tactile px-3 py-1.5 rounded-full bg-slate-100 text-xs font-bold cursor-pointer">닫기</button>
            </div>
            <form onSubmit={handleAddProfile} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[var(--ink-dark)] mb-1">이름 (닉네임)</label>
                <input value={newName} onChange={(e) => setNewName(e.target.value)} required maxLength={16} placeholder="예: 서연, 아빠" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[var(--mint)]" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={newType === 'kid'} onChange={() => setNewType('kid')} />
                  <span className="font-bold">유아 · 초등 (SR)</span>
                </label>
                <label className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={newType === 'adult'} onChange={() => setNewType('adult')} />
                  <span className="font-bold">성인 (CEFR)</span>
                </label>
              </div>
              {newType === 'kid' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--ink-dark)]">SR 지수 선택</span>
                    <span className="font-bold text-[var(--mint)] tabular-nums">SR {newSr.toFixed(1)} · {PEDAGOGY_PROFILES[mapSrToTier(newSr)].wpmLabel}</span>
                  </div>
                  <input type="range" min="0.5" max="8.0" step="0.5" value={newSr} onChange={(e) => setNewSr(Number(e.target.value))} className="w-full accent-[#18A999]" />
                </div>
              ) : (
                <select value={newCefr} onChange={(e) => setNewCefr(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold">
                  <option value="A2">A2 · 입문 (125~145 WPM)</option>
                  <option value="B1">B1 · 중급 (135~150 WPM)</option>
                  <option value="B2">B2 · 중상급 (155~180 WPM)</option>
                  <option value="C1">C1 · 고급 (160~180 WPM)</option>
                </select>
              )}
              <div>
                <label className="block font-bold text-[var(--ink-dark)] mb-1">관심사 (선택)</label>
                <input value={newInterest} onChange={(e) => setNewInterest(e.target.value)} maxLength={40} placeholder="예: 공룡, 그림 그리기, 축구" className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div className="pt-1 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddProf(false)} className="btn-tactile px-4 py-2.5 rounded-full bg-slate-100 font-bold cursor-pointer">취소</button>
                <button type="submit" className="btn-tactile px-6 py-2.5 rounded-full bg-[var(--mint)] text-white font-bold cursor-pointer">프로필 만들기</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3D SHOP MODAL */}
      {showShop && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] rounded-3xl max-w-3xl w-full max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl border border-white/60">
            <div className="px-6 py-4 bg-white border-b border-slate-200/70 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--ink-dark)]">Leo의 옷장 · 아이템 상점</h2>
                <p className="text-xs text-[var(--ink-muted)]">Nano Banana 3로 일체화 생성된 3D 의상과 3단계 립싱크 세트가 즉시 적용됩니다.</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1.5 rounded-full bg-[#FFF7E6] text-amber-900 text-xs font-bold tabular-nums">🪙 {prof.coins}</span>
                <button type="button" onClick={() => setShowShop(false)} className="btn-tactile px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-bold cursor-pointer">닫기</button>
              </div>
            </div>
            <div className="p-5 grid grid-cols-3 gap-4 overflow-y-auto">
              {SHOP_ITEMS.map((item) => {
                const owned = prof.ownedIds.includes(item.id);
                const equipped = prof.equippedSkin === item.skinKey && owned;
                return (
                  <div key={item.id} className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm flex flex-col">
                    <div className="aspect-square bg-[#FAF4E8] overflow-hidden">
                      <img src={item.icon} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--ink-muted)]">{item.tier}</div>
                        <div className="text-sm font-extrabold text-[var(--ink-dark)] mt-0.5">{item.name}</div>
                        <div className="text-xs font-bold text-amber-800 tabular-nums mt-1">🪙 {item.price}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBuyOrEquip(item)}
                        className={`btn-tactile w-full py-2 rounded-xl text-xs font-bold cursor-pointer ${
                          equipped ? 'bg-[var(--ink-dark)] text-white' : owned ? 'bg-[var(--mint)] text-white' : 'bg-[#FAF7F2] border border-slate-200 text-[var(--ink-dark)]'
                        }`}
                      >
                        {equipped ? '착용 중 (기본으로)' : owned ? '즉시 착용하기' : '구매하고 착용'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[86dvh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold">학부모 · API 연결 · 기억 관리</h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  서버 키 상태: {serverHasKey ? '연결됨 (AI Studio 기본)' : '미설정 (BYOK 입력 또는 시뮬레이션)'}
                </p>
              </div>
              <button type="button" onClick={() => setShowSettings(false)} className="btn-tactile px-3 py-1.5 rounded-full bg-slate-100 text-xs font-bold cursor-pointer">닫기</button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="space-y-2">
                <div className="font-bold text-sm">Live Interactions API 연결 방식</div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex items-start gap-2 cursor-pointer">
                    <input type="radio" checked={connMode === 'ai_studio_managed'} onChange={() => setConnMode('ai_studio_managed')} className="mt-0.5" />
                    <div><div className="font-bold">AI Studio 기본</div><div className="text-[var(--ink-muted)]"><code>/api/live-token</code></div></div>
                  </label>
                  <label className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex items-start gap-2 cursor-pointer">
                    <input type="radio" checked={connMode === 'byok_user_key'} onChange={() => setConnMode('byok_user_key')} className="mt-0.5" />
                    <div><div className="font-bold">직접 API 키 (BYOK)</div><div className="text-[var(--ink-muted)]">독립 앱 배포용</div></div>
                  </label>
                </div>
                {connMode === 'byok_user_key' && (
                  <input type="password" value={byokKey} onChange={(e) => setByokKey(e.target.value)} placeholder="AIzaSy... (16자 이상)" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (connMode === 'byok_user_key' && byokKey.trim().length < 16) {
                      notify('16자 이상의 Gemini API 키를 입력하세요.');
                      return;
                    }
                    notify(connMode === 'byok_user_key' ? 'BYOK API 키 연결 설정이 저장되었습니다.' : 'AI Studio 서버 시크릿 모드가 활성화되었습니다.');
                  }}
                  className="btn-tactile px-4 py-2 rounded-full bg-[var(--ink-dark)] text-white font-bold cursor-pointer"
                >
                  연결 설정 저장
                </button>
              </div>
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm">AI 기억 저장소 (COPPA/PIPA 텍스트 전용)</div>
                  <button
                    type="button"
                    onClick={() => {
                      updateCurrentProfile((p) => ({ ...p, memory: { ...p.memory, recentSmallTalk: [] } }));
                      notify(`${prof.name}의 이전 대화 기억이 즉시 삭제되었습니다.`);
                    }}
                    className="text-rose-600 font-bold hover:underline cursor-pointer"
                  >
                    기억 초기화
                  </button>
                </div>
                <pre className="p-3 rounded-2xl bg-slate-900 text-emerald-300 text-[11px] overflow-x-auto leading-relaxed">
                  {JSON.stringify(prof.memory, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
