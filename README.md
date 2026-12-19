# Plant Care and Smart Garden

Assignment 2 · Variant 22 · Zhumabay Aikyn

A small plant journal built with Express 5 and EJS. Add plants, record watering dates and use the watering calculator from Assignment 1.

## Run locally

Use Node.js 22 or later with npm. Run these commands in the project folder.

```sh
npm ci
npm test
npm start
```

Open [localhost:3000](http://localhost:3000). Set `PORT` to use a different port. For automatic restarts use `npm run dev`. Stop the server with Ctrl+C.

Only Express and EJS are runtime dependencies. Supertest is a development dependency used with the built-in Node test runner. The tests use a temporary JSON file.

## HTML pages

| Method | Path | Purpose | Status |
| --- | --- | --- | --- |
| GET | `/` | Home and navigation | 200 |
| GET | `/plants` | Browse, search, filter, sort and page through plants | 200, 400 |
| GET | `/plants/new` | Blank form | 200 |
| POST | `/plants` | Create and redirect to details | 303, 400, 409 |
| GET | `/plants/:id` | Plant details | 200, 404 |
| GET | `/plants/:id/edit` | Filled form | 200, 404 |
| POST | `/plants/:id` | Update and redirect to details | 303, 400, 404, 409 |
| POST | `/plants/:id/delete` | Confirm in the browser, delete and redirect to the list | 303, 404 |
| GET | `/calculator` | Watering form and result | 200, 400 |
| GET | `/about` | Author and variant | 200 |

Successful writes redirect with `?msg=created`, `?msg=updated` or `?msg=deleted`. Refreshing the destination repeats a GET.

## Read-only API

| Method | Path | Returns | Status |
| --- | --- | --- | --- |
| GET | `/api/plants` | Array of plants | 200, 400 |
| GET | `/api/plants/:id` | One plant by UUID | 200, 404 |
| GET | `/api/calculate` | Input, watering result and calculation time | 200, 400 |

Import [the six sample requests](Plant-Care-A2.postman_collection.json) in Postman using **Import**. Start the local server, open a request and click **Send**. The sample for Olive uses her original seed ID. If you delete that record, use another ID from the list.

### List parameters

The HTML and JSON lists use the same filters. Try [indoor plants ordered by last watering](http://localhost:3000/plants?location=indoor&sort=lastWateredAt&order=desc&limit=4) or [search the API for fern](http://localhost:3000/api/plants?q=fern).

| Parameter | Accepted values |
| --- | --- |
| `q` | Up to 100 characters. Case-insensitive search across nickname, species, location and sunlight |
| `location` | `indoor`, `outdoor` or empty for both |
| `sort` | `nickname` (default), `species`, `potVolumeL`, `lastWateredAt` |
| `order` | `asc` (default) or `desc` |
| `page` | Integer from 1 to 100000, default 1 |
| `limit` | Integer from 1 to 100. HTML shows six per page by default. The API returns all matches unless page or limit is supplied. |

## Data and business rule

`data/plants.json` starts with ten plants. Each has a UUID, creation and update timestamps, nickname (2–60 characters), species (2–100), location, pot volume (0.01–1000 L), last watering date (YYYY-MM-DD) and sunlight (low, medium or high). All six form fields are required.

**Nicknames must be unique.** The validator trims surrounding spaces. The service compares nicknames without case and ignores the current record when editing. If Olive exists, creating another plant named olive returns **409 Conflict** with the submitted form. Invalid fields return **400** with all field messages.

The repository reads and writes JSON with `fs/promises`. In one server process, a promise queue keeps each read, uniqueness check and write together. The file is replaced after the temporary file has been written.

## How a request works

1. `server.js` starts the app exported by `app.js`. Parsers read forms and JSON. Static files come from `public/`.
2. The logger registers a callback on `finish`. The router selects a handler by method and path. On ID routes, `loadItem` finds the plant or reports 404.
3. `validate(schema)` checks form fields or query parameters. Both create and update use the plant schema from `lib/schemas.js`.
4. The controller calls the plant service. The service applies business rules and uses the repository for storage. The controller renders EJS, returns JSON or redirects.
5. Unmatched paths reach the 404 middleware. The final error handler chooses HTML or JSON. It logs unexpected errors and returns a generic 500 message.

## Watering calculator

The original A1 function and tests are unchanged. The base rates per litre of pot volume are 50 mL for succulents, 150 mL for tropical plants and 200 mL for herbs. Add 10% of the base for every full 5 °C above 20 °C. The A1 intervals are 14, 3 and 2 days respectively. An outdoor plant with rain expected gets 0 mL and a reminder to check tomorrow.

[Example calculation](http://localhost:3000/api/calculate?potVolumeL=2&plantType=tropical&temperature=25&location=indoor&rainExpected=no) gives 2 × 150 × 1.1 = 330 mL every three days.

## Screenshots

### List with filters

![Indoor plants sorted by last watering, four per page](screenshots/list.png)

### Invalid form

Send the last request in the Postman collection to submit a negative volume without browser validation. The response keeps the entered values and displays the error.

![400 response for a negative pot volume](screenshots/invalid.png)

### Plant details

![Details for Fern](screenshots/details.png)

### Missing plant

![404 for an unknown plant](screenshots/404.png)

### Escaped nickname

Create a plant with the nickname `<script>alert(1)</script>`. EJS inserts the nickname using `<%= %>`. The browser shows the literal text and no alert opens. The test suite checks the list, details and edit form.

![Literal script text on the details page](screenshots/escaping.png)

Photos by feey on Unsplash — [watering](https://unsplash.com/photos/a-woman-is-pouring-water-into-a-potted-plant-5TX1U_LpzOc) and [monstera](https://unsplash.com/photos/a-lush-green-monstera-plant-in-a-cream-pot-HRLvEf3gna8).
