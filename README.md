# Maarfin for Jellyfin 10.11.5 and 12.4.0

## Sign in from Maarfin

Members click Open Jellyfin on the Maarfin dashboard, or the Jellyfin Client tile, and Jellyfin Web opens already signed in, without a Jellyfin password. Maarfin gives the browser a single-use link to /Maarfin/Sso on Jellyfin that expires after 60 seconds. The plugin checks the link with Maarfin using the plugin key and approves a Quick Connect request for the member's linked Jellyfin account. Only active members with a linked account can use it, and membership is checked again when the link is used.

It needs Quick Connect turned on in Jellyfin (Dashboard → General → Quick Connect, on by default), the Maarfin URL and plugin key set in the plugin, and the Jellyfin public URL set in Maarfin. If any of these is missing, the button opens the normal Jellyfin sign-in page.

## Account view and server logo in 2.2.0

The Account view in the member menu and in Custom Tabs now opens with the member's profile picture, name, email, plan, status and Discord name, followed by a membership period progress bar and tiles for movies and episodes watched, hours this month and favorites. Sections cover membership details with the last plan changes and code redemptions, access (streams, devices, sessions, libraries, downloads and parental limit), recently watched titles, signed-in devices, the referral code with a copy button, and open support tickets and media requests. Deploy the updated Maarfin backend with the plugin so the extra account details are sent.

