// 연결: 화면의 버튼과 날씨, 3D 공간을 이어 주는 파일
{
  const $ = id => document.getElementById(id);

  // 오류가 나면 화면에 알려 주기
  window.addEventListener("error", showError);
  window.addEventListener("unhandledrejection", showError);
  function showError() {
    if ($("oops")) return;
    const p = document.createElement("p");
    p.id = "oops";
    p.textContent = "코드에 오류가 있어요. F12를 누르고 Console의 빨간 글씨를 복사해 AI에게 보여 주세요.";
    document.body.append(p);
  }

  const ready = typeof getWeather === "function" && typeof applyRule === "function" && typeof places !== "undefined";

  // 도시 하나를 골랐을 때: 입력 → 처리 → 출력
  async function go(place) {
    document.querySelectorAll("#cities button").forEach(b => b.setAttribute("aria-pressed", b.textContent === place.name));
    const weather = await getWeather(place);        // 입력
    applyRule(weather);                             // 처리 → 출력
    $("temp").textContent = weather.temp + "°";
    $("place").textContent = weather.name;
    $("source").textContent = (weather.live ? "지금 받아 온 값" : "저장된 예시 값") + ", 바람 " + weather.wind + "km/h";
    $("weather").hidden = false;
  }

  if (ready) places.forEach(place => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = place.name;
    b.onclick = () => go(place);
    $("cities").append(b);
  });

  $("light").onclick = () => {
    if (!window.xmas) return;
    xmas.light();
    $("intro").classList.add("gone");
    setTimeout(() => { $("intro").hidden = true; }, 1600);
    setTimeout(() => { $("write").hidden = $("foot").hidden = $("tip").hidden = false; }, 11500);
    if (ready) setTimeout(() => { $("cities").hidden = false; go(places[0]); }, 14500);     // 첫 장면이 끝나면 진짜 날씨로
  };

  $("write").onsubmit = event => {
    event.preventDefault();
    const text = $("name").value.trim();
    if (!text) return $("name").focus();
    $("name").blur();
    document.fonts.load("900 100px Pretendard", text).finally(() => xmas.write(text));
  };

  $("sound").onclick = () => { $("sound").textContent = xmas.toggleSound() ? "소리 끄기" : "소리 켜기"; };
}
