# Skupiaki

Przytulna gra, która motywuje do nauki. Stworek Pufek mieszka w domu z kominkiem,
a każda minuta Twojej nauki daje mu nagrody. To wersja **0.24.0**: malowany salon ze stoperem,
w którym rzeczy reagują na kursor (albo dotknięcie), malowane pokoje, które otwierają się
w miarę nauki, i dom, który za dnia i w nocy wygląda tak jak niebo za oknem — z żywymi
miniaturkami wszystkich pokoi. Skrzynia w zbrojowni ma malowane okno w drewnianej ramie
i mieści do 20 rzeczy, a gracz zdobywa poziomy za prawdziwą naukę.

## Co już działa

- **Pufek** — malowany, prosto z obrazka `docs/pufek.png`: złocisty stworek z dużymi brązowymi
  oczami, różowym noskiem i pyszczkiem „ω”, kępką na czole i długimi klapniętymi uszami
  (szałwiowymi, w środku różowymi), z szałwiowym brzuszkiem, w swoim stroju: szałwiowym
  berecie z dwoma jesiennymi liśćmi, świecącą gwiazdką i kluczykiem, grubym dzierganym
  szaliku, połatanej pelerynie i ze skórzaną torbą z książką. Obrazek jest pocięty na
  kawałki wzdłuż jego własnych konturów, więc Pufek rusza się delikatnie: oddycha, głowa
  lekko mu się kołysze (i odrobinę odwraca w stronę tego, na co patrzy), uszy i koniec szalika
  miękko się wyginają, listki na berecie drgają, kluczyk się buja, a co jakiś czas mruga
  (albo uśmiecha się oczami ^ ^). Stoi tak w każdym pokoju i na mapie lochów, a w salonie
  siedzi w fotelu (`docs/pufek-fotel.jpg`). Portret nad kominkiem też go pokazuje. Rzeczy
  z szafy i ze zbrojowni (oprócz broni i tarczy) jeszcze się na nim nie pokazują — wybór
  się zapisuje i wróci, kiedy dojdą malowane stroje.
- **Salon (ekran startowy)** — malowany salon (z Gemini) z kominkiem, biurkiem i fotelem.
  Pufek jest wmalowany w fotel pod kocem z kubkiem kakao (głowa z całym beretem, listki,
  kluczyk i oczy to wycięte z obrazka kawałki, które się ruszają), a z kubka cały czas unosi
  się para: odpoczywa z kakao, a na przerwie popija kakao, a książka czeka na podłokietniku.
  Przy biurku stoi jego krzesło (puste, gdy Pufek odpoczywa w fotelu — wycięte z
  `docs/salon-pusty-fotel.jpg`). Przy nauce fotel stoi pusty, a Pufek siedzi tyłem na tym
  krześle przy biurku i czyta
  (`docs/pufek-biurko.jpg`; z obrazka wycięty jest tylko on, krzesło i cała otwarta książka
  z grzbietem kartek i okładką, reszta salonu zostaje): kluczyk na berecie się buja, łapka
  (sama dłoń — książka pod nią stoi w miejscu) kiwa się na boki po linijkach, a gwiazdka na
  berecie lśni. Widać, że jest skupiony: wokół głowy, ramion i książki oddycha miękkie złote
  światło, znad kartek unoszą się drobne gwiazdki, a po każdej przeczytanej linijce mała
  gwiazdka wyskakuje z końca linijki, leci łukiem nad jego ramieniem i ląduje w gwiazdce na
  berecie — ta rozbłyska, sypie iskierkami, a złote światło na chwilę jaśnieje. Obraz salonu
  ma zawsze ten sam rozmiar (zależy tylko od ekranu, nie od panelu pod nim), więc nie
  powiększa się ani nie zmniejsza, gdy nauka się zaczyna albo kończy — panel pod obrazem
  bierze to, co zostaje, a gdy się nie mieści, przewija się bez paska przewijania (pasek
  zabrałby obrazowi szerokość i lekko by go oddalał). Ogień w kominku pokazuje
  serię dni, przy nauce mocniej świeci lampka na biurku, a rzeźbiony zegar na ścianie pokazuje
  prawdziwą godzinę (wskazówka sekundowa tyka, wahadło się kołysze); migoczą świece,
  lampki i latarenka. Za oknem jest dzień albo noc — tak jak na dworze (o świcie i o zmierzchu
  niebo się różowi), i cały czas pada śnieg.
- **Zabawy w salonie** — rzeczy reagują, gdy najedziesz na nie kursorem (na telefonie:
  gdy ich dotkniesz), a Pufek zerka na to, co wskazujesz: ogień w kominku buchnie wyżej
  i zatrzeszczy (trzaskanie gra w pętli, dopóki kursor jest nad ogniem, a po dotknięciu
  przez chwilę; muzyka na ten czas trochę cichnie),
  lampka na biurku pstryknie i oświetli biurko, latarenkę obsiądą świetliki, świece
  zatańczą, lampki na girlandzie urządzą imprezę w kolorach, zegar zakręci wskazówkami
  i zagra nutkami, z doniczki na parapecie wyskoczy kiełek, z książek wyfruną literki,
  puchar błyśnie, portret Pufka się zarumieni, na mapie zaświeci droga do skarbu,
  z rośliny wyfrunie motyl, spod fotela wyjrzy myszka (i zapiszczy cieniutkim głosikiem —
  „pip!”, „pi-pip!”, „piii?”… — a póki nie schowa się z powrotem, popiskuje czasem, strzygąc
  uszami), a za oknem przeleci spadająca
  gwiazda (w dzień — ptaki). Najechany Pufek chichocze i puszcza serduszka.
- **Dźwięki w salonie** — wszystko, co reaguje, ma też swój dźwięk, w rytm swojej animacji:
  lampka na biurku pstryka przy zapaleniu i gaśnie z pstryknięciem, puchar dzwoni przy błysku,
  zegar tyka — szybko, gdy kręcą się wskazówki, a potem tik-tak w rytm wahadła, kartki książek
  szeleszczą, gdy wylatują literki, na mapie droga do skarbu zapala się dzwoneczkami, kiełek
  wyskakuje z „blup”, portret wzdycha dwiema ciepłymi nutkami, świece buchają i pryskają, lampki
  girlandy grają dzwoneczkami, świetliki przy latarence pobrzękują, liście rośliny cicho
  szeleszczą, gdy wylatuje motyl, w nocy za oknem przelatuje ze świstem spadająca gwiazda, a w
  dzień ćwierkają ptaki, Pufek chichocze, a kalendarz szeleści (jego kartki też, gdy się je
  przewraca). Wiele dźwięków ma kilka odmian i przy kolejnych rundach animacji odzywa się tylko
  czasem, żeby nie męczyły; kursor przejeżdżający w biegu nic nie gra. Pętle (girlanda,
  świetliki, tykanie zegara, ogień) na chwilę ściszają muzykę.
- **Kalendarz na kominku** — między pucharem a świecą stoi kalendarz na biurko (wycięty
  z obrazka gracza). Kliknięty otwiera kartki kalendarza w stylu odręcznego szkicu: kremowy
  papier, spirala, nazwa miesiąca pisana ręcznie, zawinięty róg. Kartki przewraca się
  strzałkami (z nazwami sąsiednich miesięcy), przesuwając palcem w bok albo klawiszami
  (strzałki, Home/End, Page Up/Down); „Dziś” wraca do dzisiejszego dnia. Dziś jest obwiedzione
  czerwonym kółkiem, a pod numerem dnia są rysuneczki: gwiazdka — zadanie, kotek — spotkanie,
  biret — egzamin, ołówek — test, chorągiewka — inne wydarzenie (jeden znaczek na najważniejszy
  z nich), puchar — wszystkie zadania zrobione. Po najechaniu na dzień wyskakuje karteczka z jego
  planami; wybrany dzień pokazuje listę pod kalendarzem: zadania, spotkania, egzaminy, testy
  i wydarzenia (z godziną albo na cały dzień) można dopisywać, odhaczać i wykreślać
  (z „Cofnij”). Plany są w zapisie gry i dzieli je z kalendarzem Księga Alchemika.
  Gdy na dziś coś jest nieodhaczone, w kalendarzu na kominku tkwi czerwona pinezka, a jego
  etykieta i mała karteczka z dzisiejszą datą przy powitaniu w salonie pokazują, ile spraw
  zostało (karteczka otwiera kalendarz także na niskich ekranach, gdzie kominek chowa się
  pod górnym paskiem).
