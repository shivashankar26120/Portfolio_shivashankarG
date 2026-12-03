# Shivashankar M Gurav | Engineering portfolio

Personal portfolio for applied AI and full-stack engineering, with six project case studies, a downloadable résumé, and a draggable WebGL sculpture. The sculpture uses a fourth-coordinate rotation, supports the keyboard, and respects reduced-motion preferences.

[Visit the portfolio](https://shivashankar-gurav.giddyrat64.chatgpt.site/)

## Run on your laptop

From the project directory, run the following command using Python 3.

```sh
python -m http.server 8000 --directory dist
```

Open http://localhost:8000 in your browser. The website is static and all assets are included. No package installation, environment variables, API keys, or build step are required.

## Edit the site

- `dist/index.html` contains the landing page, project index, biography, and contact links.
- `dist/portfolio.js` contains project notes and the accessible project dialog.
- `dist/styles.css` controls the layout, typography, and responsive behavior.
- `dist/sculpture.js` renders the interactive knot. Drag or use the arrow keys to rotate it. Home resets the view.
- `dist/assets/` contains the supplied portrait, illustrative project covers, local font, résumé, and sculpture fallback.
- `.openai/hosting.json` identifies the hosted site and points to the `dist` directory.

All project demos currently display **Available soon**. To add a live demo later, update its status and URL in the relevant card and case study.
