# Aura Dental

A demo website for an aesthetic dentistry clinic built with HTML5, CSS, and JavaScript. It works without frameworks or a build process. On the home page, you can rotate a 3D braces model and change the color of the ligatures. The selected color is saved in the browser and applied across all pages.

> **Appointment booking works in demo mode.**  
> Forms validate the name and Russian phone number locally. The clinic does not receive submissions, and appointment times are not booked.

## Local Setup

For a quick preview, open [index.html](index.html) in a browser. To test theme persistence when navigating between pages, start a local server from the project folder. Python 3 is required.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open the [site on the local server](http://127.0.0.1:8000/). Press `Ctrl+C` to stop the server.

## Pages

- [index.html](index.html) — Interactive model, treatment areas, doctors, and reviews
- [services.html](services.html) — 29 services with prices, procedure and symptom search, and filters
- [doctors.html](doctors.html) — Six doctors, specialty filtering, and doctor selection for an appointment
- [cases.html](cases.html) — Four before-and-after treatment comparisons and three promotions
- [contacts.html](contacts.html) — Contact information, location diagram, frequently asked questions, and appointment form

## Model Controls

Drag the model left or right to rotate it 360°. Move the mouse up or down to change its tilt. For precise rotation, select the slider and use the keyboard arrow keys. The ↺ button resets the model to the front view.

The model is rendered in the browser using WebGL 2. If WebGL is unavailable, the website displays a simplified Canvas 2D version. No separate 3D model file is required.

## Where to Edit the Content

- [js/data.js](js/data.js) — Services, prices in rubles, doctors, clinical cases, and color palette
- [js/main.js](js/main.js) — Search, filters, forms, image comparison, and model controls
- [js/dental-model.js](js/dental-model.js) — 3D model geometry, lighting, and materials
- [css/style.css](css/style.css) — Styling and responsive layout
- The header, footer, and dialogs are included in every HTML file. When changing the phone number, also update the messenger links and the number used for copying in the Max dialog.

## Photos

Place 14 WebP files in `assets/img/`. Preserve the letter case in the filenames. For each pair of before-and-after images, use the same angle, scale, and framing so the images align correctly when moving the comparison slider.

### Doctor Portraits

- Anna Volkova — `volkova.webp`
- Mikhail Orlov — `orlov.webp`
- Sofia Lebedeva — `lebedeva.webp`
- Ilya Morozov — `morozov.webp`
- Darya Belova — `belova.webp`
- Elena Sokolova — `sokolova.webp`

### Clinical Cases

- Tooth restoration — `edge-before.webp` and `edge-after.webp`
- Aligners — `aligners-before.webp` and `aligners-after.webp`
- Veneers — `veneers-before.webp` and `veneers-after.webp`
- Professional cleaning — `hygiene-before.webp` and `hygiene-after.webp`

While photos are unavailable, the website displays doctor initials and a gradient background. Git does not track empty folders.

