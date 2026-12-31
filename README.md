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

## 성공률의 근거

성공률은 사람이 걸리는 시간과 모델의 능력으로 계산합니다. 상수는 [METR Time Horizon 1.1](https://metr.org/time-horizons/)(CC BY 4.0)의 실행 기록에서 `scripts/calibrate.py`로 구했고, 모델 사이의 차이는 [Vals Index](https://www.vals.ai/benchmarks/vals_index), 기준점은 [Epoch AI](https://epoch.ai/benchmarks)(CC BY 4.0)의 ECI에 맞췄습니다. 일마다 걸리는 시간(`web/tasks.js`의 `TIME`)은 어림한 값입니다. 자세한 내용과 한계는 화면의 "추정 방법"에 있습니다.
