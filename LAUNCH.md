# Putting Haulworth on the App Store

You don't need a Mac. GitHub builds the app, Apple signs it, and it lands in TestFlight on your iPhone.

Do the steps in order. Apple can take a day or two to approve a new developer account, so start step 1 first.

## 1. Join Apple's developer program

1. Enroll at https://developer.apple.com/programs/enroll/. It's $99 a year. As an individual, **your legal name is shown as the seller**. To show a company name you enroll as an organization, which needs a D-U-N-S number and takes longer.
2. In [App Store Connect](https://appstoreconnect.apple.com), open **Business**. Accept the **Paid Apps** agreement, then add your bank account and tax form. Subscriptions don't load in the app until this says Active.
3. Join the [Small Business Program](https://developer.apple.com/app-store/small-business-program/). It cuts Apple's share from 30% to 15%.

## 2. Turn on the support and privacy pages

In this repository: **Settings → Pages → Deploy from a branch → main → /docs → Save**.

After a few minutes https://alecjhalpin.github.io/haulquote/privacy.html should open. Apple checks that link. Free GitHub accounts need the repository to be public for this.

## 3. Create the app

1. At https://developer.apple.com/account/resources/identifiers/list press **+**, then **App IDs**, then **App**. Description: `Haulworth`. Bundle ID: **Explicit**, `com.alecjhalpin.haulworth`. Register it.
2. In App Store Connect: **Apps → + → New App**.

| Field | Value |
|---|---|
| Platform | iOS |
| Name | `Haulworth: Junk Removal Quotes` |
| Primary language | English (U.S.) |
| Bundle ID | `com.alecjhalpin.haulworth` |
| SKU | `haulworth` |
| User access | Full |

If Apple says the name is taken, pick another one and put the same name in `fastlane/metadata/en-US/name.txt`.

## 4. Create the two subscriptions

In the app's page: **Subscriptions → Create** a group named `Haulworth Pro`. Then add both of these to it. The product IDs have to match exactly, and they can't be changed or reused later.

| | Yearly | Monthly |
|---|---|---|
| Reference name | `Pro Yearly` | `Pro Monthly` |
| Product ID | `haulworth_pro_yearly` | `haulworth_pro_monthly` |
| Duration | 1 year | 1 month |
| US price | $79.99 | $9.99 |
| Display name | `Pro Yearly` | `Pro Monthly` |
| Description | `Unlimited quotes, reports and more trucks` | the same |
| Introductory offer | Free, 1 week, new subscribers | none |
| Review screenshot | `store/paywall.png` | the same |

- Put both on the same level, since they unlock the same things.
- Give the group its own display name too: `Haulworth Pro`.
- For availability, pick the same countries as the app. See step 7.

## 5. Give GitHub the keys

1. App Store Connect: **Users and Access → Integrations → App Store Connect API → Team Keys → +**. Name it `GitHub` and choose **Admin**. Lower roles can't sign the app. Download the `.p8` file. Apple only lets you download it once.
2. In this repository: **Settings → Secrets and variables → Actions → New repository secret**. Add four:

| Secret | Where it comes from |
|---|---|
| `ASC_KEY_ID` | The Key ID next to the key |
| `ASC_ISSUER_ID` | The Issuer ID above the list of keys |
| `ASC_KEY_P8` | Open the `.p8` file in Notepad and paste everything, including the BEGIN and END lines |
| `APPLE_TEAM_ID` | https://developer.apple.com/account, under Membership details |

That key controls your Apple developer account. Only paste it into the secret box, never into a file, a chat or an issue.

## 6. Build it and try it

1. **Actions → Release to TestFlight → Run workflow.** Leave the listing box ticked and it also fills in the description, keywords and pictures. Leave the practice box empty. That one builds the app without sending it to Apple.
   If it waits a long time or gets cancelled before it starts, GitHub is short on Macs. Run it again.
2. Apple emails you when the build is ready. In App Store Connect, open **TestFlight** and add yourself as an internal tester. Install TestFlight on your iPhone and open Haulworth.
3. Before you submit, check these on the phone:
   - Price a real job, then send yourself the text and the PDF.
   - Take a photo and get a signature.
   - Open **Setup → Get Haulworth Pro**. Both prices should load. Buy one, since TestFlight purchases are free. Then delete the app, install it again and use **Restore purchase**.

## 7. Submit

In App Store Connect, on the 1.0 version page:

1. **Build:** add the one from TestFlight.
2. **In-App Purchases and Subscriptions:** select both subscriptions. This is easy to miss, and the first ones have to go in with the app.
3. **App Review Information:** add your name, phone and email. Untick **Sign-in required**. The notes are already filled in.

Then in the sidebar:

4. **App Privacy:** choose **No, we do not collect data from this app**, then publish. The privacy link is already filled in.
5. **Age Rating:** answer No or None to everything.
6. **Pricing and Availability:** price **Free**. Start with the **United States** only. The app uses dollars, pounds and cubic yards, and selling in the EU means publishing your address and phone number.
7. **App Information → Content Rights:** no third-party content.

Press **Add for Review**, then **Submit**.

## If the GitHub build fails

Expo can build it instead, from Windows. You need [Node](https://nodejs.org) and a free Expo account.

```
npm ci
npx eas-cli@latest build -p ios --profile production --auto-submit
```

It asks for your Apple login and sets up signing itself. The description, keywords and pictures are in `fastlane/` if you need to paste them in by hand.

## Updates

Change `version` in `app.json`, push, and run **Release to TestFlight** again. Build numbers go up by themselves.
