# Public episode list API contract

The `/episodes` page uses `GET /api/v1/public/episodes` to render episode cards, link to episode details, and start playback when audio is available.

## Example response

```json
{
  "items": [
    {
      "slug": "entrevista-tecnica-2026",
      "number": 142,
      "title": "Como passar numa entrevista técnica em 2026",
      "shortDescription": "Uma conversa sobre preparação, prática e o que esperar de uma entrevista técnica.",
      "publishedAt": "2026-10-15",
      "durationSeconds": 3120,
      "audioUrl": "https://media.example.com/episodes/142.mp3",
      "imageUrl": "https://media.example.com/episodes/142.jpg",
      "category": {
        "key": "carreira",
        "name": "Carreira"
      },
      "guests": [
        { "id": 7, "name": "Ana Silva", "profilePhotoUrl": "https://media.example.com/guests/ana-silva.jpg" },
        { "id": 3, "name": "João Santos", "profilePhotoUrl": null }
      ]
    }
  ],
  "page": 1,
  "pageSize": 6,
  "pageCount": 1,
  "totalCount": 1
}
```

## Episode fields

| Field | Type | Meaning |
|---|---|---|
| `slug` | string | Unique, stable segment in `/episodes/{slug}`. Keep it stable when the title changes. |
| `number` | positive integer | Public episode number shown as `EP 142`. The current player also uses it to identify the track. |
| `title` | string | Episode title shown on the card and in the player. |
| `shortDescription` | string | Plain-text summary shown on the card. Maps to the web app's `summary`. |
| `publishedAt` | ISO 8601 string | Publication date used for display and sorting. The web app formats the date in Portuguese. |
| `durationSeconds` | positive integer or null | Hide missing duration badges. The player can learn the duration from the browser. |
| `audioUrl` | string or null | Direct, browser-playable audio URL. Without it the episode remains readable and playback is unavailable. |
| `imageUrl` | string | Cover image URL used by the card and player. Maps to the web app's `artworkUrl`. |
| `category.key` | string | Stable filter key such as `carreira` or `ia-dados`. |
| `category.name` | string | Category label shown on the card. |
| `guests` | array | Guests in credit order. An empty array means no guests. |
| `guests[].id` | positive integer | Shared profile ID used by the guest filter. |
| `guests[].name` | string | Guest name shown on the card and included in the player's artist label. |
| `guests[].profilePhotoUrl` | string or null | Optional guest photo. |

## Pagination fields

| Field | Type | Meaning |
|---|---|---|
| `items` | array | Published episodes after search, category and guest filtering, and sorting. |
| `page` | positive integer | Requested page number, starting at 1. |
| `pageSize` | positive integer | Maximum items per page. The web page requests 6. |
| `pageCount` | nonnegative integer | Number of pages across all matching episodes. Maps to the web app's `totalPages`. |
| `totalCount` | nonnegative integer | Number of matching episodes before pagination. Maps to the web app's `totalItems`. |

For a search with no matches, return an empty `items` array and set `pageCount` and `totalCount` to zero.

## Client behavior

- Send `page`, `pageSize`, `sortBy=publishedAt` and `descending` with optional `search`, `category` and `guestId` filters. Default to newest first.
- Resolve episode details through `GET /api/v1/public/episodes/{slug}`.
- The web app derives `dateLabel`, `durationLabel`, and `activeQuery` from the response and page URL. Show notes, guest role, and play counts are outside this list contract.