- **Księga Alchemika na półce** — książki na półce w salonie (etykieta „Księga” z liczbą
  fiszek do powtórki) otwierają księgę wyglądającą jak na projekcie gracza
  (`docs/ksiega-alchemika-2.jpg`): ciemna skórzana oprawa ze złotymi narożnikami leży na
  ciemnym biurku, nad stronami są banery z nocnym niebem (księżyc i słońce nad planem dnia,
  gwiazdy i komety nad nauką), z boku malowane zakładki z nazwami rozdziałów (otwarta świeci
  i wysuwa się spod pozostałych), a skórzane przyciski, pola wyboru, malowane ikonki,
  kryształowa pinezka i panel „Dodaj nowy klocek” z kompasem są wycięte z tego samego obrazka;
  napisy pisze gra (pismo odręczne to Kalam). Karty są zapisane na kartkach pergaminu
  z trzeciego projektu gracza (`docs/ksiega-alchemika-3.jpg`): zadania na dziś na dużej
  kartce w brązowych okuciach, z pieczęcią z kluczami i czerwoną pieczęcią na sznurkach,
  reszta na kartkach o postrzępionych brzegach, szybka notatka na stercie starych,
  przypalonych kartek; leżą na nich klepsydra (pod kursorem się przewraca), skrzynka pełna
  fiszek (unosi się, świeci i sypie iskrami) i skórzany notes z piórem. Księga leży w półmroku
  i oświetla ją świeca nad jej górną krawędzią (samej świecy nie widać): najjaśniej jest przy
  grzbiecie u góry, im dalej, tym ciemniej i cieplej, a najciemniej na brzegach i okładce;
  światło drga i lekko się chwieje, unoszą się w nim drobinki kurzu, a złoto i szkło księgi co
  jakiś czas błyska. Tam, gdzie jest pismo, światło przygasa tylko tyle, żeby wszystko dalej
  dobrze się czytało (jaśniejsze, drobne napisy mają ciemniejszy atrament). Nad stronami biegnie
  skórzany pas okładki ze ściegiem, który przy grzbiecie łagodnie opada, a strony nie mają
  pasków przewijania (że jest więcej, widać po piśmie zanikającym u dołu). Ozdoby
  w zewnętrznych rogach stron (klejnot w ramce z gałązkami) są zawsze na czystym papierze:
  treść stron zaczyna się pod górnymi, kończy nad dolnymi i nie wchodzi pod ich boki, a to,
  co się przewija, łagodnie zanika u góry i u dołu. Słońce na banerze rozjaśnia się pod
  kursorem (obracają się jego promienie), księżyc chłodno świeci, a nad nauką przelatują
  spadające gwiazdy (pod kursorem częściej). Kto woli mniej ruchu, ma światło nieruchome. Na szerokim ekranie księga leży otwarta na dwóch
  stronach, zawsze w swoich proporcjach, na telefonie pokazuje jedną. U góry: znaczek
  z Pufkiem, data, szukanie po całej księdze i seria dni. Zadania i terminy to te same plany
  co w kalendarzu na kominku (odhaczone liczą się do poziomu jak dotąd); fiszki, notatki
  i projekty mają własną część zapisu gry. Rozdziały:
  - **Dziś** — podsumowanie wszystkiego: zadania na dziś z paskiem postępu (i zaległe),
    szybkie dopisanie zadania, dzisiejsze spotkania i wydarzenia, sterta przypiętych notatek
    (kliknięcie przewraca wierzchnią karteczkę i pokazuje następną),
    talie fiszek z liczbą kart do powtórki i „Rozpocznij naukę”, najbliższe terminy z
    odliczaniem, notatnik, „Dodaj nowy klocek” i postęp nauki: ciemna drewniana tablica
    z drugiego obrazka gracza (`docs/ksiega-postep-nauki.png`), na której nad świecącym paskiem
    pierwszego projektu stoi pięć run, a każda zapala się, gdy pasek dojdzie do strzałki pod
    nią (przy 20, 40, 60, 80 i 100%); kolejne projekty mają pod nim krótsze paski.
  - **Fiszki** — talie i fiszki (pytanie/odpowiedź); nauka z odwracaną kartą i oceną „Nie
    pamiętam / Trudne / Pamiętam” (klawisze Spacja i 1–3). Powtórki wracają coraz rzadziej
    (1, 3, 8, 20… dni), zapomniane jeszcze tego samego dnia.
  - **Zadania** — trzy grupy: bardzo ważne, ważne i mało ważne, w każdej najbliższe na górze
    (spóźnione na czerwono); dopisywanie z terminem, odhaczanie, zmiana, wykreślanie
    z „Cofnij”, szuflada zrobionych.
  - **Notatki** — krótkie notatki na karteczkach w czterech kolorach; przypięte pinezką
    trafiają na stertę na stronie „Dziś” (ostatnio przypięta na wierzchu).
  - **Terminy** — egzaminy, testy, spotkania i wydarzenia z datą i godzinami (od–do),
    z odliczaniem „za 3 dni”: najbliższy tydzień, później i minione.
  - **Postęp** — projekty nauki rozpisane na tematy (np. matura: komórka, genetyka…);
    odhaczanie nauczonych tematów napełnia pasek i pierścień postępu, termin projektu odlicza
    dni.
- **Stoper nauki** — start z krótkim opisem („nad czym pracujesz”), pauza, wznowienie,
  zakończenie. Czas liczony jest ze znaczników czasu, więc zgadza się po odświeżeniu
  strony, w tle i po uśpieniu telefonu.
- **Nagrody** — punkt umiejętności za każde 5 minut, klucz do lochów za każde 30 minut.
  Resztki minut przechodzą na kolejną sesję (3 min dziś + 2 min jutro = punkt).
  Sesje krótsze niż minuta nie są zapisywane.
- **Seria dni = ogień w kominku** — dzień liczy się do serii od 5 minut nauki.
  Im dłuższa seria, tym większy ogień (żar → mały → równy → buzujący).
- **Historia nauki** — każda sesja zapisuje opis, który można poprawić w podsumowaniu.
- **Poziom gracza** — rośnie z punktami doświadczenia za czas nauki, serię dni, długie sesje,
  opisy sesji, odhaczone plany z kalendarza, osiągnięcia i komnaty w lochach. Reguły pilnują,
  żeby poziom pokazywał prawdziwy postęp: czas liczy się w całości do 6 h dziennie (do 10 h po
  pół punktu), premie wymagają dłuższych sesji, a drobne dodatki mają dzienne limity —
  zapomniany stoper, setki minutowych sesji czy zadania dopisane po fakcie nic nie dają. Poziom
  widać w okrągłej odznace w górnym pasku (złoty pierścień to droga do następnego); dotknięta
  otwiera okno „Twój poziom” (w drewnianej ramie, jak skrzynia): postęp, punkty z dzisiaj,
  wszystkie źródła punktów z zasadami i ostatnie awanse z datami. Podsumowanie sesji pokazuje,
  ile punktów przyniosła sesja i czy był awans. Nagród za poziomy jeszcze nie ma. Poziom nie
  jest zapisywany — liczy się z historii, kalendarza i lochów. Szczegóły: `docs/poziomy.md`.
- **Kronika: osiągnięcia i księga** — malowany pokój (tablica medali, świece, pulpit
  z księgą, Pufek przed pulpitem). Tablica z medalami otwiera **osiągnięcia**: 23 medale w sześciu
  grupach (pierwsze kroki, czas nauki, sesje, nauka w jednym ciągu, dni z rzędu
  i niespodzianki, np. nocny marek czy weekendowy zapał) — zdobyte z datą, reszta
  z paskiem postępu. Na tablicy świeci tyle medali, ile procent osiągnięć masz (pierwszy
  od razu, wszystkie sześć przy komplecie). **Księga** na pulpicie to statystyki (razem,
  sesje, dni nauki, najdłuższa seria i sesja, średnia) i historia dzień po dniu: każda
  sesja z godziną, opisem, nagrodami, zdobytymi osiągnięciami i otwartymi pokojami.
  Nowe osiągnięcia pojawiają się też w podsumowaniu sesji. Osiągnięcia nie są osobno
  zapisywane — liczą się z historii nauki, więc mają też daty sesji sprzed tej wersji.
- **Garderoba: szafa ze strojami** — szafa na obrazku (albo przycisk na panelu) otwiera
  „Szafę Pufka”: lustro z Pufkiem w wybranym stroju i 11 rzeczy w czterech miejscach (na
  głowę, na oczy, na szyję, na plecy), po jednej na miejsce. Okulary i szalik są od
  początku, mucha, czapka, biret, kapelusz podróżnika i peleryna to nagrody za osiągnięcia,
  a okulary przeciwsłoneczne, kapelusz czarodzieja, skrzydełka i korona leżą w skarbcach
  lochów. Wybrany strój się zapisuje; na malowanym Pufku jeszcze go nie widać (przyjdzie
  z malowanymi strojami), więc w lustrze stoi w swoim berecie, szaliku i pelerynie.
