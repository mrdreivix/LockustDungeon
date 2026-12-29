# Malowane tła pokoi (np. z Gemini)

Pokój może mieć malowane tło zamiast rysunku z kodu. Animowane elementy (Pufek, kocioł,
ogień, para, śnieg, podświetlenia, klikane miejsca) zostają w kodzie i rysują się na nim.

Co już jest (wszystko wygenerowane w Gemini):

| Obrazek                                      | Gdzie                                                                      |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| `src/assets/rooms/salon.webp`                | Salon                                                                      |
| `src/assets/rooms/salon-pufek-*.webp`        | ruchome kawałki Pufka w fotelu (wycięte z salonu)                          |
| `src/assets/rooms/salon-desk-*.webp`         | Pufek przy biurku, jego ruchome kawałki i światło skupienia; puste krzesło |
| `src/assets/rooms/salon-armchair-empty.webp` | pusty fotel na czas nauki                                                  |
| `src/assets/rooms/salon-clock-*.webp`        | wskazówki i wahadło zegara w salonie (obraca je gra)                       |
| `src/assets/rooms/salon-window-day.webp`     | szyby okna salonu za dnia (reszta obrazka przezroczysta)                   |
| `src/assets/rooms/salon-calendar.webp`       | kalendarz na biurko z obrazka gracza, wycięty (stoi na kominku)            |
| `src/assets/rooms/kitchen.webp`              | Kuchnia                                                                    |
| `src/assets/rooms/kitchen-cauldron.webp`     | kocioł w Kuchni (osobno, bo Pufek stoi za nim)                             |
| `src/assets/rooms/kitchen-window-day.webp`   | szyby okna kuchni za dnia (reszta obrazka przezroczysta)                   |
| `src/assets/rooms/chronicle.webp`            | Kronika                                                                    |
| `src/assets/rooms/wardrobe.webp`             | Garderoba                                                                  |
| `src/assets/rooms/armory.webp`               | Zbrojownia                                                                 |
| `src/assets/rooms/armory-window-day.webp`    | szyby okna zbrojowni za dnia (reszta obrazka przezroczysta)                |
| `src/assets/rooms/shop.webp`                 | Sklep (razem ze sklepikarzem)                                              |
| `src/assets/rooms/shop-window-day.webp`      | szyby okna sklepu za dnia (reszta obrazka przezroczysta)                   |
| `src/assets/rooms/shop-keeper-*.webp`        | sklepikarz: głowa, dłoń, latarenka (wycięte z obrazka sklepu)              |
| `src/assets/rooms/cellar.webp`               | Piwnica                                                                    |
| `src/assets/rooms/cellar-keyring.webp`       | pęk kluczy z obrazka gracza, z cieniem na ścianie (wisi w piwnicy)         |
| `src/assets/house/day.webp`, `night.webp`    | mapa domu w dzień i w nocy                                                 |
| `src/assets/pufek/pufek-*.webp`              | Pufek na stojąco, pocięty na kawałki (z `docs/pufek.png`)                  |
| `src/assets/sheet/*.webp`                    | okno w ramie: rama z pergaminem, złoty przycisk, gwiazdki, tabliczka       |
| `src/assets/book/stamp-pufek.webp`           | znaczek z Pufkiem w Księdze Alchemika (złożony z kawałków `pufek-*`)       |
| `src/assets/book/book-spread.webp`           | pusta otwarta Księga Alchemika (oprawa, narożniki, ornamenty, wstążka)     |
| `src/assets/book/book-page.webp`             | ta sama księga jako jedna strona, na telefony                              |
| `src/assets/book/note-pile.webp`             | sterta trzech pustych karteczek z przypiętymi notatkami (strona „Dziś”)    |
| `src/assets/book/note-top.webp`              | sama wierzchnia karteczka ze sterty (ta, która przewraca się na spód)      |
| `src/assets/chest/*.webp`                    | okno skrzyni: skrzynia przy tytule i kafelki miejsc                        |
| `src/assets/keys/*.webp`                     | okno „Pęk kluczy”: pęk przy tytule i cztery klucze (od normalnego)         |

## Pufek na obrazkach

Pufek jest malowany: `docs/pufek.png` (obrazek z Gemini, przezroczyste tło): złocisty
stworek z długimi klapniętymi uszami, w szałwiowym berecie z liśćmi, gwiazdką i kluczykiem,
w dzierganym szaliku, połatanej pelerynie i z torbą. Gra rysuje go z tego obrazka
(`src/render/creature/paintedPufek.ts`): obrazek jest pocięty na kawałki wzdłuż jego
konturów (tułów, uszy, głowa z beretem, listki, kluczyk, szalik i jego koniec) i każdy rusza
się trochę inaczej; kawałki z przodu zachodzą lekko pod swoje brzegi, więc ruch nie odsłania
dziur. Zamknięte oczy i uśmiechnięte oczy (^ ^) to dwie nakładki domalowane na otwarte.
Przy cięciu pomaga to, że Gemini rysuje grube kontury: każdy kolorowy obszar idzie do
kawałka, w którego zarysie leży, a kontur między dwoma kawałkami — do tego z przodu.
Gdy obrazek ma mieć namalowanego Pufka, dołącz `docs/pufek.png` do Gemini jako wzór postaci.

W salonie Pufek siedzi w fotelu: `docs/pufek-fotel.jpg` to fragment salonu, w którym Gemini
podmieniło dawnego miętowego stworka na Pufka (patrz „Salon” niżej). Portret nad kominkiem
gra maluje na nowo (`drawPortrait` w `salon.ts`).

## Wymagania obrazka

| Co            | Wartość                                                                    |
| ------------- | -------------------------------------------------------------------------- |
| Format        | pionowy **4:5**                                                            |
| Rozdzielczość | najlepiej 2K (np. 1856 × 2304), minimum 1K (ok. 900 × 1150)                |
| Plik          | PNG albo JPG w najwyższej jakości                                          |
| Widok         | na wprost, bez zniekształceń perspektywy                                   |
| Styl          | bajkowy cartoon, grube ciemne kontury, ciepłe światło                      |
| Bez           | postaci, przedmiotów, które Pufek trzyma lub zasłania, napisów, interfejsu |

