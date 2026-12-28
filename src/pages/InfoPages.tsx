import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getCompany } from '../api/admin'
import Page from '../components/Page'
import { tr } from '../i18n'
import { usePrefs } from '../store/prefsStore'
import type { CompanyInfo } from '../types'

const home = () => ({ to: '/', label: tr('Strona główna') })
const english = () => usePrefs.getState().lang === 'en'
const textClass =
  'text-sm text-gray-300 leading-relaxed space-y-8 max-w-2xl [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5'

const useCompany = () => useQuery({ queryKey: ['company'], queryFn: getCompany })

function CompanyDetails({ info }: { info: CompanyInfo }) {
  return (
    <address className="not-italic space-y-1">
      <p className="text-white">{info.name}</p>
      {info.address && <p>{info.address}</p>}
      {info.nip && <p>NIP: {info.nip}</p>}
      {info.email && <p>Email: <a href={`mailto:${info.email}`} className="underline">{info.email}</a></p>}
      {info.phone && <p>{tr('Telefon')}: <a href={`tel:${info.phone.replace(/\s/g, '')}`} className="underline">{info.phone}</a></p>}
    </address>
  )
}

function Controller() {
  const { data, isError } = useCompany()
  if (isError) return <p className="text-red-400">{tr('Nie udało się wczytać danych kontaktowych. Odśwież stronę.')}</p>
  if (!data) return <p>{tr('Ładowanie…')}</p>
  if (!data.name) return <p>{tr('Dane kontaktowe są w trakcie uzupełniania.')}</p>
  return <CompanyDetails info={data} />
}

/** /contact */
export function ContactPage() {
  return (
    <Page title={tr('Kontakt')} back={home()}>
      <div className="text-sm text-gray-300 leading-relaxed"><Controller /></div>
    </Page>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      {children}
    </section>
  )
}

/** /privacy — przy zmianie tego, co zbieramy, trzeba zmienić też ten tekst i datę */
export function PrivacyPage() {
  if (english()) return <PrivacyEn />
  return (
    <Page title="Polityka prywatności" back={home()}>
      <div className={textClass}>
        <p>Dotyczy strony lapbox.io i aplikacji mobilnej LapBox. Obowiązuje od 28 grudnia 2026.</p>

        <Section title="Kto odpowiada za Twoje dane">
          <p>Administratorem danych jest:</p>
          <Controller />
        </Section>

        <Section title="Jakie dane przetwarzamy">
          <ul>
            <li><strong>Konto:</strong> nick, adres email i hasło w postaci skrótu, z którego nie da się go odczytać.</li>
            <li><strong>Okrążenia, które wysyłasz:</strong> czas, prędkości, przeciążenia, ślad GPS przejazdu oraz
              podane dane pojazdu.</li>
            <li><strong>Eventy i tory:</strong> te, które tworzysz, oraz odpowiedzi na zaproszenia.</li>
            <li><strong>Zamówienia w sklepie:</strong> imię i nazwisko, email, telefon, adres dostawy lub kod Paczkomatu,
              dane do faktury i kupione produkty. Danych karty nie widzimy, podajesz je operatorowi płatności.</li>
            <li><strong>Dane techniczne:</strong> adres IP i czas żądania w dzienniku serwera, potrzebne do
              utrzymania i ochrony serwisu.</li>
          </ul>
          <p>
            Bez konta można wysłać czas pod samym nickiem. Historia sesji w aplikacji jest zapisana w telefonie. Na
            serwer trafiają najlepsze okrążenia i czasy z eventów, w których bierzesz udział.
          </p>
        </Section>

        <Section title="Lokalizacja i Bluetooth w aplikacji">
          <p>
            Lokalizacja służy do znalezienia najbliższego toru i pomiaru okrążeń, a Bluetooth do połączenia
            z urządzeniem pomiarowym. Lokalizacja trafia na nasz serwer tylko jako ślad wysłanego okrążenia albo
            opublikowanego toru.
          </p>
        </Section>

        <Section title="Co widzą inni">
          <p>
            Rankingi torów są publiczne: nick, pojazd, czas, prędkość maksymalna, data i ślad okrążenia na torze.
            Listę uczestników i wyniki eventu widzą jego uczestnicy, osoby zaproszone, organizator i administrator.
            Adresu email nie pokazujemy nikomu.
          </p>
        </Section>

        <Section title="Po co i na jakiej podstawie">
          <ul>
            <li>Prowadzenie konta, rankingów i eventów: wykonanie umowy o korzystanie z serwisu (art. 6 ust. 1 lit. b RODO).</li>
            <li>Realizacja zamówienia, reklamacje i zwroty: wykonanie umowy (art. 6 ust. 1 lit. b RODO), a rozliczenia
              podatkowe: obowiązek prawny (art. 6 ust. 1 lit. c RODO).</li>
            <li>Bezpieczeństwo, wykrywanie nadużyć i nieprawdziwych czasów: nasz uzasadniony interes
              (art. 6 ust. 1 lit. f RODO).</li>
            <li>Maile o zmianie hasła, potwierdzeniu adresu i zaproszeniach: wykonanie umowy. Zaproszenia mailem
              wyłączysz w zakładce Konto.</li>
          </ul>
          <p>Podanie danych jest dobrowolne, ale bez adresu email i hasła nie założysz konta.</p>
        </Section>

        <Section title="Komu przekazujemy dane">
          <ul>
            <li>OVHcloud: serwer, na którym działa serwis.</li>
            <li>Resend: wysyłka maili. Dostaje adres email i treść wiadomości, dane mogą być przetwarzane w USA.</li>
            <li>Stripe: obsługa płatności. Dostaje email, kwotę i listę produktów.</li>
            <li>InPost lub firma kurierska: dane potrzebne do dostarczenia paczki.</li>
            <li>Esri: zdjęcia satelitarne na mapach w aplikacji. Dostaje adres IP telefonu i oglądany obszar mapy.</li>
          </ul>
          <p>Nie sprzedajemy danych, nie wyświetlamy reklam i nie profilujemy użytkowników.</p>
        </Section>

        <Section title="Jak długo">
          <p>
            Dane konta i czasy trzymamy do usunięcia konta. Pojedyncze czasy możesz kasować wcześniej. Dzienniki
            serwera nadpisują się po osiągnięciu limitu rozmiaru. Po usunięciu konta znikają nick, email i czasy,
            a utworzone tory i eventy zostają bez Twojego nicku.
          </p>
          <p>
            Dane zamówień przechowujemy przez 5 lat od końca roku, w którym minął termin płatności podatku, bo wymagają
            tego przepisy podatkowe. Usunięcie konta ich nie kasuje.
          </p>
        </Section>

        <Section title="Twoje prawa">
          <p>
            Masz prawo do dostępu do danych, ich poprawienia, usunięcia, ograniczenia przetwarzania i przeniesienia
            oraz do sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie. Konto usuniesz samodzielnie
            na stronie w zakładce Konto albo w Ustawieniach aplikacji. W pozostałych sprawach, także o czas wysłany
            bez konta, napisz na adres podany wyżej. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.
          </p>
        </Section>

        <Section title="Pliki cookie">
          <p>
            Nie używamy plików cookie ani narzędzi śledzących. Po zalogowaniu przeglądarka zapamiętuje dane logowania
            w swojej pamięci lokalnej. Znikają po wylogowaniu. Tak samo zapamiętuje
            zawartość koszyka, język i walutę.
          </p>
        </Section>
      </div>
    </Page>
  )
}

