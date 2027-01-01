// 모델 계열. 새 버전은 규칙에 맞으면 저절로 따라가고, 새 계열만 여기에 한 줄 더한다.
// price: LiteLLM 키(소문자), arena: 정규화한 Arena 이름. 괄호 하나가 버전이다.
const V = '(\\d{1,2}(?:[.-]\\d{1,2})?)';
const F = (id, svc, name, price, arena, official = '') => ({ id, svc, name, price: new RegExp(price.replace('V', V)), arena: new RegExp(arena.replace('V', V)), official });
const END = '(?![\\d.a-z]|-\\d{1,2}(?!\\d))';
export const FAMILIES = [
  ...['opus', 'fable', 'sonnet', 'haiku'].map(x => F(x, 'claude', `Claude ${x[0].toUpperCase() + x.slice(1)} {v}`, `^claude-${x}-V$`, `^claude-${x}-V${END}`)),
  ...['astra', 'sol', 'terra', 'luna'].map(x => F(x, 'chatgpt', `GPT-{v} ${x[0].toUpperCase() + x.slice(1)}`, `^gpt-V-${x}$`, `^gpt-V-${x}(?![a-z])`)),
  ...['carbon', 'neon', 'hydrogen'].map(x => F(x, 'gemini', `Gemini {v} ${x[0].toUpperCase() + x.slice(1)}`, `^gemini/gemini-V-${x}$`, `^gemini-V-${x}(?![a-z])`)),
  { id: 'helium', svc: 'gemini', name: 'Gemini {v} Helium', price: /^gemini\/gemini-(?:(\d+(?:\.\d+)?)-)?helium$/, arena: /^gemini-(?:(\d+(?:\.\d+)?)-)?helium(?![a-z])/, official: '' },
  F('gflash', 'gemini', 'Gemini {v} Flash', '^gemini/gemini-V-flash$', '^gemini-V-flash(?!-lite)'),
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
  F('mistral', 'mistral', 'Mistral Large {v}', '^mistral/mistral-large-V$', '^mistral-large-V', 'mistral/')
];
// 그림, 영상, 음성 읽기, 받아쓰기, 음악 모델. kind 는 만드는 것이고, 값은 장, 초, 글자, 초, 곡마다 매긴다.
// arena 가 없는 종류는 견줄 품질 점수표가 없다. len 은 한 번에 만드는 길이(초)의 한도다. 공식 가격이 목록에 없는 모델은 그 모델을 파는 곳의 값을 쓴다(Kling 은 Runway, Muse Video 와 FLUX 는 fal).
const M = (id, svc, kind, name, price, arena = '') => ({ id, svc, kind, name, price: new RegExp(price.replace('V', V)), arena: arena && new RegExp(arena.replace('V', V)) });
export const MEDIA = [
  M('gptimage', 'chatgpt', 'image', 'GPT Image {v}', '^gpt-image-V-sunburst$', '^gpt-image-V-sunburst'),
  M('banana', 'gemini', 'image', 'Nano Banana {v}', '^gemini/gemini-nano-banana-V$', '^gemini-nano-banana-V$'),
  M('museimage', 'meta', 'image', 'Muse Image {v}', '^meta/muse-image-V$', '^muse-image-V$'),
  M('grokimage', 'grok', 'image', 'Grok Imagine Image {v}', '^xai/grok-imagine-image-V$', '^grok-imagine-image-V$'),
  M('seedream', 'bytedance', 'image', 'Seedream {v}', '^volcengine/(?:dola|doubao)-seedream-V-\\d{6}$', '^seedream-V$'),
  M('qwenimage', 'qwen', 'image', 'Qwen-Image {v}', '^dashscope/qwen-image-V$', '^qwen-image-V$'),
  M('flux', 'bfl', 'image', 'FLUX.{v} Pro', '^fal_ai/fal-ai/flux-V-pro$', '^flux\\.V-\\[pro\\]$'),
  M('musevideo', 'meta', 'video', 'Muse Video {v}', '^fal_ai/meta/muse-video-V/text-to-video$', '^muse-video-V$'),
  M('seedance', 'bytedance', 'video', 'Seedance {v}', '^volcengine/doubao-seedance-V-\\d{6}$', '^dreamina-seedance-V-720p$'),
  M('kling', 'kling', 'video', 'Kling {v}', '^runwayml/kling_V$', '^kling-V(?:-\\d{8})?$'),
  M('grokvideo', 'grok', 'video', 'Grok Imagine Video {v}', '^xai/grok-imagine-video-V$', '^grok-imagine-video-V$'),
  M('wan', 'qwen', 'video', 'Wan {v}', '^dashscope/wanV-video$', '^wan-V$'),
  M('h3', 'minimax', 'video', 'MiniMax H{v}', '^minimax/minimax-hV$', '^minimax-hV$'),
  M('veo', 'gemini', 'video', 'Veo {v}', '^gemini/veo-V-generate-\\d+$', '^veo-V-audio$'),
  M('veofast', 'gemini', 'video', 'Veo {v} Fast', '^gemini/veo-V-fast-generate-\\d+$', '^veo-V-fast-audio$'),
  M('eleven', 'elevenlabs', 'speech', 'Eleven v{v}', '^elevenlabs/eleven_vV$'),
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
  { ...M('lyriaclip', 'gemini', 'music', 'Lyria {v} Clip', '^gemini/lyria-V-clip-preview$'), len: 30 }
];
export const version = s => (s ? parseFloat(s.replace('-', '.')) : 0);
export const normal = s => s.toLowerCase().replace(/[\s_()]+/g, '-').replace(/-+/g, '-').replace(/-$/, '');
