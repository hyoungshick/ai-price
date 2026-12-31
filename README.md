# Taskscanner

AI 비용 비교 | AI Cost Comparison

할 일을 적으면 어떤 AI로 얼마에 할 수 있는지 비교해 줍니다. 여러 모델을 섞어 쓰는 조합, 모델 하나만 쓰는 경우, 구독 요금제를 함께 견줍니다. 무료이고 로그인이 없으며 한국어와 영어를 지원합니다. 비교한 일은 쓰는 브라우저의 "내 기록"에 자동으로 남습니다.

Describe a task and see which AI can do it, and for how much. Free, no sign-in, in Korean and English.

**비용과 성공률은 추정치입니다.** 예상 성공률은 같은 일을 100번 맡겼을 때 다시 시키거나 크게 고치지 않고 바로 쓸 수 있는 결과가 몇 번 나올지를 어림한 값입니다. 계산 방법은 화면의 "추정 방법"에 있습니다.

## 공개하기

**GitHub Pages**: 저장소 **Settings > Pages > Source**를 **GitHub Actions**로 바꾸면 `main`이 바뀔 때마다 배포됩니다. 이 경우 결과 기록은 쓰는 브라우저에만 남습니다.

**결과 통계 모으기(선택)**: 여러 사람의 기록을 추천에 쓰려면 [Cloudflare](https://dash.cloudflare.com)의 **Workers & Pages > Create application > GitHub**에서 이 저장소를 `ai-price`라는 이름으로 배포하고, 생긴 주소에 `/api/`를 붙여 `web/index.html`의 `<meta name="stats">`에 적습니다. 데이터베이스나 비밀값은 필요 없습니다.

## 자동 갱신

`.github/workflows/update.yml`이 6시간마다 아래 자료를 받아 `web/catalog.json`을 고치고 올립니다. 그러면 화면이 새로 배포됩니다.

| 자료 | 출처 |
|---|---|
| 모델 가격 | [LiteLLM](https://github.com/BerriAI/litellm) (MIT) |
| 모델 능력 | [Arena Leaderboard Dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset) (CC BY 4.0) |
| 환율 | [Frankfurter](https://frankfurter.dev) |

- 같은 계열의 새 버전은 저절로 바뀝니다. 새 계열은 `scripts/families.mjs`에 한 줄을 더합니다. 아직 다루지 않는 상위 모델은 Actions 실행 요약에 나옵니다.
- 가격이 한 번에 5배 넘게 달라지거나 사라지면 이전 값을 지키고 이슈로 알립니다. 자료를 받지 못하면 아무것도 바꾸지 않습니다.
- 구독 요금은 공개된 자료원이 없어 `web/plans.json`을 직접 고칩니다.

## 저장하는 것

기록은 쓰는 브라우저에 있고 파일로 옮길 수 있습니다. 통계 서버를 연결한 경우에만 무작위 번호, 작업 종류, 결과, 문제가 된 단계, 예상 대비 실제 비용의 비율, 단계마다의 종류와 난이도와 모델 버전을 보냅니다. 적은 내용과 금액은 보내지 않습니다. 서버는 같은 곳에서 같은 조합을 하루 한 번, 모두 합쳐 하루 10번까지만 받으며, 이를 세는 데 쓰는 IP 해시는 날마다 바뀌고 다음 날 첫 기록이 들어올 때 지워집니다.

## 구조

- `web/engine.js` 계산과 추천, `web/tasks.js` 작업 템플릿, `web/i18n.js`와 `web/locale.js` 두 언어
- `web/state.js` 주소에 담는 상태, `web/store.js` 기록, `web/views.js` 화면, `web/app.js` 조작
- `server/` 결과 통계(선택), `scripts/` 자료 갱신, `test/` 시험

```
npm install
npm test
npm run dev
```

코드는 [MIT 라이선스](LICENSE)입니다. 자료는 위 표에 적은 각 출처의 조건을 따릅니다.

Hersoft의 개인 개발 프로그램이며 소개하는 AI 회사와 관계가 없습니다.

## 작업을 찾는 방법

검색어는 AI를 부르지 않고 브라우저 안에서 가장 가까운 작업에 잇습니다.

- `web/presets.js`: 작업 사전. 작업마다 단계, 사람이 하면 걸리는 시간, 다르게 부르는 말을 적습니다. 시간은 만든 사람이 어림한 값입니다.
- `web/words.js`: 작업마다 함께 나오는 낱말.
- `web/find.js`: 말끝을 떼고 낱말, 두 글자 조각, 비슷한말이 얼마나 겹치는지로 작업의 순위를 매깁니다. 드문 낱말일수록 크게 칩니다.

확신이 낮으면 어느 작업 기준으로 계산했는지와 다른 후보를 함께 보여 주고, 가까운 작업이 없으면 일의 성격(글, 코드, 분석 등)에 맞는 일반 작업으로 계산합니다.

사전을 만든 뒤 새로 쓴 문장 122개로 재면 첫 결과가 맞은 것이 92개(75%), 후보까지 넣으면 114개(93%)였습니다. 문장도 만든 쪽에서 썼으므로 실제 사용자의 말에서는 다를 수 있습니다. 그 문장들은 이후 사전을 고치는 데 써서 `test/queries.txt`에 넣었고, 이 파일의 점수는 처음 보는 말에 대한 점수가 아닙니다.

## 완성까지 비용

기본으로 보여 주는 비용은 한 번 시키는 비용이 아니라 쓸 수 있는 결과가 나올 때까지의 추정치입니다.

`(처음 시키기 + 실패할 확률 / 품질 우선의 성공률 * 품질 우선의 비용) * (1 + 수정 요청 횟수 * 15%)`

- 수정 요청은 사람이 4시간 넘게 걸릴 일이면 하나마다 4번, 30분 넘게 걸릴 일이면 1번입니다. [Programming by Chat](https://arxiv.org/abs/2604.00436)의 지시 74,998개에서 새로 만들라는 지시(5.86%) 하나에 만든 것을 고쳐 달라는 지시(24.84%)가 4.2개였습니다.
- 15%는 지시 하나에 도구를 쓴 횟수의 가운데 값 6번([SWE-chat 분석](https://arxiv.org/abs/2612.09314))을, 이 서비스에서 기능 하나를 만들 때로 잡은 호출 약 40번으로 나눈 값입니다.
- 4번을 글과 분석에도 쓰는 것과 1번은 자료를 찾지 못해 어림한 값입니다.
- 견주어 보기(2027년 1월 1일 가격): Anthropic이 공개한 [Claude Code 평균 비용](https://code.claude.com/docs/en/costs)은 개발자 한 명이 하루 약 13달러입니다. 사람이 8일 걸리는 앱이면 104달러, 20일 걸리는 게임이면 260달러입니다. 이 식의 값은 추천 조합이 56달러와 228달러, 품질 우선이 129달러와 543달러입니다. 하루에 하는 일의 양이 서로 다르므로 자릿수가 맞는지만 볼 수 있습니다.

## 성공률의 근거

성공률은 사람이 걸리는 시간과 모델의 능력으로 계산합니다. 상수는 [METR Time Horizon 1.1](https://metr.org/time-horizons/)(CC BY 4.0)의 실행 기록에서 `scripts/calibrate.py`로 구했고, 모델 사이의 차이는 [Vals Index](https://www.vals.ai/benchmarks/vals_index), 기준점은 [Epoch AI](https://epoch.ai/benchmarks)(CC BY 4.0)의 ECI에 맞췄습니다. 일마다 걸리는 시간(`web/tasks.js`의 `TIME`)은 어림한 값입니다. 자세한 내용과 한계는 화면의 "추정 방법"에 있습니다.
