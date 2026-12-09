# Otázky na tvůrce

Po zodpovězení přesunout odpověď do `ROZHODNUTI.md` a otázku smazat.

## Obsah a pravidla
- [ ] **Forendors:** popis rozhovorů #27 a #28 (Schlegel) odkazuje i na Forendors. Používáte ho ještě?
- [ ] **Číslování:** rozhovor #28 je dvakrát (Michal Schlegel 10/2025, Tomáš Fabián 11/2025). Přečíslovat jeden, nebo nechat?
- [ ] **Předplatné:** podmínky zrušení, umí Herohero dárkové předplatné? **Ověřit počet předplatitelů:** web uvádí 100 (`SUBSCRIBERS` v `lib/site.ts`, údaj od Jana, 11/2026). (Cena 5 €, obsah a ukázka 30 minut jsou rozhodnuté 2026-11-30.)
- [ ] **Plné audio pro shrnutí dílů:** má Herohero soukromý RSS feed s celými díly? Pokud ne, budete nahrávat plné MP3 do administrace?
- [ ] **O nás:** fotky Petra a Honzy, bio, na čem jezdí, příběh vzniku.
- [ ] **Hosté:** role a bio (u starších rozhovorů mohou být role z popisu dílu zastaralé), fotky.
- [ ] **Články:** titulky a perexy nových článků jsou pracovní, odvozené z popisů dílů. Kdo bude články psát nebo schvalovat? Přepisy dílů?
- [ ] **Kapitoly:** časy kapitol – dají se doplňovat do popisu dílu na Spotify, aby je web načetl sám?

- [ ] **Newsletter:** v jaké službě jsou stávající odběratelé, kolik jich je a co a jak často jim posíláte? Na jakou adresu se mají přihlašovat? (Ecomail je zdarma jen do 200 kontaktů.)
- [ ] **Den D:** konkrétní datum, kdo a kdy schvaluje finální verzi a do kdy se ještě mohou měnit texty.
- [ ] **Fotky:** odkud se smějí brát fotky k článkům (vlastní, od hostů, z agentur)? Licence agenturních fotek stojí peníze, které nejsou v kalkulaci.
- [ ] **Provozovatel webu:** kdo je uveden jako provozovatel (kvůli GDPR, newsletteru a později e-shopu): Jan, tvůrci, nebo firma?

- [ ] **E-shop – prodávající:** kdo prodává merch (živnost, IČO)? Jste plátci DPH? Účet u Fio (automatické párování QR plateb)?

## Partneři a kontakty
- [ ] Statistiky (poslechy, dosah, completion rate), ceník spoluprací, loga partnerů.
- [ ] Telefon, Facebook (existuje?), je ciao@legson.cz správný kontakt pro web?

## Technika a provoz
- [ ] **Fotky:** originály fotek k obálkám (teď výřezy z obálek s textem).
- [ ] **Doména legson.cz:** vlastní ji tvůrci, teď na ní běží rozcestník na sociální sítě. U kterého registrátora je a kdy může Jan dostat přístup k DNS? Ten je potřeba dlouho před dnem D kvůli odesílání newsletteru (SPF/DKIM).
- [ ] **Klíče pro AI shrnutí dílů:** založit účet u OpenAI (platform.openai.com, přepis ukázky) a Anthropic (console.anthropic.com, píše body), nahrát kredit (asi 40 a 15 USD, z toho jednorázově archiv asi 30 a 8 USD), nastavit měsíční limit, vytvořit API klíče a vložit je na GitHub jako `OPENAI_API_KEY` a `ANTHROPIC_API_KEY`. Do té doby denní úloha shrnutí přeskakuje, synchronizace dílů běží.
- [ ] **Účty služeb:** platí karta tvůrců, provozuje Jan. Účty založit na společný e-mail podcastu, ne na Janův osobní (i Google Analytics). Který e-mail to bude?
