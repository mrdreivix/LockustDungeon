# Poziom gracza

Poziom pokazuje prawdziwy postęp w nauce. Rośnie z punktami doświadczenia (w grze: „pkt”) za
niemal wszystko, co ma sens: czas nauki, serię dni, długie sesje, opisy sesji, odhaczone plany,
osiągnięcia i wyprawy do lochów. Za poziomy nie ma jeszcze nagród — przyjdą później.

To poziom **gracza**. Pufek ma w lochach osobny „poziom odkrywcy” z własnymi PD (zob.
`docs/lochy.md`), który przyda się do walki.

Kod: reguły w `src/domain/level.ts` (z testami w `level.test.ts`), w grze `src/features/level/`
(odznaka, okno „Twój poziom”, hak `useLevel`), teksty w `pl.level` (`src/i18n/pl.ts`) — opisy
zasad składają się tam ze stałych reguł, więc zmiana liczby od razu zmienia też opis.

## Jak to działa

1. **Nic nie jest zapisywane.** Jak osiągnięcia, poziom liczy się z tego, co już jest w zapisie:
   z historii nauki, kalendarza i listy zbadanych komnat. Niczego nie da się więc zebrać dwa
   razy, a zmiana reguł nie psuje zapisów (poziom po prostu przelicza się na nowo).
2. **Punkty przychodzą w chwili, w której coś się stało:** za sesję — gdy się skończyła, za
   osiągnięcie — z sesją, która je dała, za komnatę — gdy została zbadana. Za plan — na koniec
   jego dnia, bo kalendarz nie zapisuje, kiedy coś odhaczono. Dzięki temu wiadomo, kiedy
   zdobyty był każdy poziom (okno „Twój poziom” pokazuje ostatnie awanse z datami).
3. **Kolejny poziom wymaga 100 pkt więcej niż poprzedni:** `50 × poziom × (poziom − 1)` punktów
   od początku.

| Poziom | 2   | 3   | 4   | 5     | 10    | 15     | 20     | 25     | 30     | 40     | 50      |
| ------ | --- | --- | --- | ----- | ----- | ------ | ------ | ------ | ------ | ------ | ------- |
| Punkty | 100 | 300 | 600 | 1 000 | 4 500 | 10 500 | 19 000 | 30 000 | 43 500 | 78 000 | 122 500 |

## Skąd punkty

| Za co              | Ile                                                  | Granice                                                                        |
| ------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| Nauka              | 1 pkt za minutę                                      | dziennie do 6 h w całości, 6–10 h po pół punktu, potem 0                       |
| Seria dni (ogień)  | +5% do punktów za naukę za każdy kolejny dzień serii | najwyżej +50% (od 11. dnia serii)                                              |
| Skupienie          | sesja od 25 min +10, od 50 min +20, od 90 min +30    | najwyżej 6 sesji dziennie                                                      |
| Opis sesji         | +5 za opis, nad czym pracujesz                       | tylko sesja od 10 min; najwyżej 8 dziennie                                     |
| Plany z kalendarza | +5 za odhaczone zadanie albo spotkanie               | dzień planu już nadszedł, wpisany najpóźniej w swoim dniu; najwyżej 5 dziennie |
| Osiągnięcia        | +50 za każde                                         | —                                                                              |
| Lochy              | +5 za zbadaną komnatę, +20 za zejście na nowy poziom | klucze daje tylko nauka (1 na 30 min)                                          |

Sesja należy do dnia, w którym się skończyła (jak przy ogniu w kominku). Dzień liczy się do
serii od 5 min nauki — tak samo jak ogień. Premia za serię mnoży tylko punkty za czas nauki,
więc nie da się jej „nabić” pięcioma minutami dziennie.

## Ochrona przed oszukiwaniem

Poziom ma pokazywać prawdziwą naukę, więc reguły są ustawione tak, żeby skróty nic nie dawały:

