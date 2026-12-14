# Plant Care

**Assignment 1 · Variant 22 · Plant Care and Smart Garden**

Zhumabay Aikyn

This Node.js service estimates the water per watering in millilitres and the interval in days. The HTML form and the JSON API use the same calculator. The project uses only built-in Node.js modules.

## Run locally

Use Node.js 22 or newer with npm. Open a terminal in the folder containing `server.js`.

```sh
npm install
npm test
npm start
```

Open [localhost:3000](http://localhost:3000). For automatic restarts during development, use `npm run dev`. To change the port in PowerShell, set `$env:PORT = "4000"` before starting the server.

## Watering rules

| Plant type | Litres of water per litre of pot | Interval |
| --- | ---: | ---: |
| succulent | 0.05 | 14 days |
| tropical | 0.15 | 3 days |
| herb | 0.20 | 2 days |

1. Multiply pot volume by the plant rate and by 1,000 to get millilitres.
2. Add 10% of the base amount for each complete 5 °C above 20 °C. For example, 24.9 °C adds nothing, 25 °C adds 10% and 30 °C adds 20%. Round the final amount to two decimal places at most.
3. If an outdoor plant expects rain, skip watering and check again in one day. Rain has no effect indoors.

For a 2 L tropical plant indoors at 25 °C, the calculation is `2 × 0.15 × 1000 × 1.10 = 330 mL` every 3 days.

The variant specifies the rates and weather rules. I chose the intervals in the table, the one-day rain check, the input limits below and three result labels because the card leaves them open. The categories are `normal` for the base amount, `extra` for a temperature increase and `skip` for outdoor rain. A skipped watering returns 0 mL. Its interval is the time until the next check.

## Input

All five fields are required. The API uses the same names as the form.

| Field | Accepted values |
| --- | --- |
| `potVolumeL` | 0.01 to 1000 L, including decimals |
| `plantType` | `succulent`, `tropical`, `herb` |
| `temperature` | −50 to 60 °C, including decimals |
| `location` | `indoor`, `outdoor` |
| `rainExpected` | `yes`, `no` |

## Routes

| Method | Path | Response |
| --- | --- | --- |
| GET | `/` | 200 HTML form |
| GET | `/style.css` | 200 CSS |
| GET | `/watering.jpg` | 200 JPEG photo |
| POST | `/calculate` | URL-encoded form to 200 HTML result, 400 form with errors, or 413 above 10,240 bytes |
| GET | `/api/calculate` | Five query fields to 200 JSON with input, result and calculatedAt, or 400 with all field errors |
| GET | `/api/history?limit=10` | 200 JSON array, newest first. Limit defaults to 20 and must be an integer from 1 to 100, otherwise 400 |
| DELETE | `/api/history` | Clear history and return 204 with an empty body |
| GET | `/api/history.csv` | 200 CSV download of the entire history |
| GET | `/history` | 200 HTML showing the latest 10 calculations |
| GET | `/about` | 200 HTML with the author and variant |

An unknown path returns 404. A known path with the wrong method returns 405 and the `Allow` header. API errors use JSON. Other errors use HTML.

Both successful calculation routes append a record to `data/history.json`, including GET as required by A1. The server creates the file automatically. A promise queue serializes file access within one server process. A corrupted file causes a generic 500 response on history access or calculation. The server logs the underlying error and leaves the file intact.

## Try the API

Paste this GET URL into Postman, then select **Send**.

```text
http://localhost:3000/api/calculate?potVolumeL=2&plantType=tropical&temperature=25&location=indoor&rainExpected=no
```

To see server-side validation independently of the browser, run this command in PowerShell. The response should be 400 with both numerical errors.

```powershell
curl.exe -i -d "potVolumeL=0&plantType=succulent&temperature=72&location=outdoor&rainExpected=yes" http://localhost:3000/calculate
```

## Postman

Import [Plant-Care-A1.postman_collection.json](Plant-Care-A1.postman_collection.json) in Postman and start the server on port 3000. Under **Collections → A1 - Plant Care**, open a request and select **Send**. Use **Preview** for HTML responses.

The collection contains 12 requests. In Runner, deselect **Clear History** to keep the records. The remaining 11 requests run 14 checks, including the expected 400, 404, 405 and 413 responses. Expand **History** for a saved example of a 500 response from a separate test with a damaged history file.

**Clear History** sends `DELETE /api/history` and removes all calculations. Run it only when you are ready to clear the file.

## Photo

[Watering a potted plant](https://unsplash.com/photos/a-woman-is-pouring-water-into-a-potted-plant-5TX1U_LpzOc) by [feey](https://unsplash.com/@feeypflanzen) on Unsplash. The JPEG is served locally.

## Screenshots

### Form
![Watering form with a tropical plant selected](screenshots/form.png)

[View the form on a 360 px phone screen](screenshots/mobile.png)

### Result
![330 mL every 3 days at 25 degrees](screenshots/result.png)

### Validation error
![HTTP 400 with both incorrect values retained](screenshots/error-400.png)