With [File Transformation](https://github.com/IAmParadox27/jellyfin-plugin-file-transformation) installed, the plugin replaces the Jellyfin logo with the full Maarfin logo in Jellyfin Web on the server, before any script runs, and sets the browser tab icon. It is on by default. Turn it off or on under Jellyfin Web appearance → Server logo, then reload Jellyfin Web. The Injector theme also uses the full logo in the Jellyfin 12 header.

## Account tab in 2.1.0

The Account view in the member menu and in Custom Tabs now shows:

- A renewal reminder with a Renew now button when the membership ends within seven days.
- Watching: titles finished this month with approximate hours, and the five most recently played titles. This uses the member's own Jellyfin history.
- Signed-in devices: the member's devices with the current one marked and what each is playing. Sign out other devices signs out every other device of that member and keeps the current one signed in.

Update the plugin, restart Jellyfin and refresh the Injector script.

## Account tab in 2.0.0

The member menu next to the notification bell now has Account and Search tabs. Account shows the username, email, plan, status, expiry, payment status, member since and current stream, device and session use, followed by the portal links. It needs the portal feature and a uniquely linked member account.

To show the same information as a home page tab, install [Custom Tabs](https://github.com/IAmParadox27/jellyfin-plugin-custom-tabs) and its File Transformation dependency and restart Jellyfin. In Maarfin open Jellyfin Web appearance and choose **Add Account tab** under Custom Tabs. Your other tabs are kept, and Remove Account tab takes only the Maarfin tab away. To add it by hand instead, create a tab titled Account with this HTML content:

```html
<div data-maarfin-account></div>
```

The Maarfin injected script fills the tab, so keep the Injector theme or manually pasted maarfin-theme.js enabled and update it to this version. Native apps do not show the tab.

### Sign-in branding fix

Earlier versions saved a broken theme when you chose Apply to all users. The sign-in page then showed no Maarfin logo and used invalid colors. After updating, open Jellyfin Web appearance and choose Apply to all users again to replace the saved block. Sign-in now also uses the Maarfin icon in the Jellyfin 12 header, the accent color for focused fields and themed Quick Connect and Forgot Password buttons.

## Dashboard in 1.9.0

The plugin dashboard includes the Maarfin wordmark and animated statistics. Update the injected script to theme the Jellyfin admin drawer and dashboard. Motion follows the device accessibility setting.

## Website branding in 1.8.0

Choose Maarfin (brand) in the plugin?s Jellyfin Web appearance settings. Use the updated maarfin-theme.js in JavaScript Injector for the browser tab icon and title. Reload Jellyfin Web after updating. Existing midnight selections use the new palette automatically.

## Membership expiry in 1.7.0

Deploy the backend and website together, update the plugin, restart Jellyfin and enable automatic sync in the plugin. Enable JavaScript Injector for the renewal screen or replace an older manually pasted script. Check the website Client URL from another device before distributing QR codes.

Set **Admin → Settings → Jellyfin website bridge → Grace period after expiry** to 0–365 days. The default is zero. Midnight dates include the entire local server day. An explicit time takes effect at that time plus the configured days. Increasing the grace period can reopen memberships previously expired by the system.

With auto-sync enabled, Jellyfin checks for deadlines at least once per minute while connected and schedules checks for approaching cutoffs. The backend preserves the original permissions and restricts playback, library access, live TV and downloads. It requests that playing clients stop. Network outages, buffering and clients that ignore stop commands can delay enforcement. Native clients do not display the injected screen.

Website renewal, prepaid codes and support remain available. Paid upgrades and successful redemptions restore saved access and apply the new plan. Already disabled Jellyfin users can follow the renewal link on the sign-in page. Automatic account deletion is removed. Keep the MembershipPlaybackLock collection in database backups so prior permissions can be restored.

## Website bridge in 1.6.0

1. Deploy the updated server, including server/public and server/jellyfin-plugin. Install server dependencies with npm ci and restart Maarfin. The repository is served at /api/jellyfin-plugin/manifest.json.
2. Update the Maarfin plugin for your Jellyfin version and restart Jellyfin. Confirm that the plugin can reach the Maarfin backend with its plugin key. Use HTTPS for public connections.
3. In Maarfin Admin → Settings set Client URL to the browser-facing website origin and Jellyfin Server URL to the Jellyfin server visible from the backend. Save and refresh the Jellyfin website bridge section. Use a Jellyfin API key with permission to manage the plugin.
4. Choose an Injector theme and apply it, or replace a manually installed script. Refresh Jellyfin Web. The new member menu sits beside the notification bell. Existing native Jellyfin clients do not run this script.

Only uniquely linked member accounts can sign in through the bridge. Jellyfin issues a single-use code that expires after 60 seconds. The website redeems it on the configured server, asks for confirmation and creates a two-hour member session. The QR image contains only the renewal page address. Set the website URL correctly before use on other devices.

Requests appear in the existing support queue with the prefix “Media request”. Use in progress for accepted requests. Mark a request resolved after adding the title to notify the member. Requests do not initiate downloads. Use the maintenance announcement tag and set the optional start time for a countdown.

The website settings control portal links, search, requests, notifications, injected branding and optional shared history. Saving settings stores plan rules in the database, overriding the initial environment values. Library changes apply to existing members at the next sync. Sync now can restrict expired members. Site settings are checked about once per minute.

For development, run node build-theme.cjs from jellyfin-plugin before compiling both framework targets. The JavaScript includes notifications.js and website-menu.js.

## Web branding in 1.5.1

After updating, reapply the chosen theme under Jellyfin Web appearance if using shared CSS. If using Injector, refresh after restarting Jellyfin or replace the manually pasted script. The header uses the Maarfin wordmark when Jellyfin displays its default logo. The sign-in forms also display it. Native apps keep their own branding.

## Notifications in 1.5.0

Restart the updated Maarfin backend, update the plugin, restart Jellyfin and enable the JavaScript Injector integration below. Replace old manually pasted scripts if you use the manual option. The bell appears in the signed-in Jellyfin Web header. It checks for updates once a minute while the tab is visible. Mark all read stores notice identifiers in this browser for this server and user.

- Publish visible web announcements in Maarfin tagged `maintenance`. The latest five appear until hidden or replaced.
- Jellyfin supplies up to five movies and episodes added within seven days from libraries available to the viewer.
- Members with a unique Jellyfin account link get daily reminders in the final seven days before expiration.
- Add `"devices":3` to an existing plan in JELLYFIN_PLAN_RULES to warn at three active devices. This is a warning threshold only. Existing stream limits and Jellyfin session caps also trigger warnings when reached. An unset limit produces no warning.

The script needs a configured Maarfin plugin for personal alerts. Never put the server key in a browser script.

## JavaScript Injector integration

Install [JavaScript Injector](https://github.com/n00bcodr/Jellyfin-JavaScript-Injector) from its [repository](https://raw.githubusercontent.com/n00bcodr/jellyfin-plugins/main/manifest.json) and restart Jellyfin. In Maarfin, expand Jellyfin Web appearance. Remove any existing Maarfin CSS theme, select a palette and choose Use selected theme in Injector. Reload the browser. Choose Disable injection before uninstalling.

Alternatively, paste the contents of `server/jellyfin-plugin/maarfin-theme.js` into one enabled Injector script. The default is midnight. Edit the theme constant to select lagoon or iris. Use only one method. The script runs entirely in the browser without credentials. Disable the manual script in Injector and refresh to remove it.

When changing the theme CSS in dashboard.html, run `node build-theme.cjs` from jellyfin-plugin before rebuilding the packages.

## Jellyfin Web appearance in 1.4

For manual installs use Maarfin-2.2.0-jf12.zip for 12.4.0 or Maarfin-2.2.0.zip for 10.11.5. Install one DLL per server.

Open Dashboard → Plugins → Maarfin → Jellyfin Web appearance. Choose a palette and preview it locally. Leaving the page ends the preview. Apply to all users saves a marked block in Jellyfin's custom CSS. Reload the web client after saving. Native apps and clients that disable server CSS may ignore the theme.

Choose Remove theme before uninstalling. If already uninstalled, remove only the block between the Maarfin Web begin and Maarfin Web end comments, including the comments, in Jellyfin branding settings.

The .NET 10 build references Jellyfin 12.4.0 server assemblies. Set -p:JellyfinDir to your installation directory if outside the default Windows location.

## Connection

Restart the Maarfin backend. Add the public URL ending in /api/jellyfin-plugin/manifest.json to Jellyfin repositories, install the plugin and restart Jellyfin. Set JELLYFIN_PLUGIN_ORIGIN to the external HTTPS origin if behind a reverse proxy. In the plugin settings enter the Maarfin URL and JELLYFIN_PLUGIN_KEY from server/.env. This key is separate from the Jellyfin API key used by Maarfin.

The backend also serves the repository at `/manifest.json`. Both URLs return the same JSON with absolute ZIP and logo URLs. Use the backend address reachable from the Jellyfin server. Include any public path prefix in `JELLYFIN_PLUGIN_ORIGIN`.

## Optional server settings

Edit server/.env and restart Maarfin. The example uses sample limits and a placeholder library ID. Replace it with a real ItemId from the Jellyfin GET /Library/VirtualFolders response before enabling it.

```dotenv
JELLYFIN_AUTO_CREATE=true
JELLYFIN_PLAN_RULES={"free_trial":{"streams":1,"libraries":["REPLACE_WITH_LIBRARY_ID"]},"monthly":{"streams":2},"yearly":{"streams":4,"libraries":"*"}}
```

- Approved account setup and invites already create accounts when Jellyfin is configured. AUTO_CREATE also provisions missing accounts at the next successful web login for active, unexpired members. Existing accounts with conflicting names require manual review.
- Omitted libraries leave existing access unchanged. A list replaces the allowed folders. "*" grants all libraries. Removing a rule does not undo earlier policy changes. New accounts get rules upon creation. Use Sync now for existing links or enable the scheduled sync (15 minutes by default).
- Only set streams when a cap is wanted. With automatic sync enabled, the plugin checks unpaused sessions every 10 seconds and requests that excess clients stop, keeping first observed sessions. Clients that ignore remote commands may continue playing. No limits are enforced when the backend is unreachable.
- Check settings with a test member before applying rules to existing accounts. Sync restricts expired linked members and restores eligible accounts after renewal.