- **Zbrojownia: stojak z bronią i skrzynia** — malowany pokój (kominek, zbroja na manekinie,
  biżuteria na półkach, gablota z tarczami, stojak z mieczami i skrzynia pełna skarbów),
  a za oknem dzień albo noc — tak jak na dworze. **Stojak** (na obrazku albo przycisk na
  panelu) otwiera ekwipunek Pufka: podgląd Pufka z jego rzeczami, jego siła na wyprawy
  (atak, obrona, magia) i 16 rzeczy w czterech grupach — broń, zbroje, tarcze i talizmany,
  po jednej z każdej grupy naraz. Drewniany miecz i skórzana kamizelka są od początku,
  sztylet, stalowy miecz, kostur, kolczuga, zbroja płytowa, tarcze i amulety to nagrody za
  osiągnięcia, a miecz rycerza, kryształowa tarcza, szata maga i smocze oko leżą w lochach.
  Pufek stoi na dywanie z wybraną bronią w łapce na torbie i tarczą na wyciągniętej łapce
  (z obłoczkiem przy każdej zmianie); zbroi i talizmanu na malowanym Pufku jeszcze nie widać. **Skrzynia** to schowek: otwiera się po 5 h nauki
  (do tego czasu wisi na niej kłódka), na początek mieści 3 rzeczy i z każdymi kolejnymi
  2 h nauki dostaje jedno miejsce więcej — aż do 20 (po 39 h). Rzecz w skrzyni znika ze stojaka;
  można ją wyjąć albo od razu wziąć do ekwipunku. Ekwipunek i skrzynia się zapisują.
  Okno skrzyni jest namalowane według projektu gracza (`docs/skrzynia-okno.jpg`): pergamin
  w drewnianej ramie ze złotymi narożnikami, malowana skrzynia ze skarbami przy tytule, złoty
  przycisk zamknięcia, fioletowa tabliczka (ile miejsc zajętych i kiedy przybędzie następne —
  albo, póki skrzynia zamknięta, kiedy się otworzy) i wszystkie miejsca jako kafelki: wolne,
  z rzeczą (dotknięta wraca na stojak) i zamknięte — z kłódką i godziną nauki, po której się
  otworzą. Pod spodem lista rzeczy do schowania.
- **Piwnica** — malowane tło (drzwi do schodów w fioletowym blasku, kryształy, skrzynia ze
  skarbami, Pufek gotowy do wyprawy). Drzwi na obrazku (albo przycisk „Zejdź do
  lochów”) prowadzą do lochów; po najechaniu fioletowy blask się wzmacnia. Na ścianie pod
  łańcuchami, nad drzwiami celi, wisi **pęk kluczy** (z obrazka gracza): kamienie w kluczach
  delikatnie świecą, po najechaniu rozbłyskują. Dotknięty (albo przycisk „Pęk kluczy”)
  otwiera okno z liczbą kluczy każdego rodzaju: normalnych (to klucze do lochów), rzadkich,
  epickich i legendarnych. Rzadszych na razie nic w grze nie daje — są już liczone w zapisie.
  **Klucznik** (troll z obrazka gracza, z kosturem, pękami kluczy, kłódkami i latarenką) stoi
  przed drzwiami, a za nim przez całą piwnicę biegną grube łańcuchy z wielką kłódką nad
  drzwiami (też z obrazka gracza); Pufka jeszcze tam nie ma. Póki go nie pokonasz, nie
  zejdziesz do lochów ani nie otworzysz pęku kluczy: na obrazku pęk kluczy nie ma wtedy
  przycisku, a jego przycisk w panelu jest wyszarzony i mówi tylko, że jest zakuty (klucze za
  naukę czekają). Stuknięcie w Klucznika (albo „Pokonaj Klucznika” w panelu) najpierw pyta,
  jeszcze w piwnicy, czy chcesz z nim walczyć; dopiero „Walcz!” przenosi do lochu jego walki,
  która zaczyna się od razu. Walka to przedsmak lochów: clicker strażników na cały ekran, ale jako lekcja —
  2500 życia i 150 sekund, a ruchy przychodzą nie co kilka sekund, tylko z utratą życia: przy
  80% turbo atak, przy 60% leczenie, przy 40% seria odłamków (z kontrą), przy 20% mrok.
  Pasek tur mierzy wtedy turę w zabranym życiu, a plakietka mówi, przy ilu procentach przyjdzie
  następna sztuczka. Za pierwszym razem każda część walki zatrzymuje ją oknem
  z podpowiedzią i obrazkiem: start (stukanie, tarcza, słaby punkt, zegar i pasek tur), pęknięta
  tarcza, Moc Latarni i czary, każdy z czterech ruchów, a na koniec „Teraz sam!”. Klucznik nie da
  się pokonać, zanim nie pokaże wszystkich ruchów (zostaje mu wtedy 10% życia), a gdy przyjdzie
  pora na ruch, otrząsa się z oszołomienia, żeby lekcja szła swoim rytmem. Po przegranej można
  od razu spróbować jeszcze raz. Po wygranej łańcuchy opadają, Klucznik znika wśród iskier,
  a przy drzwiach pojawia się Pufek; zwycięstwo zapisuje się w grze (`dungeon.keeperBeaten`),
  a w DEV przycisk „Reset piwnicy: Klucznik wraca” przywraca Klucznika i łańcuchy, żeby walczyć
  jeszcze raz.
- **Sklep (na razie bez zakupów)** — malowany sklepik: za drewnianą ladą stoi sklepikarz
  w kapturze i rzeźbionej drewnianej masce, z latarenką, w której pali się niebieski płomień.
  Ogień w kominku i latarnie migoczą, biżuteria w gablocie i monety w kasetce błyskają,
  w ciepłym powietrzu unoszą się złote drobinki, a za oknem (za kapturem sklepikarza) jest
  dzień albo noc — tak jak na dworze. Pufek stoi na dywanie i patrzy na sklepikarza.
  Sklepikarz jest złożony z kilku wyciętych części (tułów, głowa w kapturze, czubek kaptura
  z chwostem, latarenka, dłoń na księdze) i rusza się minimalnie: oddycha (ramiona lekko
  unoszą się znad lady), głowa przechyla się o włos, czubek kaptura i latarenka delikatnie się
  kołyszą, a dłoń w rękawiczce spokojnie leży palcami na stronie otwartej księgi. Na obrazku
  podświetla się po najechaniu, a dotknięty kiwa głową (chwost kaptura kołysze się za tym
  ruchem) i wita Pufka; sam sklep otworzy się później („Wejdź do sklepu” — wkrótce).
- **Lochy (wersja wstępna, bez potworów)** — mapa na pergaminie: pięć krain jedna pod
  drugą (Stare korytarze, Kryształowe groty, Grzybowy gąszcz, Podziemne jezioro, Smocze
  leże), w każdej pięć poziomów. Zbadane poziomy są pokolorowane, Pufek stoi przy swoim,
  niżej wiszą kłódki; skrzyneczki znaczą poziomy ze skarbami, „Zzz” — śpiących strażników.
  Poziom otwiera **plan komnat**: każdy klucz (jeden za 30 min nauki) bada jedną komnatę
  obok już zbadanej — gracz wybiera, dokąd idzie Pufek. Schody w dół otwierają następny
  poziom. Komnaty dają doświadczenie (PD, im głębiej, tym więcej; za komnatę strażnika
  potrójnie), a z PD rośnie **poziom odkrywcy**. W skarbcach leżą rzeczy z Garderoby
  i Zbrojowni (okulary przeciwsłoneczne na poziomie 3, miecz rycerza na 5… korona na 25)
  — po znalezieniu od razu można je założyć. Okno „Krainy” to cały schemat: poziom
  odkrywcy, krainy z trudnością, zalecaną siłą ekwipunku, poziomami i skarbami. Plany
  poziomów są stałe (z ziarna), a zapisuje się tylko lista zbadanych komnat. Szczegóły
  i liczby: `docs/lochy.md`.
- **Kuchnia: kocioł i piec** — malowane tło i malowany kocioł (z Gemini), a na nim animacje:
  Pufek stoi za kotłem przed kominkiem i patrzy w miksturę, w której pękają bąbelki, ogień
  migocze, z czajnika leci para. Za oknem stoi zamek w śniegu — w dzień albo w nocy, tak jak na
  dworze (o świcie i o zmierzchu niebo się różowi) — i pada śnieg.
  Kocioł i czerwony piec da się kliknąć na obrazku (albo przyciskiem w panelu): otwierają okno
  z przepisami — mikstury z bonusami do nauki i przysmaki dla Pufka, z efektem i składnikami.
  Składników jeszcze nie da się zdobyć, więc przyciski „Uwarz” i „Przygotuj” są wyłączone.
