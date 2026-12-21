using System.Security.Cryptography;
using System.Text.Json;
using MediaBrowser.Controller.Library;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;

namespace Maarfin;

[ApiController, Authorize, Route("Maarfin/Bridge")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class WebsiteBridgeController(IUserManager users, ILibraryManager library) : ControllerBase
{
    private static readonly MemoryCache Tickets = new(new MemoryCacheOptions { SizeLimit = 1024 });
    private static readonly object TicketLock = new();
    private Guid MemberId => Guid.TryParse(User.FindFirst("Jellyfin-UserId")?.Value, out var id) ? id : Guid.Empty;
    public sealed record Input(string? Query);

    [AllowAnonymous, HttpGet("Renewal")]
    public async Task<IActionResult> Renewal(CancellationToken token)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(TimeSpan.FromSeconds(5));
        var result = await Memberships.Read<Dictionary<string, string>>("renewal", timeout.Token);
        if (!result.TryGetValue("website", out var site) || !Uri.TryCreate(site, UriKind.Absolute, out var url)
            || url.Scheme is not ("http" or "https") || url.UserInfo.Length != 0) return BadRequest();
        return Ok(new { url = new Uri(url, "/login?redirect=/member/upgrade").AbsoluteUri });
    }

    [HttpGet("Status"), Authorize(Policy = "RequiresElevation")]
    public IActionResult Status() => Ok(new { version = Plugin.Instance.Version.ToString(),
        theme = Plugin.Instance.Configuration.InjectorTheme, injector = Injector.Available,
        autoSync = Plugin.Instance.Configuration.AutoSync });

    [HttpPost("Ticket")]
    public IActionResult Ticket()
    {
        var id = MemberId;
        if (id == Guid.Empty || users.GetUserById(id) == null) return Unauthorized();
        var code = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        Tickets.Set(code, id, new MemoryCacheEntryOptions().SetSize(1).SetAbsoluteExpiration(TimeSpan.FromSeconds(60)));
        return Ok(new { code });
    }

    [HttpPost("Redeem"), Authorize(Policy = "RequiresElevation")]
    public IActionResult Redeem(Input input)
    {
        if (input.Query is not { Length: 64 } code) return BadRequest();
        lock (TicketLock)
        {
            if (!Tickets.TryGetValue<Guid>(code, out var id) || id == Guid.Empty) return Unauthorized();
            Tickets.Remove(code);
            return Ok(new { id = id.ToString("N") });
        }
    }

    [HttpPost("Member/{operation}")]
    public async Task<IActionResult> Member(string operation, Input input, CancellationToken token)
    {
        var id = MemberId;
        if (id == Guid.Empty) return Unauthorized();
        var user = users.GetUserById(id);
        if (user == null) return Unauthorized();
        if (operation is not ("overview" or "search" or "history" or "request") || input.Query?.Length > 120)
            return BadRequest();
        var path = $"bridge/{id:N}/{operation}";
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(TimeSpan.FromSeconds(operation == "search" ? 4 : 12));
        try
        {
            if (operation == "search")
            {
                var ids = await Memberships.Read<string[]>(path, timeout.Token, input);
                var visible = ids.Where(candidate => Guid.TryParse(candidate, out var itemId) &&
                    library.GetItemById(itemId)?.IsVisible(user) == true).Take(12).ToArray();
                return Ok(visible);
            }
            using var response = await Memberships.Read<JsonDocument>(path, timeout.Token, input);
            return Content(response.RootElement.GetRawText(), "application/json");
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or InvalidOperationException or JsonException)
        {
            return StatusCode(503);
        }
    }
}
