/* Tiny Isle — site language: English (default), Deutsch, Türkçe.
   Picks the phone's language, can be changed in the welcome card and in Profile.
   Videos (?film=1) always stay English. The engine keeps English text; this file translates
   what is shown: page text (watched with a MutationObserver), name tags, bubbles and story texts. */
(function () {
'use strict';
const SUP = ['en', 'de', 'tr'];
const film = /[?&]film=1/.test(location.search);
let L = null; try { L = localStorage.getItem('tinyisle_lang'); } catch (e) {}
const qp = (location.search.match(/[?&]lang=(\w\w)/) || [])[1]; if (qp && SUP.includes(qp)) { L = qp; try { localStorage.setItem('tinyisle_lang', qp); } catch (e) {} }
if (!SUP.includes(L)) { const n = (((navigator.languages && navigator.languages[0]) || navigator.language || 'en') + '').slice(0, 2).toLowerCase(); L = SUP.includes(n) ? n : 'en'; }
if (film) L = 'en';
window.TI_LANG = L;
window.TI_NUMLOC = { en: 'en-US', de: 'de-DE', tr: 'tr-TR' }[L];
window.TI_SET_LANG = l => { if (!SUP.includes(l)) return; try { localStorage.setItem('tinyisle_lang', l); } catch (e) {} location.reload(); };
document.documentElement.lang = L;
document.documentElement.setAttribute('translate', 'no');
if (L === 'en') { window.TT = s => s; return; }
const K = L === 'de' ? 1 : 2;

// ---------- exact phrases: [English, Deutsch, Türkçe] ----------
const W = [
// HUD, buttons, sheets
['resident', 'Einwohner', 'sakin'], ['residents', 'Einwohner', 'sakin'],
['Next train', 'Nächster Zug', 'Sonraki tren'], ['Train at the station', 'Zug am Bahnhof', 'Tren istasyonda'], ['Train arriving', 'Zug kommt an', 'Tren geliyor'], ['All aboard', 'Alle einsteigen', 'Herkes trende'],
['Move in', 'Einziehen', 'Taşın'], ['Stories', 'Geschichten', 'Hikâyeler'], ['Live stories', 'Live-Geschichten', 'Canlı hikâyeler'], ['Photo', 'Foto', 'Fotoğraf'], ['Take a photo', 'Foto machen', 'Fotoğraf çek'],
['Me', 'Ich', 'Ben'], ['Profile and settings', 'Profil und Einstellungen', 'Profil ve ayarlar'], ['City', 'Stadt', 'Şehir'], ['Island plan', 'Inselplan', 'Ada planı'], ['Election', 'Wahl', 'Seçim'], ['Mayor election', 'Bürgermeisterwahl', 'Belediye başkanlığı seçimi'],
['Back to live', 'Zurück zu live', 'Canlıya dön'], ['Replay', 'Wiederholung', 'Tekrar izle'], ['Stop following', 'Nicht mehr folgen', 'Takibi bırak'],
['Find a resident: @username', 'Einwohner suchen: @name', 'Sakin bul: @kullanıcıadı'], ['Find a resident', 'Einwohner suchen', 'Sakin bul'], ['Find', 'Suchen', 'Bul'], ['Places', 'Orte', 'Yerler'],
['Preview · sample island', 'Vorschau · Beispielinsel', 'Önizleme · örnek ada'], ['Hide', 'Ausblenden', 'Gizle'], ['Show', 'Zeigen', 'Göster'], ['Live', 'Live', 'Canlı'], ['Train now', 'Zug jetzt', 'Tren şimdi'], ['Day', 'Tag', 'Gün'],
['Loading…', 'Lädt…', 'Yükleniyor…'], ['Building the island…', 'Die Insel wird gebaut…', 'Ada kuruluyor…'], ['Close', 'Schließen', 'Kapat'],
// welcome
['Every follower lives here', 'Jeder Follower wohnt hier', 'Her takipçi burada yaşıyor'], ['Welcome to Tiny Isle', 'Willkommen auf Tiny Isle', "Tiny Isle'a hoş geldin"],
['Pick your Instagram name and a job', 'Instagram-Namen und Beruf wählen', 'Instagram adını ve bir meslek seç'], ['Follow @tiny.isle and DM your code', 'Folge @tiny.isle und schick deinen Code per DM', "@tiny.isle'ı takip et ve kodunu DM'den gönder"],
["Arrive on tonight's 21:00 train", 'Komm heute mit dem 21:00-Zug an', 'Bu akşam 21:00 treniyle gel'],
['The town grows as people arrive: homes, a beach, a hospital, a stadium… and at 10,000 residents, the first mayor election.', 'Die Stadt wächst mit jedem Neuankömmling: Häuser, ein Strand, ein Krankenhaus, ein Stadion… und bei 10.000 Einwohnern die erste Bürgermeisterwahl.', 'Şehir, gelenlerle büyüyor: evler, plaj, hastane, stadyum… ve 10.000 sakinde ilk belediye başkanlığı seçimi.'],
['Privacy Policy · KVKK Aydınlatma Metni', 'Datenschutzerklärung · KVKK Aydınlatma Metni', 'Gizlilik Politikası · KVKK Aydınlatma Metni'], ['Look around', 'Umschauen', 'Etrafa bak'],
// resident card
['On the train', 'Im Zug', 'Trende'], ['In a story!', 'In einer Geschichte!', 'Bir hikâyede!'], ['Sleeping', 'Schläft', 'Uyuyor'], ['At home', 'Zu Hause', 'Evde'], ['At work', 'Bei der Arbeit', 'İşte'], ['Out and about', 'Unterwegs', 'Dışarıda'],
['Candidate for mayor', 'Kandidat fürs Bürgermeisteramt', 'Belediye başkanı adayı'], ['🐕 Has a dog', '🐕 Hat einen Hund', '🐕 Köpeği var'], ['In a story right now', 'Gerade in einer Geschichte', 'Şu an bir hikâyede'], ['Watch', 'Ansehen', 'İzle'],
['Shift', 'Schicht', 'Vardiya'], ['Day off today', 'Heute frei', 'Bugün izinli'], ['No work today', 'Heute keine Arbeit', 'Bugün iş yok'], ['Show home', 'Zuhause zeigen', 'Evini göster'], ['Show workplace', 'Arbeitsplatz zeigen', 'İş yerini göster'],
['★ In favourites', '★ In Favoriten', '★ Favorilerde'], ['☆ Add to favourites', '☆ Zu Favoriten', '☆ Favorilere ekle'], ['Follow', 'Folgen', 'Takip et'], ['Walk with', 'Mitlaufen', 'Birlikte yürü'], ['This is me', 'Das bin ich', 'Bu benim'],
['After work, where should you go?', 'Wohin nach der Arbeit?', 'İşten sonra nereye gidelim?'], ['Your character decides the rest on its own.', 'Den Rest entscheidet deine Figur selbst.', 'Gerisine karakterin kendisi karar verir.'],
['Beach', 'Strand', 'Plaj'], ['Park', 'Park', 'Park'], ['Café', 'Café', 'Kafe'], ['Mall', 'Einkaufszentrum', 'AVM'], ['Fishing', 'Angeln', 'Balık tutmak'], ['Volleyball', 'Volleyball', 'Voleybol'], ['Jogging', 'Joggen', 'Koşu'], ['Ice cream', 'Eis', 'Dondurma'], ["My party's rally", 'Kundgebung meiner Partei', 'Partimin mitingi'],
['Got it. You will head there after work.', 'Alles klar. Nach der Arbeit gehst du dorthin.', 'Tamam. İşten sonra oraya gideceksin.'], ['Feeling brave?', 'Mutig?', 'Cesur musun?'], ['Go for a swim', 'Schwimmen gehen', 'Yüzmeye git'],
['Our lifeguards are on duty. Probably.', 'Unsere Rettungsschwimmer sind im Dienst. Wahrscheinlich.', 'Cankurtaranlarımız görevde. Muhtemelen.'], ['Into the water… watch the beach!', 'Ab ins Wasser… schau zum Strand!', 'Suya… plajı izle!'],
['Saved on this device. In the live game you confirm it with your Instagram code.', 'Auf diesem Gerät gespeichert. Im echten Spiel bestätigst du es mit deinem Instagram-Code.', 'Bu cihaza kaydedildi. Gerçek oyunda Instagram kodunla onaylarsın.'],
["Arriving on tonight's train", 'Kommt mit dem Zug heute Abend', 'Bu akşamki trenle geliyor'], ['Not on the island yet', 'Noch nicht auf der Insel', 'Henüz adada değil'],
// stories sheet
['Island stories', 'Inselgeschichten', 'Ada hikâyeleri'], ['Something always happens on Tiny Isle', 'Auf Tiny Isle ist immer was los', "Tiny Isle'da hep bir şey olur"],
["Nothing big is happening right now. Replay today's stories below.", 'Gerade passiert nichts Großes. Die Geschichten von heute kannst du unten nochmal ansehen.', 'Şu an büyük bir olay yok. Bugünün hikâyelerini aşağıdan tekrar izle.'],
['Happening now', 'Passiert gerade', 'Şu an oluyor'], ['Earlier today', 'Heute früher', 'Bugün daha önce'], ['Little moments', 'Kleine Momente', 'Küçük anlar'], ['just now', 'gerade eben', 'az önce'], ['● LIVE', '● LIVE', '● CANLI'],
['No stories yet. The first one starts soon.', 'Noch keine Geschichten. Die erste beginnt bald.', 'Henüz hikâye yok. İlki yakında başlıyor.'],
// favourites, profile
['Favourites', 'Favoriten', 'Favoriler'], ['Tap a resident and add them from their card.', 'Tippe auf einen Einwohner und füge ihn über seine Karte hinzu.', 'Bir sakine dokun ve kartından ekle.'], ['Remove', 'Entfernen', 'Kaldır'],
['Profile', 'Profil', 'Profil'], ['Find me', 'Finde mich', 'Beni bul'], ['I live here', 'Ich wohne hier', 'Burada yaşıyorum'],
['Already moved in? Open the island key link that @tiny.isle sent you in a DM.', 'Schon eingezogen? Öffne den Inselschlüssel-Link, den dir @tiny.isle per DM geschickt hat.', "Zaten taşındın mı? @tiny.isle'ın DM'den gönderdiği ada anahtarı linkini aç."],
['Settings', 'Einstellungen', 'Ayarlar'], ['Language', 'Sprache', 'Dil'], ['Name tags', 'Namensschilder', 'İsim etiketleri'], ['Usernames above everyone (speech bubbles always show)', 'Benutzernamen über allen (Sprechblasen erscheinen immer)', 'Herkesin üstünde kullanıcı adı (konuşma balonları her zaman görünür)'],
['Lite version', 'Lite-Version', 'Hafif sürüm'], ['Lighter graphics for phones', 'Leichtere Grafik für Handys', 'Telefonlar için daha hafif grafik'], ['Sound', 'Ton', 'Ses'], ['Waves, seagulls and sirens', 'Wellen, Möwen und Sirenen', 'Dalgalar, martılar ve sirenler'],
['Privacy Policy and KVKK', 'Datenschutz und KVKK', 'Gizlilik ve KVKK'], ['Your island key', 'Dein Inselschlüssel', 'Ada anahtarın'], ['Privacy and your data', 'Datenschutz und deine Daten', 'Gizlilik ve verilerin'], ['Privacy Policy', 'Datenschutzerklärung', 'Gizlilik Politikası'],
// photo
['Long-press the picture to save it', 'Bild lange drücken zum Speichern', 'Kaydetmek için resme uzun bas'], ['Download', 'Herunterladen', 'İndir'],
// election
['Election results', 'Wahlergebnis', 'Seçim sonuçları'], ['Vote', 'Abstimmen', 'Oy ver'], ['Your vote', 'Deine Stimme', 'Oyun'],
['Every evening your character walks to the rally of the party you voted for.', 'Jeden Abend geht deine Figur zur Kundgebung der Partei, die du gewählt hast.', 'Karakterin her akşam oy verdiğin partinin mitingine gider.'],
['The new mayor works at the Town Hall.', 'Der neue Bürgermeister arbeitet im Rathaus.', 'Yeni belediye başkanı Belediye Binası’nda çalışıyor.'], ['Preview votes are sample numbers.', 'Die Stimmen in der Vorschau sind Beispielzahlen.', 'Önizlemedeki oylar örnek sayılardır.'],
['Open the island key from your @tiny.isle DM to vote.', 'Öffne zum Abstimmen den Inselschlüssel aus deiner @tiny.isle-DM.', "Oy vermek için @tiny.isle DM'indeki ada anahtarını aç."],
['Vote saved. Your character will be at this rally tonight.', 'Stimme gespeichert. Deine Figur ist heute Abend bei dieser Kundgebung.', 'Oyun kaydedildi. Karakterin bu akşam bu mitingde olacak.'],
['Vote saved. Move in to send your character to the rally.', 'Stimme gespeichert. Zieh ein, damit deine Figur zur Kundgebung geht.', 'Oyun kaydedildi. Karakterini mitinge göndermek için adaya taşın.'],
['Sunrise Party', 'Sonnenaufgang-Partei', 'Gündoğumu Partisi'], ['Wave Party', 'Wellen-Partei', 'Dalga Partisi'], ['Pine Party', 'Kiefern-Partei', 'Çam Partisi'],
// island plan
['Being built now', 'Wird gerade gebaut', 'Şu an yapılıyor'], ['No big projects right now. New homes go up after every train.', 'Gerade keine großen Projekte. Nach jedem Zug entstehen neue Häuser.', 'Şu an büyük proje yok. Her trenden sonra yeni evler yapılıyor.'],
['Unlocks next', 'Als Nächstes', 'Sırada açılacaklar'], ['Everything in the first plan is open.', 'Alles aus dem ersten Plan ist offen.', 'İlk plandaki her şey açık.'], ['Most requested in comments', 'Meistgewünscht in den Kommentaren', 'Yorumlarda en çok istenenler'],
['No requests yet. Be the first!', 'Noch keine Wünsche. Sei der Erste!', 'Henüz istek yok. İlk sen ol!'],
['Comment the building you want under any @tiny.isle post. The top request becomes the next construction site.', 'Schreib das Gebäude, das du willst, unter einen @tiny.isle-Beitrag. Der beliebteste Wunsch wird die nächste Baustelle.', 'İstediğin binayı herhangi bir @tiny.isle gönderisine yorum olarak yaz. En çok istenen bir sonraki inşaat olur.'],
['Comment the building you want under any @tiny.isle post. The top request becomes the next construction site. Sample counts.', 'Schreib das Gebäude, das du willst, unter einen @tiny.isle-Beitrag. Der beliebteste Wunsch wird die nächste Baustelle. Beispielzahlen.', 'İstediğin binayı herhangi bir @tiny.isle gönderisine yorum olarak yaz. En çok istenen bir sonraki inşaat olur. Örnek sayılar.'],
['Open places', 'Offene Orte', 'Açık yerler'], ['🔒 not built yet', '🔒 noch nicht gebaut', '🔒 henüz yapılmadı'],
['Cinema', 'Kino', 'Sinema'], ['Aquarium', 'Aquarium', 'Akvaryum'], ['Night club', 'Nachtclub', 'Gece kulübü'], ['Water park', 'Wasserpark', 'Su parkı'], ['Bowling', 'Bowling', 'Bowling'], ['Ferris wheel 2', 'Riesenrad 2', 'Dönme dolap 2'],
// join
['Move to Tiny Isle', 'Zieh nach Tiny Isle', "Tiny Isle'a taşın"], ['Step 1 of 3 · your Instagram name', 'Schritt 1 von 3 · dein Instagram-Name', 'Adım 1/3 · Instagram adın'], ['Instagram username', 'Instagram-Benutzername', 'Instagram kullanıcı adı'],
['This name will float above your character.', 'Dieser Name schwebt über deiner Figur.', 'Bu isim karakterinin üstünde görünecek.'], ['Continue', 'Weiter', 'Devam'], ['Use letters, numbers, dots and underscores (max 30).', 'Nutze Buchstaben, Zahlen, Punkte und Unterstriche (max. 30).', 'Harf, rakam, nokta ve alt çizgi kullan (en fazla 30).'],
['Pick your job', 'Wähle deinen Beruf', 'Mesleğini seç'], ["If your workplace isn't built yet, you'll help on the construction sites until it opens.", 'Ist dein Arbeitsplatz noch nicht gebaut, hilfst du auf den Baustellen, bis er öffnet.', 'İş yerin henüz yapılmadıysa, açılana kadar inşaatlarda yardım edersin.'],
['Before you board', 'Bevor du einsteigst', 'Trene binmeden önce'], ['Get my boarding code', 'Meinen Boarding-Code holen', 'Biniş kodumu al'], ['You can leave any time: DM “leave” to @tiny.isle.', 'Du kannst jederzeit gehen: Schick @tiny.isle „leave“ per DM.', "İstediğin zaman ayrılabilirsin: @tiny.isle'a DM'den “leave” yaz."],
['Your boarding code', 'Dein Boarding-Code', 'Biniş kodun'], ['Getting a seat on the train…', 'Platz im Zug wird reserviert…', 'Trende yer ayrılıyor…'], ['Could not get a code', 'Kein Code erhalten', 'Kod alınamadı'], ['Please try again in a minute.', 'Bitte versuch es in einer Minute nochmal.', 'Lütfen bir dakika sonra tekrar dene.'], ['Try again', 'Nochmal', 'Tekrar dene'],
['Send this code to @tiny.isle in a DM', 'Schick diesen Code per DM an @tiny.isle', "Bu kodu @tiny.isle'a DM'den gönder"], ['Copy code', 'Code kopieren', 'Kodu kopyala'], ['Open Instagram', 'Instagram öffnen', "Instagram'ı aç"], ['Code copied', 'Code kopiert', 'Kod kopyalandı'],
['After your DM, @tiny.isle replies with your private island key.', 'Nach deiner DM antwortet @tiny.isle mit deinem privaten Inselschlüssel.', "DM'inden sonra @tiny.isle sana özel ada anahtarınla cevap verir."],
['Preview: watch yourself arrive', 'Vorschau: sieh dir deine Ankunft an', 'Önizleme: gelişini izle'], ['Your train is pulling in…', 'Dein Zug fährt ein…', 'Trenin geliyor…'],
['The preview runs on this device only. In the live game, your DM confirms that you follow @tiny.isle and puts you on the next train.', 'Die Vorschau läuft nur auf diesem Gerät. Im echten Spiel bestätigt deine DM, dass du @tiny.isle folgst, und setzt dich in den nächsten Zug.', "Önizleme sadece bu cihazda çalışır. Gerçek oyunda DM'in, @tiny.isle'ı takip ettiğini onaylar ve seni sonraki trene bindirir."],
// places & regions (generic ones get translated, brand-like names stay)
['Town Centre', 'Stadtzentrum', 'Şehir Merkezi'], ['Business District', 'Geschäftsviertel', 'İş Bölgesi'], ['West Garden Houses', 'Gartenhäuser West', 'Batı Bahçeli Evler'], ['North Apartments', 'Nord-Apartments', 'Kuzey Apartmanları'], ['East Towers', 'Osttürme', 'Doğu Kuleleri'],
['Airport', 'Flughafen', 'Havalimanı'], ['Zoo', 'Zoo', 'Hayvanat Bahçesi'], ['Fun Park', 'Freizeitpark', 'Lunapark'], ['Stadium', 'Stadion', 'Stadyum'], ['Train Station', 'Bahnhof', 'Tren İstasyonu'], ['Lighthouse', 'Leuchtturm', 'Deniz Feneri'],
['Town Square', 'Marktplatz', 'Kent Meydanı'], ['Welcome Camp', 'Willkommenscamp', 'Karşılama Kampı'], ['Tiny Isle Station', 'Bahnhof Tiny Isle', 'Tiny Isle İstasyonu'], ['Tiny Isle School', 'Schule Tiny Isle', 'Tiny Isle Okulu'], ['Island Hospital', 'Inselkrankenhaus', 'Ada Hastanesi'],
['Police Station', 'Polizeiwache', 'Karakol'], ['Fire Station', 'Feuerwache', 'İtfaiye'], ['Town Hall', 'Rathaus', 'Belediye Binası'], ['Fishing Harbor', 'Fischerhafen', 'Balıkçı Limanı'], ['Tiny Isle Stadium', 'Stadion Tiny Isle', 'Tiny Isle Stadyumu'],
['Art Museum', 'Kunstmuseum', 'Sanat Müzesi'], ['Tiny Isle Zoo', 'Zoo Tiny Isle', 'Tiny Isle Hayvanat Bahçesi'], ['Tiny Isle Airport', 'Flughafen Tiny Isle', 'Tiny Isle Havalimanı'], ['Election Stages', 'Wahlbühnen', 'Seçim Sahneleri'], ['Mango Farm', 'Mangofarm', 'Mango Çiftliği'],
['Corner Market', 'Eckladen', 'Köşe Bakkalı'], ['Seaside Fun Park', 'Freizeitpark am Meer', 'Sahil Lunaparkı'],
['the park', 'Park', 'park'], ['the beach', 'Strand', 'plaj'], ['the Town Square', 'Marktplatz', 'Kent Meydanı'], ['the square', 'Platz', 'meydan'], ['the mall', 'Einkaufszentrum', 'AVM'], ['the Fun Park', 'Freizeitpark', 'Lunapark'], ['the zoo', 'Zoo', 'hayvanat bahçesi'],
['Welcome Camp (new homes coming)', 'Willkommenscamp (neue Häuser kommen)', 'Karşılama Kampı (yeni evler geliyor)'], ['Tent at the Welcome Camp (house being built)', 'Zelt im Willkommenscamp (Haus wird gebaut)', 'Karşılama Kampı’nda çadır (ev yapılıyor)'],
// building card
['Detached house', 'Einfamilienhaus', 'Müstakil ev'], ['Apartment building', 'Mehrfamilienhaus', 'Apartman'], ['Residential tower', 'Wohnturm', 'Konut kulesi'], ['Shop', 'Laden', 'Dükkân'],
['Rooms', 'Zimmer', 'Oda'], ['Guests', 'Gäste', 'Misafir'], ['Free rooms', 'Freie Zimmer', 'Boş oda'], ['Open', 'Geöffnet', 'Açık'], ['Works here', 'Arbeitet hier', 'Burada çalışıyor'], ['Open · downtown', 'Geöffnet · Innenstadt', 'Açık · merkez'],
['Under construction', 'Im Bau', 'İnşaat hâlinde'], ['Open to everyone', 'Für alle offen', 'Herkese açık'], ['Lives here', 'Wohnt hier', 'Burada yaşıyor'], ['Total capacity', 'Kapazität', 'Toplam kapasite'], ['Living here', 'Wohnen hier', 'Burada yaşayan'], ['Free', 'Frei', 'Boş'],
['Construction sites', 'Baustellen', 'İnşaatlar'],
// shops (status words are lower-case, card titles capitalised)
['café', 'Café', 'kafe'], ['bakery', 'Bäckerei', 'fırın'], ['pizzeria', 'Pizzeria', 'pizzacı'], ['bookshop', 'Buchladen', 'kitapçı'], ['flower shop', 'Blumenladen', 'çiçekçi'], ['pharmacy', 'Apotheke', 'eczane'], ['burger bar', 'Burgerladen', 'burgerci'], ['gelato shop', 'Eisdiele', 'dondurmacı'],
['sushi bar', 'Sushi-Bar', 'suşici'], ['barber shop', 'Friseur', 'berber'], ['boutique', 'Boutique', 'butik'], ['diner', 'Diner', 'lokanta'], ['tea house', 'Teehaus', 'çay evi'], ['bike shop', 'Fahrradladen', 'bisikletçi'], ['toy shop', 'Spielzeugladen', 'oyuncakçı'], ['deli', 'Feinkostladen', 'şarküteri'],
['Bakery', 'Bäckerei', 'Fırın'], ['Pizzeria', 'Pizzeria', 'Pizzacı'], ['Bookshop', 'Buchladen', 'Kitapçı'], ['Flower shop', 'Blumenladen', 'Çiçekçi'], ['Pharmacy', 'Apotheke', 'Eczane'], ['Burger bar', 'Burgerladen', 'Burgerci'], ['Gelato shop', 'Eisdiele', 'Dondurmacı'],
['Sushi bar', 'Sushi-Bar', 'Suşici'], ['Barber shop', 'Friseur', 'Berber'], ['Boutique', 'Boutique', 'Butik'], ['Diner', 'Diner', 'Lokanta'], ['Tea house', 'Teehaus', 'Çay evi'], ['Bike shop', 'Fahrradladen', 'Bisikletçi'], ['Toy shop', 'Spielzeugladen', 'Oyuncakçı'], ['Deli', 'Feinkostladen', 'Şarküteri'],
['bakery stand', 'Bäckerstand', 'fırın tezgâhı'],
// jobs
['Builder', 'Bauarbeiter', 'İnşaatçı'], ['Lifeguard', 'Rettungsschwimmer', 'Cankurtaran'], ['Barista', 'Barista', 'Barista'], ['Baker', 'Bäcker', 'Fırıncı'], ['Chef', 'Koch', 'Aşçı'], ['Shopkeeper', 'Ladenbesitzer', 'Esnaf'], ['Teacher', 'Lehrer', 'Öğretmen'],
['Doctor', 'Arzt', 'Doktor'], ['Nurse', 'Pfleger', 'Hemşire'], ['Police Officer', 'Polizist', 'Polis'], ['Firefighter', 'Feuerwehrmann', 'İtfaiyeci'], ['Fisher', 'Fischer', 'Balıkçı'], ['Farmer', 'Bauer', 'Çiftçi'], ['Gardener', 'Gärtner', 'Bahçıvan'],
['Street Artist', 'Straßenkünstler', 'Sokak sanatçısı'], ['Musician', 'Musiker', 'Müzisyen'], ['Developer', 'Entwickler', 'Yazılımcı'], ['Designer', 'Designer', 'Tasarımcı'], ['Accountant', 'Buchhalter', 'Muhasebeci'], ['Lawyer', 'Anwalt', 'Avukat'], ['Marketer', 'Marketer', 'Pazarlamacı'],
['Journalist', 'Journalist', 'Gazeteci'], ['Photographer', 'Fotograf', 'Fotoğrafçı'], ['Banker', 'Banker', 'Bankacı'], ['Athlete', 'Sportler', 'Sporcu'], ['City Clerk', 'Stadtangestellter', 'Belediye memuru'], ['Train Conductor', 'Zugbegleiter', 'Kondüktör'], ['Influencer', 'Influencer', 'Influencer'],
['Shop Assistant', 'Verkäufer', 'Tezgâhtar'], ['Curator', 'Kurator', 'Küratör'], ['Veterinarian', 'Tierarzt', 'Veteriner'], ['Student', 'Student', 'Öğrenci'], ['Ride Operator', 'Fahrgeschäft-Betreiber', 'Lunapark operatörü'], ['Waiter', 'Kellner', 'Garson'], ['Zookeeper', 'Tierpfleger', 'Hayvan bakıcısı'],
['Hotel Concierge', 'Hotel-Concierge', 'Otel resepsiyonisti'], ['Pilot', 'Pilot', 'Pilot'], ['Flight Attendant', 'Flugbegleiter', 'Kabin memuru'], ['Plumber', 'Klempner', 'Tesisatçı'], ['Electrician', 'Elektriker', 'Elektrikçi'], ['Security Guard', 'Wachmann', 'Güvenlik görevlisi'], ['News Anchor', 'Nachrichtensprecher', 'Haber spikeri'],
// daily life statuses
['Arriving on the next train', 'Kommt mit dem nächsten Zug', 'Sonraki trenle geliyor'], ['Just arrived on the train!', 'Gerade mit dem Zug angekommen!', 'Trenle yeni geldi!'], ['Walking to work', 'Auf dem Weg zur Arbeit', 'İşe yürüyor'], ['Building the island', 'Baut die Insel', 'Adayı inşa ediyor'],
['On patrol', 'Auf Streife', 'Devriyede'], ['On duty at the lifeguard tower', 'Im Dienst am Rettungsturm', 'Cankurtaran kulesinde görevde'], ['Playing guitar on the square', 'Spielt Gitarre auf dem Platz', 'Meydanda gitar çalıyor'], ['Painting on the square', 'Malt auf dem Platz', 'Meydanda resim yapıyor'],
['Taking photos', 'Macht Fotos', 'Fotoğraf çekiyor'], ['Filming a beach reel', 'Dreht ein Strand-Reel', 'Plajda reels çekiyor'], ['Fishing at the harbor', 'Angelt am Hafen', 'Limanda balık tutuyor'], ['Watering the flowers', 'Gießt die Blumen', 'Çiçekleri suluyor'], ['Training at the stadium', 'Trainiert im Stadion', 'Stadyumda antrenman yapıyor'],
['Working in the fields', 'Arbeitet auf dem Feld', 'Tarlada çalışıyor'], ['Giving a rally speech on stage', 'Hält eine Rede auf der Bühne', 'Sahnede miting konuşması yapıyor'], ['Having a coffee at a café', 'Trinkt einen Kaffee im Café', 'Kafede kahve içiyor'], ['Out for a run', 'Joggt', 'Koşuya çıkmış'], ['Walking the dog', 'Geht mit dem Hund', 'Köpeği gezdiriyor'],
['Fishing on the pier', 'Angelt am Pier', 'İskelede balık tutuyor'], ['Playing beach volleyball', 'Spielt Beachvolleyball', 'Plaj voleybolu oynuyor'], ['Shopping downtown', 'Shoppt in der Innenstadt', 'Merkezde alışveriş yapıyor'], ['Queueing for ice cream', 'Steht für Eis an', 'Dondurma sırasında'], ['Eating ice cream', 'Isst ein Eis', 'Dondurma yiyor'],
['Reading on a park bench', 'Liest auf einer Parkbank', 'Park bankında kitap okuyor'], ['Listening to the street musician', 'Hört dem Straßenmusiker zu', 'Sokak müzisyenini dinliyor'], ['Swimming at Sunny Beach', 'Schwimmt am Sunny Beach', "Sunny Beach'te yüzüyor"], ['Sunbathing at Sunny Beach', 'Sonnt sich am Sunny Beach', "Sunny Beach'te güneşleniyor"], ['Walking home', 'Geht nach Hause', 'Eve yürüyor'],
['walk the dog', 'mit dem Hund raus', 'köpeği gezdirmek'], ['go fishing', 'angeln gehen', 'balığa çıkmak'], ['play volleyball', 'Volleyball spielen', 'voleybol oynamak'], ['go shopping', 'shoppen gehen', 'alışverişe çıkmak'], ['get ice cream', 'Eis holen', 'dondurma almak'],
// ambient bubbles
['Lovely day!', 'Schöner Tag!', 'Ne güzel gün!'], ['Did you see that?', 'Hast du das gesehen?', 'Bunu gördün mü?'], ['Haha!', 'Haha!', 'Haha!'], ['No way!', 'Echt jetzt!', 'Olamaz!'], ['Same here.', 'Ich auch.', 'Bende de.'], ['Who built that?', 'Wer hat das gebaut?', 'Bunu kim yaptı?'], ['I love this island.', 'Ich liebe diese Insel.', 'Bu adayı seviyorum.'],
['Coffee later?', 'Später Kaffee?', 'Sonra kahve?'], ['Seriously?!', 'Im Ernst?!', 'Ciddi misin?!'], ['Classic.', 'Typisch.', 'Klasik.'], ['Ha!', 'Ha!', 'Ha!'], ['Totally.', 'Total.', 'Kesinlikle.'], ['Wait, what?', 'Moment, was?', 'Dur, ne?'], ["Let's go to the beach!", 'Ab an den Strand!', 'Hadi plaja gidelim!'], ['Hi guys!', 'Hi Leute!', 'Selam millet!'], ['Got one!', 'Einer hat angebissen!', 'Yakaladım!'],
// story roles: statuses
['Watching what happened', 'Schaut, was passiert ist', 'Ne olduğuna bakıyor'], ['Watching the fire', 'Schaut dem Feuer zu', 'Yangını izliyor'], ['Fighting the fire', 'Löscht das Feuer', 'Yangınla savaşıyor'], ['Watching the water show', 'Schaut der Wassershow zu', 'Su gösterisini izliyor'], ['Fixing the burst pipe', 'Repariert das geplatzte Rohr', 'Patlayan boruyu tamir ediyor'],
['Watching the rescue', 'Schaut der Rettung zu', 'Kurtarmayı izliyor'], ['Queueing for bread', 'Steht für Brot an', 'Ekmek sırasında'], ['Fighting in the bread queue!', 'Streit in der Brotschlange!', 'Ekmek sırasında kavga!'], ['Watching the sunset on the pier', 'Schaut den Sonnenuntergang am Pier', 'İskelede gün batımını izliyor'], ['Pushed into the sea!', 'Ins Meer geschubst!', 'Denize itildi!'],
['Being rescued', 'Wird gerettet', 'Kurtarılıyor'], ['Saved by the lifeguard', 'Vom Rettungsschwimmer gerettet', 'Cankurtaran kurtardı'], ['Sneaking around the pier…', 'Schleicht um den Pier…', 'İskelede sinsi sinsi dolaşıyor…'], ['Community service: sweeping the square', 'Sozialstunden: fegt den Platz', 'Kamu hizmeti: meydanı süpürüyor'], ['Saving a swimmer', 'Rettet einen Schwimmer', 'Bir yüzücüyü kurtarıyor'],
['Supervising community service', 'Beaufsichtigt Sozialstunden', 'Kamu hizmetini denetliyor'], ['Community service: sweeping the square (3 days)', 'Sozialstunden: fegt den Platz (3 Tage)', 'Kamu hizmeti: meydanı süpürüyor (3 gün)'], ['Community service for 3 days (the pier incident)', '3 Tage Sozialstunden (der Pier-Vorfall)', '3 gün kamu hizmeti (iskele olayı)'],
['Watching the hospital drama', 'Schaut dem Krankenhaus-Drama zu', 'Hastane dramasını izliyor'], ['Waiting at the hospital', 'Wartet im Krankenhaus', 'Hastanede bekliyor'], ['Knocked down… by the doctor', 'Umgehauen… vom Arzt', 'Yere serildi… doktor tarafından'], ['Arguing with a patient', 'Streitet mit einem Patienten', 'Bir hastayla tartışıyor'], ['Punching a patient!', 'Schlägt einen Patienten!', 'Hastaya yumruk atıyor!'],
['Under arrest', 'Festgenommen', 'Gözaltında'], ['In the back of a police car', 'Hinten im Polizeiauto', 'Polis arabasının arkasında'], ['Helping the patient', 'Hilft dem Patienten', 'Hastaya yardım ediyor'], ['Making an arrest', 'Nimmt jemanden fest', 'Gözaltına alıyor'],
['Suspended from the hospital (2 days)', 'Im Krankenhaus suspendiert (2 Tage)', 'Hastaneden uzaklaştırıldı (2 gün)'], ['Suspended from the hospital for 2 days', '2 Tage im Krankenhaus suspendiert', '2 gün hastaneden uzaklaştırıldı'],
['Watching Island News on the big screen', 'Schaut Island News auf der Großleinwand', 'Dev ekranda Island News izliyor'], ['On a secret date', 'Bei einem heimlichen Date', 'Gizli bir randevuda'], ['Night patrol', 'Nachtstreife', 'Gece devriyesi'], ['Presenting Island News', 'Moderiert Island News', 'Island News’i sunuyor'],
['House arrest (caught at the zoo)', 'Hausarrest (im Zoo erwischt)', 'Ev hapsi (hayvanat bahçesinde yakalandı)'], ['House arrest (caught at the park)', 'Hausarrest (im Park erwischt)', 'Ev hapsi (parkta yakalandı)'], ['House arrest for 3 days (the zoo kiss)', '3 Tage Hausarrest (der Zoo-Kuss)', '3 gün ev hapsi (hayvanat bahçesi öpücüğü)'],
['Waiting for a delayed flight', 'Wartet auf einen verspäteten Flug', 'Rötarlı uçuşu bekliyor'], ["Still asleep… the alarm didn't ring", 'Schläft noch… der Wecker hat nicht geklingelt', 'Hâlâ uyuyor… alarm çalmadı'], ['Running to the airport!', 'Rennt zum Flughafen!', 'Havalimanına koşuyor!'], ['Waiting at the gate', 'Wartet am Gate', 'Kapıda bekliyor'],
['No salary this month (overslept)', 'Kein Gehalt diesen Monat (verschlafen)', 'Bu ay maaş yok (uyuyakaldı)'], ['Out on the street in the blackout', 'Beim Stromausfall auf der Straße', 'Elektrik kesintisinde sokakta'], ['Fixing the blackout', 'Behebt den Stromausfall', 'Elektrik kesintisini gideriyor'],
['Watching the cat rescue', 'Schaut der Katzenrettung zu', 'Kedi kurtarmayı izliyor'], ['Rescuing a cat', 'Rettet eine Katze', 'Bir kediyi kurtarıyor'], ['Going for a swim…', 'Geht schwimmen…', 'Yüzmeye gidiyor…'], ['At the medal ceremony', 'Bei der Medaillenverleihung', 'Madalya töreninde'], ['Giving a medal', 'Verleiht eine Medaille', 'Madalya veriyor'],
['Medal for bravery 🏅', 'Tapferkeitsmedaille 🏅', 'Cesaret madalyası 🏅'], ['Watching the car crash', 'Schaut dem Autounfall zu', 'Kazayı izliyor'], ['Arguing after a car crash', 'Streitet nach einem Unfall', 'Kazadan sonra tartışıyor'], ['Writing two tickets', 'Schreibt zwei Strafzettel', 'İki ceza yazıyor'],
['Swimming', 'Schwimmt', 'Yüzüyor'], ['Running from a SHARK!', 'Flieht vor einem HAI!', 'KÖPEKBALIĞINDAN kaçıyor!'], ['Shark watching', 'Hai-Beobachtung', 'Köpekbalığı izliyor'], ['Shark alert!', 'Hai-Alarm!', 'Köpekbalığı alarmı!'], ['At the surprise concert on the square', 'Beim Überraschungskonzert auf dem Platz', 'Meydandaki sürpriz konserde'],
['Playing a surprise concert', 'Spielt ein Überraschungskonzert', 'Sürpriz konser veriyor'], ['Singing at the surprise concert', 'Singt beim Überraschungskonzert', 'Sürpriz konserde şarkı söylüyor'], ['Enjoying an ice cream', 'Genießt ein Eis', 'Dondurmanın tadını çıkarıyor'], ['Chasing their dog!', 'Jagt dem Hund hinterher!', 'Köpeğinin peşinden koşuyor!'],
['Slipped on a banana', 'Auf einer Banane ausgerutscht', 'Muza basıp kaydı'], ['Helping someone up', 'Hilft jemandem auf', 'Birini kaldırıyor'], ['Proposing!', 'Macht einen Antrag!', 'Evlenme teklif ediyor!'], ['Just got engaged!', 'Gerade verlobt!', 'Yeni nişanlandı!'], ["Running over to see what's happening", 'Rennt hin, um zu sehen, was los ist', 'Ne olduğunu görmeye koşuyor'],
['putting out the fire', 'das Löschen des Feuers', 'yangını söndürmek'], ['stopping the flood', 'das Stoppen der Flut', 'su baskınını durdurmak'], ['the pier rescue', 'die Rettung am Pier', 'iskele kurtarması'], ['the hospital arrest', 'die Festnahme im Krankenhaus', 'hastanedeki gözaltı'], ['catching the zoo sneakers', 'das Erwischen der Zoo-Schleicher', 'hayvanat bahçesine gizlice girenleri yakalamak'],
['ending the blackout', 'das Ende des Stromausfalls', 'elektrik kesintisini bitirmek'], ['the cat rescue', 'die Katzenrettung', 'kedi kurtarma'], ['a beach rescue', 'eine Strandrettung', 'plaj kurtarması'],
// story bubbles
['Oh no!', 'Oh nein!', 'Eyvah!'], ['Is everyone out?!', 'Sind alle draußen?!', 'Herkes çıktı mı?!'], ['FIRE!', 'FEUER!', 'YANGIN!'], ['Call 112!', 'Ruf die 112!', '112’yi ara!'], ['Go go go!', 'Los, los, los!', 'Hadi hadi hadi!'], ['Look at that smoke…', 'Schau dir den Rauch an…', 'Şu dumana bak…'], ['My café is next door!', 'Mein Café ist nebenan!', 'Kafem hemen yanda!'],
['Heroes!', 'Helden!', 'Kahramanlar!'], ['Bravo!', 'Bravo!', 'Bravo!'], ['Phew…', 'Puh…', 'Oh be…'], ['FIRE!!!', 'FEUER!!!', 'YANGIN!!!'], ['Call the fire brigade!', 'Ruft die Feuerwehr!', 'İtfaiyeyi arayın!'], ['Thank you!!', 'Danke!!', 'Teşekkürler!!'], ['Water ON!', 'Wasser MARSCH!', 'Su AÇ!'], ['All clear!', 'Alles klar!', 'Tehlike geçti!'],
['A fountain?!', 'Ein Springbrunnen?!', 'Fıskiye mi bu?!'], ['Free shower!', 'Gratis-Dusche!', 'Bedava duş!'], ["That's a lot of water.", 'Das ist viel Wasser.', 'Bu çok su.'], ['Fixed!', 'Repariert!', 'Tamir edildi!'], ['Nice!', 'Super!', 'Süper!'], ['The toilets are closed?!', 'Die Toiletten sind zu?!', 'Tuvaletler kapalı mı?!'],
['My shoes!!', 'Meine Schuhe!!', 'Ayakkabılarım!!'], ["Who's fixing this?", 'Wer repariert das?', 'Bunu kim tamir edecek?'], ['I just washed my hair…', 'Ich hab mir gerade die Haare gewaschen…', 'Saçımı daha yeni yıkamıştım…'], ['Finally!!', 'Endlich!!', 'Sonunda!!'], ['Almost…', 'Fast…', 'Az kaldı…'],
['Someone fell in!', 'Jemand ist reingefallen!', 'Biri düştü!'], ['Lifeguard!!', 'Rettungsschwimmer!!', 'Cankurtaran!!'], ['Did you see that?!', 'Hast du das gesehen?!', 'Gördün mü bunu?!'], ['Phew!', 'Puh!', 'Oh be!'], ["No you weren't!", 'Nein, warst du nicht!', 'Hayır değildin!'], ['Back off!', 'Weg da!', 'Çekil!'], ['What a sunset…', 'Was für ein Sonnenuntergang…', 'Ne gün batımı…'],
['AAAH!', 'AAAH!', 'AAAH!'], ['Drowning! Help!', 'Ich ertrinke! Hilfe!', 'Boğuluyorum! İmdat!'], ['HELP!!', 'HILFE!!', 'İMDAT!!'], ['Who PUSHED me?!', 'Wer hat mich GESCHUBST?!', 'Beni kim İTTİ?!'], ['Hey! I was here first!', 'Hey! Ich war zuerst da!', 'Hey! Önce ben gelmiştim!'], ['Ouch!', 'Autsch!', 'Ay!'], ["You'll regret this…", 'Das wirst du bereuen…', 'Pişman olacaksın…'],
['Oops.', 'Hoppla.', 'Hoppala.'], ['It was an accident!', 'Das war ein Unfall!', 'Kazaydı!'], ['Hold on!', 'Halt dich fest!', 'Dayan!'], ['Breathe!', 'Atme!', 'Nefes al!'], ['Sweep it ALL.', 'ALLES fegen.', 'HEPSİNİ süpür.'], ['Whoa!', 'Wow!', 'Vay!'], ['Stop it!', 'Hört auf!', 'Kesin şunu!'], ["It's just bread!", 'Es ist nur Brot!', 'Alt tarafı ekmek!'],
['The DOCTOR?!', 'Der ARZT?!', 'DOKTOR mu?!'], ['Is this a TV show?', 'Ist das eine TV-Show?', 'Bu bir dizi mi?'], ['Call the police!', 'Ruft die Polizei!', 'Polisi arayın!'], ['Arrested!', 'Festgenommen!', 'Gözaltına alındı!'], ['Wow.', 'Wow.', 'Vay.'], ["Didn't see that coming.", 'Damit hat keiner gerechnet.', 'Bunu beklemiyordum.'],
["Doctor, I've waited 3 hours!", 'Herr Doktor, ich warte seit 3 Stunden!', 'Doktor, 3 saattir bekliyorum!'], ["I'm IN the line!", 'Ich STEHE doch an!', 'SIRADAYIM ama!'], ['Ow!', 'Au!', 'Ah!'], ['Best hospital ever.', 'Bestes Krankenhaus der Welt.', 'Harika hastane.'], ['Get in line like everyone else!', 'Stell dich an wie alle anderen!', 'Herkes gibi sıraya gir!'],
["That's IT!", 'Jetzt REICHT’S!', 'YETER ama!'], ['He started it!', 'Er hat angefangen!', 'O başlattı!'], ['But he started it!', 'Aber er hat angefangen!', 'Ama o başlattı!'], ['Stay still!', 'Nicht bewegen!', 'Kıpırdama!'], ['Doctor! Hands behind your back.', 'Herr Doktor! Hände auf den Rücken.', 'Doktor! Eller arkaya.'],
['NO WAY!', 'NIEMALS!', 'OLAMAZ!'], ['At the ZOO?', 'Im ZOO?', 'Hayvanat bahçesinde mi?'], ['I knew it!', 'Wusste ich’s doch!', 'Biliyordum!'], ['Uh oh.', 'Oh oh.', 'Eyvah.'], ['RUN!', 'LAUF!', 'KAÇ!'], ['HEY! The zoo is closed!', 'HEY! Der Zoo ist geschlossen!', 'HEY! Hayvanat bahçesi kapalı!'], ['Come back here!', 'Komm sofort zurück!', 'Buraya gel!'],
['Breaking news…', 'Eilmeldung…', 'Son dakika…'], ['Caught on camera!', 'Von der Kamera erwischt!', 'Kameraya yakalandı!'], ['SECRET KISS AT THE ZOO!', 'HEIMLICHER KUSS IM ZOO!', 'HAYVANAT BAHÇESİNDE GİZLİ ÖPÜCÜK!'], ['So bored…', 'So langweilig…', 'Çok sıkıldım…'], ['Worth it.', 'Hat sich gelohnt.', 'Değdi.'],
['Where is the pilot?', 'Wo ist der Pilot?', 'Pilot nerede?'], ['We were supposed to leave at 9!', 'Wir sollten um 9 starten!', "9'da kalkacaktık!"], ['Unbelievable.', 'Unglaublich.', 'İnanılmaz.'], ['I have a meeting!', 'Ich hab ein Meeting!', 'Toplantım var!'], ['FINALLY!', 'ENDLICH!', 'SONUNDA!'], ['MY ALARM!!!', 'MEIN WECKER!!!', 'ALARMIM!!!'],
['Sorry! Sorry!', 'Sorry! Sorry!', 'Pardon! Pardon!'], ['The pilot is… on the way.', 'Der Pilot ist… unterwegs.', 'Pilot… yolda.'], ['Who turned off the lights?', 'Wer hat das Licht ausgemacht?', 'Işıkları kim kapattı?'], ['My fridge!!', 'Mein Kühlschrank!!', 'Buzdolabım!!'], ['I was in the shower…', 'Ich war unter der Dusche…', 'Duştaydım…'],
['Wifi is DOWN!', 'Das WLAN ist WEG!', 'İnternet GİTTİ!'], ['Spooky.', 'Gruselig.', 'Ürkütücü.'], ['YAY!', 'JUHU!', 'YAŞASIN!'], ['Light!!', 'Licht!!', 'Işık!!'], ['Who chewed this cable?!', 'Wer hat dieses Kabel angeknabbert?!', 'Bu kabloyu kim kemirdi?!'], ['There you go!', 'Bitte schön!', 'İşte oldu!'],
['Poor kitty!', 'Arme Mieze!', 'Zavallı kedicik!'], ['How did it get up there?', 'Wie ist sie da raufgekommen?', 'Oraya nasıl çıktı?'], ['Aww!', 'Ohh!', 'Ayy!'], ['Hero!', 'Held!', 'Kahraman!'], ['My cat is stuck in a tree!', 'Meine Katze steckt im Baum fest!', 'Kedim ağaçta mahsur kaldı!'], ['Whiskers! Come down!', 'Whiskers! Komm runter!', 'Pamuk! İn aşağı!'],
['Be careful!', 'Pass auf!', 'Dikkat et!'], ['Got you!', 'Hab dich!', 'Yakaladım seni!'], ["Someone's drowning!", 'Jemand ertrinkt!', 'Biri boğuluyor!'], ['HELP!', 'HILFE!', 'İMDAT!'], ['Thank you!', 'Danke!', 'Teşekkürler!'], ['All good!', 'Alles gut!', 'Her şey yolunda!'], ['Speech!', 'Rede!', 'Konuşma!'],
['Just doing my job.', 'Ich mache nur meinen Job.', 'Sadece işimi yaptım.'], ['Did they not see each other?', 'Haben die sich nicht gesehen?', 'Birbirlerini görmediler mi?'], ['My insurance guy is here somewhere.', 'Mein Versicherungsmensch ist hier irgendwo.', 'Sigortacım buralarda bir yerde.'], ["You didn't stop!", 'Du hast nicht angehalten!', 'Durmadın!'],
["YOU didn't stop!", 'DU hast nicht angehalten!', 'Asıl SEN durmadın!'], ['Both of you. Ticket.', 'Ihr beide. Strafzettel.', 'İkiniz de. Ceza.'], ['SHARK!!!', 'HAI!!!', 'KÖPEKBALIĞI!!!'], ['Haha…', 'Haha…', 'Haha…'], ['Look at the fin!', 'Schau, die Flosse!', 'Şu yüzgece bak!'], ['OUT OF THE WATER!', 'RAUS AUS DEM WASSER!', 'SUDAN ÇIKIN!'],
["It's just Dolly the dolphin.", 'Das ist nur Dolly, der Delfin.', 'Bu sadece yunus Dolly.'], ['WOOO!', 'WUUU!', 'WUUU!'], ['Encore!', 'Zugabe!', 'Bir daha!'], ['I love this song!', 'Ich liebe dieses Lied!', 'Bu şarkıya bayılıyorum!'], ['Hello Tiny Isle!!', 'Hallo Tiny Isle!!', 'Merhaba Tiny Isle!!'], ['MY ICE CREAM!!', 'MEIN EIS!!', 'DONDURMAM!!'],
['Not again…', 'Nicht schon wieder…', 'Yine mi…'], ['Come back, Biscuit!', 'Komm zurück, Biscuit!', 'Geri gel, Bisküvi!'], ['BISCUIT!!', 'BISCUIT!!', 'BİSKÜVİ!!'], ['OUCH!', 'AUTSCH!', 'AY!'], ['Who leaves a banana here?!', 'Wer lässt hier eine Banane liegen?!', 'Buraya muz kabuğunu kim attı?!'], ['You okay?', 'Alles okay?', 'İyi misin?'],
['Awww!', 'Ohhh!', 'Ayyy!'], ['Congrats!', 'Glückwunsch!', 'Tebrikler!'], ['Will you marry me?', 'Willst du mich heiraten?', 'Benimle evlenir misin?'], ['YES!!!', 'JA!!!', 'EVET!!!'],
// gossip
['Did you see the fire?!', 'Hast du das Feuer gesehen?!', 'Yangını gördün mü?!'], ['Town Hall flooded, haha', 'Rathaus unter Wasser, haha', 'Belediye sular altında, haha'], ['Over BREAD?!', 'Wegen BROT?!', 'EKMEK yüzünden mi?!'], ['Never going to that hospital again.', 'Nie wieder in dieses Krankenhaus.', 'O hastaneye bir daha gitmem.'], ['Did you watch the news?', 'Hast du die Nachrichten gesehen?', 'Haberleri izledin mi?'],
['The pilot overslept, lol', 'Der Pilot hat verschlafen, lol', 'Pilot uyuyakalmış, lol'], ['No salary for him!', 'Kein Gehalt für ihn!', 'Ona maaş yok!'], ['My fridge is ruined.', 'Mein Kühlschrank ist hin.', 'Buzdolabım bozuldu.'], ['Blackout again?', 'Schon wieder Stromausfall?', 'Yine mi elektrik kesildi?'], ['That cat is famous now.', 'Die Katze ist jetzt berühmt.', 'O kedi artık ünlü.'],
['Two cars, one crossing…', 'Zwei Autos, eine Kreuzung…', 'İki araba, bir kavşak…'], ['It was a DOLPHIN.', 'Es war ein DELFIN.', 'YUNUSMUŞ.'], ["I wasn't scared.", 'Ich hatte keine Angst.', 'Ben korkmadım.'], ['Best concert ever!', 'Bestes Konzert ever!', 'Gelmiş geçmiş en iyi konser!'], ['Crazy day!', 'Verrückter Tag!', 'Çılgın bir gün!'],
// news screen
['BREAKING NEWS', 'EILMELDUNG', 'SON DAKİKA'], ['ISLAND NEWS', 'INSEL-NEWS', 'ADA HABERLERİ'], ['Island News', 'Insel-News', 'Ada Haberleri'], ['Good morning, Tiny Isle', 'Guten Morgen, Tiny Isle', 'Günaydın Tiny Isle'], ['Population', 'Einwohner', 'Nüfus'], ['Next train 21:00 · follow', 'Nächster Zug 21:00 · folge', 'Sonraki tren 21:00 · takip et:'], ['en-GB', 'de-DE', 'tr-TR'],
];

// ---------- patterns: [regex, Deutsch, Türkçe]; {n} = group as is, {tn} = group translated ----------
const N = '([\\d.,]+)', U = '(@[\\w.]+|them)';
const PW = [
[`(residents?) · ${N} waiting`, 'Einwohner · {2} warten', 'sakin · {2} bekliyor'],
['Year (\\d+) · Month (\\d+)', 'Jahr {1} · Monat {2}', 'Yıl {1} · Ay {2}'], ['Day (\\d+) · (\\d\\d:\\d\\d)', 'Tag {1} · {2}', '{1}. gün · {2}'],
['in (\\d+)h (\\d+)m', 'in {1} Std. {2} Min.', '{1} sa {2} dk sonra'], ['in (\\d+) min', 'in {1} Min.', '{1} dk sonra'], ['Next train (\\d\\d:\\d\\d)', 'Nächster Zug {1}', 'Sonraki tren {1}'],
[`${N} on board`, '{1} an Bord', '{1} kişi trende'], [`${N} new residents?!`, '{1} neue Einwohner!', '{1} yeni sakin!'], ['Island day (\\d+)', 'Inseltag {1}', 'Ada günü {1}'], [`${N} residents?`, '{1} Einwohner', '{1} sakin'],
['Replay · (\\d\\d:\\d\\d)', 'Wiederholung · {1}', 'Tekrar · {1}'], [`${N} residents? · ${N} homes? built`, '{1} Einwohner · {2} Häuser fertig', '{1} sakin · {2} ev yapıldı'], [`at ${N} residents`, 'ab {1} Einwohnern', '{1} sakinde'],
[`${N} comments?`, '{1} Kommentare', '{1} yorum'], ['(\\d+)\\. (.+)', '{1}. {t2}', '{1}. {t2}'], [`🔒 at ${N} residents`, '🔒 ab {1} Einwohnern', '🔒 {1} sakinde'],
[`(.+) opens at ${N} residents\\.`, '{t1} öffnet ab {2} Einwohnern.', '{t1}, {2} sakinde açılıyor.'], ["(.+) isn't built yet\\. It grows as more people move in\\.", '{t1} ist noch nicht gebaut. Das kommt, wenn mehr Leute einziehen.', '{t1} henüz yapılmadı. Daha çok kişi taşındıkça gelecek.'],
[`Unlocks at ${N} residents`, 'Ab {1} Einwohnern', '{1} sakinde açılıyor'], ['Under construction · (\\d+)%', 'Im Bau · {1} %', 'İnşaat · %{1}'], ['(.+) · under construction (\\d+)%', '{1} · im Bau {2} %', '{1} · inşaat %{2}'],
['Voting closes in (\\d+)d (\\d+)h', 'Wahl endet in {1} T. {2} Std.', 'Oylamanın bitmesine {1} g {2} sa'], ['Mayor of Tiny Isle: (@[\\w.]+)', 'Neues Stadtoberhaupt von Tiny Isle: {1}', 'Tiny Isle belediye başkanı: {1}'],
[`When the island reaches ${N} people, three residents are drawn at random as candidates\\. Each leads a party and holds rallies every evening for a week\\. Your character goes to the rally of the party you vote for\\.`,
 'Wenn die Insel {1} Einwohner hat, werden drei zufällig als Kandidaten gezogen. Jeder führt eine Partei und hält eine Woche lang jeden Abend Kundgebungen. Deine Figur geht zur Kundgebung der Partei, die du wählst.',
 'Ada {1} kişiye ulaştığında üç sakin rastgele aday seçilir. Her biri bir partiyi yönetir ve bir hafta boyunca her akşam miting yapar. Karakterin oy verdiğin partinin mitingine gider.'],
['Rallies at (.+), every evening 17:00–21:00', 'Kundgebung: {t1}, jeden Abend 17:00–21:00', 'Miting: {t1}, her akşam 17:00–21:00'],
['Next big story in about (\\d+) min', 'Nächste große Geschichte in etwa {1} Min.', 'Sonraki büyük hikâye yaklaşık {1} dk sonra'], ['Next big story in about (\\d+) hours', 'Nächste große Geschichte in etwa {1} Std.', 'Sonraki büyük hikâye yaklaşık {1} saat sonra'],
['(\\d+) min ago', 'vor {1} Min.', '{1} dk önce'], ['(\\d+) h ago', 'vor {1} Std.', '{1} sa önce'],
['Step 2 of 3 · (@[\\w.]+)', 'Schritt 2 von 3 · {1}', 'Adım 2/3 · {1}'], ['Step 3 of 3 · (@[\\w.]+) · (.+)', 'Schritt 3 von 3 · {1} · {t2}', 'Adım 3/3 · {1} · {t2}'], ['(@[\\w.]+) · (.+)', '{1} · {t2}', '{1} · {t2}'],
['(@[\\w.]+) already lives here\\. Search for it to find your character\\.', '{1} wohnt schon hier. Such danach, um deine Figur zu finden.', '{1} zaten burada yaşıyor. Karakterini bulmak için ara.'],
['(@[\\w.]+) already lives on Tiny Isle\\. Search for it to find your character\\.', '{1} wohnt schon auf Tiny Isle. Such danach, um deine Figur zu finden.', "{1} zaten Tiny Isle'da yaşıyor. Karakterini bulmak için ara."],
['No resident called (.+)', 'Kein Einwohner namens {1}', '{1} adında sakin yok'], ['Vote failed: (.+)', 'Abstimmung fehlgeschlagen: {1}', 'Oy verilemedi: {1}'], ['Copy failed, write it down: (.+)', 'Kopieren fehlgeschlagen, schreib ihn auf: {1}', 'Kopyalanamadı, not al: {1}'],
['Board the (\\d\\d:\\d\\d) train tonight', 'Steig heute Abend in den {1}-Zug', 'Bu akşam {1} trenine bin'], ['(\\d+) hours of work', '{1} Stunden Arbeit', '{1} saat çalışma'], [`${N} people`, '{1} Personen', '{1} kişi'],
// engine statuses
['Helping build \\(until (.+) opens\\)', 'Hilft beim Bauen (bis {t1} öffnet)', 'İnşaata yardım ediyor ({t1} açılana kadar)'], ['Construction site \\(until (.+) opens\\)', 'Baustelle (bis {t1} öffnet)', 'Şantiye ({t1} açılana kadar)'],
['Working at the (.+)', 'Bei der Arbeit · {t1}', 'İşte · {t1}'], ['Working at (.+)', 'Bei der Arbeit · {t1}', 'İşte · {t1}'], ['The (.+) downtown', '{t1} · Innenstadt', '{t1} · merkez'],
['Going to the (.+) rally', 'Zur Kundgebung · {t1}', 'Mitinge gidiyor · {t1}'], ['Cheering at the (.+) rally', 'Jubelt bei der Kundgebung · {t1}', 'Mitingde tezahürat · {t1}'], ['Off to (.+)', 'Unterwegs · {t1}', 'Yolda · {t1}'],
['Chatting with friends at (.+)', 'Plaudert mit Freunden · {t1}', 'Arkadaşlarıyla sohbet · {t1}'], ['Hanging out at (.+)', 'Hängt ab · {t1}', 'Takılıyor · {t1}'],
['Tiny Isle Grand Hotel, room (\\d+)', 'Tiny Isle Grand Hotel, Zimmer {1}', 'Tiny Isle Grand Hotel, oda {1}'], ['(.+), flat (\\d+)', '{1}, Wohnung {2}', '{1}, daire {2}'],
['Getting a medal for (.+)', 'Bekommt eine Medaille für {t1}', 'Madalya alıyor: {t1}'], ['Flying flight TI-(\\d+)', 'Fliegt Flug TI-{1}', 'TI-{1} uçuşunu yapıyor'], ['Locked out of (.+)', 'Ausgesperrt · {t1}', 'Dışarıda kaldı · {t1}'],
['Is that (@[\\w.]+)\\?!', 'Ist das {1}?!', 'Bu {1} mi?!'], ['For bravery: (@[\\w.]+)!', 'Für Tapferkeit: {1}!', 'Cesaret madalyası: {1}!'],
[`${U} is a hero\\.`, '{1} ist ein Held.', '{1} bir kahraman.'], [`${U} pushed someone off the pier!`, '{1} hat jemanden vom Pier geschubst!', '{1} birini iskeleden itti!'], [`Dr\\. ${U}… arrested!`, 'Dr. {1}… festgenommen!', 'Dr. {1}… gözaltında!'],
[`${U} at the ZOO\\?!`, '{1} im ZOO?!', '{1} hayvanat bahçesinde mi?!'], [`${U} almost drowned!`, '{1} wäre fast ertrunken!', '{1} az kalsın boğuluyordu!'], [`${U} got a medal!`, '{1} hat eine Medaille!', '{1} madalya aldı!'],
];
const D = new Map(); for (const r of W) D.set(r[0], r[K]);
const PT = PW.map(r => [new RegExp('^' + r[0] + '$'), r[K]]);
const cache = new Map();
function tr1(s) {
  const t = s.trim(); if (!t || !/[A-Za-z]/.test(t)) return s;
  const v = D.get(t); if (v !== undefined) return s.replace(t, v);
  for (const [re, tpl] of PT) { const m = t.match(re); if (m) return s.replace(t, tpl.replace(/\{(t?)(\d)\}/g, (_, x, n) => x ? TT(m[+n]) : m[+n])); }
  return s;
}
function TT(s) { if (s == null) return s; s = String(s); let r = cache.get(s); if (r !== undefined) return r; r = tr1(s); if (cache.size < 6000) cache.set(s, r); return r; }
window.TT = TT;

// ---------- sentences with bold words or links: matched by their whole text ----------
const pv = '<a href="privacy.html" target="_blank" rel="noopener">', kv = '<a href="privacy.html#kvkk" target="_blank" rel="noopener">', rv = '<a href="privacy.html#riza" target="_blank" rel="noopener">';
const HB = [
['Follow @tiny.isle on Instagram and you move to this island under your own name.',
 'Folge <b>@tiny.isle</b> auf Instagram und du ziehst unter deinem eigenen Namen auf diese Insel.',
 "Instagram'da <b>@tiny.isle</b>'ı takip et, bu adaya kendi adınla taşın."],
['Follow @tiny.isle on Instagram', 'Folge <b>@tiny.isle</b> auf Instagram', "Instagram'da <b>@tiny.isle</b>'ı takip et"],
['After you DM your boarding code to @tiny.isle, you get a private link back. Open it on this phone and the island remembers you: your name glows, you can vote and send your character places.',
 'Wenn du deinen Boarding-Code per DM an <b>@tiny.isle</b> schickst, bekommst du einen privaten Link zurück. Öffne ihn auf diesem Handy und die Insel erkennt dich: Dein Name leuchtet, du kannst abstimmen und deine Figur losschicken.',
 "Biniş kodunu <b>@tiny.isle</b>'a DM'den gönderince sana özel bir link gelir. Onu bu telefonda aç, ada seni tanısın: adın parlar, oy verebilir ve karakterini istediğin yere gönderebilirsin."],
['Tiny Isle shows your Instagram username, the job you picked and what your character does on the island, here and in Tiny Isle videos on Instagram, TikTok and YouTube. Island stories are make-believe.',
 'Tiny Isle zeigt deinen <b>Instagram-Benutzernamen</b>, den <b>Beruf</b>, den du gewählt hast, und <b>was deine Figur</b> auf der Insel macht, hier und in Tiny-Isle-Videos auf Instagram, TikTok und YouTube. Die Inselgeschichten sind ausgedacht.',
 "Tiny Isle; <b>Instagram kullanıcı adını</b>, seçtiğin <b>mesleği</b> ve <b>karakterinin adada ne yaptığını</b> burada ve Instagram, TikTok, YouTube'daki Tiny Isle videolarında gösterir. Ada hikâyeleri kurgudur."],
['DM @tiny.isle “no stories” to stay out of stories, or “leave” to leave the island (your data is deleted 30 days later).',
 'Schick <b>@tiny.isle</b> per DM „no stories“, um aus den Geschichten rauszubleiben, oder „leave“, um die Insel zu verlassen (deine Daten werden 30 Tage später gelöscht).',
 "Hikâyelerde yer almak istemezsen <b>@tiny.isle</b>'a DM'den “no stories”, adadan ayrılmak için “leave” yaz (verilerin 30 gün sonra silinir)."],
['Your Instagram username, your job and what your character does on the island (including make-believe island stories) are shown publicly on this site and in Tiny Isle videos on Instagram, TikTok and YouTube. Our servers are in the EU, so your data is stored outside Türkiye.',
 'Dein <b>Instagram-Benutzername</b>, dein <b>Beruf</b> und <b>was deine Figur</b> auf der Insel macht (auch ausgedachte Inselgeschichten) werden öffentlich auf dieser Seite und in Tiny-Isle-Videos auf Instagram, TikTok und YouTube gezeigt. Unsere Server stehen in der EU.',
 "<b>Instagram kullanıcı adın</b>, <b>mesleğin</b> ve <b>karakterinin adada ne yaptığı</b> (kurgu ada hikâyeleri dâhil) bu sitede ve Instagram, TikTok, YouTube'daki Tiny Isle videolarında herkese açık gösterilir. Sunucularımız AB'de olduğu için verilerin Türkiye dışında saklanır."],
['I have read the Privacy Policy / KVKK Aydınlatma Metni and I agree to the Açık Rıza Metni. I am old enough to use Instagram.',
 `Ich habe die ${pv}Datenschutzerklärung</a> / ${kv}KVKK Aydınlatma Metni</a> gelesen und stimme dem ${rv}Açık Rıza Metni</a> zu. Ich bin alt genug für Instagram.`,
 `${pv}Gizlilik Politikası</a>'nı ve ${kv}KVKK Aydınlatma Metni</a>'ni okudum, ${rv}Açık Rıza Metni</a>'ni onaylıyorum. Instagram kullanacak yaştayım.`],
];
const HM = new Map(); for (const r of HB) HM.set(r[0], r[K]);
const norm = s => s.replace(/\s+/g, ' ').trim();
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CANVAS', 'svg', 'SVG']);
const ATTRS = ['placeholder', 'aria-label', 'title'];
function doEl(el) {
  if (el.id === 'labels' || el.closest && el.closest('#labels,[data-notr]')) return;
  if (el.children.length && el.children.length < 8 && !el.querySelector('div,button,input,li,p,h2,h3,ol')) { const h = HM.get(norm(el.textContent)); if (h !== undefined && el.dataset.tr !== '1') { el.innerHTML = h; el.dataset.tr = '1'; return; } }
  for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v) { const x = TT(v); if (x !== v) el.setAttribute(a, x); } }
}
function doText(n) { const p = n.parentElement; if (!p || SKIP.has(p.tagName) || p.closest('#labels,[data-notr]')) return; const v = n.nodeValue, x = TT(v); if (x !== v) n.nodeValue = x; }
function walk(root) {
  if (root.nodeType === 3) { doText(root); return; } if (root.nodeType !== 1 || SKIP.has(root.tagName) || root.id === 'labels') return;
  doEl(root); if (root.dataset && root.dataset.tr === '1') return;
  const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => (n.nodeType === 1 && (SKIP.has(n.tagName) || n.id === 'labels' || n.hasAttribute('data-notr'))) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  let n; const els = [], txt = []; while ((n = it.nextNode())) (n.nodeType === 1 ? els : txt).push(n);
  for (const e of els) doEl(e); for (const t of txt) if (t.isConnected) doText(t);
}
function start() {
  walk(document.body);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') doText(m.target); else if (m.type === 'attributes') doEl(m.target); else for (const a of m.addedNodes) walk(a.nodeType === 1 || a.nodeType === 3 ? a : document.createTextNode('')); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.title = L === 'de' ? 'Tiny Isle · Jeder Follower wohnt hier' : "Tiny Isle · Her takipçi burada yaşıyor";
}
if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

