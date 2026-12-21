using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Session;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Maarfin;

// Lets a signed-in member see and sign out their own devices. Jellyfin's own device API needs an admin.
[ApiController, Authorize, Route("Maarfin/Account")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class AccountController(ISessionManager sessions, IUserManager users) : ControllerBase
{
    private string Claim(string type) => User.FindFirst(type)?.Value ?? "";
    private Guid MemberId => Guid.TryParse(Claim("Jellyfin-UserId"), out var id) ? id : Guid.Empty;
    private bool IsApiKey => bool.TryParse(Claim("Jellyfin-IsApiKey"), out var value) && value;

    [HttpGet("Devices")]
    public IActionResult Devices()
    {
        var id = MemberId;
        if (id == Guid.Empty || IsApiKey || users.GetUserById(id) == null) return Unauthorized();
        var current = Claim("Jellyfin-DeviceId");
        var list = sessions.Sessions
            .Where(s => s.UserId == id && !string.IsNullOrEmpty(s.DeviceId))
            .GroupBy(s => s.DeviceId)
            .Select(g => g.OrderByDescending(s => s.LastActivityDate).First())
            .OrderByDescending(s => s.DeviceId == current).ThenByDescending(s => s.LastActivityDate)
            .Take(20)
            .Select(s => new {
                name = s.DeviceName, client = s.Client, version = s.ApplicationVersion,
                lastActive = s.LastActivityDate, current = s.DeviceId == current, playing = s.NowPlayingItem?.Name
            });
        return Ok(list);
    }

    [HttpPost("SignOutOthers")]
    public async Task<IActionResult> SignOutOthers()
    {
        var id = MemberId;
        var token = Claim("Jellyfin-Token");
        if (id == Guid.Empty || IsApiKey || token.Length == 0 || users.GetUserById(id) == null) return Unauthorized();
        await sessions.RevokeUserTokens(id, token);
        return Ok(new { signedOut = true });
    }
}
