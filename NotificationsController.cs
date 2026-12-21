using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Session;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Maarfin;

internal sealed record Announcement(string Id, string Title, string Body, DateTimeOffset? MaintenanceAt);
internal sealed record MemberFeed(Announcement[] Notices, DateTimeOffset? Expiry, int Streams, int Devices);

[ApiController, Authorize, Route("Maarfin/Notifications")]
public sealed class NotificationsController(ISessionManager sessions, IUserManager users) : ControllerBase
{
    [HttpGet]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<IActionResult> Get(CancellationToken token)
    {
        if (!Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out var id) || id == Guid.Empty)
            return Unauthorized();
        var user = users.GetUserById(id);
        if (user == null) return Unauthorized();
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(TimeSpan.FromSeconds(8));
        try
        {
            var feed = await Memberships.Read<MemberFeed>("notifications/" + id.ToString("N"), timeout.Token);
            var active = sessions.Sessions.Where(s => s.UserId == id && s.IsActive).ToArray();
            return Ok(new {
                feed.Notices, feed.Expiry, feed.Streams, feed.Devices,
                activeDevices = active.Where(s => !string.IsNullOrEmpty(s.DeviceId)).Select(s => s.DeviceId).Distinct().Count(),
                playing = active.Count(s => s.NowPlayingItem != null && s.PlayState?.IsPaused != true),
                sessionLimit = user.MaxActiveSessions,
                activeSessions = active.Length
            });
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or
            InvalidOperationException or System.Text.Json.JsonException)
        {
            return StatusCode(503);
        }
    }
}