/** /terms */
export function TermsPage() {
  if (english()) return <TermsEn />
  return (
    <Page title="Regulamin sklepu" back={home()}>
      <div className={textClass}>
        <Section title="1. Sprzedawca">
          <Controller />
        </Section>
        <Section title="2. Zamówienie">
          <ul>
            <li>Zamówienie składasz na stronie lapbox.io. Potrzebujesz przeglądarki i adresu email.</li>
            <li>Przed kliknięciem „Zamawiam z obowiązkiem zapłaty” możesz sprawdzić i poprawić wszystkie dane.</li>
            <li>Umowa sprzedaży zostaje zawarta, gdy wyślemy na Twój email potwierdzenie opłaconego zamówienia.</li>
            <li>Nieopłacone zamówienie anulujemy automatycznie po około pół godziny.</li>
          </ul>
        </Section>
        <Section title="3. Ceny i płatność">
          <ul>
            <li>Ceny są podane w złotych lub euro i zawierają podatki. Płacisz w walucie wybranej na stronie. Koszt dostawy widzisz przed złożeniem zamówienia.</li>
            <li>Płatności obsługuje Stripe. Dostępne metody pokazują się na stronie płatności.</li>
          </ul>
        </Section>
        <Section title="4. Dostawa">
          <ul>
            <li>Wysyłamy na terenie Polski do Paczkomatu InPost lub kurierem, a jeśli koszyk pokazuje taką możliwość, także
              kurierem do innych krajów Unii Europejskiej.</li>
            <li>Czas wysyłki jest podany przy produkcie i w potwierdzeniu zamówienia. Paczkę dostarczymy najpóźniej
              30 dni od zawarcia umowy.</li>
          </ul>
        </Section>
        <Section title="5. Odstąpienie od umowy">
          <ul>
            <li>Konsument może odstąpić od umowy bez podania przyczyny w ciągu 14 dni od otrzymania towaru. To samo
              prawo ma osoba prowadząca jednoosobową działalność, jeśli zakup nie ma dla niej charakteru zawodowego.</li>
            <li>Wystarczy kliknąć „Odstąp od umowy tutaj” na stronie zamówienia, do której link jest w mailu, albo
              napisać do nas. Możesz użyć wzoru z końca regulaminu.</li>
            <li>Towar odeślij w ciągu 14 dni od odstąpienia. Koszt odesłania ponosi kupujący.</li>
            <li>Zwrócimy cenę i koszt najtańszej oferowanej przez nas dostawy w ciągu 14 dni od otrzymania
              oświadczenia, tą samą metodą płatności. Możemy poczekać do otrzymania towaru lub dowodu nadania.</li>
            <li>Odpowiadasz za zmniejszenie wartości towaru, jeśli korzystasz z niego w sposób wykraczający poza
              sprawdzenie, jak działa.</li>
          </ul>
        </Section>
        <Section title="6. Reklamacje">
          <ul>
            <li>Odpowiadamy za zgodność towaru z umową na zasadach ustawy o prawach konsumenta, przez 2 lata od dostarczenia.</li>
            <li>Reklamację wyślij mailem: podaj numer zamówienia i opisz problem. Odpowiemy w ciągu 14 dni.</li>
            <li>Możesz żądać naprawy lub wymiany, a w przypadkach określonych w ustawie obniżenia ceny lub zwrotu pieniędzy.</li>
            <li>Konsument może skorzystać z bezpłatnej pomocy rzecznika konsumentów oraz z mediacji przy
              Wojewódzkim Inspektoracie Inspekcji Handlowej.</li>
          </ul>
        </Section>
        <Section title="7. Dane osobowe">
          <p>Opisuje je polityka prywatności, do której link jest na dole każdej strony.</p>
        </Section>
        <Section title="Wzór odstąpienia od umowy">
          <p className="border border-gray-700 rounded-lg p-4">
            Ja, (imię i nazwisko), informuję o odstąpieniu od umowy sprzedaży następujących rzeczy: (nazwa), numer
            zamówienia: (numer), data odbioru: (data). Adres: (adres). Data i podpis (podpis tylko w wersji papierowej).
          </p>
        </Section>
      </div>
    </Page>
  )
}

