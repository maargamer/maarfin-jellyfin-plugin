using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Json;

namespace Maarfin;

public sealed class Settings : BasePluginConfiguration
{
    public string SiteUrl { get; set; } = "";
    public string ApiKey { get; set; } = "";
    public bool AutoSync { get; set; }
    public string InjectorTheme { get; set; } = "";
    public bool WebLogo { get; set; } = true;
}

public sealed class Plugin : BasePlugin<Settings>, IHasWebPages
{
    internal static Plugin Instance { get; private set; } = null!;
    public Plugin(IApplicationPaths paths, IXmlSerializer serializer)
        : base(paths, serializer) => Instance = this;

    public override string Name => "Maarfin";
    public override Guid Id => new("be917e92-5468-462d-947b-9a9fa488bdd1");
    public override string Description => "Check Maarfin connectivity and open the admin and member portals.";

    public IEnumerable<PluginPageInfo> GetPages() =>
    [
        new PluginPageInfo {
            Name = Name, EmbeddedResourcePath = "Maarfin.dashboard.html",
            EnableInMainMenu = true, MenuIcon = "dashboard"
        }
    ];
}

[ApiController, Authorize(Policy = "RequiresElevation"), Route("Maarfin")]
public sealed class MaarfinController : ControllerBase
{
    private static readonly HttpClient Client = new(new HttpClientHandler
    {
        AllowAutoRedirect = false, UseCookies = false
    }) { Timeout = TimeSpan.FromSeconds(6), MaxResponseContentBufferSize = 16384 };

    [AllowAnonymous, HttpGet("BrandIcon")]
    public IActionResult BrandIcon() => File(typeof(Plugin).Assembly.GetManifestResourceStream("Maarfin.brandicon.png")!, "image/png");

    [AllowAnonymous, HttpGet("Logo")]
    public IActionResult Logo() => File(typeof(Plugin).Assembly.GetManifestResourceStream("Maarfin.logo.png")!, "image/png");

    [AllowAnonymous, HttpGet("Wordmark"), ResponseCache(Duration = 86400)]
    public IActionResult Wordmark() => File(typeof(Plugin).Assembly.GetManifestResourceStream("Maarfin.wordmark.png")!, "image/png");

    [HttpGet("Health")]
    public async Task<IActionResult> Health(CancellationToken cancellationToken)
    {
        var url = Plugin.Instance.Configuration.SiteUrl.TrimEnd('/') + "/api/health";
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)
            || uri.Scheme is not ("http" or "https") || uri.UserInfo.Length != 0
            || uri.Query.Length != 0 || uri.Fragment.Length != 0)
            return BadRequest();

        try
        {
            using var response = await Client.GetAsync(uri, cancellationToken);
            response.EnsureSuccessStatusCode();
            var data = await response.Content.ReadFromJsonAsync<Dictionary<string, string>>(cancellationToken);
            return Ok(new { online = data?.GetValueOrDefault("status") == "ok" });
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException
            or System.Text.Json.JsonException or InvalidOperationException)
        {
            return Ok(new { online = false });
        }
    }
}

internal static class Memberships
{
    private static readonly HttpClient Http = new(new HttpClientHandler
    {
        AllowAutoRedirect = false, UseCookies = false
    }) { Timeout = TimeSpan.FromMinutes(3), MaxResponseContentBufferSize = 4194304 };

    public static Task<Dictionary<string, int>> Run(bool apply, CancellationToken token)
        => Fetch(apply ? "sync" : "stats", token);

    public static Task<Dictionary<string, int>> Fetch(string path, CancellationToken token)
        => Read<Dictionary<string, int>>(path, token);

    internal static async Task<T> Read<T>(string path, CancellationToken token, object? body = null) where T : class
    {
        var config = Plugin.Instance.Configuration;
        if (!Uri.TryCreate(config.SiteUrl, UriKind.Absolute, out var site)
            || site.Scheme is not ("http" or "https") || site.UserInfo.Length != 0
            || site.Query.Length != 0 || site.Fragment.Length != 0 || config.ApiKey.Length < 32)
            throw new InvalidOperationException("Set the Maarfin URL and plugin key.");

        using var request = new HttpRequestMessage(path is "sync" or "expiry" || body != null ? HttpMethod.Post : HttpMethod.Get,
            site.AbsoluteUri.TrimEnd('/') + "/api/jellyfin-plugin/" + path);
        if (body != null) request.Content = JsonContent.Create(body);
        request.Headers.Add("X-Maarfin-Key", config.ApiKey);
        using var response = await Http.SendAsync(request, token);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<T>(token)
            ?? throw new InvalidOperationException("Missing membership report.");
    }
}

[ApiController, Authorize(Policy = "RequiresElevation"), Route("Maarfin")]
public sealed class MembershipController : ControllerBase
{
    [HttpGet("Stats")]
    public async Task<IActionResult> Stats(CancellationToken token) => Ok(await Memberships.Run(false, token));

    [HttpPost("Sync")]
    public async Task<IActionResult> Sync(CancellationToken token) => Ok(await Memberships.Run(true, token));
}

public sealed class MembershipTask : MediaBrowser.Model.Tasks.IScheduledTask
{
    public string Name => "Sync Maarfin memberships";
    public string Key => "MaarfinMembershipSync";
    public string Category => "Maarfin";
    public string Description => "Enforce membership expiry and renewal when automatic sync is enabled.";

    public IEnumerable<MediaBrowser.Model.Tasks.TaskTriggerInfo> GetDefaultTriggers() =>
    [
        new() {
            Type = MediaBrowser.Model.Tasks.TaskTriggerInfoType.IntervalTrigger,
            IntervalTicks = TimeSpan.FromMinutes(15).Ticks
        }
    ];

    public async Task ExecuteAsync(IProgress<double> progress, CancellationToken cancellationToken)
    {
        if (!Plugin.Instance.Configuration.AutoSync) return;
        var report = await Memberships.Run(true, cancellationToken);
        if (report["failed"] > 0) throw new InvalidOperationException("Some memberships failed to sync.");
        progress.Report(100);
    }
}
