# Questkeeper – backend

Backend aplikace Questkeeper (Node.js + Express.js). Spravuje dvě propojené entity: **Campaign** (kampaň) a **Quest** (úkol v kampani). Aplikace je veřejná, bez přihlášení a bez rozlišení oprávnění.

## Technologie

- Node.js, Express.js 5
- Ajv (validace vstupu pomocí JSON schémat)
- Data v JSON souborech (jeden soubor na záznam)
- Testy: vestavěný modul `node:test`

## Struktura projektu

```
server/
├── app.js              # Express aplikace, registrace controllerů
├── controller/         # mapování URL + HTTP metody na ABL funkci
├── abl/                # aplikační logika: validace vstupu a business pravidla
│   ├── campaign/
│   └── quest/
├── dao/                # práce s daty (JSON soubory), bez znalosti 

Tok požadavku: `controller → abl → dao → JSON soubory`.

## Spuštění

```bash
cd server
npm install
npm start        # http://localhost:8000
```

Kontrola, že server běží: otevřete `http://localhost:8000/` (vypíše „Questkeeper API is running.“) nebo `http://localhost:8000/campaign/list`.

## Testy

```bash
cd server
npm test
```

Server se pro testy spouští sám na volném portu, nemusí běžet. Je v nich 30 testů:

- `test/api.test.js` – integrační testy všech endpointů (HTTP),
- `test/dao.test.js` – testy DAO vrstvy.

Testy si vytvoří vlastní data (unikátní názvy) a na konci je smažou.

## Schéma Campaign

| Atribut | Typ | Povinný | Popis |
|---|---|---|---|
| `id` | string (32 hex znaků) | generuje server | Jednoznačný identifikátor |
| `name` | string, 1–100 | ano | Název kampaně, unikátní mezi kampaněmi |
| `description` | string, max 1000 | ne | Popis kampaně |
| `createdAt` | ISO datetime | generuje server | Čas vytvoření, nemění se |
| `updatedAt` | ISO datetime | generuje server | Čas poslední změny. Aktualizuje se při úpravě kampaně i při vytvoření nebo smazání jejího questu |

### DAO metody (`dao/campaignDao.js`)

| Metoda | Popis |
|---|---|
| `list()` | Vrátí všechny kampaně |
| `get(id)` | Vrátí kampaň podle id, nebo `null` |
| `create(campaign)` | Uloží novou kampaň, vygeneruje `id` a časy; chyba `uniqueNameAlreadyExists` při duplicitním názvu |
| `update(campaign)` | Sloučí poslaná pole do existující kampaně a nastaví `updatedAt`; vrátí `null`, pokud kampaň neexistuje; chyba `uniqueNameAlreadyExists`, pokud je nový název obsazený. Volání jen s `id` změní pouze `updatedAt` (používá se při vytvoření a smazání questu) |
| `remove(id)` | Smaže kampaň (neexistující kampaň není chyba) |

## Schéma Quest

| Atribut | Typ | Povinný | Popis |
|---|---|---|---|
| `id` | string (32 hex znaků) | generuje server | Jednoznačný identifikátor |
| `campaignId` | string (32 hex znaků) | ano (při vytvoření) | Odkaz na kampaň, později nelze změnit |
| `name` | string, 1–100 | ano | Název questu, okrajové mezery se ořežou |
| `description` | string, max 1000 | ne | Popis questu |
| `status` | enum | ne (výchozí `Active`) | `Active`, `Done`, `Missed` |
| `createdAt` | ISO datetime | generuje server | Čas vytvoření, nemění se |
| `updatedAt` | ISO datetime | generuje server | Čas poslední změny |

### DAO metody (`dao/questDao.js`)

| Metoda | Popis |
|---|---|
| `list(filter)` | Vrátí questy, volitelně filtrované podle `campaignId` a `status` |
| `listByCampaignId(campaignId)` | Vrátí questy jedné kampaně |
| `get(id)` | Vrátí quest podle id, nebo `null` |
| `create(quest)` | Uloží nový quest, vygeneruje `id`, časy a výchozí `status` |
| `update(quest)` | Sloučí poslaná pole do existujícího questu a nastaví `updatedAt`; vrátí `null`, pokud quest neexistuje |
| `remove(id)` | Smaže quest (neexistující quest není chyba) |

