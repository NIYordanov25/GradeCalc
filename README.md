# GradeCalc

[English](README.md) | [Български](README.bg.md)

A term-grade calculator using the Bulgarian grading scale from 2 to 6. Open [gradecalc-bg.netlify.app](https://gradecalc-bg.netlify.app/) in a modern browser. The app works without installation or a server.

## How to use

- When you first open the app, you’ll see four sample subjects. To start with an empty dashboard, choose **Data → Delete all data**.
- Choose **Add subject** to create a subject, or use the three-dot button next to its name to rename or delete it.
- Press **Open** and choose a grade from 2 to 6. For a future grade, first mark **Unentered grade**. You can change a grade’s status by clicking it in the list. Unentered grades have a dashed outline.
- The official average includes only entered grades. The projected average includes all grades. The overall average is the arithmetic mean of the subject averages for subjects with at least one grade, according to the selected filter.
- Averages are shown to two decimal places. At 2.50, 3.50, 4.50, and 5.50, the term grade rounds up to 3, 4, 5, and 6, respectively.
- Under **What do I need?**, choose a subject, a target, and the type of future grades. The simulator finds the smallest number of consecutive grades of 5 or 6 (up to 20) needed to reach the target average before rounding.

## Data and backups

In guest mode, grades are saved in your browser. Use **Data → Export** to create a backup and **Data → Import** to restore it. Import replaces the current dashboard after confirmation.

## Account and sync

Choose **Sign in → Sign up**, confirm your email, and sign in with the same account on your other devices. A new account starts with an empty dashboard. From **Profile → Transfer subjects from this device**, you can copy local subjects into an empty account.

With the dashboard open, the app checks for changes every 15 seconds and whenever you return to the window. If edits happen at the same time, the version saved in the cloud is loaded. The other version can be downloaded from **Profile → Drafts** on the device where it was edited.