**Strefy:** górne ~12% zasłania pasek gry, dolne ~8% panel z przyciskami, a boki na
niektórych telefonach są przycinane o ~3%. Wszystko ważne powinno leżeć między 15% a 85%
wysokości. Miejsce, w którym stoi Pufek, musi zostać puste.

## Jak zamówić tło

Do Gemini dołącz szkic układu pokoju (obecną scenę bez Pufka) i opisz pokój. Styl opisuj
zawsze tak samo, a kolejne pokoje generuj w tej samej rozmowie — wtedy cały dom jest spójny.
Prompt, z którego powstała kuchnia:

```text
Use the attached image as the exact layout reference. Repaint it as a polished, cozy
illustration for a mobile game background. Keep every object in the same place and at the
same size, so the composition matches the reference.

Scene: the warm kitchen of a small magical cottage on a winter evening. Center: an arched
brick hearth with a crackling fire; the floor in front of it stays completely empty (the
game adds a character and a cauldron there). Right: a red enamel cast-iron stove with a
glowing oven window (cookies baking inside), a frying pan with a stack of pancakes and a
teal kettle on top, a black stovepipe rising to the ceiling, and a small window above the
stove showing a snowy night with a crescent moon and a distant castle. Left: three wooden
wall shelves with glowing potion bottles in many colors. A wooden ceiling beam with bundles
of drying herbs on the left and copper pots on the right. Cream tiled wall, terracotta floor
tiles, a teal rug at the front, a basket of glowing blue and purple mushrooms bottom left,
a pumpkin and a burlap sack of oats bottom right.

Style: cozy storybook cartoon, thick dark plum outlines (#241A3F), soft painterly shading,
warm orange light from the hearth and the oven, cool blue moonlight from the window,
saturated but gentle colors, inviting and a little magical.

Format: portrait 4:5, highest available resolution, straight-on front view.
Do not include: characters or animals, a cauldron, text, letters, logos, UI, frames,
borders or a watermark.
```

Kocioł w tym samym stylu:

```text
A single round black iron cauldron on three short legs, filled with glowing, bubbling green
potion, seen from the front and slightly from above. Same style as the kitchen picture:
cozy storybook cartoon, thick dark plum outlines (#241A3F), soft shading. Centered and fully
visible with some empty margin, on a plain pure white background, no shadow on the
background. Square 1:1. No characters, no ladle, no text.
```

Gemini nie trzyma się szkicu co do piksela (w kuchni kominek wyszedł większy, a okno
i piec przesunęły się) — to nie szkodzi, pozycje animacji mierzy się na gotowym obrazku.

## Podpięcie w kodzie (tak zrobiona jest kuchnia)

1. Obrazek przycięty do proporcji sceny (780 × 960, czyli 13:16) i zmniejszony do
   1560 × 1920 — wtedy **1 jednostka sceny = 2 piksele obrazka**. Zapisany jako WebP
   (jakość 85, ok. 250 KB) w `src/assets/rooms/`.
2. Scena importuje plik i rysuje go przez `picture()` z `src/render/core/picture.ts`.
   Zanim obrazek się wczyta, rysuje proste tło w podobnych kolorach.
3. Pozycje zmierzone na obrazku są stałymi na górze sceny (`src/render/scenes/kitchen.ts`):
   `CAULDRON` (gdzie stoi kocioł z Pufkiem), `FIRE`, `OVEN_WINDOW`, `KETTLE_SPOUT`,
   `KITCHEN_WINDOW` (szyby okna), `GLOWING_GLASS` i klikane prostokąty `KITCHEN_STATIONS`.
4. Na wierzchu kod rysuje: Pufka za kotłem, bąbelki w miksturze, migotanie ognia i iskry,
   parę z czajnika i naleśników, okno z niebem na teraz (w dzień `kitchen-window-day.webp`,
   tak samo jak w salonie — patrz niżej) i śnieg za nim, świecące mikstury i grzyby oraz blask
   piekarnika.

Kocioł to osobny obrazek z przezroczystym tłem (303 × 342 px, rysowany 196 jednostek
szerokości), bo Pufek stoi **za** nim. Wycięty z obrazka z Gemini, a drewnianą łyżkę
usunięto (w kotle nic nie miesza, Pufek tylko zagląda do mikstury). Na nim zmierzone są: oś
kotła, powierzchnia mikstury (`POTION`) i miejsce stóp Pufka (`PUFEK`).

Przy podmianie obrazka wystarczy zmierzyć te pozycje na nowo (np. nakładając siatkę
co 20 jednostek) — reszta gry się nie zmienia.

## Salon

Na obrazku salonu Pufek siedzi w pomarańczowym fotelu pod dzianinowym kocem, z kubkiem kakao
w łapkach (obrazek 1856 × 2304 px z Gemini, przycięty o 20 px u dołu i zmniejszony do
1560 × 1920). Gra robi to tak:

1. Z obrazka usunięto namalowany kiełek: ścianę za nim wypełniono gładko, a zasłonie
   dorysowano zaokrąglony róg i dół (kiełek z kodu siedzi trochę niżej i bliżej środka).
2. Pufek jest wmalowany w obrazek: `docs/pufek-fotel.jpg` (Gemini dostało wycinek salonu
   i podmieniło w fotelu dawnego miętowego stworka na Pufka) dopasowano do salonu po
   punktach charakterystycznych (skala 0,437, bez obrotu, średni błąd pół piksela)
   i wklejono tylko tam, gdzie się różni (Pufek z kubkiem i kocem wokół), metodą Poissona —
   bez szwów, kolory Pufka zostają jak na jego obrazku.
