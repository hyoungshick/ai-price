# AI 조합 견적 (AI Combo Quotes)

할 일을 검색하면 단계별 AI 모델 조합과 비용을 가격비교 사이트처럼 보여 줍니다. 한국어와 영어를 지원하고, 무료이며 로그인이 없습니다.

Search for a task and compare AI model combinations by cost and expected success. Korean and English, free, no sign-in.

## Cloudflare에 올리기

처음 한 번만 하면 되고, 그 뒤로는 `main`이 바뀔 때마다 저절로 배포됩니다.

1. [Cloudflare](https://dash.cloudflare.com)에서 **Workers & Pages > Create application > GitHub**를 누르고 `ai-price` 저장소를 고릅니다.
2. 이름을 `ai-price` 그대로 두고 **Deploy**를 누릅니다. 이름은 `wrangler.jsonc`의 `name`과 같아야 합니다.

따로 만들 데이터베이스나 넣을 비밀값은 없습니다.

## 자동 갱신

`.github/workflows/update.yml`이 6시간마다 아래 자료를 받아 `web/catalog.json`을 고치고 올립니다. 그러면 Cloudflare가 새로 배포합니다.

| 자료 | 출처 |
|---|---|
| 모델 가격 | [LiteLLM](https://github.com/BerriAI/litellm) (MIT) |
| 모델 능력 | [Arena Leaderboard Dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset) (CC BY 4.0) |
| 환율 | [Frankfurter](https://frankfurter.dev) |

- 같은 계열의 새 버전은 저절로 바뀝니다. 새 계열은 `scripts/families.mjs`에 한 줄을 더합니다. 아직 다루지 않는 상위 모델은 Actions 실행 요약에 나옵니다.
- 가격이 한 번에 5배 넘게 달라지거나 사라지면 이전 값을 지키고 이슈로 알립니다. 자료를 받지 못하면 아무것도 바꾸지 않습니다.
- 구독 요금은 공개된 자료원이 없어 `web/plans.json`을 직접 고칩니다.

## 저장하는 것

서버에는 작업 종류, 단계별 모델, 결과, 비용 비율만 익명으로 남깁니다. 검색어는 보내지 않고, 내 기록은 쓰는 기기에만 있습니다. 같은 곳에서 같은 조합은 하루 한 번, 모두 합쳐 하루 30번까지만 받습니다. 이를 세는 데 쓰는 IP 해시는 날마다 바뀌며 다음 기록이 들어올 때 지워집니다.

## 구조

- `web/engine.js` 계산과 추천, `web/tasks.js` 작업 템플릿, `web/i18n.js` 두 언어 문구, `web/app.js` 화면
- `server/` 완수 통계를 맡는 Worker와 Durable Object
- `scripts/` 자료 갱신, `test/` 시험

```
npm install
npm test
npm run dev
```