Obě DAO vrstvy ověřují formát id (32 hex znaků), takže nelze přes id vyjít mimo složku s daty.

## API endpointy

Server běží na `http://localhost:8000`. `GET` endpointy čtou parametry z query stringu, `POST` endpointy z JSON těla (`Content-Type: application/json`). Chybová odpověď má tvar `{ "code": "...", "message": "..." }`, při chybě validace obsahuje navíc `validationError`. Neznámá pole v požadavku jsou odmítnuta.

### Campaign

| Endpoint | Metoda | dtoIn | dtoOut | Chyby |
|---|---|---|---|---|
| `/campaign/create` | POST | `name`, `description?` | vytvořená kampaň | 400 `dtoInIsNotValid`, 400 `uniqueNameAlreadyExists` |
| `/campaign/get` | GET | `id` | kampaň + `questList` (její questy) | 400 `dtoInIsNotValid`, 404 `campaignNotFound` |
| `/campaign/update` | POST | `id`, `name?`, `description?` | upravená kampaň | 400 `dtoInIsNotValid`, 400 `uniqueNameAlreadyExists`, 404 `campaignNotFound` |
| `/campaign/delete` | POST | `id` | `{ deletedQuests: number }` | 400 `dtoInIsNotValid`, 404 `campaignNotFound` |
| `/campaign/list` | GET | – | `{ itemList: [...] }` | – |

Smazání kampaně je **kaskádové**: spolu s kampaní se smažou i všechny její questy, počet smazaných vrací `deletedQuests`. Nejdřív se mažou questy a až poté kampaň, takže při chybě uprostřed kampaň zůstane a operaci lze zopakovat.

### Quest

| Endpoint | Metoda | dtoIn | dtoOut | Chyby |
|---|---|---|---|---|
| `/quest/create` | POST | `campaignId`, `name`, `description?`, `status?` | vytvořený quest | 400 `dtoInIsNotValid`, 400 `campaignDoesNotExist` |
| `/quest/get` | GET | `id` | quest + `campaign` (rodičovská kampaň) | 400 `dtoInIsNotValid`, 404 `questNotFound` |
| `/quest/update` | POST | `id`, `name?`, `description?`, `status?` | upravený quest | 400 `dtoInIsNotValid`, 404 `questNotFound` |
| `/quest/delete` | POST | `id` | `{}` | 400 `dtoInIsNotValid`, 404 `questNotFound` |
| `/quest/list` | GET | `campaignId?`, `status?` | `{ itemList: [...] }` | 400 `dtoInIsNotValid` |

Poznámky:

- `/quest/update` nepřijímá `campaignId`: quest nelze přesunout do jiné kampaně (zaslání `campaignId` vrátí 400 `dtoInIsNotValid`). Takto se také mění stav questu (`status`).
- Vytvoření i smazání questu aktualizuje `updatedAt` jeho kampaně.
- Quest nelze vytvořit pro neexistující kampaň (`campaignDoesNotExist`).

### Chybové kódy

| Kód | HTTP | Význam |
|---|---|---|
| `dtoInIsNotValid` | 400 | Vstup neodpovídá schématu nebo je název prázdný |
| `uniqueNameAlreadyExists` | 400 | Kampaň s tímto názvem už existuje |
| `campaignDoesNotExist` | 400 | Kampaň zadaná při vytvoření questu neexistuje |
| `campaignNotFound` | 404 | Kampaň s daným id neexistuje |
| `questNotFound` | 404 | Quest s daným id neexistuje |
| `failedTo...` | 500 | Chyba při práci se soubory (čtení, zápis, mazání) |

### Příklady (curl)

```bash
curl -X POST localhost:8000/campaign/create -H 'Content-Type: application/json' \
  -d '{"name":"Lost Kingdom","description":"Big adventure"}'

curl -X POST localhost:8000/quest/create -H 'Content-Type: application/json' \
  -d '{"campaignId":"<id kampaně>","name":"Find the key"}'

curl -X POST localhost:8000/quest/update -H 'Content-Type: application/json' \
  -d '{"id":"<id questu>","status":"Done"}'

curl "localhost:8000/quest/list?campaignId=<id kampaně>&status=Active"

curl "localhost:8000/campaign/get?id=<id kampaně>"

curl -X POST localhost:8000/campaign/delete -H 'Content-Type: application/json' \
  -d '{"id":"<id kampaně>"}'
```