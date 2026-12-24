# 프롬프트

회색 상자 안의 글을 복사해 AI에게 보내세요.
받은 코드는 같은 이름의 파일에 **전부 지우고** 붙여 넣은 뒤 저장(Ctrl+S)하고, index.html을 새로고침(F5)하세요.

## 프롬프트 1. 진짜 날씨 연결하기 → weather.js, rule.js

```
3D 가상 공간에 날씨 API를 연결할 거야. 나는 비전공자야. weather.js와 rule.js 두 파일을 만들어 줘.
main.js가 places의 도시마다 버튼을 만들고, 누르면 getWeather(place)를 실행해서 그 결과를 applyRule(weather)에 넘겨. 이 부분은 이미 있어.
import와 type="module"은 쓰지 마.

[weather.js: 입력]
- const places = [ { name, lat, lon }, ... ] 에 부산 동구(35.13, 129.05), 산타마을(66.50, 25.73), 그리고 (내가 가고 싶은 도시)를 넣어
- async function getWeather(place)에서 아래 주소를 fetch로 불러와
  https://api.open-meteo.com/v1/forecast?latitude=위도&longitude=경도&current=temperature_2m,wind_speed_10m,is_day
- 결과는 { name, lat, temp: 기온, wind: 바람, isDay: is_day가 1이면 true, live: true } 모양으로 돌려줘
- 실패하면 savedWeather[place.name] 값에 name, lat, live: false를 더해서 돌려줘. 그 도시가 없으면 savedWeather["부산 동구"]를 써
- savedWeather는 다른 파일에 이미 있으니 새로 만들지 마

[rule.js: 처리]
function applyRule(weather) 안에 내 규칙을 넣어. 쓸 수 있는 버튼은 이거야.
- xmas.setSnow(0~1) 눈의 양, xmas.setWind(0~1) 바람, xmas.setNight(true/false) 별밤과 노을, xmas.setAurora(0~1) 오로라
규칙 1: 5도보다 낮으면 함박눈, 아니면 눈이 그친다
규칙 2: 바람이 셀수록 눈이 옆으로 날린다. 시속 40km면 최대
규칙 3: 밤이면 별밤, 낮이면 노을
규칙 4: 위도가 60도보다 높은 곳의 밤에는 오로라가 뜬다

각 줄이 무슨 일을 하는지 쉬운 한국어 주석을 달고, 두 파일의 전체 코드를 따로 줘.
```

## 프롬프트 2. 이 공간에 내 장면 하나 더하기 → world.js

world.js 파일을 AI에게 첨부하고 보내세요.

```
첨부한 world.js는 Three.js r188로 만든 북항 밤바다 3D 공간이야.
여기에 이 장면을 더해 줘: (예: 썰매가 빛 꼬리를 끌며 달 앞을 지나간다)

- 지금 화면의 색감과 빛에 어울리게, 영화 한 장면처럼 만들어
- 도형이 그대로 드러나 보이면 안 돼. 빛 입자나 셰이더로 표현해
- 이미지와 모델 파일, import는 쓰지 말고, 있던 기능은 하나도 망가뜨리지 마

어디를 왜 고쳤는지 먼저 세 줄로 말하고, 넣을 코드와 넣을 위치를 정확히 알려 줘.
```

## 프롬프트 3. 처음부터 나만의 공간 만들기 → world.js

```
너는 실시간 3D 그래픽을 만드는 세계 최고 수준의 테크니컬 아티스트야.
처음 본 사람이 "이걸 AI가 만들었다고?" 하고 소름 돋을 크리스마스 가상 공간을 world.js 파일 하나로 만들어 줘.

[장소] (예: 내가 일하는 동네, 어릴 적 살던 골목, 가 보고 싶은 도시)
[주인공] (예: 빛 입자 수만 개로 된 트리)

[기술 스택]
- Three.js r188. 전역 변수 THREE로 이미 불러와 있어
- EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass, Reflector, mergeGeometries도 THREE. 뒤에 붙여서 바로 쓸 수 있어
- index.html을 더블클릭해서 열 거라 import, type="module", CDN, 설치, 서버는 쓰지 마
- 이미지, 모델, 음악 파일 없이 전부 코드로 만들어

[화면 수준]
- GLSL 셰이더를 직접 써: 하늘(별, 달, 구름, 오로라), 물이나 눈밭, 창문마다 불이 켜지는 건물
- 빛 입자 5만 개 이상을 그래픽카드에서 움직여. 흩어져 있다가 소용돌이치며 모여 주인공이 돼야 해
- 바닥이나 물에 빛이 비치고, 빛 번짐과 영화 같은 색 보정을 넣어
- 빛이 하얗게 날아가면 실패야. 노출을 낮추고 색이 살아 있게 해
- 상자, 공, 원뿔이 그대로 드러나 보이면 실패야

[연출]
- 처음엔 어둡다가, 불 켜기를 누르면 10초 동안 불이 차례로 켜지고 주인공이 완성되는 순간이 있어야 해
- 글자를 넣으면 빛 입자가 그 글자로 바뀌었다가 돌아와
- 화면을 누르면 불꽃놀이, 끌면 둘러보기, 가만두면 카메라가 천천히 흐르게
- Web Audio로 오르골 소리를 직접 만들어 "고요한 밤"을 연주해

[성능] 초당 화면 수를 재서 느리면 해상도와 입자 수를 스스로 낮춰

[다른 파일이 쓸 버튼] 코드 전체를 (function () { ... })(); 로 감싸고 window.xmas에 내놓아 줘
light(), write("글자"), firework(), setSnow(0~1), setWind(0~1), setNight(true/false), setAurora(0~1), toggleSound()는 켜져 있으면 true

먼저 화면 구성을 다섯 줄로 설계하고, 이어서 world.js 전체 코드를 생략 없이 줘.
```

받은 화면을 캡처해서 "무엇이 아쉬운지 스스로 평가하고 고쳐 줘"라고 두세 번 되풀이하면 완성도가 올라가요.
