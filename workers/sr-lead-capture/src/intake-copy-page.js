/**
 * ==============================================================================
 * S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
 * PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
 *
 * Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
 * ==============================================================================
 */

/**
 * The words the intake page itself says: buttons, placeholders, and every message
 * a client can hit while answering.
 *
 * They used to be Arabic literals inside the page, so a Dutch client read a Dutch
 * question above an Arabic button. Kept apart from the question table because these
 * are interface strings, not questions, and they change for different reasons.
 */
export const INTAKE_COPY_PAGE = {
    en: {
        start: 'Start', next: 'Next', confirm: 'Confirm the draft',
        placeholder: 'Write your answer here...',
        privacy: 'No sign-up. The draft is kept in private storage on our server, and nothing moves until you confirm it.',
        record: 'Record your answer', stop: 'Stop recording', sending: 'Sending...',
        answerFirst: 'Answer the current question first.',
        noMic: 'We cannot reach the microphone, or your browser does not record. Write your answer instead - the result is the same.',
        recording: 'Recording... stop when you are done.',
        voiceReceived: 'Your recording arrived. A team member will write it down, and you will see it here to correct. You can also write your answer now.',
        voiceOff: 'Recording is not available yet. Write your answer instead - we read it, and the result is the same.',
        fileTooLarge: 'The document is larger than 12 MB. Photograph just the page that matters, or compress it before sending.',
        sendFailed: 'Sending failed. You can write your answer instead - the result is the same.'
    },
    ar: {
        start: 'ابدأ', next: 'التالي', confirm: 'أؤكد المسودة',
        placeholder: 'اكتب إجابتك هنا...',
        privacy: 'بلا تسجيل. تُحفظ المسودة في مساحة خاصة على خادمنا، ولا تُبنى عليها أي خطوة قبل أنت تؤكدها.',
        record: 'سجّل بصوتك', stop: 'أوقف التسجيل', sending: 'جارٍ الإرسال...',
        answerFirst: 'أجب عن السؤال الحالي أولاً.',
        noMic: 'لا نصل إلى الميكروفون، أو متصفحك لا يدعم التسجيل. اكتب إجابتك نصاً، والنتيجة نفسها.',
        recording: 'جارٍ التسجيل… أوقف عند الانتهاء.',
        voiceReceived: 'وصل التسجيل. سيكتبه أحد أعضاء الفريق، وستراه هنا لتصححه. تستطيع أيضاً كتابة إجابتك الآن.',
        voiceOff: 'التسجيل الصوتي غير متاح بعد. اكتب إجابتك نصاً، وسنقرأها — والنتيجة نفسها.',
        fileTooLarge: 'المستند أكبر من 12 ميغابايت. صوّر الصفحة المهمة وحدها، أو اضغط الملف قبل إرساله.',
        sendFailed: 'تعذر الإرسال. تستطيع كتابة إجابتك نصاً، والنتيجة نفسها.'
    },
    de: {
        start: 'Starten', next: 'Weiter', confirm: 'Entwurf bestätigen',
        placeholder: 'Schreiben Sie Ihre Antwort hier …',
        privacy: 'Keine Anmeldung. Der Entwurf liegt in einem privaten Speicher auf unserem Server, und nichts geht weiter, bevor Sie ihn bestätigen.',
        record: 'Antwort aufnehmen', stop: 'Aufnahme stoppen', sending: 'Wird gesendet …',
        answerFirst: 'Beantworten Sie zuerst die aktuelle Frage.',
        noMic: 'Wir erreichen das Mikrofon nicht, oder Ihr Browser nimmt nicht auf. Schreiben Sie Ihre Antwort – das Ergebnis ist dasselbe.',
        recording: 'Aufnahme läuft … stoppen Sie am Ende.',
        voiceReceived: 'Ihre Aufnahme ist angekommen. Ein Teammitglied schreibt sie mit; Sie sehen den Text hier zum Korrigieren. Sie können Ihre Antwort auch jetzt schreiben.',
        voiceOff: 'Aufnahme ist noch nicht verfügbar. Schreiben Sie Ihre Antwort – wir lesen sie, das Ergebnis ist dasselbe.',
        fileTooLarge: 'Das Dokument ist größer als 12 MB. Fotografieren Sie nur die wichtige Seite oder verkleinern Sie die Datei vor dem Senden.',
        sendFailed: 'Senden fehlgeschlagen. Schreiben Sie Ihre Antwort stattdessen – das Ergebnis ist dasselbe.'
    },
    nl: {
        start: 'Beginnen', next: 'Volgende', confirm: 'Concept bevestigen',
        placeholder: 'Schrijf hier uw antwoord...',
        privacy: 'Geen registratie. Het concept staat in besloten opslag op onze server, en er gebeurt niets voordat u het bevestigt.',
        record: 'Antwoord inspreken', stop: 'Opname stoppen', sending: 'Versturen...',
        answerFirst: 'Beantwoord eerst de huidige vraag.',
        noMic: 'We komen niet bij de microfoon, of uw browser neemt niet op. Schrijf uw antwoord dan - het resultaat is hetzelfde.',
        recording: 'Opname loopt... stop als u klaar bent.',
        voiceReceived: 'Uw opname is aangekomen. Een teamlid schrijft hem uit; u ziet de tekst hier om te corrigeren. U kunt uw antwoord ook nu schrijven.',
        voiceOff: 'Inspreken kan nog niet. Schrijf uw antwoord - wij lezen het, het resultaat is hetzelfde.',
        fileTooLarge: 'Het document is groter dan 12 MB. Fotografeer alleen de pagina die telt, of verklein het bestand voor u het verstuurt.',
        sendFailed: 'Versturen is niet gelukt. Schrijf uw antwoord dan - het resultaat is hetzelfde.'
    },
    fr: {
        start: 'Commencer', next: 'Suivant', confirm: 'Confirmer le brouillon',
        placeholder: 'Écrivez votre réponse ici…',
        privacy: 'Sans inscription. Le brouillon est conservé dans un espace privé sur notre serveur, et rien n’avance avant votre confirmation.',
        record: 'Enregistrer votre réponse', stop: 'Arrêter l’enregistrement', sending: 'Envoi…',
        answerFirst: 'Répondez d’abord à la question en cours.',
        noMic: 'Nous n’accédons pas au micro, ou votre navigateur n’enregistre pas. Écrivez votre réponse : le résultat est le même.',
        recording: 'Enregistrement… arrêtez quand vous avez terminé.',
        voiceReceived: 'Votre enregistrement est arrivé. Un membre de l’équipe le retranscrit ; vous verrez le texte ici pour le corriger. Vous pouvez aussi écrire votre réponse maintenant.',
        voiceOff: 'L’enregistrement n’est pas encore disponible. Écrivez votre réponse : nous la lisons, le résultat est le même.',
        fileTooLarge: 'Le document dépasse 12 Mo. Photographiez seulement la page qui compte, ou compressez le fichier avant l’envoi.',
        sendFailed: 'L’envoi a échoué. Écrivez votre réponse : le résultat est le même.'
    },
    es: {
        start: 'Empezar', next: 'Siguiente', confirm: 'Confirmar el borrador',
        placeholder: 'Escriba su respuesta aquí...',
        privacy: 'Sin registro. El borrador se guarda en un espacio privado en nuestro servidor, y nada avanza hasta que usted lo confirme.',
        record: 'Grabar su respuesta', stop: 'Detener la grabación', sending: 'Enviando...',
        answerFirst: 'Responda primero a la pregunta actual.',
        noMic: 'No llegamos al micrófono, o su navegador no graba. Escriba su respuesta: el resultado es el mismo.',
        recording: 'Grabando... detenga cuando termine.',
        voiceReceived: 'Su grabación ha llegado. Un miembro del equipo la escribirá; verá el texto aquí para corregirlo. También puede escribir su respuesta ahora.',
        voiceOff: 'La grabación aún no está disponible. Escriba su respuesta: la leemos, y el resultado es el mismo.',
        fileTooLarge: 'El documento supera los 12 MB. Fotografíe solo la página que importa, o comprima el archivo antes de enviarlo.',
        sendFailed: 'No se pudo enviar. Escriba su respuesta: el resultado es el mismo.'
    },
    it: {
        start: 'Iniziare', next: 'Avanti', confirm: 'Confermare la bozza',
        placeholder: 'Scriva qui la sua risposta...',
        privacy: 'Senza registrazione. La bozza resta in uno spazio privato sul nostro server, e nulla procede prima della sua conferma.',
        record: 'Registrare la risposta', stop: 'Fermare la registrazione', sending: 'Invio...',
        answerFirst: 'Risponda prima alla domanda attuale.',
        noMic: 'Non raggiungiamo il microfono, o il suo browser non registra. Scriva la risposta: il risultato è lo stesso.',
        recording: 'Registrazione... fermi quando ha finito.',
        voiceReceived: 'La registrazione è arrivata. Un membro del team la trascrive; vedrà il testo qui per correggerlo. Può anche scrivere la risposta ora.',
        voiceOff: 'La registrazione non è ancora disponibile. Scriva la risposta: la leggiamo, il risultato è lo stesso.',
        fileTooLarge: 'Il documento supera i 12 MB. Fotografi solo la pagina che conta, o comprima il file prima di inviarlo.',
        sendFailed: 'Invio non riuscito. Scriva la risposta: il risultato è lo stesso.'
    },
    pt: {
        start: 'Começar', next: 'Seguinte', confirm: 'Confirmar o rascunho',
        placeholder: 'Escreva aqui a sua resposta...',
        privacy: 'Sem registo. O rascunho fica num espaço privado no nosso servidor, e nada avança antes da sua confirmação.',
        record: 'Gravar a resposta', stop: 'Parar a gravação', sending: 'A enviar...',
        answerFirst: 'Responda primeiro à pergunta atual.',
        noMic: 'Não chegamos ao microfone, ou o seu navegador não grava. Escreva a resposta: o resultado é o mesmo.',
        recording: 'A gravar... pare quando terminar.',
        voiceReceived: 'A gravação chegou. Um membro da equipa vai escrevê-la; verá o texto aqui para corrigir. Também pode escrever a resposta agora.',
        voiceOff: 'A gravação ainda não está disponível. Escreva a resposta: nós lemos, e o resultado é o mesmo.',
        fileTooLarge: 'O documento tem mais de 12 MB. Fotografe apenas a página que importa, ou comprima o ficheiro antes de enviar.',
        sendFailed: 'Não foi possível enviar. Escreva a resposta: o resultado é o mesmo.'
    },
    da: {
        start: 'Begynd', next: 'Næste', confirm: 'Bekræft kladden',
        placeholder: 'Skriv dit svar her...',
        privacy: 'Ingen tilmelding. Kladden ligger i privat lager på vores server, og intet sker, før du bekræfter den.',
        record: 'Indtal dit svar', stop: 'Stop optagelsen', sending: 'Sender...',
        answerFirst: 'Svar først på det aktuelle spørgsmål.',
        noMic: 'Vi kan ikke nå mikrofonen, eller din browser optager ikke. Skriv dit svar i stedet - resultatet er det samme.',
        recording: 'Optager... stop når du er færdig.',
        voiceReceived: 'Din optagelse er modtaget. Et teammedlem skriver den ned; du ser teksten her og kan rette den. Du kan også skrive dit svar nu.',
        voiceOff: 'Optagelse er ikke mulig endnu. Skriv dit svar - vi læser det, og resultatet er det samme.',
        fileTooLarge: 'Dokumentet er større end 12 MB. Fotografér kun den side, der betyder noget, eller komprimér filen før du sender.',
        sendFailed: 'Afsendelsen mislykkedes. Skriv dit svar i stedet - resultatet er det samme.'
    },
    sv: {
        start: 'Börja', next: 'Nästa', confirm: 'Bekräfta utkastet',
        placeholder: 'Skriv ditt svar här...',
        privacy: 'Ingen registrering. Utkastet ligger i privat lagring på vår server, och inget går vidare förrän du bekräftar det.',
        record: 'Spela in ditt svar', stop: 'Stoppa inspelningen', sending: 'Skickar...',
        answerFirst: 'Svara på den aktuella frågan först.',
        noMic: 'Vi når inte mikrofonen, eller din webbläsare spelar inte in. Skriv ditt svar i stället - resultatet är detsamma.',
        recording: 'Spelar in... stoppa när du är klar.',
        voiceReceived: 'Din inspelning har kommit. En teammedlem skriver ner den; du ser texten här och kan rätta den. Du kan också skriva ditt svar nu.',
        voiceOff: 'Inspelning är inte tillgänglig än. Skriv ditt svar - vi läser det, och resultatet är detsamma.',
        fileTooLarge: 'Dokumentet är större än 12 MB. Fotografera bara sidan som spelar roll, eller komprimera filen innan du skickar.',
        sendFailed: 'Det gick inte att skicka. Skriv ditt svar i stället - resultatet är detsamma.'
    },
    no: {
        start: 'Begynn', next: 'Neste', confirm: 'Bekreft utkastet',
        placeholder: 'Skriv svaret ditt her...',
        privacy: 'Ingen registrering. Utkastet ligger i privat lagring på vår server, og ingenting skjer før du bekrefter det.',
        record: 'Ta opp svaret ditt', stop: 'Stopp opptaket', sending: 'Sender...',
        answerFirst: 'Svar på det gjeldende spørsmålet først.',
        noMic: 'Vi når ikke mikrofonen, eller nettleseren din tar ikke opp. Skriv svaret i stedet - resultatet er det samme.',
        recording: 'Tar opp... stopp når du er ferdig.',
        voiceReceived: 'Opptaket er mottatt. Et teammedlem skriver det ned; du ser teksten her og kan rette den. Du kan også skrive svaret nå.',
        voiceOff: 'Opptak er ikke tilgjengelig ennå. Skriv svaret - vi leser det, og resultatet er det samme.',
        fileTooLarge: 'Dokumentet er større enn 12 MB. Fotografer bare siden som betyr noe, eller komprimer filen før du sender.',
        sendFailed: 'Sendingen mislyktes. Skriv svaret i stedet - resultatet er det samme.'
    },
    fi: {
        start: 'Aloita', next: 'Seuraava', confirm: 'Vahvista luonnos',
        placeholder: 'Kirjoita vastauksesi tähän...',
        privacy: 'Ei rekisteröitymistä. Luonnos on yksityisessä tallennuksessa palvelimellamme, eikä mikään etene ennen kuin vahvistat sen.',
        record: 'Nauhoita vastauksesi', stop: 'Lopeta nauhoitus', sending: 'Lähetetään...',
        answerFirst: 'Vastaa ensin nykyiseen kysymykseen.',
        noMic: 'Emme saa yhteyttä mikrofoniin tai selaimesi ei nauhoita. Kirjoita vastauksesi sen sijaan - tulos on sama.',
        recording: 'Nauhoitetaan... lopeta, kun olet valmis.',
        voiceReceived: 'Nauhoituksesi saapui. Tiimin jäsen kirjoittaa sen; näet tekstin täällä ja voit korjata sen. Voit myös kirjoittaa vastauksesi nyt.',
        voiceOff: 'Nauhoitus ei ole vielä käytettävissä. Kirjoita vastauksesi - me luemme sen, ja tulos on sama.',
        fileTooLarge: 'Asiakirja on yli 12 Mt. Kuvaa vain se sivu, jolla on merkitystä, tai pienenna tiedosto ennen lähetystä.',
        sendFailed: 'Lähetys epäonnistui. Kirjoita vastauksesi sen sijaan - tulos on sama.'
    },
    pl: {
        start: 'Zacznij', next: 'Dalej', confirm: 'Potwierdź szkic',
        placeholder: 'Napisz tutaj swoją odpowiedź...',
        privacy: 'Bez rejestracji. Szkic leży w prywatnym magazynie na naszym serwerze i nic nie rusza dalej, dopóki go nie potwierdzisz.',
        record: 'Nagraj odpowiedź', stop: 'Zatrzymaj nagrywanie', sending: 'Wysyłanie...',
        answerFirst: 'Najpierw odpowiedz na bieżące pytanie.',
        noMic: 'Nie docieramy do mikrofonu albo Twoja przeglądarka nie nagrywa. Napisz odpowiedź - wynik jest ten sam.',
        recording: 'Nagrywanie... zatrzymaj, gdy skończysz.',
        voiceReceived: 'Nagranie dotarło. Członek zespołu je spisze; zobaczysz tekst tutaj i poprawisz. Możesz też napisać odpowiedź teraz.',
        voiceOff: 'Nagrywanie nie jest jeszcze dostępne. Napisz odpowiedź - czytamy ją, a wynik jest ten sam.',
        fileTooLarge: 'Dokument jest większy niż 12 MB. Sfotografuj tylko tę stronę, która ma znaczenie, albo zmniejsz plik przed wysłaniem.',
        sendFailed: 'Wysyłka nie powiodła się. Napisz odpowiedź - wynik jest ten sam.'
    },
    cs: {
        start: 'Začít', next: 'Další', confirm: 'Potvrdit koncept',
        placeholder: 'Napište sem svou odpověď...',
        privacy: 'Bez registrace. Koncept leží v soukromém úložišti na našem serveru a nic se neposune, dokud jej nepotvrdíte.',
        record: 'Nahrát odpověď', stop: 'Zastavit nahrávání', sending: 'Odesílání...',
        answerFirst: 'Nejprve odpovězte na aktuální otázku.',
        noMic: 'Nedostaneme se k mikrofonu nebo váš prohlížeč nenahrává. Napište odpověď - výsledek je stejný.',
        recording: 'Nahrávání... zastavte, až budete hotovi.',
        voiceReceived: 'Nahrávka dorazila. Člen týmu ji přepíše; text uvidíte zde a opravíte. Odpověď můžete napsat i teď.',
        voiceOff: 'Nahrávání zatím není dostupné. Napište odpověď - čteme ji a výsledek je stejný.',
        fileTooLarge: 'Dokument je větší než 12 MB. Vyfoťte jen stránku, na které záleží, nebo soubor před odesláním zmenšete.',
        sendFailed: 'Odeslání se nepovedlo. Napište odpověď - výsledek je stejný.'
    },
    sk: {
        start: 'Začať', next: 'Ďalej', confirm: 'Potvrdiť koncept',
        placeholder: 'Napíšte sem svoju odpoveď...',
        privacy: 'Bez registrácie. Koncept leží v súkromnom úložišti na našom serveri a nič sa nepohne, kým ho nepotvrdíte.',
        record: 'Nahrať odpoveď', stop: 'Zastaviť nahrávanie', sending: 'Odosielanie...',
        answerFirst: 'Najprv odpovedzte na aktuálnu otázku.',
        noMic: 'Nedostaneme sa k mikrofónu alebo váš prehliadač nenahráva. Napíšte odpoveď - výsledok je rovnaký.',
        recording: 'Nahrávanie... zastavte, keď budete hotoví.',
        voiceReceived: 'Nahrávka dorazila. Člen tímu ju prepíše; text uvidíte tu a opravíte. Odpoveď môžete napísať aj teraz.',
        voiceOff: 'Nahrávanie zatiaľ nie je dostupné. Napíšte odpoveď - čítame ju a výsledok je rovnaký.',
        fileTooLarge: 'Dokument je väčší ako 12 MB. Odfoťte len stránku, na ktorej záleží, alebo súbor pred odoslaním zmenšite.',
        sendFailed: 'Odoslanie zlyhalo. Napíšte odpoveď - výsledok je rovnaký.'
    },
    hu: {
        start: 'Kezdés', next: 'Tovább', confirm: 'Vázlat megerősítése',
        placeholder: 'Írja ide a válaszát...',
        privacy: 'Regisztráció nélkül. A vázlat privát tárhelyen van a szerverünkön, és semmi nem indul el, amíg meg nem erősíti.',
        record: 'Válasz felvétele', stop: 'Felvétel leállítása', sending: 'Küldés...',
        answerFirst: 'Először a mostani kérdésre válaszoljon.',
        noMic: 'Nem érjuk el a mikrofont, vagy a böngészője nem vesz fel. Írja le a választ - az eredmény ugyanaz.',
        recording: 'Felvétel... állítsa le, ha kész.',
        voiceReceived: 'A felvétel megérkezett. Egy csapattag leírja; a szöveget itt látja és javíthatja. A választ most is leírhatja.',
        voiceOff: 'A felvétel még nem elérhető. Írja le a választ - elolvassuk, az eredmény ugyanaz.',
        fileTooLarge: 'A dokumentum nagyobb 12 MB-nál. Csak a fontos oldalt fényképezze le, vagy tömörítse a fájlt küldés előtt.',
        sendFailed: 'A küldés nem sikerült. Írja le a választ - az eredmény ugyanaz.'
    },
    ro: {
        start: 'Începeți', next: 'Mai departe', confirm: 'Confirm schița',
        placeholder: 'Scrieți aici răspunsul...',
        privacy: 'Fără înregistrare. Schița stă într-un spațiu privat pe serverul nostru și nimic nu merge mai departe până nu o confirmați.',
        record: 'Înregistrați răspunsul', stop: 'Opriți înregistrarea', sending: 'Se trimite...',
        answerFirst: 'Răspundeți mai întâi la întrebarea curentă.',
        noMic: 'Nu ajungem la microfon sau browserul nu înregistrează. Scrieți răspunsul - rezultatul este același.',
        recording: 'Se înregistrează... opriți când ați terminat.',
        voiceReceived: 'Înregistrarea a ajuns. Un membru al echipei o transcrie; veți vedea textul aici și îl veți corecta. Puteți scrie răspunsul și acum.',
        voiceOff: 'Înregistrarea nu este încă disponibilă. Scrieți răspunsul - îl citim, iar rezultatul este același.',
        fileTooLarge: 'Documentul depășește 12 MB. Fotografiați doar pagina care contează sau comprimați fișierul înainte de trimitere.',
        sendFailed: 'Trimiterea nu a reușit. Scrieți răspunsul - rezultatul este același.'
    },
    bg: {
        start: 'Започнете', next: 'Нататък', confirm: 'Потвърждавам черновата',
        placeholder: 'Напишете отговора си тук...',
        privacy: 'Без регистрация. Черновата стои в частно хранилище на нашия сървър и нищо не тръгва, преди да я потвърдите.',
        record: 'Запишете отговора', stop: 'Спрете записа', sending: 'Изпращане...',
        answerFirst: 'Първо отговорете на текущия въпрос.',
        noMic: 'Не достигаме до микрофона или браузърът не записва. Напишете отговора - резултатът е същият.',
        recording: 'Записва се... спрете, когато сте готови.',
        voiceReceived: 'Записът пристигна. Член на екипа ще го напише; ще видите текста тук и ще го поправите. Можете да напишете отговора и сега.',
        voiceOff: 'Записът още не е наличен. Напишете отговора - четем го, резултатът е същият.',
        fileTooLarge: 'Документът е по-голям от 12 MB. Снимайте само страницата, която има значение, или намалете файла преди изпращане.',
        sendFailed: 'Изпращането не успя. Напишете отговора - резултатът е същият.'
    },
    hr: {
        start: 'Počnite', next: 'Dalje', confirm: 'Potvrđujem nacrt',
        placeholder: 'Ovdje napišite svoj odgovor...',
        privacy: 'Bez registracije. Nacrt stoji u privatnom spremištu na našem poslužitelju i ništa ne ide dalje dok ga ne potvrdite.',
        record: 'Snimite odgovor', stop: 'Zaustavi snimanje', sending: 'Šalje se...',
        answerFirst: 'Najprije odgovorite na trenutno pitanje.',
        noMic: 'Ne dolazimo do mikrofona ili vaš preglednik ne snima. Napišite odgovor - rezultat je isti.',
        recording: 'Snima se... zaustavite kad završite.',
        voiceReceived: 'Snimka je stigla. Član tima će je prepisati; tekst ćete vidjeti ovdje i ispraviti. Odgovor možete napisati i sada.',
        voiceOff: 'Snimanje još nije dostupno. Napišite odgovor - čitamo ga, a rezultat je isti.',
        fileTooLarge: 'Dokument je veći od 12 MB. Fotografirajte samo stranicu koja je važna ili smanjite datoteku prije slanja.',
        sendFailed: 'Slanje nije uspjelo. Napišite odgovor - rezultat je isti.'
    },
    sl: {
        start: 'Začnite', next: 'Naprej', confirm: 'Potrjujem osnutek',
        placeholder: 'Tukaj napišite svoj odgovor...',
        privacy: 'Brez registracije. Osnutek je v zasebnem shrambi na našem strežniku in nič ne gre naprej, dokler ga ne potrdite.',
        record: 'Posnemite odgovor', stop: 'Ustavi snemanje', sending: 'Pošiljanje...',
        answerFirst: 'Najprej odgovorite na trenutno vprašanje.',
        noMic: 'Do mikrofona ne pridemo ali brskalnik ne snema. Napišite odgovor - rezultat je enak.',
        recording: 'Snemanje... ustavite, ko končate.',
        voiceReceived: 'Posnetek je prispel. Član ekipe ga bo prepisal; besedilo boste videli tukaj in ga popravili. Odgovor lahko napišete tudi zdaj.',
        voiceOff: 'Snemanje še ni na voljo. Napišite odgovor - beremo ga, rezultat je enak.',
        fileTooLarge: 'Dokument je večji od 12 MB. Fotografirajte samo stran, ki je pomembna, ali datoteko pred pošiljanjem pomanjšajte.',
        sendFailed: 'Pošiljanje ni uspelo. Napišite odgovor - rezultat je enak.'
    },
    lt: {
        start: 'Pradėti', next: 'Toliau', confirm: 'Patvirtinti juodraštį',
        placeholder: 'Čia parašykite savo atsakymą...',
        privacy: 'Be registracijos. Juodraštis laikomas privačioje saugykloje mūsų serveryje, ir niekas nejuda, kol nepatvirtinsite.',
        record: 'Įrašyti atsakymą', stop: 'Stabdyti įrašymą', sending: 'Siunčiama...',
        answerFirst: 'Pirmiausia atsakykite į dabartinį klausimą.',
        noMic: 'Nepasiekiame mikrofono arba naršyklė neįrašo. Parašykite atsakymą - rezultatas toks pat.',
        recording: 'Įrašoma... sustabdykite, kai baigsite.',
        voiceReceived: 'Įrašas gautas. Komandos narys jį perrašys; tekstą matysite čia ir galėsite pataisyti. Atsakymą galite parašyti ir dabar.',
        voiceOff: 'Įrašymas dar nepasiekiamas. Parašykite atsakymą - mes jį skaitome, rezultatas toks pat.',
        fileTooLarge: 'Dokumentas didesnis nei 12 MB. Nufotografuokite tik svarbų puslapį arba sumažinkite failą prieš siųsdami.',
        sendFailed: 'Nepavyko išsiųsti. Parašykite atsakymą - rezultatas toks pat.'
    },
    lv: {
        start: 'Sākt', next: 'Tālāk', confirm: 'Apstiprināt melnrakstu',
        placeholder: 'Šeit ierakstiet savu atbildi...',
        privacy: 'Bez reģistrācijas. Melnraksts glabājas privātā krātuvē mūsu serverī, un nekas nevirzās tālāk, kamēr to neapstiprināt.',
        record: 'Ierakstīt atbildi', stop: 'Apturēt ierakstīšanu', sending: 'Sūta...',
        answerFirst: 'Vispirms atbildiet uz pašreizējo jautājumu.',
        noMic: 'Mēs netiekam pie mikrofona vai pārlūks neieraksta. Ierakstiet atbildi - rezultāts ir tāds pats.',
        recording: 'Ieraksta... apturiet, kad esat pabeidzis.',
        voiceReceived: 'Ieraksts ir saņemts. Komandas loceklis to pierakstīs; tekstu redzēsiet šeit un varēsiet labot. Atbildi varat ierakstīt arī tagad.',
        voiceOff: 'Ierakstīšana vēl nav pieejama. Ierakstiet atbildi - mēs to lasām, rezultāts ir tāds pats.',
        fileTooLarge: 'Dokuments ir lielāks par 12 MB. Nofotografējiet tikai svarīgo lappusi vai samaziniet failu pirms sūtīšanas.',
        sendFailed: 'Neizdevās nosūtīt. Ierakstiet atbildi - rezultāts ir tāds pats.'
    },
    et: {
        start: 'Alusta', next: 'Edasi', confirm: 'Kinnitan mustandi',
        placeholder: 'Kirjutage oma vastus siia...',
        privacy: 'Registreerimiseta. Mustand on meie serveri privaatses hoidlas ja miski ei liigu edasi enne, kui selle kinnitate.',
        record: 'Salvesta vastus', stop: 'Peata salvestamine', sending: 'Saadan...',
        answerFirst: 'Vastake esmalt praegusele küsimusele.',
        noMic: 'Me ei pääse mikrofonini või brauser ei salvesta. Kirjutage vastus - tulemus on sama.',
        recording: 'Salvestan... peatage, kui valmis.',
        voiceReceived: 'Salvestis jõudis kohale. Meeskonnaliige kirjutab selle üles; näete teksti siin ja saate parandada. Võite vastuse ka kohe kirjutada.',
        voiceOff: 'Salvestamine pole veel saadaval. Kirjutage vastus - me loeme selle, tulemus on sama.',
        fileTooLarge: 'Dokument on suurem kui 12 MB. Pildistage ainult olulist lehekülge või vähendage faili enne saatmist.',
        sendFailed: 'Saatmine ebaõnnestus. Kirjutage vastus - tulemus on sama.'
    },
    ckb: {
        start: 'دەست پێبکە', next: 'دواتر', confirm: 'ڕەشنووسەکە دڵنیا دەکەمەوە',
        placeholder: 'وەڵامەکەت لێرە بنووسە...',
        privacy: 'بێ تۆمارکردن. ڕەشنووسەکە لە شوێنێکی تایبەت لە سێرڤەرەکەماندا دەپارێزرێت، و هیچ هەنگاوێک ناوەستێت تا تۆ دڵنیای دەکەیتەوە.',
        record: 'وەڵامەکەت بە دەنگ تۆمار بکە', stop: 'تۆمارکردن بوەستێنە', sending: 'دەنێردرێت...',
        answerFirst: 'سەرەتا وەڵامی پرسیاری ئێستا بدەوە.',
        noMic: 'نەگەیشتینە مایکرۆفۆن، یان وێبگەڕەکەت تۆمار ناکات. وەڵامەکەت بنووسە - ئەنجامەکە هەمانە.',
        recording: 'تۆمار دەکرێت... کاتێک تەواو بوویت بوەستێنە.',
        voiceReceived: 'تۆمارەکە گەیشت. ئەندامێکی تیم دەینووسێت؛ دەقەکە لێرە دەبینیت و ڕاستی دەکەیتەوە. دەتوانیت ئێستاش وەڵامەکەت بنووسیت.',
        voiceOff: 'تۆمارکردنی دەنگ هێشتا بەردەست نییە. وەڵامەکەت بنووسە - دەیخوێنینەوە، ئەنجامەکە هەمانە.',
        fileTooLarge: 'بەڵگەنامەکە لە 12 MB زیاترە. تەنها ئەو پەڕەیە وێنە بکە کە گرنگە، یان پێش ناردن فایلەکە بچووک بکەرەوە.',
        sendFailed: 'ناردن سەرکەوتوو نەبوو. دەتوانیت وەڵامەکەت بنووسیت - ئەنجامەکە هەمانە.'
    },
    ku: {
        start: 'Dest pê bike', next: 'Pêştir', confirm: 'Reşnivîsê piştrast dikim',
        placeholder: 'Bersiva xwe li vir binivîse...',
        privacy: 'Bê tomarkirin. Reşnivîs di cîhek taybet de li ser servera me tê hilgirtin, û tiştek pêş nakeve heta tu wê piştrast bikî.',
        record: 'Bersiva xwe tomar bike', stop: 'Tomarkirinê rawestîne', sending: 'Tê şandin...',
        answerFirst: 'Pêşî bersiva pirsa niha bide.',
        noMic: 'Em nagihîjin mîkrofonê, an geroka te tomar nake. Bersiva xwe binivîse - encam heman e.',
        recording: 'Tê tomarkirin... gava qediya rawestîne.',
        voiceReceived: 'Tomar hat. Endamek tîmê wê binivîse; tu ê nivîsê li vir bibînî û rast bikî. Tu dikarî niha jî bersiva xwe binivîsî.',
        voiceOff: 'Tomarkirina dengan hîn ne berdest e. Bersiva xwe binivîse - em wê dixwînin, encam heman e.',
        fileTooLarge: 'Belge ji 12 MB mezintir e. Tenê rûpela girîng wêne bike, an berî şandinê dosyayê biçûk bike.',
        sendFailed: 'Şandin serneket. Tu dikarî bersiva xwe binivîsî - encam heman e.'
    },
    ga: {
        start: 'Tosaigh', next: 'Ar aghaidh', confirm: 'Deimhnigh an dréacht',
        placeholder: 'Scríobh do fhreagra anseo...',
        privacy: 'Gan chlárú. Coinnítear an dréacht i stór príobháideach ar ár bhfreastalaí, agus ní théann aon rud ar aghaidh go dtí go ndeimhníonn tú é.',
        record: 'Taifead do fhreagra', stop: 'Stop an taifeadadh', sending: 'Á sheoladh...',
        answerFirst: 'Freagair an cheist reatha ar dtús.',
        noMic: 'Ní féidir linn an micreafón a bhaint amach, nó ní dhéanann do bhrabhsálaí taifeadadh. Scríobh do fhreagra - tá an toradh céanna ann.',
        recording: 'Ag taifeadadh... stop nuair a bheidh tú críochnaithe.',
        voiceReceived: 'Tháinig do thaifeadadh. Scríobhfaidh ball foirne síos é; feicfidh tú an téacs anseo agus ceartóidh tú é. Is féidir leat do fhreagra a scríobh anois freisin.',
        voiceOff: 'Níl an taifeadadh ar fáil fós. Scríobh do fhreagra - léimid é, agus tá an toradh céanna ann.',
        fileTooLarge: 'Tá an doiciméad níos mó ná 12 MB. Grianghraf den leathanach tábhachtach amháin, nó comhbhrúigh an comhad sula seolann tú é.',
        sendFailed: 'Theip ar an seoladh. Scríobh do fhreagra - tá an toradh céanna ann.'
    },
    mt: {
        start: 'Ibda', next: 'Li jmiss', confirm: 'Nikkonferma l-abbozz',
        placeholder: 'Ikteb it-tweġiba tiegħek hawn...',
        privacy: 'Mingħajr reġistrazzjoni. L-abbozz jinżamm f’ħażna privata fuq is-server tagħna, u xejn ma jimxi qabel ma tikkonfermah.',
        record: 'Irrekordja t-tweġiba', stop: 'Waqqaf ir-reġistrazzjoni', sending: 'Qed jintbagħat...',
        answerFirst: 'L-ewwel wieġeb il-mistoqsija attwali.',
        noMic: 'Ma nilħqux il-mikrofonu, jew il-browser tiegħek ma jirrekordjax. Ikteb it-tweġiba - ir-riżultat huwa l-istess.',
        recording: 'Qed jirrekordja... waqqaf meta tispiċċa.',
        voiceReceived: 'Ir-reġistrazzjoni waslet. Membru tat-tim se jiktibha; tara t-test hawn u tikkoreġih. Tista’ tikteb it-tweġiba issa wkoll.',
        voiceOff: 'Ir-reġistrazzjoni għadha mhix disponibbli. Ikteb it-tweġiba - naqrawha, u r-riżultat huwa l-istess.',
        fileTooLarge: 'Id-dokument huwa akbar minn 12 MB. Iġbed ritratt tal-paġna li timporta biss, jew ippakkja l-fajl qabel tibgħatu.',
        sendFailed: 'It-tbagħtir ma rnexxiex. Ikteb it-tweġiba - ir-riżultat huwa l-istess.'
    }
};