3. Ruszają się wycięte z tego obrazka kawałki (`salon-pufek-*.webp`, miejsca w stałej
   `PUFEK`): głowa z całym beretem i uszami (oddycha i odwraca się odrobinę w stronę tego, na
   co patrzy), listki na berecie, kluczyk i nakładki z zamkniętymi albo uśmiechniętymi oczami.
   Głowę wyznaczają obszary samego obrazka ograniczone jego ciemnymi konturami (kontury szuka
   się jako linie ciemniejsze od otoczenia), które leżą głównie w zgrubnym obrysie głowy —
   dzięki temu beret idzie w całości, a nie tylko tam, gdzie sięgał wielokąt. Namalowaną parę
   nad kubkiem zamalowano (podbródek z podbródka, szalik z szalika, a kontur szalika dorysowany
   na nowo), a parę rysuje gra: cienkie smużki unoszą się z kakao, wiją, kołyszą i znikają.
   Szalik rysuje się jeszcze raz na głowie, więc broda chowa się pod nim, a w samym obrazku
   pas wewnątrz konturu każdego ruchomego kawałka jest zamalowany tym, co wokół — mały ruch
   nigdy nie pokazuje starego brzegu.
4. Stany: odpoczynek — kakao z parą, oczy uśmiechnięte z przerwami na
   rozglądanie się; nauka — Pufek przy biurku (niżej); przerwa — kakao z parą, a zamknięta
   książka leży na podłokietniku.
   Nauka: z `docs/pufek-biurko.jpg` (Gemini; wzór postaci od tyłu: `docs/pufek-tyl.png`)
   wycięty jest tylko Pufek, jego krzesło (z nogami aż do podłogi) i książka — wzdłuż ich
   konturów, nogi i szczebelki krzesła obrysowane jak drążki, a książka w całości (kartki,
   grzbiet kartek, okładka z narożnikiem i jej grubszy kontur; leży przed stopą lampy
   i trochę wystaje za krawędź biurka salonu) — i postawiony przed biurkiem
   z obrazu salonu (`salon-desk-pufek.webp`, z miękkim cieniem pod krzesłem). Biurko, lampa,
   książki i kwiatek zostają z salonu: na obrazku z Gemini biurko wygląda trochę inaczej.
   Pusty fotel (`salon-armchair-empty.webp`) jest z `docs/salon-pusty-fotel.jpg`, wklejony metodą
   Poissona tylko tam, gdzie fotel się różni. Obie łaty rysują się tylko przy nauce. Poza nauką
   przy biurku stoi puste krzesło (`salon-desk-empty-chair.webp`, z tego samego obrazka, gdzie
   stoi w cieniu): kontury to prawie czarny tusz (L < 36), drewniane części — obszary, które
   zamykają, wybrane punktami (oba łuki oparcia, siedzisko, nogi, szczebelki); prześwity między
   łukami i nogami zostają puste (widać przez nie biurko salonu), a tam, gdzie krzesło chowa się
   za fotelem albo za liściem, zasłania je fotel i liść z obrazu salonu. Stoi tam, gdzie krzesło,
   na którym Pufek siada do nauki, więc nic nie skacze. Ruszają
   się kluczyk (`salon-desk-key.webp`: złoty metal i jego czarny kontur, co do piksela)
   i łapka na książce (`salon-desk-paw.webp`: sama dłoń — obszar w jej konturze, kontur wokół
   i cała gruba linia między dłonią a nadgarstkiem; kiwa się wokół nadgarstka, powoli wzdłuż
   linijki i szybciej z powrotem; pas pod brzegiem dłoni jest zamalowany kolorami tego, co
   wokół, a obok biurka z obrazka — przezroczysty), a gwiazdkę na berecie (z tej strony jej nie
   namalowano) gra rysuje sama, z blaskiem. Skupienie: `salon-desk-aura.webp` to rozmyta
   sylwetka głowy, ramion, ręki i książki w złotym kolorze, rysowana addytywnie za Pufkiem
   (widać tylko jej brzeg) i oddychająca; drobne gwiazdki znad kartek, gwiazdka lecąca po każdej
   linijce (koniec linijki = łapka po prawej, `LINE_END`) do gwiazdki na berecie i błysk przy
   lądowaniu rysuje gra (`drawFocusSparks`). Wskazywany Pufek jest wtedy przy biurku, a kadr na telefonie jest taki sam
   w każdym stanie (`SALON_FOCUS`), więc Pufek przy biurku mieści się cały i obraz nie skacze.
5. Pozostałe pozycje (stałe w `src/render/scenes/salon.ts`): `FIRE`, `CANDLE_FLAMES`,
   `CANDLE_WICKS`, `BULBS` (girlanda), `LANTERN`, `DESK_LAMP_LIGHT`
   i zegar (`CLOCK`, `PENDULUM_PIVOT`). Rzeźbiony zegar to osobny obrazek z Gemini: jego tarczę
   z ramą (bez wskazówek i wahadła, przyciemnioną do światła salonu) wklejono w obrazek salonu
   w miejsce starego zegara, a wskazówki i wahadło są osobnymi obrazkami
   (`salon-clock-hour/minute/pendulum.webp`), które gra obraca: wskazówki pokazują lokalną
   godzinę, sekundnik tyka, wahadło kołysze się raz na sekundę.

