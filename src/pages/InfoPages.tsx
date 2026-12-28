import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getCompany } from '../api/admin'
import Page from '../components/Page'
import type { CompanyInfo } from '../types'

const useCompany = () => useQuery({ queryKey: ['company'], queryFn: getCompany })

function CompanyDetails({ info }: { info: CompanyInfo }) {
  return (
    <address className="not-italic space-y-1">
      <p className="text-white">{info.name}</p>
      {info.address && <p>{info.address}</p>}
      {info.nip && <p>NIP: {info.nip}</p>}
      {info.email && <p>Email: <a href={`mailto:${info.email}`} className="underline">{info.email}</a></p>}
      {info.phone && <p>Telefon: <a href={`tel:${info.phone.replace(/\s/g, '')}`} className="underline">{info.phone}</a></p>}
    </address>
  )
}

function Controller() {
  const { data, isError } = useCompany()
  if (isError) return <p className="text-red-400">Nie udało się wczytać danych kontaktowych. Odśwież stronę.</p>
  if (!data) return <p>Ładowanie…</p>
  if (!data.name) return <p>Dane kontaktowe są w trakcie uzupełniania.</p>
  return <CompanyDetails info={data} />
}

/** /contact */
export function ContactPage() {
  return (
    <Page title="Kontakt">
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
  return (
    <Page title="Polityka prywatności">
      <div className="text-sm text-gray-300 leading-relaxed space-y-8 max-w-2xl [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5">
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
            w swojej pamięci lokalnej. Znikają po wylogowaniu.
          </p>
        </Section>
      </div>
    </Page>
  )
}