// ---------- story feed texts ----------
const de = K === 1;
const PL = s => TT(s); // place names
window.TI_SI = de ? {
  fire: { title: (i, H) => `Feuer: ${TT(i.p.name)} in der ${i.p.street}`, desc: (i, H) => `${H.name(i.cast.owner)} hat Rauch gerochen. Die Feuerwehrleute ${H.name(i.cast.f1)} und ${H.name(i.cast.f2)} haben gelöscht. Niemand wurde verletzt.` },
  pipe: { title: (i, H) => `Wasserrohrbruch: ${PL(H.civN(i.k))}`, desc: (i, H) => `Die Toiletten waren zu und ${H.name(i.cast.w0)} wurde klitschnass. Klempner ${H.name(i.cast.plumber)} hat es in unter einer Stunde repariert.` },
  feud: { title: () => 'Streit in der Brotschlange… und Rache am Pier', desc: (i, H) => `${H.name(i.cast.a)} und ${H.name(i.cast.b)} stritten sich um den ersten Platz am ${TT(i.p.name)}. Am Abend wurde ${H.name(i.cast.a)} vom Pier geschubst. Rettungsschwimmer ${H.name(i.cast.guard)} zog sie raus. ${H.name(i.cast.b)} muss 3 Tage den Platz fegen.`,
    chapters: (i, H) => [{ f: 0.15, t: `${H.name(i.cast.a)} gegen ${H.name(i.cast.b)} in der Brotschlange` }, { f: 8.75, t: `${H.name(i.cast.a)} vom Pier geschubst!` }, { f: 10.3, t: `${H.name(i.cast.b)} fegt den Platz` }] },
  doctor: { title: (i, H) => `Dr. ${H.name(i.cast.doc)} im Inselkrankenhaus festgenommen`, desc: (i, H) => `Ein Streit mit Patient ${H.name(i.cast.pat)} vor dem Krankenhaus. Polizist ${H.name(i.cast.cop)} nahm den Arzt fest. 2 Tage Suspendierung.` },
  kiss: { title: i => `Heimlicher Kuss im ${i.zoo ? 'Zoo' : 'Park'}, von der Kamera erwischt`, desc: (i, H) => `${H.name(i.cast.a)} und ${H.name(i.cast.b)} ${i.zoo ? 'schlichen nach Feierabend in den Zoo' : 'versteckten sich hinter den Palmen im Palm Park'}. Die Überwachungskamera hat alles gesehen. Island News brachte es am nächsten Morgen. Urteil: 3 Tage Hausarrest.`,
    chapters: () => [{ f: 0.1, t: 'Das heimliche Date' }, { f: 12.65, t: 'Eilmeldung auf der Großleinwand' }, { f: 13.7, t: 'Der Hausarrest beginnt' }] },
  pilot: { title: () => 'Der Pilot hat verschlafen', desc: (i, H) => `Flug TI-${i.flight} startete über eine Stunde zu spät. Pilot ${H.name(i.cast.pilot)} rannte den ganzen Weg zum Flughafen. Diesen Monat gibt es kein Gehalt.` },
  outage: { title: (i, H) => `Stromausfall in der ${H.street(true, Math.round((i.b.z + 20 - H.S.GMIN) / H.S.BS))}`, desc: (i, H) => `Das halbe Viertel war dunkel, alle kamen mit Handylampen raus. Elektriker ${H.name(i.cast.el)} fand ein angeknabbertes Kabel und brachte das Licht zurück.` },
  cat: { title: (i, H) => `Feuerwehrmann ${H.name(i.cast.ff)} hat eine Katze gerettet`, desc: (i, H) => `Die Katze von ${H.name(i.cast.owner)} saß ganz oben im höchsten Baum im Palm Park fest. Die Feuerwehr kam mit der Leiter.` },
  swim: { title: (i, H) => `${H.name(i.cast.v)} wäre am Sunny Beach fast ertrunken`, desc: (i, H) => `Rettungsschwimmer ${H.name(i.cast.g)} sprintete ins Meer und zog sie in Sekunden raus.` },
  medal: { title: (i, H) => `Tapferkeitsmedaille für ${H.name(i.cast.hero)}`, desc: (i, H) => `${i.isMayor ? 'Das Stadtoberhaupt' : 'Stadtangestellter ' + H.name(i.cast.mayor)} steckte sie vor dem Rathaus an, für ${TT(i.why)}.` },
  bump: { title: () => 'Blechschaden an der Main-Kreuzung', desc: (i, H) => `${H.name(i.cast.a)} und ${H.name(i.cast.b)} sagen beide, der andere hätte nicht angehalten.${i.cast.cop >= 0 ? ` Polizist ${H.name(i.cast.cop)} gab beiden einen Strafzettel.` : ''}` },
  shark: { title: () => 'Hai-Panik am Sunny Beach (es war ein Delfin)', desc: (i, H) => `Alle rannten schreiend aus dem Wasser. Rettungsschwimmer ${H.name(i.cast.g)} schaute durchs Fernglas: Es war Dolly, der freundliche Delfin der Insel.` },
  concert: { title: (i, H) => `${H.name(i.cast.m)} gab ein Überraschungskonzert`, desc: () => 'Die halbe Insel tanzte bis spät auf dem Marktplatz.' },
  seagull: { title: (i, H) => `Eine Möwe hat ${H.name(i.cast.v)} das Eis geklaut`, desc: () => 'Die Möwen von Tiny Isle schlagen wieder zu.' },
  dogrun: { title: (i, H) => `Der Hund von ${H.name(i.cast.o)} ist abgehauen`, desc: () => 'Eine wilde Jagd durch den Palm Park.' },
  slip: { title: (i, H) => `${H.name(i.cast.v)} ist auf einer Banane ausgerutscht`, desc: (i, H) => `${H.name(i.cast.h)} half beim Aufstehen. Wem die Banane gehörte, weiß niemand.` },
  proposal: { title: (i, H) => `${H.name(i.cast.a)} hat ${H.name(i.cast.b)} bei Sonnenuntergang einen Antrag gemacht`, desc: () => 'Die Antwort: JA!' },
} : {
  fire: { title: (i) => `Yangın: ${i.p.street} üzerindeki ${TT(i.p.name)}`, desc: (i, H) => `Dumanı ilk ${H.name(i.cast.owner)} fark etti. İtfaiyeciler ${H.name(i.cast.f1)} ve ${H.name(i.cast.f2)} yangını söndürdü. Yaralanan yok.` },
  pipe: { title: (i, H) => `Su borusu patladı: ${PL(H.civN(i.k))}`, desc: (i, H) => `Tuvaletler kapandı, ${H.name(i.cast.w0)} sırılsıklam oldu. Tesisatçı ${H.name(i.cast.plumber)} bir saat dolmadan tamir etti.` },
  feud: { title: () => 'Ekmek sırasında kavga… ve iskelede intikam', desc: (i, H) => `${H.name(i.cast.a)} ile ${H.name(i.cast.b)}, ${TT(i.p.name)} önündeki sırada ilk yer için kavga etti. Akşam ${H.name(i.cast.a)} iskeleden denize itildi. Cankurtaran ${H.name(i.cast.guard)} onu sudan çıkardı. ${H.name(i.cast.b)} 3 gün meydan süpürecek.`,
    chapters: (i, H) => [{ f: 0.15, t: `Ekmek sırasında ${H.name(i.cast.a)} ile ${H.name(i.cast.b)} kapıştı` }, { f: 8.75, t: `${H.name(i.cast.a)} iskeleden itildi!` }, { f: 10.3, t: `${H.name(i.cast.b)} meydanı süpürüyor` }] },
  doctor: { title: (i, H) => `Dr. ${H.name(i.cast.doc)}, Ada Hastanesi önünde gözaltına alındı`, desc: (i, H) => `Hastanenin önünde hasta ${H.name(i.cast.pat)} ile kavga çıktı. Polis ${H.name(i.cast.cop)} doktoru gözaltına aldı. Doktor 2 gün görevden uzaklaştırıldı.` },
  kiss: { title: i => `${i.zoo ? 'Hayvanat bahçesinde' : 'Parkta'} gizli öpücük kameraya yakalandı`, desc: (i, H) => `${H.name(i.cast.a)} ile ${H.name(i.cast.b)} ${i.zoo ? 'kapanıştan sonra gizlice hayvanat bahçesine girdi' : 'Palm Park’taki palmiyelerin arkasına saklandı'}. Güvenlik kamerası her şeyi gördü. Island News haberi ertesi sabah patlattı. Ceza: 3 gün ev hapsi.`,
    chapters: () => [{ f: 0.1, t: 'Gizli randevu' }, { f: 12.65, t: 'Dev ekranda son dakika' }, { f: 13.7, t: 'Ev hapsi başlıyor' }] },
  pilot: { title: () => 'Pilot uyuyakaldı', desc: (i, H) => `TI-${i.flight} seferi bir saatten fazla rötar yaptı. Pilot ${H.name(i.cast.pilot)} havalimanına kadar koştu. Bu ay maaş yok.` },
  outage: { title: (i, H) => `Elektrik kesintisi: ${H.street(true, Math.round((i.b.z + 20 - H.S.GMIN) / H.S.BS))}`, desc: (i, H) => `Mahallenin yarısı karanlıkta kaldı, herkes telefon ışığıyla sokağa çıktı. Elektrikçi ${H.name(i.cast.el)} kemirilmiş bir kablo buldu ve ışıkları geri getirdi.` },
  cat: { title: (i, H) => `İtfaiyeci ${H.name(i.cast.ff)} bir kediyi kurtardı`, desc: (i, H) => `${H.name(i.cast.owner)} adlı sakinin kedisi Palm Park’taki en yüksek ağacın tepesinde mahsur kaldı. İtfaiye merdivenle geldi.` },
  swim: { title: (i, H) => `${H.name(i.cast.v)} Sunny Beach’te az kalsın boğuluyordu`, desc: (i, H) => `Cankurtaran ${H.name(i.cast.g)} denize koştu ve saniyeler içinde onu kurtardı.` },
  medal: { title: (i, H) => `${H.name(i.cast.hero)} cesaret madalyası aldı`, desc: (i, H) => `${i.isMayor ? 'Belediye başkanı' : 'Belediye memuru ' + H.name(i.cast.mayor)} madalyayı Belediye Binası önünde taktı. Sebebi: ${TT(i.why)}.` },
  bump: { title: () => 'Main kavşağında hafif kaza', desc: (i, H) => `${H.name(i.cast.a)} ile ${H.name(i.cast.b)}, durmayanın karşı taraf olduğunu söylüyor.${i.cast.cop >= 0 ? ` Polis ${H.name(i.cast.cop)} ikisine de ceza yazdı.` : ''}` },
  shark: { title: () => 'Sunny Beach’te köpekbalığı paniği (yunusmuş)', desc: (i, H) => `Herkes çığlıklarla sudan kaçtı. Cankurtaran ${H.name(i.cast.g)} dürbünle baktı: adanın sevimli yunusu Dolly'ymiş.` },
  concert: { title: (i, H) => `${H.name(i.cast.m)} sürpriz konser verdi`, desc: () => 'Adanın yarısı geç saatlere kadar Kent Meydanı’nda dans etti.' },
  seagull: { title: (i, H) => `Bir martı ${H.name(i.cast.v)} adlı sakinin dondurmasını çaldı`, desc: () => 'Tiny Isle martıları yine iş başında.' },
  dogrun: { title: (i, H) => `${H.name(i.cast.o)} adlı sakinin köpeği kaçtı`, desc: () => 'Palm Park’ta tam bir kovalamaca.' },
  slip: { title: (i, H) => `${H.name(i.cast.v)} muz kabuğuna basıp kaydı`, desc: (i, H) => `${H.name(i.cast.h)} kalkmasına yardım etti. Muzun kimin olduğunu kimse bilmiyor.` },
  proposal: { title: (i, H) => `${H.name(i.cast.a)}, gün batımında ${H.name(i.cast.b)} adlı sakine evlenme teklif etti`, desc: () => 'Cevap: EVET!' },
};
})();