6. Okno (`src/render/scenes/salonWindow.ts`, wspólna część z kuchnią w
   `paintedWindow.ts`): obrazek salonu pokazuje zimową noc. Na dzień
   jest `salon-window-day.webp` — same szyby z dziennego obrazka z Gemini (ten sam kadr
   okna w dzień). Obrazek z Gemini dopasowano do salonu po punktach charakterystycznych
   (rama, zasłony, lampka, książki; przesunięcie i skala osobno w poziomie i w pionie,
   błąd około 1 px), a szyby wycięto według szyb z obrazka salonu (`GLASS`: cztery
   wielokąty bez zasłon, doniczki i lampki). Wąski pasek przy ramie wypełniono samym
   niebem i śniegiem, więc rama, zasłony i lampka z obrazka z Gemini nigdy nie prześwitują.
   Gra nakłada dzienne szyby z jasnością `daylight` (0 noc … 1 dzień, jak mapa domu),
   o świcie i zmierzchu dokłada różową poświatę, a śnieg i reakcje okna przycina do `GLASS`.
   Okno kuchni zrobiono tak samo (`kitchen-window-day.webp`, zamek w śniegu za dnia; dwie
   dolne szyby łączą się w zaspie, która zakrywa dół słupka okna). Okno zbrojowni
   (`armory-window-day.webp`) pokazuje ten sam pejzaż co kuchnia, więc jego dzienne szyby
   wzięto z dziennego obrazka kuchni: widok za szybą dopasowano po gwiazdach, księżycu
   i wieżach zamku (podobieństwo — przesunięcie i jedna skala, błąd około 1 px) i wycięto
   według szyb zbrojowni. Gdy powstanie osobny obrazek okna zbrojowni w dzień, podmienia
   się tylko ten plik. Tak samo powstało okno sklepu (`shop-window-day.webp`) — to okno
   kuchni, tylko mniejsze — z tą różnicą, że przed dolnymi szybami stoi sklepikarz: szyby
   wycięto bez jego kaptura, więc dzienne niebo i śnieg zostają za nim.
7. Rzeczy reagujące na kursor (`src/render/scenes/salonSpots.ts`: obszary `SPOT_AREAS`
   i kierunki spojrzenia Pufka `SPOT_GAZE`; pokazy w `salonFun.ts`) też są zmierzone na
   obrazku. Po podmianie obrazka trzeba je przesunąć razem z resztą.
8. Kalendarz na kominku (`src/render/scenes/salonCalendar.ts`, od wersji 0.17): stoi między
   pucharem a świecą, tam gdzie była namalowana mała świeczka (`SALON_CALENDAR`: 232 × 258,5,
   50 × 39,5 jednostki; podstawa na gzymsie). Świeczkę zamalowano: ścianę za nią wypełniono
   wiersz po wierszu przejściem między ścianą z lewej i z prawej (bez smug z ciemnego gzymsu),
   a czubek płomienia, który dotykał ramy mapy, dorysowano jako dalszy ciąg ramy. Z listy
   płomieni zniknęła jej pozycja. Kalendarz wycięto z obrazka gracza (131 × 107 px, z Gemini):
   obrys wielokątem wzdłuż konturu, potem GrabCut na obrazku powiększonym 4×, kolory tuż
   za konturem wzięte z kalendarza (żeby nie przebijało rozmyte tło), miękka krawędź
   i zmniejszenie do 100 × 79 px. Skrypt: `art/v21/calendar_assets.py` (bierze bezstratny
   obrazek salonu z `art/v11/salon-with-clock.png`). Gra rysuje kalendarz zaraz po obrazku,
   więc oświetla go też blask świecy; wskazany podskakuje i jaśnieje, a gdy na dziś coś
   jest nieodhaczone, w kartce tkwi czerwona pinezka.

Kawałki Pufka w fotelu: wielokąty obrysowane wzdłuż ich konturów (głowa z uszami, listki,
kluczyk, szalik, łapki), do których dochodzi ciemny kontur tuż za wielokątem — każdy kawałek
ma swój cały kontur. Sprawdzenie: kawałki w spoczynku nałożone na obrazek dają dokładnie ten
sam obrazek (różnica 0).

Pufek przy biurku: żeby przy nauce przesiadał się do biurka, potrzebny jest ten sam obrazek
bez Pufka. Prompt do Gemini (z dołączonym obecnym obrazkiem salonu):

```text
Edit the attached picture. Remove the little orange creature in a green beret sitting in the armchair,
together with its mug. Keep the knitted blanket draped over the empty armchair, and paint
the armchair's backrest and seat where the creature was. Keep everything else exactly the
same: the same framing and size, the same colours and light, every other object in the same
place. Do not add anything new. No characters, no text, no letters, no UI.
```

## Sklep

Sklepikarz (postać w kapturze i rzeźbionej drewnianej masce, z latarenką) jest częścią
obrazka — gra go nie rysuje, tylko dokłada światło: niebieski płomień w jego latarence
z drobinkami blasku, ciepłą poświatę z iskierkami, gdy gracz na niego wskazuje, ogień
w kominku z iskrami (tylko w palenisku), latarnie na ścianie, błyski biżuterii w gablocie
i monet w kasetce, złote drobinki w powietrzu i okno z niebem na teraz. Pufek stoi na
dywanie przed ladą i macha do sklepikarza. Pozycje są stałymi na górze
`src/render/scenes/shop.ts` (`SHOPKEEPER` to też klikany prostokąt, `SHOPKEEPER_TAG` —
miejsce jego etykiety, z dala od łapki Pufka).

Głowa sklepikarza (kaptur z maską) i jego latarenka są też wycięte z obrazka jako osobne
obrazki z przezroczystym tłem (`shop-keeper-head.webp`, `shop-keeper-lantern.webp`, prostokąty
i punkty obrotu w `KEEPER_HEAD` i `KEEPER_LANTERN`), żeby mogły się odrobinę ruszać: głowa
z oddechem unosi się i przechyla o ułamek stopnia (a po przywitaniu kiwa się raz w stronę
Pufka), latarenka kołysze się na kółku o ok. 2°. Dolna krawędź głowy przechodzi miękko
w pelerynę. Wycinki idą dokładnie po konturach z obrazka: kaptur razem z czarną kreską
obrysu, ale bez parapetu i ściany, które widać pod jego ogonkiem z pomponem; latarenka razem
z ostrymi bocznymi rogami kryształu. Pod brzegami obu wycinków obrazek tła ma pasek (5 i 3 jednostki) wypełniony tym,
co leży za nimi (inpainting od zewnątrz), więc przy ruchu nie widać podwójnych konturów. W
spoczynku tło z wycinkami daje dokładnie pierwotny obrazek.

