# Auftrag Portal

Produktionsnahes Kundenportal für Aufträge, Dateien, Designfreigaben,
Statusverläufe und Versandinformationen.

## Stack

- Next.js 15, TypeScript und App Router
- Tailwind CSS
- Prisma und PostgreSQL
- Rollen: Admin, Mitarbeiter und Kunde
- Nextcloud WebDAV
- SMTP-E-Mails
- DHL/UPS-Tracking-Platzhalter

## Setup

1. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

2. `.env.example` nach `.env` kopieren:

   ```powershell
   Copy-Item .env.example .env
   ```

3. In `.env` mindestens `DATABASE_URL` und `AUTH_SECRET` konfigurieren.

4. Migrationen ausführen:

   ```bash
   npx prisma migrate dev
   ```

5. Entwicklungsserver starten:

   ```bash
   npm run dev -- -p 3001
   ```

6. Im Browser öffnen:

   [http://localhost:3001](http://localhost:3001)

## Ersten Administrator anlegen

Nach der Migration öffnen Sie einmalig:

[http://localhost:3001/setup](http://localhost:3001/setup)

Dort legen Sie Name, E-Mail-Adresse und ein eigenes sicheres Passwort fest.
Sobald ein Administrator existiert, wird die Ersteinrichtung automatisch
gesperrt. Es gibt kein voreingestelltes Administratorkonto und kein
Standardpasswort.

## Nextcloud

Dateioperationen laufen per WebDAV. Öffentliche Freigabelinks werden über die
Nextcloud OCS Sharing API erzeugt. Das Nextcloud-Konto benötigt Schreibrechte
auf `NEXTCLOUD_ROOT_FOLDER`; empfohlen wird ein App-Passwort.

## SMTP

Timeline-Ereignisse lösen automatisch passende E-Mails aus. Dafür werden
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` und `SMTP_FROM` benötigt.
Kundenaktionen werden an `ADMIN_NOTIFICATION_EMAIL` oder an alle Admin-Benutzer
gesendet.

## Versand und Cron

Administratoren können DHL- oder UPS-Sendungen anlegen. Die Tracking-Dienste
liefern derzeit ausschließlich die ausdrücklich vorgesehenen Platzhalterdaten
und können später durch echte APIs ersetzt werden.

Der geschützte Cron-Endpunkt prüft offene Sendungen:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  http://localhost:3001/api/cron/check-shipments
```

Für lokale Tests liefert eine Trackingnummer mit `DELIVERED` den Status
„zugestellt“; alle anderen Nummern bleiben unterwegs.

## Öffentliches Kundenformular

Das Formular ist unter [http://localhost:3001/auftrag](http://localhost:3001/auftrag)
erreichbar. Es legt bei Bedarf Kundenkonto und Kundenprofil an, erstellt den
Auftrag und die Nextcloud-Struktur, speichert Uploads und Timeline-Einträge und
versendet eine Bestätigungs-E-Mail.

## WordPress-Formular verbinden

Für das Formidable-Formular unter `https://2mtdesign.de/auftrag-bestellung/`
steht folgender Webhook bereit:

```text
POST /api/webhooks/formidable/order
Authorization: Bearer <FORMIDABLE_WEBHOOK_SECRET>
Content-Type: application/json
```

Der JSON-Body muss die Formidable-Felder unter `item_meta` enthalten. Bei der
ersten Bestellung werden Kundenprofil und Login-Konto automatisch erstellt.
Der Kunde erhält eine E-Mail mit einem temporären Passwort und muss dieses beim
ersten Login ändern. Bei weiteren Bestellungen wird das vorhandene Konto anhand
der E-Mail-Adresse verwendet.
