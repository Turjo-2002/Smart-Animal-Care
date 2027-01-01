# Smart Animal Care

A Firebase-backed veterinary telemedicine web application with separate patient (`index.html`) and practitioner (`admin.html`) interfaces, live clinic profile synchronization, manual multi-field prescriptions, and A4 PDF export.

## Live Demo
- **Patient Portal:** https://turjo-2002.github.io/Smart-Animal-Care/
- **Admin Dashboard:** https://turjo-2002.github.io/Smart-Animal-Care/admin.html

## Features
- Google Authentication with popup/redirect fallback and separate `userApp` / `adminApp` Firebase instances
- Patient case submission with separate Age and Weight fields, compressed photo upload, and voice notes
- Live `clinic/doctorProfile` synchronization across both headers, profile modals, and prescriptions
- Admin editor toggle that closes back to the dashboard after saving
- Manual multi-field prescription sheet (`SL`, `Medicine Name`, `Dose`, `Frequency & Duration`, `Quantity`) and `jsPDF` export
- Per-user case hiding (`hiddenBy`) and doctor prescription removal (`prescription: null`)

## Setup
1. Serve the project with a local static server (e.g., VS Code Live Server) or GitHub Pages.
2. Configure HTTP referrer and API restrictions for the Firebase web API key in Google Cloud Console.
3. Publish `firestore.rules` to Firebase Firestore.

## Disclaimer
This project is a telehealth workflow application and is not a substitute for in-person emergency veterinary care.

## Author
- **Turjo Mondal (Turjo Anto)** — GitHub: [@Turjo-2002](https://github.com/Turjo-2002) · LinkedIn: [turjo-anto-a854a1393](https://www.linkedin.com/in/turjo-anto-a854a1393/)