// ── Wersje angielskie: przy zmianie polskiego tekstu trzeba zmienić też te ───

function PrivacyEn() {
  return (
    <Page title="Privacy policy" back={home()}>
      <div className={textClass}>
        <p>Applies to the website lapbox.io and the LapBox mobile app. In force from 28 December 2026.</p>
        <Section title="Who is responsible for your data">
          <p>The data controller is:</p>
          <Controller />
        </Section>
        <Section title="What data we process">
          <ul>
            <li><strong>Account:</strong> nickname, email address and a hash of your password that cannot be reversed.</li>
            <li><strong>Laps you send:</strong> time, speeds, accelerations, the GPS trace of the lap and the vehicle
              details you enter.</li>
            <li><strong>Events and tracks:</strong> the ones you create, and your answers to invitations.</li>
            <li><strong>Shop orders:</strong> full name, email, phone, delivery address or parcel locker code, invoice
              details and the products you buy. We never see your card details, you give them to the payment provider.</li>
            <li><strong>Technical data:</strong> IP address and request time in the server log, needed to run and
              protect the service.</li>
          </ul>
          <p>
            You can send a lap time without an account, under a nickname only. Your session history in the app is stored
            on your phone. Only your best laps and lap times from events you take part in go to the server.
          </p>
        </Section>
        <Section title="Location and Bluetooth in the app">
          <p>
            Location is used to find the nearest track and to time laps, and Bluetooth to connect to the timing device.
            Your location reaches our server only as the trace of a lap you send or a track you publish.
          </p>
        </Section>
        <Section title="What others can see">
          <p>
            Track leaderboards are public: nickname, vehicle, time, top speed, date and the lap trace. The participants
            and results of an event are visible to its participants, invited people, the organizer and the
            administrator. We never show your email address to anyone.
          </p>
        </Section>
        <Section title="Why and on what legal basis">
          <ul>
            <li>Running accounts, leaderboards and events: performance of the service contract (Art. 6(1)(b) GDPR).</li>
            <li>Fulfilling orders, complaints and returns: performance of a contract (Art. 6(1)(b) GDPR), and tax
              records: legal obligation (Art. 6(1)(c) GDPR).</li>
            <li>Security, detecting abuse and false lap times: our legitimate interest (Art. 6(1)(f) GDPR).</li>
            <li>Emails about password changes, address confirmation and invitations: performance of a contract. You can
              turn off invitation emails on your account page.</li>
          </ul>
          <p>Giving us your data is voluntary, but you cannot create an account without an email address and password.</p>
        </Section>
        <Section title="Who receives your data">
          <ul>
            <li>OVHcloud: the server that runs the service.</li>
            <li>Resend: sending emails. It receives the email address and the message, and may process data in the USA.</li>
            <li>Stripe: payments. It receives your email, the amount and the list of products.</li>
            <li>InPost or another courier: the data needed to deliver your parcel.</li>
            <li>Esri: satellite images on the maps in the app. It receives your phone's IP address and the map area you view.</li>
          </ul>
          <p>We do not sell data, show ads or profile users.</p>
        </Section>
        <Section title="How long">
          <p>
            We keep account data and lap times until you delete your account. You can delete single lap times earlier.
            Server logs are overwritten when they reach their size limit. When you delete your account, your nickname,
            email and lap times disappear, while tracks and events you created stay without your nickname.
          </p>
          <p>
            We keep order data for 5 years from the end of the year in which the tax was due, because tax law requires
            it. Deleting your account does not remove it.
          </p>
        </Section>
        <Section title="Your rights">
          <p>
            You can ask for access to your data, its correction, deletion, restriction of processing or a copy to take
            elsewhere, and object to processing based on our legitimate interest. Write to the address at the top. You can
            delete your account yourself on your account page or in the app settings. Write to us also about a lap time sent
            without an account. You can also complain to the President of the Personal
            Data Protection Office in Poland (UODO) or to the authority in your country.
          </p>
        </Section>
        <Section title="Browser storage">
          <p>
            The website does not use tracking cookies. To keep you logged in, your browser stores a token, nickname and
            email in its local storage. They disappear when you log out. It also remembers your basket, language and currency.
          </p>
        </Section>
      </div>
    </Page>
  )
}

