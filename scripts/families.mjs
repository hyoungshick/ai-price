// 모델 계열. 새 버전은 규칙에 맞으면 저절로 따라가고, 새 계열만 여기에 한 줄 더한다.
// 넣는 기준: (1) 만든 회사의 가격이 가격 목록에 있다. (2) 새 회사는 어느 순위 판에서든 10위 안에 든 모델이 있어야 한다.
// (3) 같은 서비스의 다른 모델보다 싸지도 않고 어느 판에서도 점수가 높지 않으면 뺀다(update.mjs 의 outclassed 가 갱신할 때마다 알려 준다). 구독에 든 모델은 밀려도 둔다.
// price: LiteLLM 키(소문자), arena: 정규화한 Arena 이름. 괄호 하나가 버전이다.
const V = '(\\d{1,2}(?:[.-]\\d{1,2})?)';
const F = (id, svc, name, price, arena, official = '') => ({ id, svc, name, price: new RegExp(price.replace('V', V)), arena: new RegExp(arena.replace('V', V)), official });
const END = '(?![\\d.a-z]|-\\d{1,2}(?!\\d))';
export const FAMILIES = [
  ...['opus', 'fable', 'sonnet', 'haiku'].map(x => F(x, 'claude', `Claude ${x[0].toUpperCase() + x.slice(1)} {v}`, `^claude-${x}-V$`, `^claude-${x}-V${END}`)),
  ...['astra', 'sol', 'terra', 'luna'].map(x => F(x, 'chatgpt', `GPT-{v} ${x[0].toUpperCase() + x.slice(1)}`, `^gpt-V-${x}$`, `^gpt-V-${x}(?![a-z])`)),
  ...['carbon', 'neon'].map(x => F(x, 'gemini', `Gemini {v} ${x[0].toUpperCase() + x.slice(1)}`, `^gemini/gemini-V-${x}$`, `^gemini-V-${x}(?![a-z])`)),
  { id: 'helium', svc: 'gemini', name: 'Gemini {v} Helium', price: /^gemini\/gemini-(?:(\d+(?:\.\d+)?)-)?helium$/, arena: /^gemini-(?:(\d+(?:\.\d+)?)-)?helium(?![a-z])/, official: '' },
  F('dsflash', 'deepseek', 'DeepSeek V{v} Flash', '/deepseek-vV-flash$', '^deepseek-vV-flash(?![a-z])', 'dashscope/'),
  F('dspro', 'deepseek', 'DeepSeek V{v} Pro', '/deepseek-vV-pro$', '^deepseek-vV-pro(?![a-z])', 'deepseek/'),
  F('kimi', 'kimi', 'Kimi K{v} Pro', '/kimi-kV-pro$', '^kimi-kV-pro(?![a-z])', 'moonshot/'),
  F('kimiflash', 'kimi', 'Kimi K{v} Flash', '/kimi-kV-flash$', '^kimi-kV-flash(?![a-z])', 'moonshot/'),
  F('qwenmax', 'qwen', 'Qwen{v} Max', '/qwenV-max$', '^qwenV-max(?![a-z])', 'dashscope/'),
  F('qwen35', 'qwen', 'Qwen{v} 35B', '/qwenV-35b-a3b$', '^qwenV-35b', 'dashscope/'),
  F('glm', 'glm', 'GLM-{v}', '^zai/glm-V$', `^glm-V(?!-flash|-air)${END}`, 'zai/'),
  F('glmflash', 'glm', 'GLM-{v} Flash', '^zai/glm-V-flash$', '^glm-V-flash(?![a-z])', 'zai/'),
  F('minimax', 'minimax', 'MiniMax M{v}', '/minimax-mV$', `^minimax-mV(?!-flash)${END}`, 'minimax/'),
  F('minimaxflash', 'minimax', 'MiniMax M{v} Flash', '/minimax-mV-flash$', '^minimax-mV-flash(?![a-z])', 'minimax/'),
  F('grok', 'grok', 'Grok {v}', '^xai/grok-V$', `^grok-V${END}`, 'xai/'),
  F('mistral', 'mistral', 'Mistral Large {v}', '^mistral/mistral-large-V$', '^mistral-large-V', 'mistral/'),
  F('mistralflash', 'mistral', 'Mistral {v} Flash', '^mistral/mistral-V-flash$', '^mistral-V-flash(?![a-z])', 'mistral/'),
  { id: 'wonder', svc: 'meta', name: 'Muse Wonder {v}', price: new RegExp(`^meta/muse-wonder-${V}$`), arena: /^muse-wonder(?:-(\d+(?:\.\d+)?))?(?!-full)(?![\d.a-z])/, official: 'meta/' },
  F('spark', 'meta', 'Muse Spark {v}', '^meta/muse-spark-V$', `^muse-spark-V${END}`, 'meta/'),
  F('ember', 'meta', 'Muse Ember {v}', '^meta/muse-ember-V$', `^muse-ember-V${END}`, 'meta/')
];
// 그림, 영상, 음성 읽기, 받아쓰기, 음악 모델. kind 는 만드는 것이고, 값은 장, 초, 글자, 초, 곡마다 매긴다.
// arena 가 없는 종류는 견줄 품질 점수표가 없다. 그런 종류는 한 서비스에서 가장 싼 모델 하나만 둔다. len 은 한 번에 만드는 길이(초)의 한도다.
const M = (id, svc, kind, name, price, arena = '', more = {}) => ({ id, svc, kind, name, price: new RegExp(price.replace(/V/g, V)), arena: arena && new RegExp(arena.replace('V', V)), ...more });
// resale: 만든 회사의 가격이 목록에 없어 파는 곳의 값을 쓰는 모델. 파는 곳이 여럿이면 높은 쪽을 쓴다.
const RESALE = { resale: true };
export const MEDIA = [
  M('gptimage', 'chatgpt', 'image', 'GPT Image {v}', '^gpt-image-V-sunburst$', '^gpt-image-V-sunburst'),
  M('banana', 'gemini', 'image', 'Nano Banana {v}', '^gemini/gemini-nano-banana-V$', '^gemini-nano-banana-V$'),
  M('museimage', 'meta', 'image', 'Muse Image {v}', '^meta/muse-image-V$', '^muse-image-V$'),
  M('grokimage', 'grok', 'image', 'Grok Imagine Image {v}', '^xai/grok-imagine-image-V$', '^grok-imagine-image-V$'),
  M('seedream', 'bytedance', 'image', 'Seedream {v}', '^volcengine/(?:dola|doubao)-seedream-V-\\d{6}$', '^seedream-V$'),
  M('qwenimage', 'qwen', 'image', 'Qwen-Image {v}', '^(?:dashscope/qwen-image-V|fal_ai/alibaba/qwen-image-V/text-to-image)$', '^qwen-image-V$', RESALE),
  M('maiimage', 'microsoft', 'image', 'MAI-Image {v}', '^azure_ai/mai-image-V$', '^mai-image-V$'),
  M('musevideo', 'meta', 'video', 'Muse Video {v}', '^(?:fal_ai/meta/muse-video-V/text-to-video|runwayml/muse_video_V)$', '^muse-video-V$', RESALE),
  M('seedance', 'bytedance', 'video', 'Seedance {v}', '^volcengine/doubao-seedance-V-\\d{6}$', '^dreamina-seedance-V-720p$'),
  M('kling', 'kling', 'video', 'Kling {v}', '^(?:fal_ai/kling/vV/text-to-video|runwayml/kling_V)$', '^kling-V(?:-\\d{8})?$', RESALE),
  M('grokvideo', 'grok', 'video', 'Grok Imagine Video {v}', '^xai/grok-imagine-video-V$', '^grok-imagine-video-V$'),
  M('wan', 'qwen', 'video', 'Wan {v}', '^dashscope/wanV-video$', '^wan-V$'),
  M('h3', 'minimax', 'video', 'MiniMax H{v}', '^minimax/minimax-hV$', '^minimax-hV$'),
  M('omni', 'gemini', 'video', 'Gemini Omni {v} Flash', '^fal_ai/google/gemini-omni-flash/vV/text-to-video$', '^gemini-omni-V-flash$', RESALE),
  M('eleventurbo', 'elevenlabs', 'speech', 'Eleven v{v} Turbo', '^elevenlabs/eleven_vV_turbo$'),
  M('mmspeech', 'minimax', 'speech', 'MiniMax Speech {v} HD', '^minimax/speech-V-hd$'),
  M('qwentts', 'qwen', 'speech', 'Qwen TTS {v} Plus', '^dashscope/qwen-audio-V-tts-plus$'),
  M('voxtts', 'mistral', 'speech', 'Voxtral TTS {v}', '^mistral/voxtral-mini-tts-V$'),
  { id: 'transcribe', svc: 'chatgpt', kind: 'listen', name: 'GPT Transcribe', price: /^gpt-transcribe$()/, arena: '' },
  M('scribe', 'elevenlabs', 'listen', 'Scribe v{v}', '^elevenlabs/scribe_vV$'),
  M('nova', 'deepgram', 'listen', 'Deepgram Nova-{v}', '^deepgram/nova-V$'),
  M('assembly', 'assemblyai', 'listen', 'AssemblyAI Universal-{v} Pro', '^assemblyai/universal-V-pro$'),
  M('voxtral', 'mistral', 'listen', 'Voxtral Transcribe {v}', '^mistral/voxtral-mini-transcribe-V$'),
  M('musevoice', 'meta', 'listen', 'Muse Voice {v}', '^meta/muse-voice-transcribe-V$'),
  M('grokvoice', 'grok', 'listen', 'Grok Voice {v}', '^xai/grok-voice-transcribe-V$'),
  M('lyria', 'gemini', 'music', 'Lyria {v}', '^gemini/lyria-V$'),
  M('lyriaclip', 'gemini', 'music', 'Lyria {v} Clip', '^gemini/lyria-V-clip-preview$', '', { len: 30 })
];
// 일부러 넣지 않은 순위 이름. 갱신 요약의 '아직 다루지 않는 상위 모델'에서 뺀다. 사정이 바뀌면 여기서 지우고 계열에 넣는다.
export const SKIP = [
  /^gemini-\d+(?:\.\d+)?-(?:hydrogen|flash)(?![a-z]|-lite)/, // 값이 같은 Gemini Helium 보다 어느 판에서도 높지 않다(점수 차이 0.25 안은 같다고 본다)
  /^gemini-omni-flash$/, // 버전이 없는 이름은 첫 판이고, 새 판이 목록에 있다
  /^gpt-image-[\d.]+-flare/, // Sunburst 와 값이 같아 따로 매길 수 없다
  /^muse-wonder-full/ // 가격이 따로 공개되지 않았다
];
export const version = s => (s ? parseFloat(s.replace('-', '.')) : 0);
export const normal = s => s.toLowerCase().replace(/[\s_()]+/g, '-').replace(/-+/g, '-').replace(/-$/, '');
