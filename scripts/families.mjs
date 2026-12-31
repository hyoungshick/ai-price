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
export const version = s => (s ? parseFloat(s.replace('-', '.')) : 0);
export const normal = s => s.toLowerCase().replace(/[\s_()]+/g, '-').replace(/-+/g, '-').replace(/-$/, '');
