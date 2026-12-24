// 입력: 날씨를 받아 오는 파일

// 가 보고 싶은 도시를 한 줄 더 적으면 화면에 버튼이 생겨요.
const places = [
  { name: "부산 동구", lat: 35.13,  lon: 129.05 },
  { name: "산타마을",  lat: 66.50,  lon: 25.73 },    // 핀란드 로바니에미
  { name: "시드니",    lat: -33.87, lon: 151.21 }
];

async function getWeather(place) {
  const url = "https://api.open-meteo.com/v1/forecast"
    + "?latitude=" + place.lat + "&longitude=" + place.lon
    + "&current=temperature_2m,wind_speed_10m,is_day";

  try {
    const response = await fetch(url);                              // 창구에 신청서를 낸다
    if (!response.ok) throw new Error("응답 오류 " + response.status);
    const data = await response.json();                             // 정해진 서식으로 받는다
    return {
      name: place.name, lat: place.lat,
      temp: data.current.temperature_2m,
      wind: data.current.wind_speed_10m,
      isDay: data.current.is_day === 1,
      live: true
    };
  } catch (error) {
    console.warn("날씨를 받지 못해 저장된 값을 써요.", error);
    const saved = savedWeather[place.name] || savedWeather["부산 동구"];
    return { name: place.name, lat: place.lat, ...saved, live: false };
  }
}