| Sposób                                   | Co się dzieje                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------- |
| zapomniany stoper (np. 20 h)             | z dnia liczy się najwyżej 6 h w całości i 4 h po pół — tyle co bardzo pracowity dzień       |
| setki minutowych sesji                   | 1 pkt za minutę i nic więcej: premie za skupienie i opis wymagają dłuższych sesji           |
| opisy dopisywane do każdej sesji         | jeden opis = jeden raz +5, tylko w sesji od 10 min, najwyżej 8 dziennie                     |
| zadania wpisane i odhaczone po fakcie    | plan wpisany po swoim dniu nic nie daje; plany na przyszłość liczą się dopiero w swoim dniu |
| dziesiątki odhaczonych zadań             | najwyżej 5 dziennie (25 pkt — mniej niż pół godziny nauki)                                  |
| przebieranie się, zmiana broni, skrzynia | nic nie daje — to wybory, nie postęp                                                        |
| panel DEV                                | jest tylko w `npm run dev`                                                                  |

Gra działa w przeglądarce, więc kto ręcznie zmieni zapis w `localStorage`, ten zmieni wszystko —
tego bez serwera nie da się zatrzymać. Reguły pilnują uczciwej gry, nie hakerów.

## Przykładowe tempo

Policzone prawdziwymi regułami (`playerLevel`) dla nauki codziennie, z opisem każdej sesji, bez
planów i lochów (one dokładają jeszcze trochę):

| Jak się uczysz                | po tygodniu        | po miesiącu       | po 3 miesiącach    | po roku            |
| ----------------------------- | ------------------ | ----------------- | ------------------ | ------------------ |
| 30 min dziennie (1 sesja)     | poziom 4 (748 pkt) | poziom 7 (2 420)  | poziom 11 (6 120)  | poziom 21 (22 770) |
| 1 h dziennie (1 sesja)        | poziom 5 (1 208)   | poziom 9 (4 085)  | poziom 15 (11 085) | poziom 29 (42 810) |
| 2 h dziennie (2 sesje po 1 h) | poziom 6 (2 016)   | poziom 12 (7 470) | poziom 21 (21 370) | poziom 41 (84 620) |

Pierwsze poziomy przychodzą szybko (pierwsza półgodzinna sesja to zwykle od razu poziom 2), potem
coraz wolniej — poziom 30 to mniej więcej rok codziennej nauki po godzinie.

## Gdzie to widać

- **Górny pasek**: okrągła odznaka z poziomem i złotym pierścieniem — tyle drogi do następnego
  poziomu. Po awansie podskakuje. Podczas sesji jej nie ma (poziom zmienia się dopiero po
  zakończeniu sesji). Dotknięta otwiera okno „Twój poziom”.
- **Okno „Twój poziom”** (w drewnianej ramie, jak skrzynia): tabliczka z poziomem i paskiem
  postępu, punkty z dzisiaj i to, jak liczy się dalsza nauka dziś (w całości / po pół / już
  nic), wszystkie źródła punktów z zasadami i sumami oraz ostatnie awanse z datami.
- **Podsumowanie sesji**: ile punktów dała sesja i ile brakuje do następnego poziomu, a przy
  awansie — „Awans! Masz teraz poziom N.”. Gdy sesja nie ma opisu, podpowiedź, że opis to +5 pkt.
- **Kronika**: trzecia akcja na panelu, „Twój poziom”.

## Co dalej (do ustalenia)

- **Nagrody za poziomy**: np. rzeczy do szafy, ozdoby w domu, miejsca w skrzyni, tytuły
  („Uczeń”, „Czeladnik”, „Mędrzec”…).
- **Tygodniowy cel**: premia za zaplanowane i zrobione godziny w tygodniu.
- **Poziom a lochy**: na razie osobno od poziomu odkrywcy Pufka; może kiedyś jeden wpływa na drugi.
- **Wykres** postępu w Kronice (punkty dzień po dniu).

Liczby zmienia się w jednym miejscu — stałe na górze `src/domain/level.ts`. Testy pilnują
granic dziennych, premii i ochrony przed oszukiwaniem.
