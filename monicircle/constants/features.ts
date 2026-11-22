/**
 * MVP feature switches. Code for these features is kept, just hidden.
 * Set a flag to true to bring the feature back.
 * - publicGroups: public circles, discover/join by strangers (trust & fraud risk)
 * - sharedFund:   shared spending fund + spending votes
 * - neighborCategory: "Neighbor" category and its home section
 * - appleSignIn: the Apple sign-in button on the login screen.
 *   handleAppleLogin is still a stub, so the button does nothing when
 *   pressed. Hidden for the Google Play launch. Implement Apple Sign In
 *   before turning this on -- iOS review requires it once Google
 *   sign-in is offered.
 * - calendarExport: the "+ 캘린더" button on the calendar tab.
 *   addAllToCalendar() asks for calendar permission and then only shows a
 *   message -- expo-calendar is never called to write anything, so the
 *   user is told events were added when none were. Hidden until it is
 *   really implemented (which needs calendar choice, duplicate handling
 *   and updates when round dates move).
 */
export const FEATURES = {
  publicGroups: false,
  sharedFund: false,
  neighborCategory: false,
  appleSignIn: false,
  calendarExport: false,
}