- **Dom rośnie razem z nauką** — Kronika otwiera się po pierwszej sesji, Kuchnia po 1 h nauki,
  Garderoba po 2 h, Piwnica po 3 h, Zbrojownia po 4 h, Sklep po 5 h. Zamknięte pokoje są wyszarzone
  z kłódką, a mapa domu pokazuje, ile jeszcze brakuje. Podsumowanie sesji ogłasza nowo
  otwarte pokoje.
- **Mapa domu w dzień i w nocy** — malowany przekrój domu w dwóch wersjach. Pora dnia idzie
  za prawdziwym słońcem nad Polską (wschód i zachód zależą od daty), o zmierzchu obie
  wersje płynnie się przenikają. W nocy świecą gwiazdy i latarnia, cały czas pada śnieg.
- **Miniaturki pokoi na mapie** — w każdym pokoju domu widać żywą miniaturkę jego własnego
  obrazka: salon z Pufkiem (odpoczywa albo się uczy — tak jak naprawdę), kuchnię z bulgoczącym
  kotłem, Kronikę ze zdobytymi medalami, Garderobę, Zbrojownię, Sklep ze sklepikarzem
  (w lewym pokoju na piętrze) i Piwnicę. Zamknięte są
  wyszarzone z kłódką, a strych i przybudówka czekają na rozbudowę.
- **Muzyka w tle** — utwór „The Keeper's Quiet Hour” (`src/assets/music/`) gra w pętli po
  całej grze. Gdy jest włączona, plik zaczyna się pobierać od razu po otwarciu gry, a muzyka
  próbuje zagrać od razu; większość przeglądarek pozwala na dźwięk dopiero po dotknięciu strony,
  więc tam łagodnie wchodzi przy pierwszym wciśnięciu myszki, dotknięciu albo klawiszu (także
  przy wciśnięciu samego przycisku z nutką — wtedy go nie wyłącza, tylko włącza muzykę, na
  którą czekał), a każde następne dotknięcie próbuje znowu, póki muzyki nie słychać. Gdy karta
  jest ukryta, cichnie i pauzuje. Okrągły przycisk z nutką w górnym pasku ją wyłącza i włącza;
  wybór zostaje zapamiętany (osobno od zapisu gry). Plik jest przycięty z ciszy na końcu
  i zmniejszony (MP3 ok. 128 kb/s, 2,5 MB); przy wyłączonej muzyce się nie pobiera.
