using System.Text.Json;
using Jellyfin.Data;
using Jellyfin.Database.Implementations.Enums;
using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.QuickConnect;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Maarfin;

// Sign-in from the Maarfin website. Maarfin sends the member to /Maarfin/Sso#<ticket>; the page starts a
// Quick Connect request and this controller approves it for the linked account once Maarfin confirms the ticket.
[ApiController, AllowAnonymous, Route("Maarfin/Sso")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class SsoController(IQuickConnect quickConnect, IUserManager users) : ControllerBase
{
    public sealed record Input(string? Ticket, string? Code);

    [HttpGet]
    public IActionResult Page()
    {
        Response.Headers["Referrer-Policy"] = "no-referrer";
        Response.Headers["X-Frame-Options"] = "DENY";
        return File(typeof(Plugin).Assembly.GetManifestResourceStream("Maarfin.sso.html")!, "text/html; charset=utf-8");
    }

    [HttpPost("Authorize")]
    public async Task<IActionResult> Authorize(Input input, CancellationToken token)
    {
        if (input.Ticket is not { Length: 64 } ticket || !ticket.All(Uri.IsHexDigit)
            || input.Code is not { Length: > 0 and <= 32 } code) return BadRequest();
        if (!quickConnect.IsEnabled)
            return StatusCode(409, new { message = "Quick Connect is turned off on this Jellyfin server." });

        Dictionary<string, string> result;
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(TimeSpan.FromSeconds(8));
        try
        {
            result = await Memberships.Read<Dictionary<string, string>>("sso/redeem", timeout.Token, new { query = ticket });
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or InvalidOperationException or JsonException)
        {
            return Unauthorized(new { message = "This sign-in link has expired." });
        }

        if (!Guid.TryParse(result.GetValueOrDefault("id"), out var id) || id == Guid.Empty) return Unauthorized();
        var user = users.GetUserById(id);
        if (user == null || user.HasPermission(PermissionKind.IsDisabled))
            return StatusCode(403, new { message = "This Jellyfin account is disabled." });

        try
        {
            if (!await quickConnect.AuthorizeRequest(id, code)) return BadRequest();
        }
        catch (Exception)
        {
            return BadRequest(new { message = "The sign-in request expired. Try again." });
        }
        return Ok(new { name = user.Username });
    }
}
