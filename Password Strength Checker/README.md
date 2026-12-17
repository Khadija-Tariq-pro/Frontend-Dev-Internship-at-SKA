# Password Strength Checker

A simple web tool that checks how strong a password is while you type. It rates the password as **Weak**, **Medium**, **Strong** or **Very Strong**, shows which requirements are met, and suggests how to improve it. If the password is weak, you can generate a strong one and copy it with one click.

Everything runs in the browser. No password is stored or sent anywhere.

**Live demo:** https://password-strength-checker-wine-sigma.vercel.app

## Features

- **Real-time feedback:** the result updates on every key press.
- **Padlock indicator:** an open red padlock for Weak, a closed padlock in amber, green or blue for the other levels.
- **Strength bar:** a 10-segment gradient bar with a percentage and a short caption (for example "Medium / Fair").
- **Requirements checklist:** length, lowercase, uppercase, number, symbol, and no common words, sequences or repeated characters.
- **Improvement tips:** specific suggestions based on what the password is missing.
- **Generate a strong password:** creates a random 18-character password that contains all four character types.
- **Copy button:** copies the password from the input field in one click.
- **Example passwords:** buttons that load a weak, medium, strong and very strong example.
- **Random starting password:** a new example password appears every time the page loads.
- **Responsive and dark mode:** works on phones and desktops, and follows the system light or dark setting.

## How strength is decided

| Level | Rule |
| --- | --- |
| Weak | Fewer than 8 characters, fewer than 2 character types, or contains a common word such as "password" or "qwerty" |
| Medium | 8 or more characters with some variety, but not meeting the Strong rules, or contains a sequence (such as "abc" or "123") or a repeated run |
| Strong | 10 or more characters, at least 3 character types, no sequences or repeated runs |
| Very Strong | 14 or more characters, all 4 character types, no sequences or repeated runs |

The four character types are lowercase letters, uppercase letters, numbers and symbols.

The percentage shown on the bar moves inside the range of each level, so a longer and more varied password within the same level shows a higher number.

## Technologies

- HTML5
- CSS3
- JavaScript (vanilla, no framework)
- Bootstrap 5.3

## Project structure

```
password-checker/
├── index.html   # page structure, uses Bootstrap classes
├── styles.css   # padlock, strength bar, colors and checklist styling
├── script.js    # strength logic, checklist, tips, generator and copy
└── README.md
```

## Run it locally

There is nothing to install.

1. Download or clone this repository.
2. Keep `index.html`, `styles.css` and `script.js` in the same folder.
3. Open `index.html` in a browser.

An internet connection is needed on first load because Bootstrap and the fonts come from a CDN.

## Privacy

The password you type is checked only in your browser. It is never sent to a server, saved, or logged. The password generator uses the browser's secure random number generator.