- **Prototyp wypraw (komnaty testowe, tylko z panelu DEV)** — 15 pokoi do przetestowania osobno:
  wybierasz pokój i klucz, którym go otwierasz (rzadszy: trudniej, ale lepszy łup), a tam, gdzie
  to ma znaczenie, także zwinność i siłę (na razie suwakami, później dadzą je zwierzaki).
  Przechodzisz go po swojemu i dostajesz 0–3 gwiazdki i złoto. Potem przeszukujesz schowki,
  przytrzymując je, a znalezione rzeczy wyskakują po jednej, najpierw jako „?”. Pakujesz je sam do
  plecaka na 6 miejsc (duże zajmują 2; gdy pełny, trzeba coś wyrzucić). Z pokoju można wyjść w
  każdej chwili. Złoto trafia do sakiewki (na start 40), a efekty z kapliczki, od kupca i z
  ogniska działają w kolejnych pokojach, dopóki komnaty testowe są otwarte, więc da się je
  sprawdzić razem. Nic z prototypu nie trafia do zapisu gry. Logika w `src/domain/expedition`, a
  nowy pokój to jeden wpis w `ROOMS` (`TestRooms.tsx`).
  - **Wyzwania**:
    - **Szlamowisko** (szybkość): 20 s klepania szlamów w dziewięciu dziurach (złoty ×3, bomba −5).
    - **Zamek z zapadkami** (wyczucie chwili): igła na pasku, zielone pole i złoty środek (+3
      złota), 3 wytrychy; za drzwiami skarbczyk. Stuknięcie liczy się tam, gdzie igła była 40 ms
      wcześniej (spóźnienie ekranu i palca).
    - **Komnata run** (pamięć): runy błyskają po kolei, powtarzasz je (także klawiszami 1–6); 3
      rundy, od epickiego klucza 6 run i ostatnia runda na wspak; za 3 gwiazdki nisza z jedną
      niezwykłą rzeczą.
    - **Korytarz pułapek** (rytm): ostrza opadają w swoim rytmie, a Pufek przeskakuje je jedno po
      drugim. Ostrze drży, zanim opadnie, i drży dłużej, niż trwa skok, więc skok przed drżeniem
      zawsze się udaje. Masz 3 serca, a za ostrzami leży zgubiony plecak śmiałka.
    - **Komnata luster** (logika): obracasz lustra, aż światło z latarni trafi w kryształ; promień
      rysuje się na bieżąco. Gwiazdki są za czas, a podpowiedź (po 15 s) kosztuje gwiazdkę.
      Podłoga ma od 3×3 do 5×5.
    - **Sfinks** (wiedza): pyta z Twoich fiszek z Księgi Alchemika (przód to pytanie, tył –
      odpowiedź, tyły innych fiszek to złe odpowiedzi), a gdy fiszek jest za mało, zadaje zagadki.
      Od epickiego klucza liczy się czas. Za 3 gwiazdki otwiera się sarkofag.
  - **Walki** (klikanie z combo do ×3, najwyżej 12 kliknięć na sekundę):
    - **Elitarny strażnik**: 15 s, tarcza co kilka sekund (kliknięcie w nią odbija się i zrywa
      combo).
    - **Strażnik lochów** (boss), z każdym rzadszym kluczem mechanika więcej: normalny – samo
      klikanie, rzadki – słabe punkty (×5) i umiejętność zwierzaka, epicki – kółka do trafiania w
      rytm jak w osu! (idealnie ×8), legendarny – 3 fazy, tarcza, kontra ×2 i „Wykończ go!”.
      Zwinność poszerza okna trafień. Za wygraną otwiera się skrzynia strażnika.
    - **Strażnicy krain** (clicker na cały ekran, z grafik gracza): co poziom inny strażnik za
      runiczną tarczą – Mszysty Strażnik, Grzybowy troll, Kryształowy żuk, Kuźniany golem i Drzewny
      smok, potem znowu, silniejsi. Kliknięcia w ciało przebijają się słabo, a złoty celownik skacze
      po świecących miejscach strażnika (runy, pęknięcia, oczy, kraty paleniska) – trafienia w niego
      kruszą tarczę. Złamana tarcza („TARCZA ZŁAMANA!”, odłamki lodu) odsłania strażnika na ~3 s:
      każde kliknięcie bije w pełni, wpadają krytyki ×3, combo rośnie do ×1,5. Trafienia ładują Moc
      Latarni, która płaci za czary: Iskra (35%) leci z różdżki i kruszy tarczę albo trafia
      krytycznie, Eliksir (40%) truje przez tarczę przez 6 s, a Mróz (50%, raz na poziom) zatrzymuje
      czas na 5 s i podwaja obrażenia tarczy. Pełna Moc Latarni (100%) to Blask Latarni: stuknięcie
      w latarnię zużywa całą moc, tarcza pęka od razu, a strażnik dostaje potężny cios (półtora raza
      mocniejszy, gdy już jest odsłonięty). Każdy strażnik poza pierwszym ma swoją sztuczkę i
      słabość (czar ×2): troll odrasta, gdy go nie bijesz (trucizna to zatrzymuje; słabość:
      Eliksir), żuk ma kryształowy pancerz (przez tarczę przebija się 10%; Iskra), golemowi z kuźni
      tarcza wraca szybciej (Mróz), a smok ma więcej życia i szybszy słaby punkt (Iskra). Każdy ma
      swój kolor krainy nad lochem.
      Strażnicy stoją w głębi lochu, na runicznym kręgu posadzki, i oddają (makiety gracza,
      `domain/expedition/guardianMoves.ts`): co kilka sekund, póki trzymają tarczę, robią swój ruch,
      a napis pod paskiem życia mówi, co nadchodzi. **Turbo atak** – nad strażnikiem świeci runa ze
      złotą ścieżką; przeciągnięcie palcem przez jej punkty po kolei przerywa cios i łamie tarczę
      (Mróz też go przerywa), a gdy nie zdążysz, cios zabiera z zegara 5 s (w kolejnych rundach 6 i
      7). W czasie ładowania słaby punkt się chowa. Runy mają 3 punkty na 1. poziomie, 4 do 5.,
      potem 5 i 6. **Leczenie** – wokół strażnika unoszą się kule życia; każda niezbita na czas
      wraca do niego i leczy 7% życia (zbite ładują latarnię). **Seria ataków** – kryształy lecą w
      gracza, każdy do złotego kręgu na posadzce (lewy, środkowy albo prawy); stuknięcie w krąg, gdy
      kryształ do niego doleci, odbija go, a idealnie w czas odsyła go w strażnika (kontra);
      przepuszczony kryształ zabiera 2 s. **Mrok** – światło przygasa, latarnia i czary nie
      działają, a słaby punkt jest ukryty; każde stuknięcie rozjaśnia kawałek ciemności, a gdzieś w
      odkrytej części lochu (nigdy pod paskami życia ani napisem) czeka ukryte światło, które trzeba
      znaleźć; nieznalezione wraca samo po 10–12 s. Mrok przychodzi u Drzewnego smoka (od 5.
      poziomu), a w drugiej rundzie też u Kuźnianego golema. Gdy obronisz się w całości (runa
      narysowana, wszystkie kule zbite, cała seria odbita, światło znalezione), ruch kończy się od
      razu, bez osobnego komunikatu, i zaczyna się następna tura. Każdy strażnik ma swoje ruchy
      (golem: turbo; troll: leczenie i turbo; żuk: seria i turbo; kuźnia: turbo i seria; smok: mrok,
      seria i turbo), a od drugiej rundy dochodzą kolejne.
      Pod zegarem jest **pasek tur** (grafika gracza,
      `domain/expedition/guardianTurns.ts`, `features/expedition/TurnBar.tsx`): tury idą na
      przemian – Twój atak (miecz), ruch strażnika, Twój atak… W złotym medalionie TERAZ jest tura,
      która trwa, i ciemnieje jak zegar, gdy się kończy. Następne tury jadą w lewo: przez większość
      tury powoli pełzną, a na końcu następna wjeżdża do medalionu dokładnie wtedy, gdy się zaczyna
      (nowa wyłania się spod zamkniętego krążka na końcu). Plakietka przy następnej turze mówi, za
      ile sekund się zacznie (od 3 s czerwona). Tura skończona wcześniej (obrona w całości) od razu
      podjeżdża, a gdy ogłuszony albo zamrożony strażnik musi poczekać ze swoim ruchem, pasek
      cofa się odrobinę. Widać tylko najbliższy ruch strażnika; dalsze to znaki zapytania, które
      obracają się i pokazują ruch, gdy zacznie się ruch przed nimi. Poziom trwa 30 s; po wygranej
      idziesz dalej albo zabierasz łup.
      Gwiazdki za 1, 3 i 5 poziomów, potem skrzynia strażnika. Pauza przyciskiem albo Esc, na
      komputerze spacja bije, 1–3 rzucają czary, 4 uwalnia Blask, a F odbija kryształ. Dźwięki
      gracza: miękki „pop” przy każdym stuknięciu (mały i wyższy na tarczy, pełny na odsłoniętym
      strażniku, głębszy pod ciosem krytycznym; z combo lekko rośnie), dźwięczne trafienie w słaby
      punkt (dźwięk Iskry wyżej, z popem pod spodem), cios krytyczny, uderzenie Iskry, bulgot
      Eliksiru (cichszy przy każdym ukłuciu trucizny), trzask lodu przy Mrozie (niżej) i przy
      złamanej tarczy, Blask Latarni i fanfara zwycięstwa – lekko zmieniane w tonie i rozłożone w
      stereo po miejscu trafienia. Gdy muzyka jest włączona, pod walką szumi pętla lochu, a muzyka
      gry na ten czas się ścisza. Pliki walki wczytują się dopiero przy wejściu do niej.
      Logika w `domain/expedition/golemFight.ts`, ekran w `features/expedition/GolemFight.tsx`.
  - **Wydarzenia i nagrody**:
    - **Złota komnata**: 15 s łapania monet i klejnotów (bomba zdmuchuje złoto).
    - **Skarbiec**: trzy skrzynie do wyboru, czasem w jednej mimik do pokonania (za wygraną lepszy
      łup), a potem widać, co było w pozostałych.
    - **Zapomniany skład** (przeszukiwanie, malowany pokój z grafik gracza): sklepiony skład ze
      skrzyniami i beczkami, a w nim pięć rzeczy do przeklikania: dalej sterta połamanych desek po
      lewej, stara beczka pośrodku i okuta skrzynia po prawej, z przodu sterta cegieł po lewej i
      sterta rupieci (deski, worki, sznury, kamienie, potłuczone dzbany) w prawym rogu (bliższe
      stoją przed dalszymi). Każde stuknięcie (można stukać szybko, co 0,14 s) wzbija obłok kurzu
      (12 klatek, przezroczysty — nawet kilka obłoków naraz z szybkiego stukania zasłania rzecz
      najwyżej w 40%, więc widać, jak pęka i maleje) z szelestem sypiącego się piasku i sypie
      odłamkami — kamiennymi z cegieł, klepkami z beczki, drzazgami ze skrzyni i desek, skorupami
      dzbanów, kamykami i drzazgami z rupieci. Cegły głucho dudnią, a drewniane rzeczy (beczka,
      skrzynia, deski, rupiecie) stukają jak drewno — dźwięk gracza „skrzynka_klik_2”. Co trzecie
      stuknięcie zrzuca warstwę: stuk jest mocniejszy i niższy, cegły i dzbany w rupieciach się
      kruszą, a rzecz zmienia się w mniejszą (beczka pęka, ma dziurę, wreszcie zostaje z niej
      rozbite dno w obręczach; skrzynia pęka, ma dziurę w wieku, wreszcie zostają z niej resztki;
      sterty maleją do gołej ziemi). Po dziewięciu stuknięciach coś błyska i widać, co kryła, do
      zabrania do plecaka: pod cegłami 1–2 rzeczy, częściej rzadkie niż w zwykłych schowkach, w
      skrzyni 1–3, pod deskami 1–2 trochę zwyklejsze, a w beczce i rupieciach 1–2, najczęściej
      zwykłe (rzadszy klucz daje lepsze). Kolejne takie rzeczy, w kolejnych pokojach, to wpisy w
      `features/expedition/sceneArt.ts` (obrazki etapów, odłamki i ich wielkość, stuk drewna albo
      kamienia, miejsce w pokoju), a pokój ze sceną dopisuje się w `ROOMS` polem `scene`.
    - **Schowek kwatermistrza** (przeszukiwanie w mroku, malowany pokój z grafik gracza): sklepiony
      schowek z regałami beczek z kranikami, półkami słojów i zwojów, workami, taczką i stolikiem z
      księgą zapasów. Gracz namalował go dwa razy — ze starą beczką przy taczce i okutą skrzynią z
      przodu, i bez nich; w grze tło jest bez nich, a w tych samych miejscach stoją nasze beczka i
      skrzynia ze składu, do rozbicia tak samo (stuk drewna, kurz, klepki i drzazgi, łup do
      plecaka). Deska oparta o skrzynie po lewej i deski na podłodze to wycięty kawałek tego samego
      obrazka, rysowany nad skrzynią — deska zasłania jej róg tak jak zasłaniała skrzynię gracza.
      Schowek tonie w mroku: sześć lamp (dwie wiszące latarnie, trzy na ścianach i świeca na
      stoliku) zapala się stuknięciem — z iskrą i buchnięciem płomienia — i każda rozświetla kawałek
      pokoju wokół siebie (światło rozchodzi się, potem migocze), a cały pokój robi się trochę
      jaśniejszy; po zapaleniu ostatniej mrok znika. Zgaszona lampa tli się słabym żarem, żeby dało
      się ją znaleźć, a namalowany płomień jest przygaszony, więc nie wygląda na zapaloną, nawet gdy
      pada na nią światło innej. Rzeczy do rozbicia widać i da się stukać dopiero, gdy padnie na nie
      dość światła (wcześniej ich nie widać, a znalezione wyłaniają się z mroku i błyskają): beczkę
      oświetla latarnia na filarze, skrzynię w ciemnym przednim rogu dopiero pięć zapalonych lamp.
      Ile światła gdzie pada, liczy `domain/expedition/darkRoom.ts`, a rysuje `RoomDarkness.tsx`.
      Każdy pokój ustala też, jak przyciemnić rzeczy do swojego światła: w ciemnym składzie są
      ciemniejsze, w ciepłym świetle latarni w schowku cieplejsze, brązowe jak jego skrzynie.
      Podpowiedź („Stukaj w beczkę…”) wymienia rzeczy, które widać i których jeszcze nie rozbito.
    - **Kapliczka** (jedno z trzech błogosławieństw), **Wędrowny kupiec** (towary za złoto z
      sakiewki) i **Ognisko** (pochodnia albo ostrzejsza broń, potem worek do przeszukania).
- **Zapis postępu** w przeglądarce — wersjonowany, odporny na uszkodzone dane
  i na dwie otwarte karty naraz.
- **Panel DEV** (tylko w `npm run dev`) — +5 / +30 min do sesji, **komnaty testowe**
  (prototyp wypraw, wyżej), +10 kluczy, rzadsze klucze
  (+3 rzadkie, +2 epickie, +1 legendarny), podgląd serii, reset
  i przełącznik pory dnia dla mapy domu i okien w salonie, kuchni, zbrojowni i sklepie (jak na
  zegarze / zawsze dzień / zawsze noc).

