# Skillswap

## Development

```sh
npm i
npm run dev
```

## Tech Stack

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## Environment variables

Copy the example values from `env.txt` into a private `env.local` or `.env.local`
file (already gitignored) and replace them with your Supabase credentials. Vite
will automatically load `VITE_*` keys from standard `.env*` files and the
checked-in `env.txt`, with `.env.local` taking precedence.