Obrazek z Gemini (1856 × 2304 px) przycięto o 20 px u dołu i zmniejszono do 1560 × 1920.
Gemini dopisał wymyślone „słowa” na dwóch szufladach i na notesie na stosie ksiąg — litery
zamalowano kolorem tabliczek i okładki (inpainting tylko wewnątrz nich, kontury zostały).
Drobne etykietki na pudełkach na półkach zostały: w grze to kilka pikseli.

## Mapa domu

Dom jest namalowany dwa razy — w dzień i w nocy, w identycznym układzie (1856 × 2304 px
z Gemini, w grze 1560 × 1936 px, czyli 780 × 968 jednostek). Gra przenika obie wersje według
wysokości słońca (`src/domain/daylight.ts`): pełny dzień od 2° nad horyzontem, pełna noc od 6°
pod nim, więc zmierzch trwa ok. 40 minut. Słońce liczone jest dla środka Polski.

Pokoje gry leżą w namalowanych pokojach (`HOUSE_ROOM_RECTS` w `src/render/scenes/house.ts`)
i pokazują w nich żywą miniaturkę swojego obrazka (salon, kuchnia, Kronika, Garderoba,
Zbrojownia, sklep, piwnica). Miniaturka to scena pokoju przeskalowana do szerokości namalowanego pokoju;
`MINIATURE_TOP` wybiera, który pas obrazka widać. Strych i przybudówka zostają namalowane,
dopóki nie powstaną.

| Pokój gry  | Na obrazku                                      |
| ---------- | ----------------------------------------------- |
| Strych     | całe poddasze pod dachem (kanapa, biurko)       |
| Sklep      | lewy pokój piętra — kominek i mikstury          |
| Salon      | środek piętra — Pufek w fotelu                  |
| Garderoba  | prawy pokój piętra — okno i wysoka szafka       |
| Kronika    | lewy pokój parteru — zielony fotel przy kominku |
| Kuchnia    | środek parteru — kocioł nad ogniem              |
| Zbrojownia | prawy pokój parteru — stół, beczka i okienko    |
| Rozbudowa  | przybudówka z furtką po prawej, na zewnątrz     |
| Piwnica    | podziemie z portalem do lochów                  |

Miniaturka sklepu pokazuje jego obrazek od samej góry (`MINIATURE_TOP` 0): wtedy głowa
sklepikarza wypada poniżej etykiety pokoju.

Nowy obrazek domu musi mieć ten sam układ w wersji dziennej i nocnej (najlepiej generować
nocną z dziennej: „ta sama scena nocą”). Po podmianie trzeba na nowo zmierzyć prostokąty
pokoi, obrys strychu, położenie kominków, latarni, gwiazd i komina.

## Okno skrzyni

Okno skrzyni w zbrojowni jest namalowane według projektu gracza: `docs/skrzynia-okno.jpg`
(1817 × 2272 px, z Gemini) — pergamin w drewnianej ramie ze złotymi okuciami, skrzynia ze
skarbami i tytuł, złoty przycisk z krzyżykiem, fioletowa tabliczka „Zajęte: 0 z 6 miejsc”
i kafelki miejsc: kremowe wolne oraz fioletowe zamknięte z kłódką i „po 13 h”. Gra nie
pokazuje tego obrazka w całości: tnie go na części, a teksty i liczby pisze sama, bo się
zmieniają. Skrypt: `art/v23/chest_window_assets.py` (Python z numpy, opencv-python i Pillow):

```bash
python3 art/v23/chest_window_assets.py docs/skrzynia-okno.jpg out/ [debug/]
```

Jak to działa:

1. **Czysty pergamin.** Wszystko, co namalowano na papierze (i miękki cień, który rzuca),
   to dziura, wypełniana możliwie gładko papierem dookoła (równanie Laplace'a, od małej
   rozdzielczości do pełnej) — zostaje cieniowanie papieru, znika cała reszta. Ozdobniki
   w rogach cienkiej ramki to czysty lewy górny róg, odbity do pozostałych trzech (na tamtych
   leżał przycisk albo cienie kafelków).
2. **Części z przezroczystością.** Każda część jest wycinana tam, gdzie różni się od czystego
   papieru: w środku swojego konturu w pełni kryjąca, a tam, gdzie tylko przyciemnia papier
   (cienie, poświaty), półprzezroczysta, z kolorem odjętym od papieru. Na pergaminie w grze
   wygląda więc tak jak w projekcie.
3. **Co powstaje:** `sheet/frame.webp` (rama z pustym pergaminem), `sheet/close.webp`,
   `sheet/sparkles.webp` (gwiazdki przy tytule), `sheet/plaque.webp` (oba końce tabliczki
   z okuciami i między nimi pasek gładkich desek bez napisu — tabliczka jest wspólna,
   `src/ui/Plaque.tsx`, ma ją też okno poziomu), `chest/chest.webp`, `chest/space-free.webp`, `chest/space-filled.webp` (ten sam kafelek bez gwiazdek — pod
   rzeczą w skrzyni) i `chest/space-locked.webp` (napis „po 13 h” zamalowany deskami).

Rama i tabliczka są w CSS cięte na dziewięć części (`border-image`): narożniki trzymają okucia
w całości i mają stały rozmiar, a boki i środek się rozciągają — deski tabliczki biegną
wzdłuż, więc rozciągnięte wyglądają naturalnie. Liczby podziału (`120` dla ramy,
`85 106 99 104` dla tabliczki) i to, gdzie w obrazku kafelka leży sam kafelek (wcięcia
w `ChestSheet.module.css`), wypisuje skrypt. Gdy przyjdzie nowy projekt okna (np. stojaka),
skrypt jest wzorem: zmierzyć prostokąty części na nowym obrazku i wpisać je u góry skryptu.