## Uruchomienie

Potrzebny jest Node.js 22.12 lub nowszy.

```bash
npm install
npm run dev         # gra pod adresem http://localhost:5173
npm test            # testy reguł gry
npm run typecheck   # sprawdzenie typów TypeScript
npm run build       # wersja produkcyjna w folderze dist/
npm run format      # formatowanie kodu (Prettier)
```

Panel DEV w wersji produkcyjnej: `VITE_DEV_TOOLS=true npm run build`.

## Architektura

React 19 + TypeScript (tryb `strict`) + Vite. Bez biblioteki do stanu — wystarcza mały
store z `useSyncExternalStore`. Grafika rysowana jest na `<canvas>`.

```
src/
  domain/     reguły gry — czyste funkcje, bez Reacta i przeglądarki
  state/      stan gry: store, akcje, zapis i autozapis
    react/    podpięcie stanu do Reacta (GameProvider, useGameState)
  render/     rysowanie na canvasie, bez Reacta
    core/       matematyka, kolory, pędzle, obrazki, dopasowanie sceny do ekranu
    creature/   Pufek z obrazka (`docs/pufek.png`) pocięty na kawałki, które się ruszają;
                jego wygląd i strój (typy)
    props/      rekwizyty na obrazkach: książki, kłódka, kiełek, śnieg, broń i tarcze, ogień
                w kominku, podświetlenie rzeczy wskazanych kursorem
    scenes/     sceny: salon (pokój w `salon.ts`, Pufek w nim w `salonPufek.ts`), pokoje,
                mapa domu
  assets/     czcionki, malowane obrazki (rooms/, house/, okna: sheet/, chest/), muzyka (music/)
              i dźwięki (sounds/)
  ui/         uniwersalne komponenty: przycisk, arkusz (zwykły albo w malowanej ramie), płótno
              sceny, ikony, komunikaty
  features/   ekrany i widżety gry — każdy pokój ma swój folder:
    salon/ study/          salon i stoper nauki
    chronicle/ kitchen/ wardrobe/ armory/ shop/ cellar/   pozostałe pokoje
    dungeon/               lochy: mapa, plany poziomów, krainy
    rooms/                 wspólny panel pokoju i mapowanie stanu na sceny
    house/ navigation/ hud/ dev/            mapa domu, zakładki, górny pasek, panel DEV
    music/                 muzyka w tle i jej przełącznik
    sound/                 dźwięki: wspólne wyjście audio, pętle, piski, arkusz dźwięków salonu
    calendar/              kalendarz z salonu: kartki miesięcy, plany na każdy dzień
    book/                  Księga Alchemika z półki w salonie: zakładki, strony, nauka fiszek
    level/                 poziom gracza: odznaka, okno „Twój poziom”, hak useLevel
  app/        powłoka aplikacji: układ i przełączanie ekranów
  i18n/       wszystkie teksty po polsku + odmiana liczebników i formaty czasu
  styles/     tokeny (kolory, zaokrąglenia), style globalne, czcionki
  main.tsx    punkt startowy: tu łączymy grę z przeglądarką (zegar, localStorage)
```

**Zasady, które trzymają porządek:**

1. Zależności idą w jedną stronę: `features` → `ui` / `render` / `state` → `domain`.
   `domain` nie importuje niczego spoza siebie.
2. Stan zmienia się **tylko przez akcje** z `state/game.ts` (`startStudy`, `pauseStudy`,
   `finishStudy`…). Komponenty czytają stan przez `useGameState(selector)`.
3. Czas pochodzi z wstrzykiwanego zegara (`Clock`), więc testy mogą „przewijać” czas.
4. Sceny dostają gotowe dane (`activity`, `fire`, `clock`) i nie znają stanu gry.
   Tłumaczenie stanu na obraz jest w jednym miejscu: `features/salon/salonView.ts`.
5. Teksty są tylko w `i18n/pl.ts` — w komponentach nie ma zaszytych napisów.
6. Testy leżą obok kodu (`*.test.ts`) i używają wbudowanego runnera Node.
7. Kod i komentarze są po angielsku (standard), gra mówi po polsku.

**Przepływ danych na przykładzie „Zakończ”:**

```
klik → actions.finishStudy()
     → domain: finishSession, rewardsBetween, currentStreak
     → store.setState(nowy stan)
     → useGameState → React odświeża HUD, panel i scenę
     → autosave → localStorage
```

## Jak rozwijać

### Funkcja w istniejącym pokoju (np. szafa w Garderobie)

Każdy pokój ma swój folder w `src/features/` (np. `wardrobe/`). Reguły dopisz
w `src/domain`, akcję w `src/state/game.ts`, a przyciski przekaż do `RoomPanel` jako
dzieci — zastąpią listę „wkrótce” z `src/i18n/pl.ts` (`roomScreens.<pokój>.features`).
Wzorem są kuchnia (`src/features/kitchen/KitchenScreen.tsx`) i Kronika
(`src/features/chronicle/ChronicleScreen.tsx`).

### Klikane miejsca na obrazku

Scena eksportuje prostokąty w swoich jednostkach (np. `KITCHEN_STATIONS` w
`src/render/scenes/kitchen.ts`, `CHRONICLE_SPOTS` w `chronicle.ts`). Ekran kładzie na
nich `PictureSpot` z `src/features/rooms/RoomSpots.tsx` (przez `overlay` w `SceneScreen`)
— przyciski skalują się razem z obrazkiem, a ten sam wybór na panelu daje `PanelAction`.
Podświetlenie rysuje scena (`highlight` w propsach).

### Nowa rzecz w szafie

Dopisz ją do `COSMETICS` w `src/domain/wardrobe.ts` (miejsce i skąd się bierze: od początku,
za osiągnięcie albo z lochów), nazwę do `closet.items` w `src/i18n/pl.ts`, obrazek do
`src/features/wardrobe/CosmeticIcon.tsx` i wpis w `outfitPose`
(`src/features/wardrobe/useOutfit.ts`). Na malowanym Pufku (`src/render/creature/paintedPufek.ts`)
stroje jeszcze się nie rysują.

### Lochy

Schemat lochów (krainy, poziomy, komnaty, PD, poziomy odkrywcy, skarby) i plan na dalej
opisuje `docs/lochy.md`. Reguły są w `src/domain/dungeon.ts`: liczby zmienia się w
`roomCount`, `roomXp`, `levelXp` i `LANDS`, a skarb przenosi się na inny poziom polem
`floor` w źródle rzeczy (`COSMETICS`, `GEAR`). Mapę rysuje
`src/render/scenes/dungeonMap.ts`, ekran i okna są w `src/features/dungeon/`, a zwiedzanie
to akcja `explore(floor, room)` w `src/state/game.ts`. Zanim Pufek pokona Klucznika
(`dungeon.keeperBeaten`, akcja `beatKeeper()`), lochy są zamknięte: `isDungeonOpen` w
`src/domain/dungeon.ts`. Walka z Klucznikiem to `keeperLevel()` w
`src/domain/expedition/golemFight.ts` (życie, czas i `lesson`: przy jakich udziałach życia
przychodzą jego ruchy — `KEEPER_MOVES_AT` — i ile życia zostaje mu, zanim pokaże wszystkie), jego
ruchy to `GUARDIAN_MOVES.keeper`, turę mierzoną w życiu liczy `golemTurns` (pole `life`), a okna
podpowiedzi i ich teksty — `GolemFight` z `lesson` i `pl.keeper.tips`.

### Nowa rzecz w zbrojowni

Dopisz ją do `GEAR` w `src/domain/armory.ts` (grupa: broń, zbroja, tarcza albo talizman;
skąd się bierze i ile daje ataku, obrony i magii), nazwę do `rack.items` w `src/i18n/pl.ts`,
obrazek do `src/features/armory/GearIcon.tsx`, rysunek broni albo tarczy w
`src/render/props/gear.ts` (zbroi i talizmanów malowany Pufek jeszcze nie nosi), plus
wpis w `LOOKS` (`src/features/armory/useArmory.ts`). Wielkość skrzyni ustawiają
`CHEST_OPENS_AT`, `CHEST_FIRST_SPACES`, `CHEST_SPACE_EVERY` i `CHEST_MAX_SPACES`
w `src/domain/armory.ts` (okno skrzyni pokaże tyle kafelków, ile jest `CHEST_MAX_SPACES`).

### Okno w malowanej ramie

