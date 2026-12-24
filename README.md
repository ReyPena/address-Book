# Address book

A small address book that runs in the browser. You can add, edit, delete and search contacts, and jump to a letter with the index tabs. Contacts are saved in the browser's local storage, so they stay on your device.

**[Try it here](https://reypena.github.io/address-Book/)**

![The address book, showing contacts grouped by letter with index tabs down the right side](docs/screenshot.png)

I first wrote it in 2016 with AngularJS 1.4 and rewrote it in current Angular in 2026. The contacts it starts with are made up.

## Run it

You need Node 22.22.3 or later in the 22 line, 24.15 or later in the 24 line, or 26 and up.

```
npm install
npm start
```

Then open http://localhost:4200.

- `npm test` runs the tests and `npm run lint` runs ESLint.
- `npm run build` writes static files to `dist`. They use relative paths, so they work from any folder on a web server.

## Built with

Angular 22 (standalone components, signals and signal forms), TypeScript and Vitest. The typeface is Alegreya Sans.

By [ReyPena](https://github.com/ReyPena).
