# FM-02.7 — Action color and auth consistency
- Fixed Media active tabs using foreground accent as background; audited shared button rules (primary, edit, success, danger, attendance, public, login). Filled buttons use dark text in both themes, neutral controls use theme text. Keep semantic colors and accessible focus/disabled states.
- Announcement toolbar groups refresh and create above three equal metric cards. Existing compose, scheduling and list behavior unchanged.
- Shared LoginNavigation component positions back and theme switch at page edges for chooser and all three role forms. Autofill input and wrapper share one surface; preserve native autocomplete/password managers and show-password behavior.
- CSS and component changes only, no API/database/payment changes. Verify computed styles and browser autofill on deployed desktop/mobile in both themes.