## Księga Alchemika (od wersji 0.26)

Wygląd księgi to projekt gracza z Gemini, `docs/ksiega-alchemika.jpg` (2336 × 1752 px). Skrypt
`art/v26/book_assets.py` wycina z niego dwa obrazki do `src/assets/book`:

```
python3 art/v26/book_assets.py docs/ksiega-alchemika.jpg src/assets/book
```

- **Pusta księga** (`book-spread.webp`): karty, nagłówki i zakładki z projektu są wycięte, a
  papier w ich miejscu odtworzony z tonu czystego papieru przy brzegach (z delikatnym
  ziarnem); ornamenty w rogach, kałamarz z piórem, linie marginesów i reguły u góry stron
  zostają. Prawe złote narożniki były w połowie zasłonięte zakładkami, więc to lewe narożniki
  w lustrzanym odbiciu (księga jest symetryczna względem grzbietu). Wokół księgi obrazek jest
  przezroczysty, cień zostaje jako cień.
- **Jedna strona** (`book-page.webp`): zewnętrzne połowy obu stron sklejone w jedną; boki
  (krawędzie kartek i skóra) są wyprostowane, bo na telefonie mocno się rozciągają.

Gra rozciąga księgę wokół stron jako 9-slice (`border-image`, cięcia 264 332 360 332);
wymiary w `BookDialog.module.css` liczą się z `--k`, czyli skali obrazka księgi. (Do wersji
0.26 skrypt wycinał jeszcze pojedynczą karteczkę „Szybka notatka”, `note.webp`; od 0.27 jest
w tym miejscu sterta karteczek, niżej.)

Od wersji 0.47 oba obrazki księgi robi z nowego projektu `art/v47/book_assets.py` (niżej);
skrypt z wersji 0.26 zostaje jako historia.

## Księga Alchemika, drugi projekt (od wersji 0.47)

Nowy wygląd księgi to drugi projekt gracza z Gemini, `docs/ksiega-alchemika-2.jpg`
(2548 × 1536 px): ciemna skórzana księga ze złotymi narożnikami na biurku. Skrypt
`art/v47/book_assets.py` wycina z niego wszystko, co gra rysuje obrazkami, a napisy
(tytuły, zadania, notatki, etykiety przycisków) zdejmuje, bo pisze je gra:

```
python3 art/v47/book_assets.py
```

- **Pusta księga** (`book-spread.webp`, 2484 × 1521 px, prostokąt projektu od (25, 15)):
  biurko zdjęte (sylwetka księgi z GrabCut), wstążki zakładek pod spodem zostają. Dół okładki
  pod stronami (krawędzie kartek, skórzany pas ze ściegiem, złote narożniki z klejnotami
  i pasek przy grzbiecie) jest tak ciemny jak biurko, więc GrabCut brał go za biurko; od wersji
  0.48.2 jego obrys jest wpisany w skrypt (wycięcie między końcami czerwonej wstążki zostaje
  otwarte). Tak samo góra okładki nad stronami: skórzany pas ze ściegiem między złotymi
  narożnikami, wznoszący się przy grzbiecie i opadający między wzniesieniami, tam gdzie górne
  brzegi kartek schodzą łukiem do grzbietu. Od wersji 0.49.1 jego górna krawędź jest odczytana
  z projektu kolumna po kolumnie (ciemna linia, gdzie pas styka się z biurkiem; iskra światła na
  biurku po prawej jest zamalowana), a narożniki mają całe złote ramiona. Wcześniej z pasa
  zostawał tylko kanciasty skrawek przy grzbiecie, bo prostokąty zdejmujące banery sięgały
  ponad brzegi kartek i zamalowywały łuk przy grzbiecie papierem; teraz przy grzbiecie
  malowane jest tylko to, co leży poniżej brzegów kartek. Zdjęta jest też kropkowana pionowa
  linia, którą projekt rysuje na lewej stronie tuż przy grzbiecie (w grze biegła obok pisma jak
  drugie zagięcie). Karty,
  banery, zakładki i numery stron są zdjęte, a papier w ich miejscu odtworzony: gładki ton
  wciągnięty z jasnego papieru dookoła (push-pull po piramidzie obrazów) i na nim ziarno
  przeniesione z czystego kawałka strony. Kałamarz z piórem, ornamenty w rogach i gwiazdozbiory
  zostają. Prawy bok pod zakładkami to lewy bok w lustrzanym odbiciu (oprawa, narożniki,
  krawędzie kartek), bez luźnej kartki, która z lewej wystaje.
- **Jedna strona** (`book-page.webp`, 1264 × 1521 px) na telefon: zewnętrzne połowy obu stron
  sklejone w jedną; romby na bocznych liniach zdjęte, bo na telefonie boki się rozciągają.
- **Banery** (`banner-plan.webp`, `banner-knowledge.webp`): bez tytułów — pas, w którym był
  napis, wypełniony ciemnym niebem z okolicy liter, z szumem i drobnymi gwiazdkami. Od wersji
  0.49 są wycięte tuż przy ramie (jej ostatni piksel czy dwa miękko): bez cienia, który
  projekt miał wokół ramy, bo położony na stronie gry był przy grzbiecie jaśniejszą albo
  ciemniejszą smugą z wyraźnym brzegiem. Od 0.49.2 te miękkie piksele tuż za ramą mają kolor
  samej krawędzi ramy (rozciągnięty z niej na zewnątrz): odjęte od papieru projektu wychodziły
  jaśniejsze niż strona przy grzbiecie i robiły bladą obwódkę.
- **Zakładki** (`tab-today.webp` … `tab-progress.webp`): sześć malowanych zakładek z nazwami;
  poświata otwartej przygaszona, bo otwartą podświetla gra.
