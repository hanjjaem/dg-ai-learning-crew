// 처리: 날씨를 보고 하늘을 어떻게 바꿀지 정하는 파일
// 숫자와 조건을 내 마음대로 바꿔 보세요.

function applyRule(weather) {
  // 규칙 1. 5도보다 낮으면 함박눈, 아니면 눈이 그친다
  xmas.setSnow(weather.temp < 5 ? 0.8 : 0);

  // 규칙 2. 바람이 셀수록 눈이 옆으로 날린다 (시속 40km면 최대)
  xmas.setWind(weather.wind / 40);

  // 규칙 3. 밤이면 별밤, 낮이면 노을
  xmas.setNight(!weather.isDay);

  // 규칙 4. 북쪽 끝(위도 60도 위)의 밤에는 오로라가 뜬다
  xmas.setAurora(weather.lat > 60 && !weather.isDay ? 1 : 0);
}
