# Lochy — schemat (wersja wstępna)

Lochy leżą pod piwnicą. Wchodzi się do nich przez drzwi w piwnicy (kliknięcie drzwi na
obrazku albo przycisk „Zejdź do lochów”). To pierwszy szkic: jest układ krain i poziomów,
zwiedzanie komnat za klucze, doświadczenie i poziomy odkrywcy, skarby. **Nie ma jeszcze
potworów ani walki** — strażnicy krain na razie śpią.

Kod: reguły w `src/domain/dungeon.ts` (z testami w `dungeon.test.ts`), mapa w
`src/render/scenes/dungeonMap.ts`, ekran i okna w `src/features/dungeon/`, teksty
w `pl.dungeon` (`src/i18n/pl.ts`).

## Jak to działa

1. **Klucz = jedna komnata.** Klucze daje nauka (jeden za każde 30 min). W lochach każdy
   klucz otwiera jedną komnatę.
2. **Poziom to kilka komnat połączonych korytarzami.** Pufek zaczyna u stóp schodów
   (wejście jest zbadane od razu). Zbadać można każdą komnatę obok już zbadanej — gracz
   wybiera, dokąd idzie (znaki zapytania na planie). Reszta planu jest ukryta.
3. **Schody w dół otwierają następny poziom.** Nie trzeba zbadać wszystkiego — pozostałe
   komnaty można dokończyć później (poziomy wyżej zostają otwarte).
4. **Doświadczenie (PD)** dostaje się za każdą komnatę; z PD bierze się **poziom
   odkrywcy** Pufka.
5. **Skarby** leżą w skarbcach na wybranych poziomach — to rzeczy z Garderoby
   i Zbrojowni oznaczone „z lochów”. Po znalezieniu od razu można je założyć.
6. Zapisuje się tylko lista zbadanych komnat (`dungeon.explored`: poziom, komnata, kiedy).
   Wszystko inne — PD, poziom odkrywcy, otwarte poziomy, znalezione skarby — liczy się
   z tej listy. Wpisy, które nie pasują do planu, są pomijane, więc zmiana planów nie
   zepsuje zapisu.

## Krainy

Pięć krain jedna pod drugą, w każdej pięć poziomów (razem 25). Na ostatnim poziomie każdej
krainy śpi jej strażnik — tuż przed schodami w dół.

| Kraina            | Poziomy | Komnaty na poziom | Klucze | Nauki  | PD za komnatę | Strażnik        |
| ----------------- | ------- | ----------------- | ------ | ------ | ------------- | --------------- |
| Stare korytarze   | 1–5     | 4–5               | 17     | 8,5 h  | 10–22         | Kamienny golem  |
| Kryształowe groty | 6–10    | 5–7               | 25     | 12,5 h | 25–37         | Kryształowy żuk |
| Grzybowy gąszcz   | 11–15   | 7–8               | 33     | 16,5 h | 40–52         | Grzybowy troll  |
| Podziemne jezioro | 16–20   | 9–10              | 42     | 21 h   | 55–67         | Wodny wąż       |
| Smocze leże       | 21–25   | 10–12             | 50     | 25 h   | 70–82         | Smok            |

Razem 167 komnat za klucze, czyli około 83,5 h nauki na całe lochy. Każda kraina ma też
trudność (1–5) i **zalecaną siłę ekwipunku** (2, 5, 8, 11, 14 — suma ataku, obrony i magii
ze Zbrojowni). Na razie to tylko informacja; przyda się, gdy pojawią się potwory.

## Komnaty

- Liczba komnat na poziomie: 4 na pierwszym, jedna więcej co 3 poziomy, 12 na ostatnim.
- Plan poziomu rośnie ze stałego ziarna (ten sam dla wszystkich i po każdym odświeżeniu):
  główny korytarz idzie od wejścia w dół (czasem w bok) aż do schodów, a do niego
  doczepione są 0–2 boczne komnaty. Siatka planu ma 5 × 6 pól.

| Rodzaj komnaty    | Gdzie                                          | PD                  |
| ----------------- | ---------------------------------------------- | ------------------- |
| Wejście           | początek każdego poziomu                       | 0 (zbadane od razu) |
| Komnata           | zwykła                                         | podstawa            |
| Skarbiec          | pierwsza boczna komnata na poziomie ze skarbem | podstawa + skarb    |
| Komnata strażnika | poziomy 5, 10, 15, 20, 25 — przed schodami     | 3 × podstawa        |
| Schody w dół      | koniec głównego korytarza (poziomy 1–24)       | podstawa            |
| Smoczy skarbiec   | koniec poziomu 25 (z koroną)                   | 5 × podstawa        |

Podstawa PD = 10 na poziomie 1 i 3 więcej na każdym niższym poziomie (82 na poziomie 25).

## Poziom odkrywcy

Kolejny poziom wymaga o 50 PD więcej niż poprzedni:

| Poziom | 2   | 3   | 4   | 5   | 6   | 7     | 8     | 9     | 10    | 15    | 20    |
| ------ | --- | --- | --- | --- | --- | ----- | ----- | ----- | ----- | ----- | ----- |
| PD     | 50  | 150 | 300 | 500 | 750 | 1 050 | 1 400 | 1 800 | 2 250 | 5 250 | 9 500 |

Po każdej krainie Pufek ma mniej więcej poziom 4, 7, 11, 15 i 20 (po całych lochach).
Poziomy niczego jeszcze nie blokują — mają znaczenie dopiero z walką.

## Skarby

Każda rzecz „z lochów” sama mówi, gdzie leży (`source: { kind: 'dungeon', floor }`
w `COSMETICS` i `GEAR`). Plan poziomu z takim skarbem ma skarbiec.

| Poziom | Skarb                    | Gdzie czeka |
| ------ | ------------------------ | ----------- |
| 3      | Okulary przeciwsłoneczne | Garderoba   |
| 5      | Miecz rycerza            | Zbrojownia  |
| 8      | Kryształowa tarcza       | Zbrojownia  |
| 12     | Kapelusz czarodzieja     | Garderoba   |
| 15     | Szata maga               | Zbrojownia  |
| 18     | Skrzydełka               | Garderoba   |
| 22     | Smocze oko               | Zbrojownia  |
| 25     | Korona (smoczy skarbiec) | Garderoba   |

## Co dalej (do ustalenia)

- **Potwory i walka**: komnaty mogą mieć potwory (łatwiejsze wyżej, trudniejsze niżej).
  Walka może brać pod uwagę poziom odkrywcy, siłę ekwipunku ze Zbrojowni i statystyki
  Pufka (`int`, `str`, `agi`, trenowane za punkty umiejętności). Przegrana zamiast kary
  może po prostu odsyłać Pufka do wejścia poziomu.
- **Strażnicy krain**: walka z bossem na komnacie strażnika, a za wygraną skarb
  i przejście dalej.
- **Łupy**: składniki do kuchni (spiżarnia), monety, mikstury; mogą trafiać do skrzyni
  w Zbrojowni (schowka).
- **Lepsze generowanie**: więcej rodzajów komnat (zagadki, źródełka, kupiec), losowe
  zdarzenia, plany większe niż 5 × 6.
- **Kronika**: osiągnięcia za lochy (pierwszy skarb, strażnik, poziom odkrywcy) i wyprawy
  w historii.

Liczby zmienia się w jednym miejscu: `roomCount`, `roomXp`, `levelXp`, `LANDS`
w `src/domain/dungeon.ts`. Testy pilnują, żeby plany były spójne (każda komnata połączona,
schody na każdym poziomie, skarbiec tam, gdzie skarb) i żeby całe lochy dało się przejść.