- **Części** (`tag.webp`, `button.webp`, `checkbox.webp`, `frame-thin.webp`,
  `frame-gems.webp`, `card.webp`, `panel.webp`, `page-number.webp`) i **ikonki**
  (`icon-*.webp`, `pin-crystal.webp`). Części leżące na papierze dostają miękką
  przezroczystość z tego, jak bardzo różnią się od papieru pod nimi
  (`alpha = (|I − P| − t0) / (t1 − t0)`, papier `P` wyuczony z okolicy), a ich kolory mają
  papier odjęty; ramka spotkań ma za mały kontrast, więc dostaje zaokrąglony prostokąt.

Gra kładzie te obrazki tak, jak leżały na projekcie: na szerokim ekranie `--k` w
`BookDialog.module.css` to skala obrazka księgi (`min(100cqw / 2484, 100cqh / 1521)`), a strony,
zakładki i numery stron mają w nim swoje miejsca w pikselach obrazka. Na telefonie jedna strona
jest rozciągana jako 9-slice (cięcia 270 310 330 320). Ramki kart są 9-slice'ami w
`BookParts.module.css` (`card.webp` 44 40 48 40, `frame-thin.webp` 46, `frame-gems.webp` 86 92
z węższą ramką niż obrazek, żeby tekst zaczynał się obok narożników jak na projekcie,
`tag.webp` 0 64 0 100, `button.webp` 24 34). Panel „Dodaj nowy klocek” ma przyciski w miejscach
malowanych przycisków (w procentach obrazka, `TodayPage.module.css`).

## Kartki i drobiazgi z trzeciego projektu księgi (od wersji 0.48)

Trzeci projekt gracza z Gemini, `docs/ksiega-alchemika-3.jpg` (2548 × 1536 px), ma te same
strony, ale karty są w nim kartkami pergaminu, a na kartkach leżą drobiazgi. Skrypt
`art/v48/book_concept3_assets.py` wycina je do `src/assets/book`:

```
python3 art/v48/book_concept3_assets.py
```

- **Kartka z pieczęciami** (`card-sealed.webp`): duża kartka zadań na dziś z brązowymi
  okuciami w rogach, pieczęcią z kluczami i czerwoną pieczęcią na sznurkach.
- **Kartka o postrzępionych brzegach** (`card-torn.webp`): kartka spotkań, wzór wszystkich
  pozostałych kart (dwie takie kartki jedna na drugiej to talie fiszek).
- **Sterta notatek** (`pile-parchment.webp`) i **jej wierzchnia kartka** (`pile-parchment-top.webp`,
  na tym samym płótnie): stare, przypalone kartki szybkiej notatki. Od wersji 0.48.5 sztylet na
  górnych brzegach jest zamalowany tym, co jest po obu jego stronach, odbitym w lustrze (lewa
  połowa z lewej, prawa z prawej, każda podniesiona albo opuszczona tak, żeby brzegi kartek
  spotkały się w środku na tej samej wysokości, złączone wzdłuż szwu o najmniejszej różnicy);
  środek wierzchniej kartki to jej własny papier wygładzony (jaśniejszy w środku, ciemniejszy ku
  brzegom, z drobnym ziarnem), łagodnie przechodzący w postrzępiony brzeg i zawinięte rogi;
  a sterta jest wyższa (552 × 469 px): pas jej środka (wiersze 84–184) jest wstawiony jeszcze
  dwa razy, raz odbity do góry nogami, raz prosto, więc każde złączenie to lustro i boki kartek
  biegną dalej bez skoku. Gra ma stertę prawie tak wysoką jak szeroką i wcześniej ją rozciągała,
  a wtedy boki kartek się rozmazywały.
- **Drobiazgi**: `chest-cards.webp` (skrzynka z fiszkami), `hourglass.webp`,
  `notebook-quill.webp` (notes i pióro).

Napisy, ikonki i rysunki z kartek są zdjęte: papier wciągnięty z czystego papieru dookoła
(push-pull), z ziarnem przeniesionym z czystego kawałka kartki zadań. Brzeg kartki to
najciemniejsza linia w pasie wokół zaokrąglonego prostokąta (programowanie dynamiczne: ścieżka
o najmniejszej jasności, przesuwająca się najwyżej o 1 px na krok); tam, gdzie na brzegu leżało
coś innego (klepsydra), najpierw przesuwa się na to miejsce kawałek brzegu obok.
Wierzchnia kartka sterty ma obrys wyznaczony ręcznie i dociągnięty do jej przypalonej krawędzi.
Drobiazgi tnie GrabCut w obrysach narysowanych wokół nich, z miękką krawędzią tam, gdzie
różnią się od papieru pod spodem.

Gra rozciąga kartki jako 9-slice (`BookParts.module.css`: `card-torn.webp` 40,
`card-sealed.webp` 205 250 195 85 — pieczęcie mieszczą się w rogach, a malowane są szerzej
niż miejsce, które zajmują, żeby tekst zaczynał się obok okuć; sterta w
`TodayPage.module.css`: 62 80 52 64). Ramki z drugiego projektu (`card.webp`,
`frame-thin.webp`, `frame-gems.webp`) i sterta z wersji 0.27 nie są już używane, więc nie ma ich
w `src/assets`.

## Ozdoby w rogach stron

W zewnętrznych rogach stron księgi są ozdoby: klejnot w ramce z gałązkami. Są częścią obrazka
księgi, a treść stron nigdy na nie nie wchodzi (`.pages` w `BookDialog.module.css`): zaczyna się
pod górnymi gałązkami (y 140 w pikselach obrazka; gałązki sięgają do y 130), kończy nad dolnymi
(nad numerami stron) i trzyma się z dala od ich boków (od x 185 i do x 2295 na otwartej księdze;
boki ozdób są do x 172 i od x 2314). To, co się przewija, łagodnie zanika u góry i u dołu, na
czystym papierze. W wersjach 0.48.3–0.48.4 ozdoby były rysowane jeszcze raz nad treścią
(maskami z obrazka księgi), ale gałązki leżące na napisach wyglądały źle.