Okno skrzyni (`src/features/armory/ChestSheet.tsx`) to zwykły `Sheet` z `look="framed"`:
pergamin w drewnianej ramie ze złotymi narożnikami, złoty przycisk zamknięcia i gwiazdki przy
tytule (style w `src/ui/Sheet.module.css`, obrazki w `src/assets/sheet/`). Obrazek obok tytułu
przekazuje się w `art`. Każde inne okno może wyglądać tak samo — wystarczy mu dać
`look="framed"`. Rama to jeden obrazek cięty na dziewięć części (CSS `border-image`): narożniki
z okuciami mają stały rozmiar, a boki i środek się rozciągają, więc okno może mieć dowolną
wysokość. Tak samo zrobiona jest fioletowa tabliczka (`src/ui/Plaque.tsx`: duży napis, linijka
szczegółów i ewentualnie pasek postępu) — jest w skrzyni i w oknie poziomu. Jak to wycięto
z projektu gracza: `docs/grafiki-tla.md`, sekcja „Okno skrzyni”.

### Poziom gracza

Reguły są w `src/domain/level.ts`: ile punktów za co i jakie dzienne granice (stałe na górze
pliku), krzywa poziomów (`xpForLevel`) i `playerLevel`, które liczy poziom z historii,
kalendarza i lochów. Nowe źródło punktów to nowy `XpSource`, jego punkty w `xpGains`, nazwa
i zasada w `pl.level.sources` (`src/i18n/pl.ts`) i ikona w `src/features/level/LevelIcons.tsx`.
Opisy zasad w grze składają się ze stałych, więc zmiana liczby zmienia też tekst. Poziom nie
jest zapisywany, więc po zmianie reguł gracze od razu mają poziom liczony po nowemu. Testy
w `level.test.ts` pilnują granic i ochrony przed oszukiwaniem; zasady, tempo i pomysły na
nagrody: `docs/poziomy.md`.

### Nowe osiągnięcie

Dopisz je do `ACHIEVEMENTS` w `src/domain/achievements.ts` (grupa i cel: łączny czas,
liczba sesji, najdłuższa sesja, dni z rzędu, opisane sesje, tematy albo pora tygodnia),
a nazwę i opis do `achievements.items` w `src/i18n/pl.ts`. Daty zdobycia policzą się same
z historii — także dla sesji sprzed zmiany.

### Kuchnia: żeby warzenie naprawdę działało

Przepisy są w `src/domain/crafting.ts` (`RECIPES`: stanowisko i składniki), teksty
w `pl.crafting`, ikony w `src/features/kitchen/RecipeIcon.tsx`. Kolejne kroki:

1. Spiżarnia w zapisie gry: pole `pantry` (zob. „Nowe dane w zapisie gry” niżej)
   i zdobywanie składników w lochach lub w szklarni.
2. Akcja `craft(recipeId)` w `src/state/game.ts`: sprawdza `canCraft`, zabiera składniki,
   dodaje miksturę lub przysmak do ekwipunku.
3. W `KitchenScreen` prawdziwa spiżarnia zamiast `EMPTY_PANTRY`, a przycisk w
   `CraftingSheet` dostaje `onClick` — wyłącza się sam, gdy brakuje składników.
4. Efekty (bonus punktów, ochrona serii, lepsze łupy) w regułach w `src/domain`.

### Malowane tła pokoi i mapa domu

Jak przygotować obrazek (np. w Gemini) i jak go podpiąć: `docs/grafiki-tla.md`.
Najprostszym wzorem jest `src/render/scenes/cellar.ts` + `src/assets/rooms/cellar.webp`.
Na mapie domu pokoje gry leżą w namalowanych pokojach według `HOUSE_ROOM_RECTS`
w `src/render/scenes/house.ts` — zmiana przypisania to zmiana prostokątów w tym jednym
miejscu. Miniaturka pokoju to jego własna scena przeskalowana do szerokości pokoju;
`MINIATURE_TOP` mówi, który pas obrazka widać. Pufek jest tylko w salonie — pozostałe
sceny rysują się bez niego (`showCreature: false` w `RoomSceneProps`).

### Pora dnia

Reguła jest w `src/domain/daylight.ts` (wysokość słońca nad Polską → 0 noc … 1 dzień),
odświeża ją co minutę hak `useDaylight` w `src/features/house/`.

### Nowy pokój (np. strych)

1. Narysuj scenę w `src/render/scenes/attic.ts` (wzór: `cellar.ts`; propsy rozszerzają
   `RoomSceneProps`).
2. Zrób ekran `src/features/attic/AtticScreen.tsx` z `SceneScreen` i `RoomPanel`.
3. Dopisz teksty w `src/i18n/pl.ts`: `rooms.attic` i `roomScreens.attic`.
4. Dodaj `'attic'` do `ROOM_SCREENS` w `src/features/navigation/screens.ts`
   (i do `NAV_ROOMS`, jeśli ma mieć zakładkę) oraz `case` w `src/app/App.tsx`.
5. Na mapie domu (`src/render/scenes/house.ts`) strych już ma swój prostokąt
   w `HOUSE_ROOM_RECTS`; żeby pokazywał miniaturkę, dopisz go w `drawMiniatures`
   i `MINIATURE_TOP`.
6. W `src/domain/house.ts` ustaw `implemented: true` i warunek otwarcia,
   np. `unlock: { kind: 'totalStudy', minMs: 5 * HOUR }`.

Zakładka, mapa domu i komunikat „otworzy się po…” zadziałają same.

### Nowe dane w zapisie gry

1. Dodaj pole w `src/state/gameState.ts` (i jego wartość w `initialGameState`).
2. Podnieś `SAVE_VERSION` w `src/state/persistence.ts` i dopisz migrację w `MIGRATIONS`,
   żeby stare zapisy graczy się wczytały.
3. Dodaj sprawdzanie pola w `parseGameState` i test w `persistence.test.ts`.

Nowa część, której starsze zapisy po prostu nie mają (jak `planner` czy `book`), nie
potrzebuje migracji: jej `parseX` zwraca pustą wartość, gdy pola brak, i odrzuca pojedyncze
zepsute wpisy.

### Nowy rozdział Księgi Alchemika

1. Dopisz zakładkę do `BOOK_TABS` w `src/features/book/bookContext.ts`, jej nazwę do
   `pl.book.tabs` i jej obrazek w `BookDialog.module.css`: zakładki są malowane razem
   z nazwą (`tab-*.webp`), więc nowa potrzebuje swojego obrazka, a w CSS jego proporcji
   (`--tab-ratio`) i miejsca na otwartej księdze (`--tab-x`, `--tab-y`, `--tab-w` w pikselach
   obrazka księgi).
2. Strona to komponent, który dostaje `ChapterProps` i zwraca `<Spread left={…} right={…} />`
   (`BookSpread.tsx`): na komputerze dwie strony obok siebie, na telefonie jedna pod drugą.
   Klocki stron (karty, przyciski, pola, paski postępu) są w `BookParts.tsx`, listy w
   `BookLists.module.css`.
3. Dane i reguły trafiają do `src/domain` (z testami), zmiany przez `actions.book` w
   `state/game.ts`. Inne strony otwierają rozdział przez `useBook().go(zakładka, prośba)`,
   np. `{ kind: 'add' }` albo `{ kind: 'show', id }` (rzecz podświetla się na stronie).

### Zmiana reguł

- Nagrody: `src/domain/rewards.ts` (`SKILL_POINT_EVERY`, `KEY_EVERY`, `MIN_SAVED_SESSION`).
- Seria: `src/domain/streak.ts` (`STREAK_DAILY_MINIMUM`, progi ognia w `fireLevelFor`).
- Otwieranie pokoi: `src/domain/house.ts` (`ROOMS`, pole `unlock`).
- Skrzynia w zbrojowni: `src/domain/armory.ts` (kiedy się otwiera i jak rośnie).
- Osiągnięcia: `src/domain/achievements.ts` (`ACHIEVEMENTS`, medale na tablicy w
  `medalsOnBoard`).

Testy w tych plikach pilnują, żeby zmiana robiła dokładnie to, co trzeba.

### Wygląd

Kolory, zaokrąglenia i cienie interfejsu są w `src/styles/tokens.css`.

## Następne kroki

- **Klikane elementy na nowych tłach** — np. skrzynia w Piwnicy (wzór: kocioł i piec
  w kuchni, tablica i księga w Kronice, stojak i skrzynia w Zbrojowni, drzwi do lochów).
- **Lochy** — potwory i walka (poziom odkrywcy, siła ekwipunku, statystyki Pufka),
  strażnicy krain, łupy (składniki do kuchni, rzeczy do skrzyni), więcej rodzajów komnat
  i lepsze generowanie planów, osiągnięcia za lochy. Propozycje są w `docs/lochy.md`.
- **Zbrojownia** — własny obrazek okna zbrojowni w dzień (teraz to dzienny widok z kuchni,
  bo pejzaż za oknami jest ten sam).