function TermsEn() {
  return (
    <Page title="Terms of sale" back={home()}>
      <div className={textClass}>
        <Section title="1. Seller"><Controller /></Section>
        <Section title="2. Ordering">
          <ul>
            <li>You order at lapbox.io. You need a browser and an email address.</li>
            <li>You can check and correct all your details before you click “Order with obligation to pay”.</li>
            <li>The contract of sale is concluded when we email you a confirmation of the paid order.</li>
            <li>We automatically cancel an unpaid order after about half an hour.</li>
          </ul>
        </Section>
        <Section title="3. Prices and payment">
          <ul>
            <li>Prices are given in Polish zloty or euro and include taxes. You pay in the currency chosen on the
              website. You see the delivery cost before you place the order.</li>
            <li>Payments are handled by Stripe. The available methods are shown on the payment page.</li>
          </ul>
        </Section>
        <Section title="4. Delivery">
          <ul>
            <li>We deliver in Poland to InPost parcel lockers or by courier and, if the basket offers it, by courier to
              other European Union countries.</li>
            <li>The shipping time is shown on the product page and in the order confirmation. We deliver no later than
              30 days after the contract is concluded.</li>
          </ul>
        </Section>
        <Section title="5. Right of withdrawal">
          <ul>
            <li>A consumer can withdraw from the contract without giving a reason within 14 days of receiving the goods.
              Under Polish law, so can a sole trader if the purchase is not professional in nature for them.</li>
            <li>Click “Withdraw from contract here” on the order page linked in our email, or write to us. You can use
              the form at the end of these terms.</li>
            <li>Send the goods back within 14 days of withdrawing. The buyer pays for the return shipping.</li>
            <li>We refund the price and the cost of the cheapest delivery we offer within 14 days of receiving your
              notice, using the same payment method. We may wait until we receive the goods or proof of sending.</li>
            <li>You are liable for any loss in value if you use the goods beyond what is needed to check how they work.</li>
          </ul>
        </Section>
        <Section title="6. Complaints">
          <ul>
            <li>We are liable for the conformity of the goods with the contract under the Polish Consumer Rights Act for
              2 years from delivery.</li>
            <li>Send your complaint by email with the order number and a description of the problem. We reply within 14 days.</li>
            <li>You can request repair or replacement and, in the cases set out in the act, a price reduction or refund.</li>
            <li>Consumers can get free help from a consumer ombudsman in Poland or from the European Consumer Centre in
              their country. These terms do not limit the rights that the law of your country gives you.</li>
          </ul>
        </Section>
        <Section title="7. Personal data">
          <p>See the privacy policy, linked at the bottom of every page.</p>
        </Section>
        <Section title="Withdrawal form">
          <p className="border border-gray-700 rounded-lg p-4">
            I, (full name), give notice that I withdraw from my contract of sale of the following goods: (name), order
            number: (number), received on: (date). Address: (address). Date and signature (signature only on paper).
          </p>
        </Section>
      </div>
    </Page>
  )
}