Z banerów (`art/v47`) wymalowane są gałązki, które projekt rysował na ich wyblakłych końcach,
i nie ma w nich skrawków górnej krawędzi strony ani grzbietu (wcześniej było je widać obok
gałązek jako dziwne brzegi).

## Światło świecy nad księgą (od wersji 0.49)

Księgę oświetla świeca nad jej górną krawędzią, pośrodku (`BookLight.tsx`,
`BookLight.module.css`); samej świecy nie widać (w wersji 0.49.0 stała nad grzbietem, ale nie
była potrzebna). Światło to trzy warstwy
bezpośrednio w `.book`, przycięte maską do kształtu księgi (na szerokim ekranie obrazek
otwartej księgi, na telefonie jedna strona jako 9-slice z tymi samymi cięciami):

- **półmrok** (`mix-blend-mode: multiply`): gradient od białego pod świecą do ciepłego
  brązu w najdalszych rogach, plus ciemniejsze brzegi (okładki, krawędzie kartek, marginesy
  poza pismem);
- **ciepło** (`soft-light`): pomarańczowe światło na papierze bliżej świecy;
- **blask** (`screen`): jasna plama tuż pod świecą, na górnym marginesie, gdzie nic nie jest
  napisane.

Tam, gdzie jest pismo, półmrok jest dobrany tak, żeby atramenty księgi miały na papierze
kontrast około 4,5 : 1 lub większy, i dlatego jaśniejsze atramenty drobnych napisów są od
wersji 0.49 ciemniejsze (np. `--book-ink-soft` #5a4634, czerwień zaległych #82251a). Światło
lekko drga i się chwieje; kto woli mniej ruchu, ma je nieruchome. Biurko wokół też jest
ciemniejsze, z poświatą świecy u góry. Strony nie mają pasków przewijania (od 0.49.1; wcześniej
pasek, nawet jako blada smuga, był przy grzbiecie jeszcze jedną pionową kreską): to, że jest
więcej, widać po piśmie zanikającym u dołu strony.

## Sterta przypiętych notatek (od wersji 0.27)

Na stronie „Dziś” przypięte notatki leżą jedna na drugiej, jak na przykładzie gracza z Gemini,
`docs/sterta-notatek.jpg` (2464 × 1660 px). Skrypt `art/v27/note_pile.py` wycina z niego dwa
obrazki do `src/assets/book` (oba 583 × 404 px, ćwierć przykładu, czyli 2 px obrazka na 1 px
strony):

```
python3 art/v27/note_pile.py docs/sterta-notatek.jpg src/assets/book
```

- **Sterta** (`note-pile.webp`): trzy karteczki, puste, na przezroczystym tle. Pinezka (w grze
  osobno: do 0.46 rysowana w kodzie, od 0.47 kryształowa z drugiego projektu księgi) przecinała
  górne brzegi kartek, więc pas pod nią jest odtworzony kolumna
  po kolumnie, płynnie od czystych kolumn z lewej do czystych z prawej (brzeg tylnej kartki
  odchodzi tam od brzegu wierzchniej, jak na rysunku). Napisy i ikonki są zamalowane tonem
  papieru wierzchniej kartki. Sterta to wszystko, czego nie da się osiągnąć od brzegu obrazka
  bez przekraczania brązowej linii brzegu kartki; z prawej cień jest równie ciemny jak linia,
  więc tam sterta kończy się na ostatniej cienkiej linii (filtr black-hat odróżnia cienkie
  linie od szerokiego cienia). Górne rogi tylnej kartki wystawały poza przykład, więc ich
  brzegi są dorysowane nad nim. Cień rzuca gra (`drop-shadow`), nie obrazek.
- **Wierzchnia karteczka** (`note-top.webp`): sama górna kartka z zawiniętym rogiem, w tym
  samym miejscu tego samego płótna. Z tymi samymi cięciami leży dokładnie na wierzchniej
  kartce sterty: to ona przewraca się do góry, przez pinezkę, gdy gracz klika stertę.

Gra rozciąga oba obrazki wokół notatki jako 9-slice (`border-image`, cięcia 56 134 105 37,
szerokości ramki o połowę mniejsze) w `TodayPage.module.css`.

## Pęk kluczy (od wersji 0.28)

Pęk kluczy na ścianie piwnicy i klucze w jego oknie to dwa obrazki gracza z Gemini, oba już na
przezroczystym tle z poświatą zachowaną jako miękkie światło: `docs/pek-kluczy.png`
(2048 × 2048 px, cały pęk) i `docs/klucze.png` (2720 × 1530 px, cztery klucze obok siebie).
Skrypt `art/v28/keys.py` tylko je przycina i zmniejsza (kolor ważony przezroczystością, żeby w
poświatę nie wkradła się ciemna obwódka):

```
python3 art/v28/keys.py docs/pek-kluczy.png docs/klucze.png src/assets
```

- **Pęk na ścianę** (`rooms/cellar-keyring.webp`, 300 × 303 px, w scenie 120 jednostek
  szerokości): z miękkim cieniem na murze (nieprzezroczysta część pęku, rozmyta i przesunięta w
  prawo w dół). Skórzany pasek jest przynitowany do środka żelaznej płytki pod łańcuchami, nad
  drzwiami celi; pęk lekko się kołysze wokół nitu, kamienie w kluczach świecą, a legendarny co
  jakiś czas błyska.
- **Pęk do okna** (`keys/keyring.webp`, 240 × 243 px): ten sam, bez cienia — obrazek przy
  tytule okna „Pęk kluczy”.
- **Cztery klucze** (`keys/key-common.webp`, `key-rare.webp`, `key-epic.webp`,
  `key-legendary.webp`): każdy ze swoją poświatą i iskierkami, wszystkie w jednej skali (320 px
  wysokości), na kafelkach okna (kafelek to ten sam malowany kafelek co w skrzyni).
