# Request to Maryville IT: Saints student app

**From:** [Your name], [your role / student organization]
**Contact:** [your Maryville email]

## What we're building

A mobile app (iPhone and Android) that puts the services students use most in one place: Canvas, dining hours and Dining Dollars, Saints ID, events, housing work orders, parking and more. It has a home screen for on-campus students and one for commuters, and students can reorder their own shortcuts.

A working version runs today with sample data. We'd like to demo it and work with IT to connect it properly.

## 1. Maryville login (first priority)

We'd like students to sign in with their Maryville account. The app uses OpenID Connect with PKCE (a standard sign-in method for mobile apps) and stores no passwords and no client secret.

Please register the app with Maryville's login provider as a **public / native (mobile) client** with:

| Setting | Value |
|---|---|
| App name | Maryville Saints |
| Redirect URI | `maryville://auth` |
| Grant type | Authorization code with PKCE |
| Scopes | `openid profile email offline_access` |
| Client secret | None (public client) |

**What we need back:**

- The **issuer URL** of the login provider
- The **client ID** for the app
- Any extra scopes to request (for example, for the Saints API below)

## 2. Data access (we'll plan this with you)

We don't want the app to hold keys to university systems. We'd like to agree on a small backend ("Saints API") that IT hosts or approves. It would check the student's login and return only that student's information.

| Feature | Likely source | What we'd need |
|---|---|---|
| Canvas due dates & grades | Canvas API | Developer key / approval from the Canvas admin |
| Dining Dollars, meal swipes, print balance | Campus card system | Vendor API access, read-only |
| Mobile Saints ID | Campus card system vendor | Whether Maryville offers or plans a mobile credential (Apple / Google Wallet) |
| Class schedule | Student records system | Read-only schedule for the signed-in student |
| Work orders | Facilities system | API, or the link to the current request form |
| Dining hours, events, buildings | Public website / calendar | Feed or page we're allowed to use |

## 3. Other questions

- Should the app be published under Maryville's Apple and Google developer accounts?
- Who in University Marketing approves use of the Maryville name and logo?
- Is there a security, privacy (FERPA) or accessibility review we should plan for?

Thank you! We're happy to demo the app at any time.
