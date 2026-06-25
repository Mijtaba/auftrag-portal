# Auftrag Portal

Next.js 15 Kundenportal für Aufträge, Statusverläufe, Vertragsdokumente und Versandinformationen.

## Stack

- Next.js 15, TypeScript, App Router
- Tailwind CSS
- Prisma und PostgreSQL
- Rollenbasierte JWT-Sessions (Customer/Admin)
- Nextcloud WebDAV für PDF-Uploads
- Nodemailer/SMTP für Status-E-Mails
- DHL- und UPS-Trackinglinks

## Setup

1. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

2. `.env.example` nach `.env` kopieren:

   ```powershell
   Copy-Item .env.example .env
   ```

3. In `.env` die PostgreSQL-Verbindung konfigurieren:

   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/auftrag_portal?schema=public"
   ```

4. Prisma-Migrationen ausführen:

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

Für `npm run db:seed` müssen `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` und
`SEED_ADMIN_PASSWORD` gesetzt sein. Optional kann über die entsprechenden
`SEED_EMPLOYEE_*`-Variablen ein Mitarbeiterkonto angelegt werden. Der Seed
erzeugt keine Beispielkunden oder Beispielaufträge.

## Integrationen

Nextcloud und SMTP sind optional. Ohne SMTP wird die E-Mail lediglich serverseitig protokolliert. Für einen PDF-Upload müssen die `NEXTCLOUD_*`-Variablen gesetzt sein; alternativ kann im Adminbereich direkt ein bestehender PDF-Link hinterlegt werden.

Das Nextcloud-Konto sollte möglichst ein App-Passwort und Schreibrechte auf
`NEXTCLOUD_ROOT_FOLDER` besitzen. Dateioperationen laufen per WebDAV; öffentliche
Freigabelinks werden über die Nextcloud OCS Sharing API erzeugt.

## SMTP-E-Mails

Timeline-Ereignisse lösen automatisch passende E-Mails aus. Dafür werden
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` und `SMTP_FROM` benötigt.
Kundenaktionen wie Nachrichten, Datei-Uploads und Designfreigaben werden an
`ADMIN_NOTIFICATION_EMAIL` beziehungsweise an alle Admin-Benutzer gesendet.

## Versandmodul

Administratoren können DHL- oder UPS-Sendungen direkt am Auftrag anlegen.
Dabei wird der Auftrag auf `SHIPPED` gesetzt, ein Timeline-Eintrag erstellt
und die Trackingnummer per E-Mail an den Kunden gesendet. Die Funktionen
`checkDhlTracking` und `checkUpsTracking` liefern aktuell Mock-Daten und können
später ohne Änderung am Workflow durch echte API-Aufrufe ersetzt werden.

Der geschützte Cron-Endpunkt `/api/cron/check-shipments` prüft alle Sendungen
von Aufträgen mit Status `SHIPPED`. Aufruf:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  http://localhost:3000/api/cron/check-shipments
```

Für lokale Mock-Tests liefert eine Trackingnummer mit dem Bestandteil
`DELIVERED` den Status „zugestellt“, alle anderen Nummern bleiben unterwegs.

## Kunden-Auftragsformular

Das öffentliche Formular ist unter `/auftrag` erreichbar. Es legt bei Bedarf
Kundenkonto und Kundenprofil an, erzeugt den Auftrag samt Nextcloud-Struktur,
speichert Uploads und Timeline-Einträge und versendet anschließend eine
Bestätigungs-E-Mail.