- **Malowane okna** — stojak z bronią, szafa, przepisy w kuchni czy krainy lochów w tej samej
  drewnianej ramie co skrzynia (`look="framed"`), a do skrzyni łupy z lochów, bo 20 miejsc
  to więcej, niż jest teraz rzeczy w zbrojowni.
- **Kronika** — wyszukiwanie w księdze i poprawianie opisów starszych sesji.
- **Kuchnia** — spiżarnia, warzenie i efekty mikstur oraz przysmaków (przepisy i okna już są).
- **Malowane stroje** — rzeczy z szafy, zbroje i talizmany na malowanym Pufku (np. jako
  malowane nakładki na kawałki z `paintedPufek.ts`), a może też inne pozy (machanie,
  mieszanie chochlą, pisanie piórem).
- **Nagrody za poziomy** — np. rzeczy do szafy, ozdoby w domu, tytuły (`docs/poziomy.md`).
- **Trening stworka** — wydawanie punktów na statystyki (malowany Pufek ich jeszcze nie
  pokazuje).
- **Kalendarz** — plany powtarzane co tydzień, sesja nauki zaczęta prosto z zadania
  z kalendarza (przenoszenie na inny dzień i ważność zadań są już w Księdze Alchemika).
- **Księga Alchemika** — przypomnienia o terminach, nauka fiszek z sesją stopera,
  przeciąganie tematów projektu i zadań, eksport fiszek.
- Powiadomienie o końcu sesji, przypomnienie o serii.
- Wydajność: zapamiętywanie nieruchomych warstw sceny (teraz rysujemy całość
  24 razy na sekundę, a mapę domu z miniaturkami 15 razy).
- Aplikacja na telefon (PWA lub Capacitor) i ESLint.

## Licencje

Czcionka Poppins — SIL Open Font License, zob. `src/assets/fonts/OFL.txt`.
Czcionka Comic Relief (pismo na kartkach kalendarza) — SIL Open Font License, zob.
`src/assets/fonts/OFL-ComicRelief.txt`.
Czcionki Księgi Alchemika, przycięte do liter łacińskich z polskimi — wszystkie SIL Open Font
License: Lora (nagłówki, `src/assets/fonts/OFL-Lora.txt`), Roboto (napisy i przyciski,
`OFL-Roboto.txt`) i Kalam (pismo odręczne na stronach, `OFL-Kalam.txt`).
Trzaskanie ognia (`src/assets/sounds/fire-crackle.wav`) — wygenerowane kodem dla projektu,
bez nagrań: same krótkie trzaski, bez szumu w tle; 3 sekundy, które zapętlają się bez przerwy.
Piski myszki (`src/assets/sounds/mouse-squeaks.wav`, sześć w jednym pliku, ich miejsca są
w `features/sound/mouseSqueaks.ts`) i dźwięki salonu (`src/assets/sounds/salon-sounds.wav`,
24 dźwięki w jednym pliku, miejsca w `features/sound/salonSoundSheet.ts`, kiedy grają —
w `features/salon/spotSounds.ts`) — też wygenerowane kodem, bez nagrań.
Malowane obrazki pokoi, domu i Pufka (`src/assets/rooms/`, `src/assets/house/`,
`src/assets/pufek/` oraz ich źródła w `docs/`) — wygenerowane dla projektu w Gemini.
Księga Alchemika (`src/assets/book/`) — z projektu gracza `docs/ksiega-alchemika-2.jpg`, też
z Gemini; `art/v47/book_assets.py` wycina z niego pustą księgę, banery, zakładki, przyciski,
pola wyboru i ikonki, a `art/v48/book_concept3_assets.py` z trzeciego projektu
(`docs/ksiega-alchemika-3.jpg`) kartki pergaminu, stertę notatek, skrzynkę z fiszkami,
klepsydrę i notes z piórem (jak — w `docs/grafiki-tla.md`). Tablica postępu nauki jest
rysowana w CSS według drugiego obrazka gracza, `docs/ksiega-postep-nauki.png`.
Okno skrzyni (`src/assets/sheet/`, `src/assets/chest/`) — wycięte z projektu gracza
`docs/skrzynia-okno.jpg`, też z Gemini (skrypt: `art/v23/chest_window_assets.py`).
Strażnicy krain (`src/assets/golem/`, `src/assets/guardians/`) — z makiety gracza w warstwach
(`docs/golem/`: loch, golem, paski z celownikiem, panel, efekty, złożone w `makieta.jpg`, oraz
grzyb, żuk, kuźnia i smok), też z Gemini. Skrypt `art/v33/golem_assets.py` usuwa z lochu
wrysowany HUD, zdejmuje z pasków liczby, odcina latarnię od jej paska i dzieli efekty na osobne
obrazki, a `art/v34/guardians_assets.py` wycina strażników z poświatą tarczy i mapą trafień.
Grafiki ruchów strażników (kula leczenia, węzeł runy, wybuch kuli, kryształowy pocisk) i makiety
czterech ruchów — od gracza (`docs/golem/ataki/`); `art/v37/guardian_moves_assets.py` przycina je
i zmniejsza do rozmiarów gry. Pasek tur i sześć medalionów tur — od gracza (`docs/golem/tury/`);
`art/v39/turn_bar_assets.py` zamalowuje cztery pierścienie paska (jadą razem z ikonami), wycina
medalion TERAZ z krążkiem na końcu jako warstwę nad ikonami, jeden pierścień do ikon i okrągłe
środki medalionów.
Klucznik i łańcuchy z kłódką (`src/assets/guardians/keeper*.webp`, `src/assets/rooms/cellar-chains.webp`)
— od gracza (`docs/klucznik/`); `art/v41/keeper_assets.py` wycina trolla z poświatą tarczy (bez
miękkiej łuny latarenki) i mapą trafień, robi okrągły medalion z jego głową i przycina łańcuchy
(1280 px, bo w piwnicy rozciągają się na cały pokój).
Zapomniany skład (`src/assets/storeroom/`) — pokój, cztery stopnie sterty cegieł i arkusz 12 klatek
kurzu od gracza (`docs/komnaty/sklad/`); `art/v40/storeroom_assets.py` przycina pokój, tnie sterty
jednym wspólnym pudełkiem (stoją w tym samym miejscu) i składa klatki kurzu w jeden pasek bez ich
numerów. Cztery stopnie skrzyni i cztery sterty rupieci — też od gracza (`skrzynia-*.webp`,
`rupiecie-*.webp`); `art/v42/storeroom_things_assets.py` tnie je tak samo, wspólnym pudełkiem
każdej rzeczy, a z rozbitej skrzyni i rozkopanych rupieci wycina leżące obok drzazgi, skorupy
i kamyki na odłamki. Cztery stopnie beczki i sterty desek — też od gracza (`beczka-*.webp`,
`deski-*.webp`); były rysowane w różnych skalach, więc `art/v43/storeroom_wood_assets.py` najpierw
każdy stopień skaluje i ustawia na wspólnym miejscu, a potem tnie je tak samo, wspólnym pudełkiem
rzeczy, i wycina z rozbitej beczki leżące obok klepki na odłamki. Dźwięki kopania
(`src/assets/sounds/dig-sounds.wav`): szelest piasku przy kurzu — „piasek_delikatny_3”
(`docs/komnaty/sklad/piasek.wav`) — i stuk drewna — „skrzynka_klik_2” (`drewno.wav`) — oba od
gracza, bez zmian; `art/v43/dig_sounds.py` składa je w jeden arkusz.
Schowek kwatermistrza (`src/assets/quartermaster/room.webp`) — pokój od gracza, w dwóch wersjach
(`docs/komnaty/kwatermistrz/`: `pokoj-z-rzeczami.webp` z beczką i skrzynią, `pokoj.webp` bez nich);
`art/v44/quartermaster_assets.py` zapisuje pokój bez nich, a z różnicy obu obrazków odczytuje, gdzie
stały, i wylicza miejsca dla naszej beczki i skrzyni (ten sam środek i linia podłogi, wielkość
dopasowana do szerokości i wysokości usuniętej rzeczy). `art/v46/quartermaster_front.py` wycina
z pokoju deskę opartą o skrzynie i deski na podłodze (każda zaznaczona wzdłuż swojej osi, brzegi
znajduje GrabCut) do `front-planks.webp` — bezstratnie, więc tam, gdzie nic za nimi nie stoi,
zgadzają się z pokojem co do piksela.
Dźwięki walki ze strażnikami (`src/assets/sounds/guardian-sounds.wav`, `dungeon-loop.wav`) —
od gracza (`docs/golem/dzwieki/`); skrypt `art/v35/guardian_sounds.py` składa krótkie w jeden
arkusz (z trzech dźwięków podstawowego ataku wybrany „kremowy pop”, z wygładzonymi dwoma
trzaskami w ogonie) i zmniejsza pętlę lochu do 22 kHz tak, że dalej zapętla się bez szwu.
